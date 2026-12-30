import asyncio
import json
import logging
from typing import Optional

import asyncpg
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from api.db.url import asyncpg_database_url

logger = logging.getLogger(__name__)
router = APIRouter()
connections: dict[str, list[WebSocket]] = {}


async def validate_token(token: str):
    """Browsers cannot set headers on a WebSocket, so the session token comes in the query string."""
    from api.app.middleware.auth import user_from_token

    return await user_from_token(token)


async def get_latest_notification(workspace_id: str):
    from api.db.client import db

    notifs = await db.notification.find_many(
        where={"workspaceId": workspace_id},
        order={"createdAt": "desc"},
        take=1,
    )
    if notifs:
        res = notifs[0].model_dump()
        res["createdAt"] = res["createdAt"].isoformat()
        return res
    return {}


def _has_connections() -> bool:
    return any(sockets for sockets in connections.values())


async def _broadcast_workspace(workspace_id: str) -> None:
    sockets = list(connections.get(workspace_id, []))
    if not sockets:
        return
    try:
        notification = await get_latest_notification(workspace_id)
        payload = json.dumps(notification)
    except Exception as exc:
        logger.warning("Failed to load notification for workspace %s: %s", workspace_id, exc)
        return

    stale: list[WebSocket] = []
    for ws in sockets:
        try:
            await ws.send_text(payload)
        except Exception:
            stale.append(ws)

    if stale and workspace_id in connections:
        for ws in stale:
            if ws in connections[workspace_id]:
                connections[workspace_id].remove(ws)
        if not connections[workspace_id]:
            connections.pop(workspace_id, None)


class _NotificationListener:
    """Single shared Postgres LISTEN connection fanned out to all active WebSockets.

    Opening one asyncpg connection per browser tab exhausts Supabase Supavisor's
    session-mode pool (15 clients). Keeping at most one lazy connection per
    process (and closing it when idle) eliminates connection exhaustion and the
    N^2 broadcast storm when multiple tabs are open.
    """

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._task: Optional[asyncio.Task] = None
        self._conn: Optional[asyncpg.Connection] = None

    async def ensure_started(self) -> None:
        async with self._lock:
            if self._task is None or self._task.done():
                self._task = asyncio.create_task(self._run(), name="pg-notification-listener")

    async def stop_if_idle(self) -> None:
        async with self._lock:
            if not _has_connections():
                await self._stop_locked()

    async def shutdown(self) -> None:
        async with self._lock:
            await self._stop_locked()

    async def _stop_locked(self) -> None:
        task = self._task
        self._task = None
        if task is not None and not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        await self._close_conn()

    async def _close_conn(self) -> None:
        conn = self._conn
        self._conn = None
        if conn is not None:
            try:
                if not conn.is_closed():
                    await conn.close()
            except Exception:
                pass

    def _handle_notify(self, _conn, _pid, _channel, payload: str) -> None:
        if payload and connections.get(payload):
            asyncio.create_task(_broadcast_workspace(payload))

    async def _run(self) -> None:
        backoff = 5
        try:
            while _has_connections():
                db_url = asyncpg_database_url()
                if not db_url:
                    logger.warning("DATABASE_URL unset; notification listener disabled")
                    return

                closed_event = asyncio.Event()
                conn: Optional[asyncpg.Connection] = None
                try:
                    conn = await asyncpg.connect(db_url, statement_cache_size=0)
                    self._conn = conn
                    backoff = 5

                    def _on_terminate(_c) -> None:
                        closed_event.set()

                    conn.add_termination_listener(_on_terminate)
                    await conn.add_listener("notification_channel", self._handle_notify)
                    await closed_event.wait()
                except asyncio.CancelledError:
                    raise
                except Exception as exc:
                    logger.warning("Notification listener error (retrying in %ss): %s", backoff, exc)
                    await asyncio.sleep(backoff)
                    backoff = min(backoff * 2, 60)
                finally:
                    if conn is not None:
                        try:
                            if not conn.is_closed():
                                await conn.remove_listener("notification_channel", self._handle_notify)
                        except Exception:
                            pass
                    await self._close_conn()
        except asyncio.CancelledError:
            await self._close_conn()
            raise


listener = _NotificationListener()


async def shutdown_listener() -> None:
    await listener.shutdown()


@router.websocket("/ws/notifications")
async def ws_notifications(websocket: WebSocket, token: str = ""):
    user = await validate_token(token)
    if not user:
        await websocket.close(code=4401)
        return

    workspace_id = user.workspaceId
    await websocket.accept()
    connections.setdefault(workspace_id, []).append(websocket)
    await listener.ensure_started()

    try:
        while True:
            try:
                message = await asyncio.wait_for(websocket.receive(), timeout=30.0)
                if message.get("type") == "websocket.disconnect":
                    break
            except asyncio.TimeoutError:
                await websocket.send_text(json.dumps({"ping": True}))
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.debug("WebSocket closed for workspace %s: %s", workspace_id, exc)
    finally:
        if workspace_id in connections and websocket in connections[workspace_id]:
            connections[workspace_id].remove(websocket)
            if not connections[workspace_id]:
                connections.pop(workspace_id, None)
        await listener.stop_if_idle()

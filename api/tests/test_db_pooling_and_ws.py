"""Tests for Supabase/Prisma DB URL pooling helpers and shared WebSocket listener."""

import asyncio
from datetime import datetime, timezone

import pytest

from api.app.routes import ws as ws_module
from api.db.url import asyncpg_database_url, prisma_database_url


def test_prisma_database_url_adds_default_pool_limits(monkeypatch):
    monkeypatch.delenv("PRISMA_CONNECTION_LIMIT", raising=False)
    url = prisma_database_url("postgresql://user:pw@host:5432/postgres?sslmode=require")
    assert "sslmode=require" in url
    assert "connection_limit=5" in url
    assert "pool_timeout=20" in url


def test_prisma_database_url_respects_existing_and_env_override(monkeypatch):
    monkeypatch.setenv("PRISMA_CONNECTION_LIMIT", "3")
    url = prisma_database_url("postgresql://user:pw@host:5432/postgres")
    assert "connection_limit=3" in url

    explicit = prisma_database_url("postgresql://user:pw@host:5432/postgres?connection_limit=8")
    assert "connection_limit=8" in explicit


def test_asyncpg_database_url_strips_prisma_only_params():
    cleaned = asyncpg_database_url(
        "postgresql://user:pw@host:6543/postgres?sslmode=require&pgbouncer=true&connection_limit=5&pool_timeout=20"
    )
    assert cleaned == "postgresql://user:pw@host:6543/postgres?sslmode=require"


class _FakeAsyncpgConn:
    def __init__(self):
        self.closed = False
        self.listeners = {}
        self.termination_callbacks = []

    def is_closed(self):
        return self.closed

    def add_termination_listener(self, cb):
        self.termination_callbacks.append(cb)

    async def add_listener(self, channel, cb):
        self.listeners[channel] = cb

    async def remove_listener(self, channel, cb):
        self.listeners.pop(channel, None)

    async def close(self):
        self.closed = True
        for cb in list(self.termination_callbacks):
            cb(self)


class _FakeWebSocket:
    def __init__(self):
        self.accepted = False
        self.sent = []
        self._incoming = asyncio.Queue()

    async def accept(self):
        self.accepted = True

    async def receive(self):
        return await self._incoming.get()

    async def send_text(self, text):
        self.sent.append(text)

    async def disconnect_client(self):
        await self._incoming.put({"type": "websocket.disconnect"})


def test_ws_shares_single_postgres_connection_across_clients(monkeypatch, db):
    async def _run():
        connect_calls = []
        created_conns = []

        async def fake_connect(url, **_kwargs):
            connect_calls.append(url)
            conn = _FakeAsyncpgConn()
            created_conns.append(conn)
            return conn

        async def fake_validate(token):
            return type("User", (), {"workspaceId": f"ws_{token}"})()

        monkeypatch.setenv(
            "DATABASE_URL",
            "postgresql://user:pw@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?connection_limit=5",
        )
        monkeypatch.setattr(ws_module.asyncpg, "connect", fake_connect)
        monkeypatch.setattr(ws_module, "validate_token", fake_validate)

        await db.notification.create(
            data={
                "workspaceId": "ws_alpha",
                "title": "New match",
                "body": "Uganda ICT Tender",
                "createdAt": datetime.now(timezone.utc),
            }
        )

        sock1 = _FakeWebSocket()
        sock2 = _FakeWebSocket()
        sock3 = _FakeWebSocket()

        t1 = asyncio.create_task(ws_module.ws_notifications(sock1, token="alpha"))
        t2 = asyncio.create_task(ws_module.ws_notifications(sock2, token="alpha"))
        t3 = asyncio.create_task(ws_module.ws_notifications(sock3, token="beta"))

        await asyncio.sleep(0.05)

        # Three open WebSockets across two workspaces must share ONE Postgres connection.
        assert len(connect_calls) == 1
        assert "connection_limit" not in connect_calls[0]
        assert len(created_conns) == 1
        assert not created_conns[0].closed

        # Simulate a Postgres NOTIFY for ws_alpha.
        cb = created_conns[0].listeners["notification_channel"]
        cb(created_conns[0], 1, "notification_channel", "ws_alpha")
        await asyncio.sleep(0.05)

        assert len(sock1.sent) == 1
        assert len(sock2.sent) == 1
        assert len(sock3.sent) == 0

        # Disconnect two sockets; shared connection stays open while one remains.
        await sock1.disconnect_client()
        await sock2.disconnect_client()
        await asyncio.gather(t1, t2)
        assert not created_conns[0].closed

        # Disconnect final socket; shared connection closes automatically.
        await sock3.disconnect_client()
        await t3
        assert created_conns[0].closed
        assert not ws_module.connections

    asyncio.run(_run())

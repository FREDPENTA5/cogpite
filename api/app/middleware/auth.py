"""Request authentication.

A session is a random token held by the browser. Only its SHA-256 hash is stored in the
Session table, so a leaked database cannot be replayed as logins. The token is accepted
from an `Authorization: Bearer` header (what the web app sends) or a `session_token` cookie.
"""
from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Cookie, Depends, Header, HTTPException

from api.app.security import bearer_token, hash_token

ADMIN_ROLES = ("OWNER", "ADMIN")
_LAST_SEEN_INTERVAL = timedelta(minutes=10)


def unauthorized(message: str = "Not authenticated") -> HTTPException:
    return HTTPException(status_code=401, detail=message, headers={"WWW-Authenticate": "Bearer"})


def _aware(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


async def user_from_token(raw_token: Optional[str]):
    """Return the user for a raw session token, or None if it is missing, unknown or expired."""
    if not raw_token:
        return None
    from api.db.client import db

    session = await db.session.find_unique(where={"token": hash_token(raw_token)}, include={"user": True})
    if not session or not session.user:
        return None
    now = datetime.now(timezone.utc)
    if _aware(session.expiresAt) <= now:
        await db.session.delete_many(where={"id": session.id})
        return None
    user = session.user
    last_seen = _aware(getattr(user, "lastSeenAt", None))
    if last_seen is None or now - last_seen > _LAST_SEEN_INTERVAL:
        try:
            await db.user.update(where={"id": user.id}, data={"lastSeenAt": now})
        except Exception:
            pass
    return user


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    session_token: Optional[str] = Cookie(default=None),
):
    user = await user_from_token(bearer_token(authorization) or session_token)
    if not user:
        raise unauthorized()
    return user


async def get_workspace_id(user=Depends(get_current_user)) -> str:
    """Every workspace scoped route takes its workspace from the signed in user, never from the request."""
    return user.workspaceId


async def require_admin(user=Depends(get_current_user)):
    if role_name(user.role) not in ADMIN_ROLES:
        raise HTTPException(status_code=403, detail="You need to be a workspace admin to do that.")
    return user


async def require_platform_admin(user=Depends(get_current_user)):
    """Cogpite operators only. Every signup owns a workspace, so a workspace role is not enough."""
    allowed = {e.strip().lower() for e in os.environ.get("PLATFORM_ADMIN_EMAILS", "").split(",") if e.strip()}
    if user.email.lower() not in allowed:
        raise HTTPException(status_code=403, detail="Only Cogpite staff can do that.")
    return user


def role_name(role) -> str:
    """Prisma returns enum members; fakes and old rows may hold plain strings."""
    value = getattr(role, "value", None)
    return value if isinstance(value, str) else str(role)

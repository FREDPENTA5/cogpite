"""Helpers for safely configuring PostgreSQL URLs for Prisma vs asyncpg."""

from __future__ import annotations

import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

PRISMA_ONLY_PARAMS = frozenset(
    {
        "connection_limit",
        "pool_timeout",
        "pgbouncer",
        "schema",
        "connect_timeout",
        "socket_timeout",
    }
)


def prisma_database_url(
    raw_url: str | None = None,
    default_connection_limit: int | None = None,
    default_pool_timeout: int = 20,
) -> str | None:
    """Return DATABASE_URL with a bounded Prisma connection_limit.

    Supabase Supavisor session mode (port 5432) caps total clients at 15 on
    free/nano tiers. Prisma's default pool (num_cpus * 2 + 1) easily exhausts
    those slots on shared hosts unless connection_limit is explicitly capped.
    """
    url = (raw_url if raw_url is not None else os.environ.get("DATABASE_URL", "")).strip()
    if not url:
        return None

    if default_connection_limit is None:
        raw_limit = os.environ.get("PRISMA_CONNECTION_LIMIT", "5").strip()
        try:
            default_connection_limit = max(1, int(raw_limit))
        except ValueError:
            default_connection_limit = 5

    parts = urlsplit(url)
    params = dict(parse_qsl(parts.query, keep_blank_values=True))
    if "connection_limit" not in params:
        params["connection_limit"] = str(default_connection_limit)
    if "pool_timeout" not in params:
        params["pool_timeout"] = str(default_pool_timeout)

    return urlunsplit(
        (parts.scheme, parts.netloc, parts.path, urlencode(params), parts.fragment)
    )


def asyncpg_database_url(raw_url: str | None = None) -> str:
    """Return DATABASE_URL stripped of Prisma-only query params that asyncpg rejects."""
    url = (raw_url if raw_url is not None else os.environ.get("DATABASE_URL", "")).strip()
    if not url:
        return ""

    parts = urlsplit(url)
    filtered = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if k not in PRISMA_ONLY_PARAMS
    ]
    return urlunsplit(
        (parts.scheme, parts.netloc, parts.path, urlencode(filtered), parts.fragment)
    )

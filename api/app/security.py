"""Security primitives for authentication.

Everything here is pure (no database, no HTTP) so it can be unit tested on its own.
Only the standard library is used: scrypt for password hashing, SHA-256 for session
token storage and HMAC-SHA256 for signed, expiring tokens.
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import unicodedata
from collections import deque
from typing import Optional

# Password hashing (scrypt)
# Parameters follow the OWASP minimum profile N=2^15, r=8, p=3 (about 32 MB and 150 ms).
# They are stored inside every hash, so they can be raised later without a migration.
SCRYPT_N = 2**15
SCRYPT_R = 8
SCRYPT_P = 3
SCRYPT_DKLEN = 32
_SCRYPT_MAXMEM = 128 * 1024 * 1024

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128

# At most two hashes run at once so a burst of logins cannot exhaust memory.
_hash_slots = asyncio.Semaphore(2)


def _b64e(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64d(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _normalize_password(password: str) -> bytes:
    return unicodedata.normalize("NFKC", password).encode("utf-8")


def hash_password(password: str, *, n: int = SCRYPT_N, r: int = SCRYPT_R, p: int = SCRYPT_P) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        _normalize_password(password), salt=salt, n=n, r=r, p=p, dklen=SCRYPT_DKLEN, maxmem=_SCRYPT_MAXMEM
    )
    return f"scrypt${n}${r}${p}${_b64e(salt)}${_b64e(digest)}"


def verify_password(password: str, stored: Optional[str]) -> bool:
    """Constant time check. Returns False for any malformed or missing hash."""
    if not stored:
        return False
    try:
        scheme, n, r, p, salt, expected = stored.split("$")
        if scheme != "scrypt":
            return False
        n_i, r_i, p_i = int(n), int(r), int(p)
        # Refuse absurd parameters from a tampered row rather than burning memory.
        if n_i > 2**20 or r_i > 32 or p_i > 16:
            return False
        expected_bytes = _b64d(expected)
        digest = hashlib.scrypt(
            _normalize_password(password),
            salt=_b64d(salt),
            n=n_i,
            r=r_i,
            p=p_i,
            dklen=len(expected_bytes),
            maxmem=_SCRYPT_MAXMEM,
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest, expected_bytes)


async def hash_password_async(password: str) -> str:
    async with _hash_slots:
        return await asyncio.to_thread(hash_password, password)


async def verify_password_async(password: str, stored: Optional[str]) -> bool:
    async with _hash_slots:
        return await asyncio.to_thread(verify_password, password, stored)


_DUMMY_HASH: Optional[str] = None


async def burn_password_check(password: str) -> None:
    """Spend the same time as a real check so unknown emails are not detectable by timing."""
    global _DUMMY_HASH
    if _DUMMY_HASH is None:
        _DUMMY_HASH = await asyncio.to_thread(hash_password, "cogpite-timing-equaliser")
    await verify_password_async(password, _DUMMY_HASH)


# Input validation
_EMAIL_RE = re.compile(r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$")

_COMMON_PASSWORDS = {
    "password", "password1", "password12", "password123", "12345678", "123456789", "1234567890",
    "qwertyui", "qwerty123", "qwertyuiop", "iloveyou", "11111111", "00000000", "abc12345",
    "letmein1", "welcome1", "welcome123", "admin123", "passw0rd", "p@ssw0rd", "cogpite123",
}


def normalize_email(email: str) -> str:
    return (email or "").strip().lower()


def is_valid_email(email: str) -> bool:
    return len(email) <= 254 and bool(_EMAIL_RE.match(email))


def password_problem(password: str, email: str = "") -> Optional[str]:
    """Return a human readable reason the password is rejected, or None if it is fine."""
    if len(password) < MIN_PASSWORD_LENGTH:
        return f"Use at least {MIN_PASSWORD_LENGTH} characters."
    if len(password) > MAX_PASSWORD_LENGTH:
        return f"Use at most {MAX_PASSWORD_LENGTH} characters."
    lowered = password.lower()
    if lowered in _COMMON_PASSWORDS:
        return "That password is too common. Choose something less guessable."
    local = email.split("@")[0].lower() if email else ""
    if local and len(local) >= 4 and lowered == local:
        return "Your password should not be the same as your email."
    if len(set(password)) < 4:
        return "Use a more varied password."
    return None


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text[:40].strip("-") or "workspace"


def unique_slug(base: str) -> str:
    return f"{slugify(base)}-{secrets.token_hex(3)}"


# Session tokens
SESSION_TTL_SECONDS = 30 * 24 * 60 * 60


def new_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(raw: str) -> str:
    """Only this hash is stored, so a leaked database cannot be replayed as sessions."""
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.split(None, 1)
    if len(parts) == 2 and parts[0].lower() == "bearer" and parts[1].strip():
        return parts[1].strip()
    return None


# Signed tokens (password reset, invite, OAuth state)
def auth_secret() -> Optional[bytes]:
    secret = os.environ.get("AUTH_SECRET", "").strip()
    if len(secret) < 16:
        return None
    return secret.encode("utf-8")


def sign_token(purpose: str, data: dict, ttl_seconds: int, secret: bytes) -> str:
    payload = {"p": purpose, "e": int(time.time()) + ttl_seconds, **data}
    body = _b64e(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    sig = _b64e(hmac.new(secret, f"{purpose}.{body}".encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{sig}"


def verify_token(token: str, purpose: str, secret: bytes) -> Optional[dict]:
    try:
        body, sig = token.split(".")
        expected = _b64e(hmac.new(secret, f"{purpose}.{body}".encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(_b64d(body))
    except (ValueError, TypeError, UnicodeError):
        return None
    if payload.get("p") != purpose or int(payload.get("e", 0)) < time.time():
        return None
    return payload


def password_fingerprint(password_hash: Optional[str]) -> str:
    """Ties a reset token to the password it was issued for, so it works only once."""
    return hashlib.sha256((password_hash or "").encode("utf-8")).hexdigest()[:20]


def safe_next_path(value: Optional[str], default: str = "/dashboard") -> str:
    """Only allow same-site relative paths, to prevent open redirects."""
    if not value or not value.startswith("/") or value.startswith("//") or "\\" in value:
        return default
    return value


# Rate limiting (in memory, per process)
class RateLimiter:
    """Sliding window limiter. State is per process, which is fine for a single API
    instance and still slows down guessing on several; swap for Redis to share it."""

    def __init__(self, clock=time.monotonic):
        self._hits: dict[str, deque] = {}
        self._clock = clock

    def _prune(self, key: str, window: float) -> deque:
        now = self._clock()
        q = self._hits.setdefault(key, deque())
        while q and now - q[0] > window:
            q.popleft()
        if not q:
            self._hits.pop(key, None)
            q = self._hits.setdefault(key, deque())
        return q

    def blocked_for(self, key: str, limit: int, window: float) -> int:
        """Seconds until the key may try again, or 0 if it is under the limit."""
        q = self._prune(key, window)
        if len(q) < limit:
            return 0
        return max(1, int(window - (self._clock() - q[0])) + 1)

    def hit(self, key: str, window: float) -> None:
        self._prune(key, window).append(self._clock())

    def reset(self, key: str) -> None:
        self._hits.pop(key, None)

    def clear(self) -> None:
        self._hits.clear()


limiter = RateLimiter()

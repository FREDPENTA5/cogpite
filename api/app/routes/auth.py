"""Authentication endpoints: sign up, sign in, sign out, profile, password, reset and Google."""
from __future__ import annotations

import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import quote, urlencode

import httpx
from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel

from api.app import mailer
from api.app.middleware.auth import get_current_user, role_name
from api.app.security import (
    SESSION_TTL_SECONDS,
    auth_secret,
    bearer_token,
    burn_password_check,
    hash_password_async,
    hash_token,
    is_valid_email,
    limiter,
    new_session_token,
    normalize_email,
    password_fingerprint,
    password_problem,
    safe_next_path,
    sign_token,
    unique_slug,
    verify_password_async,
    verify_token,
)
from api.db.client import db

router = APIRouter(prefix="/auth", tags=["auth"])

RESET_TTL_SECONDS = 60 * 60
INVITE_TTL_SECONDS = 7 * 24 * 60 * 60


# Request bodies. Fields default to empty so we can return one consistent error shape.
class SignupBody(BaseModel):
    name: str = ""
    email: str = ""
    password: str = ""
    workspaceName: Optional[str] = None


class LoginBody(BaseModel):
    email: str = ""
    password: str = ""


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    notificationPrefs: Optional[dict] = None


class PasswordUpdate(BaseModel):
    current_password: str = ""
    new_password: str = ""


class ForgotBody(BaseModel):
    email: str = ""


class ResetBody(BaseModel):
    token: str = ""
    password: str = ""


# Helpers
def field_error(field: str, message: str, status: int = 422) -> HTTPException:
    return HTTPException(status_code=status, detail={"field": field, "message": message})


def too_many(wait: int) -> HTTPException:
    minutes = max(1, round(wait / 60))
    unit = "minute" if minutes == 1 else "minutes"
    return HTTPException(
        status_code=429,
        detail=f"Too many attempts. Try again in {minutes} {unit}.",
        headers={"Retry-After": str(wait)},
    )


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip() or "unknown"
    return request.client.host if request.client else "unknown"


def public_user(user) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": role_name(user.role),
        "workspaceId": user.workspaceId,
        "notificationPrefs": getattr(user, "notificationPrefs", None),
        "createdAt": getattr(user, "createdAt", None),
        "lastSeenAt": getattr(user, "lastSeenAt", None),
        "hasPassword": bool(getattr(user, "passwordHash", None)),
    }


def public_workspace(ws) -> Optional[dict]:
    if not ws:
        return None
    return {"id": ws.id, "name": ws.name, "slug": ws.slug, "plan": role_name(ws.plan) if getattr(ws, "plan", None) else None}


async def start_session(user) -> dict:
    raw = new_session_token()
    expires = datetime.now(timezone.utc) + timedelta(seconds=SESSION_TTL_SECONDS)
    await db.session.create(data={"userId": user.id, "token": hash_token(raw), "expiresAt": expires})
    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    return {
        "token": raw,
        "expiresAt": expires.isoformat(),
        "user": public_user(user),
        "workspace": public_workspace(workspace),
    }


async def create_workspace_owner(*, email: str, name: str, workspace_name: str, password_hash: Optional[str]):
    """Create a workspace and its first user (the owner). Cleans up if the user cannot be created."""
    workspace = await db.workspace.create(data={"name": workspace_name, "slug": unique_slug(workspace_name)})
    try:
        user = await db.user.create(
            data={
                "email": email,
                "name": name,
                "passwordHash": password_hash,
                "role": "OWNER",
                "workspaceId": workspace.id,
            }
        )
    except Exception:
        await db.workspace.delete(where={"id": workspace.id})
        raise
    return user


def reset_enabled() -> bool:
    return bool(auth_secret()) and mailer.email_enabled()


def google_enabled() -> bool:
    return bool(auth_secret() and os.environ.get("GOOGLE_CLIENT_ID") and os.environ.get("GOOGLE_CLIENT_SECRET"))


def make_password_token(user, purpose: str, ttl: int) -> Optional[str]:
    secret = auth_secret()
    if not secret:
        return None
    return sign_token(
        purpose, {"u": user.id, "f": password_fingerprint(getattr(user, "passwordHash", None))}, ttl, secret
    )


def password_link(token: str) -> str:
    return f"{mailer.frontend_url()}/reset-password?token={quote(token, safe='')}"


# Public configuration
@router.get("/config")
async def auth_config():
    return {"googleEnabled": google_enabled(), "resetEnabled": reset_enabled()}


# Sign up and sign in
@router.post("/signup", status_code=201)
async def signup(body: SignupBody, request: Request):
    ip_key = f"signup:{client_ip(request)}"
    wait = limiter.blocked_for(ip_key, 10, 3600)
    if wait:
        raise too_many(wait)

    name = body.name.strip()
    email = normalize_email(body.email)
    if not name:
        raise field_error("name", "Enter your name.")
    if len(name) > 100:
        raise field_error("name", "Keep your name under 100 characters.")
    if not is_valid_email(email):
        raise field_error("email", "Enter a valid email address.")
    problem = password_problem(body.password, email)
    if problem:
        raise field_error("password", problem)
    workspace_name = (body.workspaceName or "").strip() or f"{name.split()[0]}'s workspace"
    if len(workspace_name) > 80:
        raise field_error("workspaceName", "Keep the workspace name under 80 characters.")

    limiter.hit(ip_key, 3600)

    duplicate = field_error("email", "An account with this email already exists. Sign in instead.", 409)
    if await db.user.find_unique(where={"email": email}):
        raise duplicate

    password_hash = await hash_password_async(body.password)
    try:
        user = await create_workspace_owner(
            email=email, name=name, workspace_name=workspace_name, password_hash=password_hash
        )
    except Exception:
        # Most likely a second sign up with the same email won the race.
        if await db.user.find_unique(where={"email": email}):
            raise duplicate
        raise
    return await start_session(user)


@router.post("/login")
async def login(body: LoginBody):
    email = normalize_email(body.email)
    key = f"login:{email}"
    wait = limiter.blocked_for(key, 10, 900)
    if wait:
        raise too_many(wait)

    user = None
    if is_valid_email(email) and len(body.password) <= 1024:
        user = await db.user.find_unique(where={"email": email})
    verified = False
    if user and user.passwordHash:
        verified = await verify_password_async(body.password, user.passwordHash)
    else:
        await burn_password_check(body.password[:1024])
    if not verified:
        limiter.hit(key, 900)
        raise HTTPException(status_code=401, detail="Incorrect email or password.")

    limiter.reset(key)
    return await start_session(user)


@router.post("/logout")
async def logout(
    authorization: Optional[str] = Header(default=None),
    session_token: Optional[str] = Cookie(default=None),
):
    raw = bearer_token(authorization) or session_token
    if raw:
        await db.session.delete_many(where={"token": hash_token(raw)})
    return {"status": "ok"}


# Profile
@router.get("/me")
async def get_profile(user=Depends(get_current_user)):
    data = public_user(user)
    data["workspace"] = public_workspace(await db.workspace.find_unique(where={"id": user.workspaceId}))
    return data


@router.patch("/me")
async def update_profile(data: ProfileUpdate, user=Depends(get_current_user)):
    update: dict = {}
    if data.name is not None:
        name = data.name.strip()
        if not name or len(name) > 100:
            raise field_error("name", "Enter a name up to 100 characters.")
        update["name"] = name
    if data.notificationPrefs is not None:
        if len(str(data.notificationPrefs)) > 4000:
            raise field_error("notificationPrefs", "Preferences are too large.")
        update["notificationPrefs"] = data.notificationPrefs
    if update:
        user = await db.user.update(where={"id": user.id}, data=update)
    return await get_profile(user)


@router.patch("/password")
async def change_password(
    data: PasswordUpdate,
    user=Depends(get_current_user),
    authorization: Optional[str] = Header(default=None),
    session_token: Optional[str] = Cookie(default=None),
):
    key = f"password:{user.id}"
    wait = limiter.blocked_for(key, 10, 900)
    if wait:
        raise too_many(wait)

    # Accounts created with Google or an invite have no password yet, so there is nothing to verify.
    if user.passwordHash:
        if not await verify_password_async(data.current_password, user.passwordHash):
            limiter.hit(key, 900)
            raise field_error("current_password", "Your current password is incorrect.", 403)
    problem = password_problem(data.new_password, user.email)
    if problem:
        raise field_error("new_password", problem)

    new_hash = await hash_password_async(data.new_password)
    await db.user.update(where={"id": user.id}, data={"passwordHash": new_hash})

    # Sign out every other device; the one making the change stays signed in.
    current = hash_token(bearer_token(authorization) or session_token or "")
    for session in await db.session.find_many(where={"userId": user.id}):
        if session.token != current:
            await db.session.delete_many(where={"id": session.id})
    limiter.reset(key)
    return {"status": "ok"}


# Forgot and reset password
@router.post("/forgot")
async def forgot_password(body: ForgotBody, request: Request):
    if not reset_enabled():
        raise HTTPException(status_code=503, detail="Password reset by email is not set up yet. Contact support.")
    email = normalize_email(body.email)
    for key, limit in ((f"forgot:ip:{client_ip(request)}", 20), (f"forgot:email:{email}", 5)):
        wait = limiter.blocked_for(key, limit, 3600)
        if wait:
            raise too_many(wait)
        limiter.hit(key, 3600)

    if is_valid_email(email):
        user = await db.user.find_unique(where={"email": email})
        if user:
            token = make_password_token(user, "reset", RESET_TTL_SECONDS)
            await mailer.send_reset_email(user.email, password_link(token))
    # Same answer whether or not the account exists.
    return {"status": "ok"}


@router.post("/reset")
async def reset_password(body: ResetBody, request: Request):
    secret = auth_secret()
    if not secret:
        raise HTTPException(status_code=503, detail="Password reset is not set up yet.")
    ip_key = f"reset:{client_ip(request)}"
    wait = limiter.blocked_for(ip_key, 20, 900)
    if wait:
        raise too_many(wait)

    invalid = field_error("token", "This link has expired or was already used. Request a new one.", 400)
    payload = verify_token(body.token, "reset", secret) or verify_token(body.token, "invite", secret)
    if not payload:
        limiter.hit(ip_key, 900)
        raise invalid
    user = await db.user.find_unique(where={"id": payload.get("u", "")})
    if not user or payload.get("f") != password_fingerprint(user.passwordHash):
        limiter.hit(ip_key, 900)
        raise invalid
    problem = password_problem(body.password, user.email)
    if problem:
        raise field_error("password", problem)

    new_hash = await hash_password_async(body.password)
    user = await db.user.update(where={"id": user.id}, data={"passwordHash": new_hash})
    await db.session.delete_many(where={"userId": user.id})
    return await start_session(user)


# Google sign in (only active when GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and AUTH_SECRET are set)
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
OAUTH_COOKIE = "cogpite_oauth"


def _redirect_uri(request: Request) -> str:
    configured = os.environ.get("API_PUBLIC_URL", "").rstrip("/")
    if configured:
        base = configured
    else:
        base = str(request.base_url).rstrip("/")
        if base.startswith("http://") and "localhost" not in base and "127.0.0.1" not in base:
            base = "https://" + base[len("http://"):]
    return f"{base}/auth/google/callback"


def _login_redirect(error: str, email: Optional[str] = None) -> RedirectResponse:
    params = {"error": error}
    if email:
        params["email"] = email
    response = RedirectResponse(f"{mailer.frontend_url()}/login?{urlencode(params)}", status_code=302)
    response.delete_cookie(OAUTH_COOKIE, path="/auth/google")
    return response


async def google_exchange(code: str, redirect_uri: str) -> Optional[dict]:
    """Trade the authorization code for the verified Google profile. Isolated so tests can replace it."""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            token = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": os.environ["GOOGLE_CLIENT_ID"],
                    "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token.status_code != 200:
                return None
            info = await client.get(
                GOOGLE_USERINFO_URL, headers={"Authorization": f"Bearer {token.json().get('access_token', '')}"}
            )
            if info.status_code != 200:
                return None
            return info.json()
    except (httpx.HTTPError, ValueError):
        return None


@router.get("/google")
async def google_start(request: Request, next: Optional[str] = None, intent: Optional[str] = None):
    secret = auth_secret()
    if not google_enabled() or not secret:
        return _login_redirect("google_unavailable")
    normalized_intent = "signup" if (intent or "").strip().lower() == "signup" else "login"
    nonce = secrets.token_urlsafe(16)
    state = sign_token(
        "oauth",
        {"n": nonce, "next": safe_next_path(next), "intent": normalized_intent},
        600,
        secret,
    )
    params = urlencode(
        {
            "client_id": os.environ["GOOGLE_CLIENT_ID"],
            "redirect_uri": _redirect_uri(request),
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "prompt": "select_account",
        }
    )
    response = RedirectResponse(f"{GOOGLE_AUTH_URL}?{params}", status_code=302)
    response.set_cookie(
        OAUTH_COOKIE, nonce, max_age=600, httponly=True, secure=_redirect_uri(request).startswith("https"),
        samesite="lax", path="/auth/google",
    )
    return response


@router.get("/google/callback")
async def google_callback(
    request: Request,
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    cogpite_oauth: Optional[str] = Cookie(default=None),
):
    secret = auth_secret()
    if not google_enabled() or not secret:
        return _login_redirect("google_unavailable")
    if error or not code or not state:
        return _login_redirect("google_cancelled")
    payload = verify_token(state, "oauth", secret)
    if not payload or not cogpite_oauth or payload.get("n") != cogpite_oauth:
        return _login_redirect("google_failed")

    profile = await google_exchange(code, _redirect_uri(request))
    email = normalize_email((profile or {}).get("email", ""))
    if not profile or not profile.get("email_verified") or not is_valid_email(email):
        return _login_redirect("google_failed")

    intent = payload.get("intent") or "login"
    user = await db.user.find_unique(where={"email": email})
    is_new = user is None

    if intent == "login" and not user:
        return _login_redirect("google_no_account", email=email)
    if intent == "signup" and user:
        return _login_redirect("google_account_exists", email=email)

    if not user:
        name = (profile.get("name") or email.split("@")[0]).strip()[:100]
        try:
            user = await create_workspace_owner(
                email=email, name=name, workspace_name=f"{name.split()[0]}'s workspace", password_hash=None
            )
        except Exception:
            user = await db.user.find_unique(where={"email": email})
            if not user:
                return _login_redirect("google_failed")
            is_new = False  # lost a race with another request that created the account

    session = await start_session(user)
    query = {"next": safe_next_path(payload.get("next"))}
    if is_new:
        query["new"] = "1"  # lets the web app count a sign up; a returning login does not carry it
    destination = (
        f"{mailer.frontend_url()}/oauth/callback?{urlencode(query)}"
        f"#token={quote(session['token'], safe='')}"
    )
    response = RedirectResponse(destination, status_code=302)
    response.delete_cookie(OAUTH_COOKIE, path="/auth/google")
    return response

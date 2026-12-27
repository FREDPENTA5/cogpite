from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from api.app import mailer
from api.app.routes.auth import client_ip
from api.app.security import is_valid_email, limiter, normalize_email
from api.db.client import db

router = APIRouter(prefix="/digest", tags=["digest"])

MARKETS = ("Uganda", "Kenya", "Rwanda", "Tanzania", "All East Africa")


class SubscribeBody(BaseModel):
    email: str
    market: str = "Uganda"


@router.post("/subscribe")
async def subscribe(body: SubscribeBody, request: Request):
    """Public. Answers the same way for new and existing addresses, so it cannot be used to probe the list."""
    key = f"digest:{client_ip(request)}"
    if limiter.blocked_for(key, 10, 3600):
        raise HTTPException(status_code=429, detail="Too many attempts. Try again later.")
    email = normalize_email(body.email)
    if not is_valid_email(email):
        raise HTTPException(status_code=422, detail={"field": "email", "message": "Enter a valid email address."})
    if body.market not in MARKETS:
        raise HTTPException(status_code=422, detail={"field": "market", "message": "Unknown market."})
    limiter.hit(key, 3600)

    person = await db.digestsubscriber.find_unique(where={"email": email})
    if person:
        person = await db.digestsubscriber.update(where={"email": email}, data={"market": body.market})
    else:
        person = await db.digestsubscriber.create(data={"email": email, "market": body.market})

    # Only the inbox owner can confirm, or undo an unsubscribe.
    mail_key = f"digest-mail:{email}"
    needs_confirmation = not person.confirmedAt or person.unsubscribedAt
    if needs_confirmation and not limiter.blocked_for(mail_key, 2, 3600):
        limiter.hit(mail_key, 3600)
        link = f"{mailer.frontend_url()}/confirm-digest?token={person.unsubscribeToken}"
        await mailer.send_digest_confirmation(email, link)
    return {"subscribed": True, "emailEnabled": mailer.email_enabled()}


class TokenBody(BaseModel):
    token: str


@router.post("/confirm")
async def confirm(body: TokenBody):
    token = body.token.strip()
    matched = token and await db.digestsubscriber.update_many(
        where={"unsubscribeToken": token},
        data={"confirmedAt": datetime.now(timezone.utc), "unsubscribedAt": None},
    )
    if not matched:
        raise HTTPException(status_code=404, detail="That link is not valid.")
    return {"confirmed": True}


class UnsubscribeBody(BaseModel):
    token: str


@router.post("/unsubscribe")
async def unsubscribe(body: UnsubscribeBody):
    """Public, keyed by the secret token in the email. POST only, so link scanners cannot unsubscribe anyone."""
    token = body.token.strip()
    if token:
        await db.digestsubscriber.update_many(
            where={"unsubscribeToken": token}, data={"unsubscribedAt": datetime.now(timezone.utc)}
        )
    return {"unsubscribed": True}

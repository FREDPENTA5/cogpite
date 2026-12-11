import os

import stripe
from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from api.app.billing import stripe_setup
from api.app.middleware.auth import require_admin
from api.db.client import db

router = APIRouter(prefix="/billing", tags=["billing"])

NOT_CONFIGURED = "Billing is not set up on this server yet."


def settings_url(**query: str) -> str:
    base = os.environ.get("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    params = "&".join(f"{k}={v}" for k, v in {"tab": "billing", **query}.items())
    return f"{base}/dashboard/settings?{params}"


class CheckoutRequest(BaseModel):
    plan: str


async def _stripe_call(fn, *args, **kwargs):
    try:
        return await run_in_threadpool(fn, *args, **kwargs)
    except stripe.StripeError:
        raise HTTPException(status_code=502, detail="Stripe could not complete that request. Try again in a moment.")


@router.post("/checkout")
async def checkout(body: CheckoutRequest, user=Depends(require_admin)):
    plan = body.plan.strip().upper()
    if plan not in stripe_setup.PLANS:
        raise HTTPException(status_code=422, detail={"field": "plan", "message": "Unknown plan."})
    if not stripe_setup.billing_configured(plan):
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED)

    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    session = await _stripe_call(
        stripe_setup.create_checkout_session,
        workspace_id=user.workspaceId,
        plan=plan,
        success_url=settings_url(success="true"),
        cancel_url=settings_url(canceled="true"),
        customer_id=getattr(workspace, "stripeCustomerId", None),
        customer_email=user.email,
    )
    return {"url": session.url}


@router.post("/portal")
async def portal(user=Depends(require_admin)):
    if not stripe_setup.billing_configured():
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED)

    # The signed in user row does not carry its workspace, so look the customer up directly.
    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    customer_id = getattr(workspace, "stripeCustomerId", None)
    if not customer_id:
        raise HTTPException(status_code=400, detail="This workspace has no subscription to manage yet.")

    session = await _stripe_call(
        stripe_setup.create_portal_session,
        stripe_customer_id=customer_id,
        return_url=settings_url(),
    )
    return {"url": session.url}

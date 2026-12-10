import os
import stripe
from fastapi import APIRouter, HTTPException, Request
from api.app.billing.stripe_setup import PLANS
from api.db.client import db

router = APIRouter(prefix="/webhooks", tags=["webhooks"])
stripe.api_key = os.environ.get("STRIPE_SECRET_KEY", "")


def _field(obj, key):
    """Stripe objects support obj[key] but not .get, and metadata may be missing."""
    try:
        return obj[key]
    except (KeyError, TypeError):
        return None


@router.post("/stripe")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature")
    secret = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
    if not secret:
        raise HTTPException(status_code=503, detail="Webhook secret is not configured")
    if not sig:
        raise HTTPException(status_code=400, detail="Missing signature")

    try:
        event = stripe.Webhook.construct_event(payload, sig, secret)
    except (ValueError, stripe.SignatureVerificationError):
        raise HTTPException(status_code=400, detail="Invalid signature")

    match event["type"]:
        case "checkout.session.completed":
            session = event["data"]["object"]
            meta = _field(session, "metadata")
            workspace_id, plan = _field(meta, "workspace_id"), _field(meta, "plan")
            if not workspace_id or plan not in PLANS:
                return {"received": True}  # not one of our checkouts
            await db.workspace.update(
                where={"id": workspace_id},
                data={
                    "plan": plan,
                    "stripeCustomerId": session["customer"],
                    "stripeSubscriptionId": session["subscription"],
                },
            )

        case "customer.subscription.deleted" | "invoice.payment_failed":
            sub = event["data"]["object"]
            await db.workspace.update_many(
                where={"stripeSubscriptionId": sub["id"]},
                data={"plan": "LOCAL_SCOUT"},
            )

    return {"received": True}
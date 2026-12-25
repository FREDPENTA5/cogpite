import json
import os

from bachs import BachsWebhookError, webhooks
from fastapi import APIRouter, HTTPException, Request

from api.app.billing import marzpay
from api.app.billing.bachs_setup import PLANS, plan_for_product_id
from api.db.client import db

router = APIRouter(prefix="/webhooks", tags=["webhooks"])

ACTIVE_SUBSCRIPTION_STATUSES = {"trialing", "active", "past_due"}
INACTIVE_SUBSCRIPTION_STATUSES = {"canceled", "unpaid"}


def _get(obj, key, default=None):
    if obj is None:
        return default
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


@router.post("/bachs")
async def bachs_webhook(request: Request):
    payload = await request.body()
    secret = os.environ.get("BACHS_WEBHOOK_SECRET", "").strip()
    if not secret:
        raise HTTPException(status_code=503, detail="Webhook secret is not configured")

    try:
        event = webhooks.construct_event(payload, request.headers, secret)
    except BachsWebhookError:
        raise HTTPException(status_code=400, detail="Invalid signature")

    event_type = _get(event, "type")
    data = _get(event, "data")

    if event_type in ("customer.subscription.created", "customer.subscription.updated"):
        meta = _get(data, "metadata") or {}
        workspace_id = _get(meta, "workspace_id")
        subscription_id = _get(data, "subscription_id") or _get(data, "id")
        customer = _get(data, "customer")
        customer_id = _get(customer, "customer_id") or _get(data, "customer_id")
        product_id = _get(data, "product_id")
        status = _get(data, "status")

        plan = plan_for_product_id(product_id) or _get(meta, "plan")

        if status in INACTIVE_SUBSCRIPTION_STATUSES:
            if subscription_id:
                await db.workspace.update_many(
                    where={"bachsSubscriptionId": subscription_id},
                    data={"plan": "LOCAL_SCOUT", "billingProvider": None},
                )
            elif workspace_id:
                await db.workspace.update(where={"id": workspace_id}, data={"plan": "LOCAL_SCOUT", "billingProvider": None})
            return {"received": True}

        if status in ACTIVE_SUBSCRIPTION_STATUSES and plan in PLANS:
            update_data = {"plan": plan, "billingProvider": "BACHS", "planExpiresAt": None}
            if customer_id:
                update_data["bachsCustomerId"] = customer_id
            if subscription_id:
                update_data["bachsSubscriptionId"] = subscription_id

            if workspace_id:
                await db.workspace.update(where={"id": workspace_id}, data=update_data)
            elif subscription_id:
                await db.workspace.update_many(
                    where={"bachsSubscriptionId": subscription_id},
                    data=update_data,
                )

    elif event_type == "customer.subscription.deleted":
        meta = _get(data, "metadata") or {}
        workspace_id = _get(meta, "workspace_id")
        subscription_id = _get(data, "subscription_id") or _get(data, "id")
        if subscription_id:
            await db.workspace.update_many(
                where={"bachsSubscriptionId": subscription_id},
                data={"plan": "LOCAL_SCOUT", "billingProvider": None},
            )
        elif workspace_id:
            await db.workspace.update(where={"id": workspace_id}, data={"plan": "LOCAL_SCOUT", "billingProvider": None})

    return {"received": True}


@router.post("/marzpay")
async def marzpay_webhook(request: Request):
    raw_body = await request.body()
    secret = marzpay.get_webhook_secret()
    if not secret:
        raise HTTPException(status_code=503, detail="MarzPay webhook secret is not configured")

    if not marzpay.verify_webhook_signature(raw_body, request.headers, secret):
        raise HTTPException(status_code=400, detail="Invalid signature")

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    event_type = str(payload.get("event_type") or "").strip().lower()
    tx = payload.get("transaction") if isinstance(payload.get("transaction"), dict) else {}
    col = payload.get("collection") if isinstance(payload.get("collection"), dict) else {}

    reference = tx.get("reference") or payload.get("reference")
    tx_uuid = tx.get("uuid") or payload.get("uuid")
    provider_ref = tx.get("provider_reference") or payload.get("provider_reference")
    provider = col.get("provider") or payload.get("provider")
    failure_reason = tx.get("failure_reason") or payload.get("failure_reason") or payload.get("reason")

    if event_type == "collection.completed":
        status = "COMPLETED"
    elif event_type in ("collection.failed", "collection.cancelled", "collection.canceled", "collection.expired"):
        status = "FAILED"
    else:
        status = marzpay.map_status(tx.get("status") or payload.get("status"))

    payment = None
    if reference:
        payment = await db.mobilemoneypayment.find_unique(where={"reference": reference})
    if not payment and tx_uuid:
        payment = await db.mobilemoneypayment.find_unique(where={"transactionUuid": tx_uuid})

    if not payment:
        return {"received": True}

    await marzpay.apply_mobile_money_status(
        db,
        payment,
        status=status,
        provider_reference=provider_ref,
        provider=provider,
        failure_reason=failure_reason,
    )
    return {"received": True}

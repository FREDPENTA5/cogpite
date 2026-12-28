import os
import uuid

from bachs import BachsError
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from api.app.billing import access, bachs_setup, marzpay
from api.app.middleware.auth import get_current_user, require_admin
from api.db.client import db

router = APIRouter(prefix="/billing", tags=["billing"])

NOT_CONFIGURED = "Billing is not set up on this server yet."
MARZPAY_NOT_CONFIGURED = "Mobile Money billing (MarzPay) is not set up on this server yet."


def settings_url(**query: str) -> str:
    base = os.environ.get("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    params = "&".join(f"{k}={v}" for k, v in {"tab": "billing", **query}.items())
    return f"{base}/dashboard/settings?{params}"


def marzpay_callback_url() -> str:
    base = os.environ.get("API_PUBLIC_URL", "").strip().rstrip("/")
    return f"{base}/webhooks/marzpay" if base else ""


class CheckoutRequest(BaseModel):
    plan: str


class MobileMoneyCheckoutRequest(BaseModel):
    plan: str
    phone_number: str


@router.get("/options")
async def billing_options(user=Depends(get_current_user)):
    return {
        "card": {
            "enabled": bachs_setup.billing_configured("ENTERPRISE_HUNTER"),
            "provider": "bachs",
            "currency": "USD",
            "plans": {
                plan: {"amountUsd": float(meta["amount"])}
                for plan, meta in bachs_setup.PLANS.items()
            },
        },
        "mobileMoney": {
            "enabled": marzpay.marzpay_configured(),
            "provider": "marzpay",
            "currency": "UGX",
            "periodDays": marzpay.SUBSCRIPTION_PERIOD_DAYS,
            "maxCollectionUgx": marzpay.get_max_collection_ugx(),
            "networks": ["MTN MoMo", "Airtel Money"],
            "plans": {
                plan: {"amountUgx": await access.mobile_money_amount(plan, user.workspaceId)}
                for plan in bachs_setup.PLANS
            },
        },
    }


@router.post("/checkout")
async def checkout(body: CheckoutRequest, user=Depends(require_admin)):
    plan = body.plan.strip().upper()
    if plan not in bachs_setup.PLANS:
        raise HTTPException(status_code=422, detail={"field": "plan", "message": "Unknown plan."})
    if not bachs_setup.billing_configured(plan):
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED)

    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    try:
        session = await bachs_setup.create_checkout_session(
            workspace_id=user.workspaceId,
            plan=plan,
            success_url=settings_url(success="true"),
            cancel_url=settings_url(canceled="true"),
            customer_id=getattr(workspace, "bachsCustomerId", None),
            customer_email=user.email,
            customer_name=getattr(user, "name", None),
        )
    except BachsError:
        raise HTTPException(status_code=502, detail="Bachs could not complete that request. Try again in a moment.")

    return {"url": session.checkout_url}


@router.post("/mobile-money/checkout")
async def mobile_money_checkout(body: MobileMoneyCheckoutRequest, user=Depends(require_admin)):
    plan = body.plan.strip().upper()
    if plan not in bachs_setup.PLANS:
        raise HTTPException(status_code=422, detail={"field": "plan", "message": "Unknown plan."})
    if not marzpay.marzpay_configured():
        raise HTTPException(status_code=503, detail=MARZPAY_NOT_CONFIGURED)

    try:
        phone = marzpay.normalize_uganda_phone(body.phone_number)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"field": "phone_number", "message": str(exc)})

    amount_ugx = await access.mobile_money_amount(plan, user.workspaceId)
    reference = str(uuid.uuid4())
    detected_provider = marzpay.detect_uganda_provider(phone)
    plan_label = "Enterprise Hunter" if plan == "ENTERPRISE_HUNTER" else "Local Scout"

    payment = await db.mobilemoneypayment.create(
        data={
            "workspaceId": user.workspaceId,
            "plan": plan,
            "amountUgx": amount_ugx,
            "currency": "UGX",
            "phoneNumber": phone,
            "provider": detected_provider,
            "reference": reference,
            "status": "PENDING",
        }
    )

    try:
        result = await marzpay.collect_money(
            amount_ugx=amount_ugx,
            phone_number=phone,
            reference=reference,
            description=f"Cogpite {plan_label} (30-day subscription)",
            callback_url=marzpay_callback_url(),
            metadata=[
                {"workspace_id": user.workspaceId},
                {"plan": plan},
            ],
        )
    except marzpay.MarzPayError as exc:
        await db.mobilemoneypayment.update(
            where={"id": payment.id},
            data={"status": "FAILED", "failureReason": exc.message},
        )
        raise HTTPException(status_code=502, detail=exc.message)

    tx_uuid = result.get("transaction_uuid")
    provider = result.get("provider") or detected_provider
    status = result.get("status") or "PENDING"

    update_fields = {"provider": provider, "status": status}
    if tx_uuid:
        update_fields["transactionUuid"] = tx_uuid
    if status == "FAILED":
        update_fields["failureReason"] = marzpay.describe_failure(result)
    payment = await db.mobilemoneypayment.update(where={"id": payment.id}, data=update_fields)

    if status == "COMPLETED":
        payment = await marzpay.apply_mobile_money_status(
            db,
            payment,
            status="COMPLETED",
            provider_reference=result.get("provider_reference"),
            provider=provider,
        )

    return {
        "reference": payment.reference,
        "transactionUuid": getattr(payment, "transactionUuid", None),
        "status": payment.status,
        "plan": payment.plan,
        "amountUgx": payment.amountUgx,
        "currency": payment.currency,
        "phoneNumber": payment.phoneNumber,
        "provider": getattr(payment, "provider", detected_provider),
    }


@router.get("/mobile-money/{reference}")
async def mobile_money_status(reference: str, user=Depends(require_admin)):
    payment = await db.mobilemoneypayment.find_unique(where={"reference": reference})
    if not payment or payment.workspaceId != user.workspaceId:
        raise HTTPException(status_code=404, detail="Payment not found.")

    needs_remote_check = (
        payment.status in ("PENDING", "PROCESSING")
        or (payment.status == "FAILED" and not getattr(payment, "failureReason", None))
    )
    if needs_remote_check and getattr(payment, "transactionUuid", None) and marzpay.marzpay_configured():
        try:
            remote = await marzpay.get_collection_status(payment.transactionUuid)
            payment = await marzpay.apply_mobile_money_status(
                db,
                payment,
                status=remote["status"],
                provider_reference=remote.get("provider_reference"),
                provider=remote.get("provider"),
                failure_reason=marzpay.describe_failure(remote) if remote["status"] == "FAILED" else None,
            )
        except marzpay.MarzPayError:
            pass

    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    return {
        "reference": payment.reference,
        "transactionUuid": getattr(payment, "transactionUuid", None),
        "status": payment.status,
        "plan": payment.plan,
        "amountUgx": payment.amountUgx,
        "currency": payment.currency,
        "phoneNumber": payment.phoneNumber,
        "provider": getattr(payment, "provider", None),
        "failureReason": getattr(payment, "failureReason", None),
        "workspacePlan": getattr(workspace, "plan", None),
        "planExpiresAt": getattr(workspace, "planExpiresAt", None),
    }


@router.post("/portal")
async def portal(user=Depends(require_admin)):
    if not bachs_setup.billing_configured():
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED)

    # The signed in user row does not carry its workspace, so look the customer up directly.
    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    customer_id = getattr(workspace, "bachsCustomerId", None)
    if not customer_id:
        if getattr(workspace, "billingProvider", None) == "MARZPAY":
            raise HTTPException(
                status_code=400,
                detail="Mobile Money subscriptions renew manually each month — use Mobile Money checkout to extend your plan.",
            )
        raise HTTPException(status_code=400, detail="This workspace has no subscription to manage yet.")

    try:
        session = await bachs_setup.create_portal_session(bachs_customer_id=customer_id)
    except BachsError:
        raise HTTPException(status_code=502, detail="Bachs could not complete that request. Try again in a moment.")

    return {"url": session.url}

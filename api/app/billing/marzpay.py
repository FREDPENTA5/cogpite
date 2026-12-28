import base64
import hashlib
import hmac
import ipaddress
import os
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Mapping
from urllib.parse import urlparse

import httpx

DEFAULT_BASE_URL = "https://wallet.wearemarz.com/api/v1"
SUBSCRIPTION_PERIOD_DAYS = 30
DEFAULT_MAX_COLLECTION_UGX = 200_000

DEFAULT_PLAN_AMOUNTS_UGX: dict[str, int] = {
    "LOCAL_SCOUT": 365_000,
    "ENTERPRISE_HUNTER": 1_850_000,
}

_PHONE_CLEAN_RE = re.compile(r"[\s\-\(\)\.]+")
_UG_SUBSCRIBER_RE = re.compile(r"^[37]\d{8}$")


class MarzPayError(Exception):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def get_api_key() -> str:
    return os.environ.get("MARZPAY_API_KEY", "").strip()


def get_api_secret() -> str:
    return os.environ.get("MARZPAY_API_SECRET", "").strip()


def get_webhook_secret() -> str:
    return os.environ.get("MARZPAY_WEBHOOK_SECRET", "").strip()


def get_base_url() -> str:
    return os.environ.get("MARZPAY_BASE_URL", DEFAULT_BASE_URL).strip().rstrip("/")


def get_proxy_url() -> str | None:
    """Optional static-IP HTTP/HTTPS/SOCKS5 proxy URL (e.g. Fixie, QuotaGuard, or VPS proxy)."""
    val = os.environ.get("MARZPAY_PROXY_URL", "").strip()
    return val or None


def marzpay_configured() -> bool:
    """True when MarzPay API credentials are set in this environment."""
    return bool(get_api_key() and get_api_secret())


def get_max_collection_ugx() -> int:
    env_val = os.environ.get("MARZPAY_MAX_COLLECTION_UGX", "").strip()
    if env_val.isdigit() and int(env_val) > 0:
        return int(env_val)
    return DEFAULT_MAX_COLLECTION_UGX


def get_plan_amount_ugx(plan: str) -> int:
    env_val = os.environ.get(f"MARZPAY_AMOUNT_{plan}_UGX", "").strip()
    if env_val.isdigit() and int(env_val) > 0:
        return int(env_val)
    return DEFAULT_PLAN_AMOUNTS_UGX[plan]


def normalize_uganda_phone(raw: str) -> str:
    """Normalize Ugandan phone numbers to +256XXXXXXXXX format."""
    cleaned = _PHONE_CLEAN_RE.sub("", (raw or "").strip())
    if cleaned.startswith("+"):
        cleaned = cleaned[1:]
    if cleaned.startswith("256"):
        subscriber = cleaned[3:]
    elif cleaned.startswith("0"):
        subscriber = cleaned[1:]
    else:
        subscriber = cleaned

    if not _UG_SUBSCRIBER_RE.match(subscriber):
        raise ValueError(
            "Enter a valid Ugandan mobile money number (e.g. 0772 123 456 or +256701123456)."
        )
    return f"+256{subscriber}"


def detect_uganda_provider(normalized_phone: str) -> str:
    """Best-effort detection of Uganda telecom network from +256XXXXXXXXX."""
    subscriber = normalized_phone.removeprefix("+256")
    if subscriber.startswith(("77", "78", "76", "39")):
        return "mtn"
    if subscriber.startswith(("70", "75", "74")):
        return "airtel"
    return "mobile_money"


def is_public_url(url: str | None) -> bool:
    if not url:
        return False
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme not in ("http", "https") or not host or host in ("localhost", "127.0.0.1", "::1"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        return not (ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_link_local)
    except ValueError:
        return True


def map_status(raw_status: str | None) -> str:
    s = (raw_status or "").strip().lower()
    if s in ("completed", "success", "successful", "paid"):
        return "COMPLETED"
    if s in ("failed", "cancelled", "canceled", "expired", "rejected"):
        return "FAILED"
    if s in ("processing", "in_progress"):
        return "PROCESSING"
    return "PENDING"


def _auth_header() -> str:
    token = base64.b64encode(f"{get_api_key()}:{get_api_secret()}".encode("utf-8")).decode("ascii")
    return f"Basic {token}"


def _make_http_client() -> httpx.AsyncClient:
    kwargs: dict[str, Any] = {
        "base_url": get_base_url(),
        "timeout": 30.0,
        "headers": {
            "Authorization": _auth_header(),
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    }
    proxy_url = get_proxy_url()
    if proxy_url:
        kwargs["proxy"] = proxy_url
    return httpx.AsyncClient(**kwargs)


def _extract_error_message(body: Any, fallback: str) -> str:
    if isinstance(body, dict):
        for key in ("message", "error", "detail"):
            val = body.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
        errors = body.get("errors")
        if isinstance(errors, dict) and errors:
            first = next(iter(errors.values()))
            if isinstance(first, list) and first:
                return str(first[0])
            if isinstance(first, str):
                return first
    return fallback


def describe_failure(result: dict[str, Any]) -> str:
    """MarzPay's reason, or failing that its message, so a failed payment can be diagnosed."""
    raw = result.get("raw") or {}
    return str(result.get("failure_reason") or _extract_error_message(raw, "") or f"No reason given: {raw}")[:500]


_FRIENDLY_FAILURE_REASONS: dict[str, str] = {
    "LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED": (
        "Not enough Mobile Money balance on this number. Top up and try again."
    ),
    "NOT_ENOUGH_FUNDS": "Not enough Mobile Money balance on this number. Top up and try again.",
    "INSUFFICIENT_FUNDS": "Not enough Mobile Money balance on this number. Top up and try again.",
    "APPROVAL_REJECTED": "Payment was declined on the Mobile Money prompt.",
    "PAYER_NOT_FOUND": "This phone number is not registered for Mobile Money.",
    "EXPIRED": "Payment prompt timed out before PIN confirmation.",
    "NO RESPONSE FROM PROVIDER": "Payment prompt timed out before PIN confirmation.",
}


def extract_failure_reason(tx: dict[str, Any], col: dict[str, Any], data: dict[str, Any]) -> str | None:
    raw_reason = tx.get("failure_reason") or data.get("failure_reason") or data.get("reason")
    if not raw_reason:
        desc = col.get("description") or data.get("description") or ""
        if isinstance(desc, str) and "Failed:" in desc:
            raw_reason = desc.rsplit("Failed:", 1)[1].strip()
    if not raw_reason or not isinstance(raw_reason, str):
        return None
    cleaned = raw_reason.strip()
    if not cleaned:
        return None
    return _FRIENDLY_FAILURE_REASONS.get(cleaned.upper(), cleaned)


def _extract_transaction(payload: dict[str, Any]) -> dict[str, Any]:
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    tx = data.get("transaction") if isinstance(data.get("transaction"), dict) else {}
    col = data.get("collection") if isinstance(data.get("collection"), dict) else {}
    return {
        "transaction_uuid": tx.get("uuid") or data.get("uuid") or data.get("transaction_uuid"),
        "reference": tx.get("reference") or data.get("reference"),
        "status": map_status(tx.get("status") or data.get("status")),
        "provider_reference": tx.get("provider_reference") or data.get("provider_reference"),
        "provider": col.get("provider") or data.get("provider"),
        "failure_reason": extract_failure_reason(tx, col, data),
        "raw": payload,
    }


async def collect_money(
    *,
    amount_ugx: int,
    phone_number: str,
    reference: str,
    description: str,
    callback_url: str | None = None,
    metadata: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """Initiate a Uganda mobile money collection prompt via MarzPay."""
    payload: dict[str, Any] = {
        "amount": amount_ugx,
        "phone_number": phone_number,
        "country": "UG",
        "reference": reference,
        "method": "mobile_money",
        "description": description[:255],
    }
    if is_public_url(callback_url):
        payload["callback_url"] = callback_url
    if metadata:
        payload["metadata"] = metadata[:10]

    try:
        async with _make_http_client() as client:
            resp = await client.post("/collect-money", json=payload)
    except httpx.HTTPError as exc:
        raise MarzPayError("Could not reach MarzPay right now. Try again in a moment.") from exc

    body: Any = None
    try:
        body = resp.json()
    except ValueError:
        body = None

    if resp.status_code >= 400 or (isinstance(body, dict) and body.get("status") == "error"):
        msg = _extract_error_message(body, "MarzPay could not start the mobile money prompt.")
        raise MarzPayError(msg, status_code=resp.status_code)

    return _extract_transaction(body if isinstance(body, dict) else {})


async def get_collection_status(transaction_uuid: str) -> dict[str, Any]:
    """Check the status of an initiated MarzPay collection by its transaction UUID."""
    try:
        async with _make_http_client() as client:
            resp = await client.get(f"/collect-money/{transaction_uuid}")
    except httpx.HTTPError as exc:
        raise MarzPayError("Could not check payment status with MarzPay.") from exc

    body: Any = None
    try:
        body = resp.json()
    except ValueError:
        body = None

    if resp.status_code >= 400:
        msg = _extract_error_message(body, "MarzPay could not return the transaction status.")
        raise MarzPayError(msg, status_code=resp.status_code)

    return _extract_transaction(body if isinstance(body, dict) else {})


def verify_webhook_signature(
    raw_body: bytes,
    headers: Mapping[str, str],
    secret: str,
    max_age_seconds: int = 300,
) -> bool:
    """Verify MarzPay's HMAC-SHA256 webhook signature.

    MarzPay sends `X-MarzPay-Timestamp` and `X-MarzPay-Signature` in the format
    `t={timestamp},v1={hex}` (signing `{timestamp}.{raw_body}` with HMAC-SHA256).
    Also supports legacy `sha256={hex}` or bare `{hex}` headers.
    """
    lower = {k.lower(): v for k, v in headers.items()}
    sig_header = (lower.get("x-marzpay-signature") or "").strip()
    if not sig_header or not secret:
        return False

    ts = (lower.get("x-marzpay-timestamp") or "").strip()
    candidates: list[str] = []

    if "v1=" in sig_header:
        for part in sig_header.split(","):
            part = part.strip()
            if part.startswith("t=") and not ts:
                ts = part[2:].strip()
            elif part.startswith("v1="):
                candidates.append(part[3:].strip().lower())
    else:
        sig = sig_header[7:].strip() if sig_header.lower().startswith("sha256=") else sig_header
        candidates.append(sig.lower())

    if not candidates:
        return False

    secret_bytes = secret.encode("utf-8")

    if ts:
        if ts.isdigit() and abs(time.time() - int(ts)) > max_age_seconds:
            return False
        signed_payload = ts.encode("utf-8") + b"." + raw_body
        expected_ts = hmac.new(secret_bytes, signed_payload, hashlib.sha256).hexdigest()
        if any(hmac.compare_digest(expected_ts, c) for c in candidates):
            return True

    expected_raw = hmac.new(secret_bytes, raw_body, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(expected_raw, c) for c in candidates)


async def apply_mobile_money_status(
    db,
    payment,
    *,
    status: str,
    provider_reference: str | None = None,
    provider: str | None = None,
    failure_reason: str | None = None,
):
    """Idempotently update a MobileMoneyPayment and activate/extend the workspace plan on completion."""
    current_status = getattr(payment, "status", "PENDING")
    if current_status == "COMPLETED":
        return payment

    now = datetime.now(timezone.utc)
    update_data: dict[str, Any] = {"status": status}
    if provider_reference:
        update_data["providerReference"] = provider_reference
    if provider:
        update_data["provider"] = provider

    if status == "COMPLETED":
        update_data["completedAt"] = now
        update_data["failureReason"] = None
        payment = await db.mobilemoneypayment.update(where={"id": payment.id}, data=update_data)

        workspace = await db.workspace.find_unique(where={"id": payment.workspaceId})
        if workspace:
            existing_expiry = getattr(workspace, "planExpiresAt", None)
            if isinstance(existing_expiry, datetime) and existing_expiry.tzinfo is None:
                existing_expiry = existing_expiry.replace(tzinfo=timezone.utc)
            if getattr(workspace, "plan", None) == payment.plan and existing_expiry and existing_expiry > now:
                base = existing_expiry
            else:
                base = now
            new_expiry = base + timedelta(days=SUBSCRIPTION_PERIOD_DAYS)
            await db.workspace.update(
                where={"id": workspace.id},
                data={
                    "plan": payment.plan,
                    "billingProvider": "MARZPAY",
                    "planExpiresAt": new_expiry,
                },
            )
        return payment

    if status == "FAILED":
        if failure_reason:
            update_data["failureReason"] = failure_reason
        return await db.mobilemoneypayment.update(where={"id": payment.id}, data=update_data)

    if status != current_status or provider_reference or provider:
        return await db.mobilemoneypayment.update(where={"id": payment.id}, data=update_data)

    return payment


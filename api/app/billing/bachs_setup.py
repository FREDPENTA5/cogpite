import ipaddress
import os
from urllib.parse import urlparse

from bachs import AsyncBachs

PLANS = {
    "LOCAL_SCOUT": {
        "product_id": os.environ.get("BACHS_PRODUCT_LOCAL_SCOUT", ""),
        "amount": "99.00",
        "currency": "USD",
        "features": {"rfp_alerts": 3, "seats": 2, "saved_rfps": 50, "api_access": False},
    },
    "ENTERPRISE_HUNTER": {
        "product_id": os.environ.get("BACHS_PRODUCT_ENTERPRISE_HUNTER", ""),
        "amount": "499.00",
        "currency": "USD",
        "features": {"rfp_alerts": -1, "seats": -1, "saved_rfps": -1, "api_access": True},
    },
}


def get_api_key() -> str:
    return os.environ.get("BACHS_API_KEY", "").strip()


def get_product_id(plan: str) -> str:
    # Support both runtime env overrides and PLANS[plan]["product_id"] overrides in tests.
    configured = PLANS[plan].get("product_id", "")
    if configured:
        return configured
    return os.environ.get(f"BACHS_PRODUCT_{plan}", "").strip()


def plan_for_product_id(product_id: str | None) -> str | None:
    if not product_id:
        return None
    for plan_name in PLANS:
        if get_product_id(plan_name) == product_id:
            return plan_name
    return None


def billing_configured(plan: str | None = None) -> bool:
    """True when Bachs API key (and, for a plan, its product ID) are set in this environment."""
    if not get_api_key():
        return False
    return bool(get_product_id(plan)) if plan else True


def _is_public_url(url: str | None) -> bool:
    """Bachs rejects localhost and private IP redirect URLs, even in sandbox."""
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


def _make_client() -> AsyncBachs:
    return AsyncBachs(api_key=get_api_key())


async def create_checkout_session(
    workspace_id: str,
    plan: str,
    success_url: str | None = None,
    cancel_url: str | None = None,
    customer_id: str | None = None,
    customer_email: str | None = None,
    customer_name: str | None = None,
):
    if customer_id:
        customer: dict[str, str] = {"customer_id": customer_id}
    else:
        customer = {"email": customer_email or ""}
        if customer_name:
            customer["name"] = customer_name

    kwargs: dict = {
        "product_cart": [{"product_id": get_product_id(plan), "quantity": 1}],
        "customer": customer,
        "billing_currency": PLANS[plan]["currency"],
        "metadata": {"workspace_id": workspace_id, "plan": plan},
    }
    if _is_public_url(success_url):
        kwargs["success_url"] = success_url
    if _is_public_url(cancel_url):
        kwargs["cancel_url"] = cancel_url

    async with _make_client() as client:
        return await client.checkout_sessions.create(**kwargs)


async def create_portal_session(bachs_customer_id: str):
    async with _make_client() as client:
        return await client.customer_portal.create_session(bachs_customer_id)

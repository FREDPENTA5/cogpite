"""Who has paid, what each workspace is charged and what it may see."""
from datetime import datetime, timezone

from api.app.billing import flags, marzpay
from api.db.client import db


def is_paid(workspace) -> bool:
    """LOCAL_SCOUT is the database default, so the plan name alone does not prove payment."""
    if not workspace:
        return False
    provider = getattr(workspace, "billingProvider", None)
    if provider == "BACHS":  # card subscription; the webhook clears this when it ends
        return True
    expiry = getattr(workspace, "planExpiresAt", None)
    if expiry:
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)
        return expiry > datetime.now(timezone.utc)
    plan = getattr(workspace, "plan", None)
    return str(getattr(plan, "value", plan)) == "ENTERPRISE_HUNTER"  # granted by hand


async def is_locked(workspace_id: str) -> bool:
    if not await flags.flag_on(flags.LOCK_UNPAID, workspace_id):
        return False
    return not is_paid(await db.workspace.find_unique(where={"id": workspace_id}))


async def mobile_money_amount(plan: str, workspace_id: str) -> int:
    if plan == "LOCAL_SCOUT" and await flags.flag_on(flags.LOCAL_SCOUT_200K, workspace_id):
        return flags.PROMO_LOCAL_SCOUT_UGX
    return marzpay.get_plan_amount_ugx(plan)

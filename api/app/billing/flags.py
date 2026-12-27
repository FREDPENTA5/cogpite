"""Feature flags stored in the FeatureFlag table, so they can be flipped without a deploy.

A flag applies to a workspace when it is enabled for everyone or the workspace is listed in
onFor, unless the workspace is listed in offFor.
"""
import logging

from api.db.client import db

LOCK_UNPAID = "lock-unpaid"
LOCAL_SCOUT_200K = "local-scout-200k"
WEEKLY_UNLOCK = "weekly-unlock"  # off unless a row turns it on
PROMO_LOCAL_SCOUT_UGX = 200_000

log = logging.getLogger(__name__)


async def flag_on(key: str, workspace_id: str) -> bool:
    try:
        flag = await db.featureflag.find_unique(where={"key": key})
    except Exception:  # missing table or database hiccup: behave as if the flag is off
        log.exception("Could not read feature flag %s", key)
        return False
    if not flag or workspace_id in (flag.offFor or []):
        return False
    return bool(flag.enabled) or workspace_id in (flag.onFor or [])

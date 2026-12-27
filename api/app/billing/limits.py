"""Local Scout allowances, as advertised on the pricing page. Enterprise Hunter is unlimited."""
from fastapi import HTTPException

from api.db.client import db

LOCAL_SCOUT_LIMITS = {"alert": (3, "alert rules"), "user": (2, "team seats"), "savedrfp": (50, "saved tenders")}


async def enforce_limit(table: str, workspace_id: str) -> None:
    workspace = await db.workspace.find_unique(where={"id": workspace_id})
    plan = getattr(workspace, "plan", None)
    if str(getattr(plan, "value", plan)) == "ENTERPRISE_HUNTER":
        return
    limit, label = LOCAL_SCOUT_LIMITS[table]
    if await getattr(db, table).count(where={"workspaceId": workspace_id}) >= limit:
        raise HTTPException(status_code=402, detail=f"Local Scout includes {limit} {label}. Upgrade to add more.")

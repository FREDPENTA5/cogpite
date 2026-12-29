from fastapi import APIRouter, Depends, HTTPException, Body
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, field_validator
from api.app.billing.limits import enforce_limit
from api.app.middleware.auth import get_workspace_id
from api.db.client import db

router = APIRouter(prefix="/alerts", tags=["alerts"])


def _as_list(value):
    """The web form sends one value as a string and several as a list; store a list either way."""
    if value is None or isinstance(value, list):
        return value
    return [value]


class AlertFilters(BaseModel):
    budgetTier: Optional[List[str]] = None
    complexity: Optional[List[str]] = None
    country: Optional[str] = None
    techStack: Optional[List[str]] = None
    categories: Optional[List[str]] = None

    @field_validator("budgetTier", "complexity", "techStack", "categories", mode="before")
    @classmethod
    def _wrap_single(cls, value):
        return _as_list(value)


class AlertCreate(BaseModel):
    name: str
    filters: AlertFilters

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Give the alert a name")
        return value[:120]


def _filters_of(alert) -> dict:
    filters = alert.filters
    if isinstance(filters, str):
        import json
        filters = json.loads(filters)
    return dict(filters or {})


async def _present(alert) -> dict:
    """The shape the web app expects: filters without the pause flag, plus `active` and `recentMatches`."""
    filters = _filters_of(alert)
    active = filters.pop("active", True) is not False
    return {
        "id": alert.id,
        "name": alert.name,
        "workspaceId": alert.workspaceId,
        "filters": filters,
        "active": active,
        "recentMatches": await db.notification.count(where={"alertId": alert.id}),
        "createdAt": alert.createdAt,
    }


@router.get("")
async def list_alerts(workspace_id: str = Depends(get_workspace_id)):
    alerts = await db.alert.find_many(
        where={"workspaceId": workspace_id},
        order={"createdAt": "desc"}
    )
    return [await _present(a) for a in alerts]


@router.post("")
async def create_alert(
    alert_data: AlertCreate,
    workspace_id: str = Depends(get_workspace_id)
):
    from prisma import Json

    await enforce_limit("alert", workspace_id)
    alert = await db.alert.create(
        data={
            "workspaceId": workspace_id,
            "name": alert_data.name,
            "filters": Json(alert_data.filters.model_dump(exclude_none=True))
        }
    )
    return await _present(alert)


@router.patch("/{alert_id}/toggle")
async def toggle_alert(
    alert_id: str,
    active: bool = Body(..., embed=True),
    workspace_id: str = Depends(get_workspace_id)
):
    from prisma import Json

    alert = await db.alert.find_first(where={"id": alert_id, "workspaceId": workspace_id})
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    filters = _filters_of(alert)
    filters["active"] = active
    updated = await db.alert.update(where={"id": alert_id}, data={"filters": Json(filters)})
    return await _present(updated or alert)


@router.delete("/{alert_id}")
async def delete_alert(
    alert_id: str,
    workspace_id: str = Depends(get_workspace_id)
):
    alert = await db.alert.find_first(where={"id": alert_id, "workspaceId": workspace_id})
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    await db.alert.delete(where={"id": alert_id})
    return {"status": "ok"}

async def match_alerts(rfp_id: str, rfp_data: dict):
    alerts = await db.alert.find_many()
    
    for alert in alerts:
        f = alert.filters
        if isinstance(f, str):
            import json
            f = json.loads(f)

        if (f or {}).get("active") is False:
            continue
        match = True
        
        if f.get("budgetTier") and rfp_data.get("budget_tier") not in f["budgetTier"]:
            match = False
        if f.get("complexity") and rfp_data.get("complexity") not in f["complexity"]:
            match = False
        if f.get("country") and rfp_data.get("country") != f["country"]:
            match = False
        if f.get("techStack"):
            if not any(t in rfp_data.get("tech_stack", []) for t in f["techStack"]):
                match = False
        if f.get("categories"):
            if not any(c in rfp_data.get("categories", []) for c in f["categories"]):
                match = False
                
        if match:
            title = rfp_data.get("title", "")
            await db.notification.create(
                data={
                    "workspaceId": alert.workspaceId,
                    "alertId": alert.id,
                    "rfpId": rfp_id,
                    "title": f"New match: {alert.name}",
                    "body": title if title else "New RFP matched your alert criteria."
                }
            )
            await db.query_raw(
                "SELECT pg_notify($1, $2)",
                "notification_channel",
                alert.workspaceId
            )

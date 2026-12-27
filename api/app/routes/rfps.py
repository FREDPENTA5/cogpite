from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from api.app.billing.access import is_locked
from api.app.billing.limits import enforce_limit
from api.app.middleware.auth import get_current_user
from api.db import RLS

router = APIRouter(prefix="/rfps", tags=["rfps"])

PAGE_SIZE = 20


def _invalid(field: str, message: str) -> HTTPException:
    return HTTPException(status_code=422, detail={"field": field, "message": message})


def _only(values: list[str] | None, allowed: set[str], field: str) -> list[str] | None:
    if not values:
        return None
    cleaned = [v.strip().upper() for v in values if v.strip()]
    bad = [v for v in cleaned if v not in allowed]
    if bad:
        raise _invalid(field, f"Unknown {field} value: {bad[0]}")
    return cleaned or None


def _clean(values: list[str] | None) -> list[str] | None:
    cleaned = [v.strip() for v in (values or []) if v.strip()]
    return cleaned or None


def _parse_deadline(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise _invalid("deadline_before", "deadline_before must be a date like 2026-12-31")


# Everything an unpaid workspace may see. Anything not listed here is withheld.
TEASER_FIELDS = ("id", "title", "country", "region", "publishedAt", "deadline", "categories", "status")


def _teaser(rfp) -> dict:
    data = rfp.model_dump()
    return {**{k: data.get(k) for k in TEASER_FIELDS}, "techStack": [], "locked": True}


def _present(rfp, saved_row, *, light: bool = False, locked: bool = False) -> dict:
    if locked:
        saved = saved_row is not None
        return {**_teaser(rfp), "saved": saved, "isSaved": saved}
    data = rfp.model_dump()
    saved = saved_row is not None
    if light:
        data.pop("rawText", None)  # full tender text is large and the list never shows it
    else:
        data["notes"] = getattr(saved_row, "notes", None)  # team notes live on the workspace's saved copy
    data["saved"] = saved
    data["isSaved"] = saved
    return data


@router.get("")
async def list_rfps(
    budget_tier: list[str] | None = Query(default=None, alias="budgetTier"),
    complexity: list[str] | None = Query(default=None),
    country: str | None = Query(default=None),
    categories: list[str] | None = Query(default=None),
    tech_stack: list[str] | None = Query(default=None, alias="techStack"),
    deadline_before: str | None = Query(default=None),
    q: str | None = Query(default=None),
    cursor: str | None = Query(default=None),
    user=Depends(get_current_user),
):
    locked = await is_locked(user.workspaceId)
    if locked:  # filtering or searching on hidden fields would reveal them
        budget_tier = complexity = tech_stack = q = None
    rfps = await RLS.list_rfps(
        workspace_id=user.workspaceId,
        budget_tier=_only(budget_tier, RLS.BUDGET_TIERS, "budgetTier"),
        complexity=_only(complexity, RLS.COMPLEXITY_LEVELS, "complexity"),
        deadline_before=_parse_deadline(deadline_before),
        q=(q or "").strip() or None,
        cursor=cursor,
        take=PAGE_SIZE,
        country=(country or "").strip() or None,
        categories=_clean(categories),
        tech_stack=_clean(tech_stack),
    )
    saved = await RLS.saved_rows(user.workspaceId, [r.id for r in rfps])
    next_cursor = rfps[-1].id if len(rfps) == PAGE_SIZE else None
    return {"data": [_present(r, saved.get(r.id), light=True, locked=locked) for r in rfps], "nextCursor": next_cursor}


@router.get("/saved/list")
async def list_saved(user=Depends(get_current_user)):
    rows = await RLS.list_saved(user.workspaceId)
    if not await is_locked(user.workspaceId):
        return rows
    return [
        {"id": r.id, "rfp": _teaser(r.rfp), "notes": None, "savedById": r.savedById, "createdAt": r.createdAt}
        for r in rows
    ]


@router.get("/{rfp_id}")
async def get_rfp(rfp_id: str, user=Depends(get_current_user)):
    rfp = await RLS.get_rfp(rfp_id)
    if not rfp:
        raise HTTPException(status_code=404, detail="RFP not found")
    saved = await RLS.saved_rows(user.workspaceId, [rfp.id])
    return _present(rfp, saved.get(rfp.id), locked=await is_locked(user.workspaceId))


@router.post("/{rfp_id}/save")
async def save_rfp(rfp_id: str, user=Depends(get_current_user)):
    if not await RLS.get_rfp(rfp_id):
        raise HTTPException(status_code=404, detail="RFP not found")
    if not await RLS.saved_rows(user.workspaceId, [rfp_id]):  # unsaving is always allowed
        await enforce_limit("savedrfp", user.workspaceId)
    return await RLS.toggle_save(rfp_id, user.workspaceId, user.id)


class NotesBody(BaseModel):
    notes: str = Field(default="", max_length=10000)


@router.patch("/{rfp_id}/notes")
async def update_notes(rfp_id: str, body: NotesBody, user=Depends(get_current_user)):
    if not await RLS.get_rfp(rfp_id):
        raise HTTPException(status_code=404, detail="RFP not found")
    if await is_locked(user.workspaceId):
        raise HTTPException(status_code=402, detail="Subscribe to add team notes.")
    notes = body.notes.strip() or None
    if not await RLS.set_notes(rfp_id, user.workspaceId, notes):
        raise HTTPException(status_code=409, detail="Save this RFP to add team notes.")
    return {"notes": notes}

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from api.app.billing import flags
from api.app.billing.access import is_locked
from api.app.billing.limits import enforce_limit
from api.app.matching import fit
from api.app.matching.dedupe import unique
from api.app.middleware.auth import get_current_user
from api.db import RLS
from api.db.client import db

router = APIRouter(prefix="/rfps", tags=["rfps"])

PAGE_SIZE = 20
STAGES = ("REVIEWING", "PREPARING", "SUBMITTED", "WON", "LOST")
MAX_SKIPPED = 500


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
    if locked:  # filtering on hidden fields would reveal them; title search is public
        budget_tier = complexity = tech_stack = None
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
        title_only=locked,
    )
    saved = await RLS.saved_rows(user.workspaceId, [r.id for r in rfps])
    next_cursor = rfps[-1].id if len(rfps) == PAGE_SIZE else None
    free_id = await _unlocked_id(user.workspaceId) if locked else None
    return {
        "data": [_present(r, saved.get(r.id), light=True, locked=locked and r.id != free_id) for r in unique(rfps, keep=saved)],
        "nextCursor": next_cursor,
    }


@router.get("/saved/list")
async def list_saved(user=Depends(get_current_user)):
    rows = await RLS.list_saved(user.workspaceId)
    if not await is_locked(user.workspaceId):
        return rows
    free_id = await _unlocked_id(user.workspaceId)
    return [
        r if r.rfp.id == free_id else
        {"id": r.id, "rfp": _teaser(r.rfp), "notes": None, "stage": r.stage,
         "savedById": r.savedById, "createdAt": r.createdAt}
        for r in rows
    ]


async def _workspace_profile(workspace_id: str) -> dict:
    workspace = await db.workspace.find_unique(where={"id": workspace_id})
    stored = getattr(workspace, "matchProfile", None)
    if isinstance(stored, str):
        stored = json.loads(stored)
    return dict(stored or {})


async def _save_profile(workspace_id: str, profile: dict) -> None:
    from prisma import Json  # needs the generated client, so import where it is used

    await db.workspace.update(where={"id": workspace_id}, data={"matchProfile": Json(profile)})


def _week(now: datetime) -> str:
    year, week, _ = now.isocalendar()
    return f"{year}-W{week:02d}"


async def _unlocked_id(workspace_id: str) -> str | None:
    """The one tender a free workspace may read in full this week, when that is switched on."""
    if not await flags.flag_on(flags.WEEKLY_UNLOCK, workspace_id):
        return None
    unlock = (await _workspace_profile(workspace_id)).get("unlock") or {}
    return unlock.get("id") if unlock.get("week") == _week(datetime.now(timezone.utc)) else None


class ProfileBody(BaseModel):
    services: list[str] = Field(default_factory=list, max_length=20)
    countries: list[str] = Field(default_factory=list, max_length=10)
    budgetTiers: list[str] = Field(default_factory=list, max_length=10)
    techStack: list[str] = Field(default_factory=list, max_length=30)


@router.put("/profile")
async def set_profile(body: ProfileBody, user=Depends(get_current_user)):
    services = [s for s in fit.SERVICES if s in body.services]
    countries = [c for c in fit.COUNTRIES if c in body.countries]
    budget_tiers = [b for b in fit.BUDGET_TIERS if b in body.budgetTiers]
    tech_stack = []
    seen_tech: set[str] = set()
    for raw in body.techStack:
        cleaned = raw.strip()[:40]
        if cleaned and cleaned.lower() not in seen_tech:
            seen_tech.add(cleaned.lower())
            tech_stack.append(cleaned)
    if not services:
        raise _invalid("services", "Pick at least one thing you sell.")
    profile = {
        **await _workspace_profile(user.workspaceId),
        "services": services,
        "countries": countries,
        "budgetTiers": budget_tiers,
        "techStack": tech_stack,
    }
    await _save_profile(user.workspaceId, profile)
    return {
        "services": services,
        "countries": countries,
        "budgetTiers": budget_tiers,
        "techStack": tech_stack,
    }


@router.get("/today")
async def today(user=Depends(get_current_user)):
    """Open tenders split into the ones that fit this company and the rest."""
    now = datetime.now(timezone.utc)
    profile = await _workspace_profile(user.workspaceId)
    skipped = set(profile.get("skipped") or [])
    open_rfps = [r for r in await RLS.list_open(now) if not fit.is_noise(r.title)]
    saved = await RLS.saved_rows(user.workspaceId, [r.id for r in open_rfps])
    open_rfps = unique(open_rfps, keep=saved)

    locked = await is_locked(user.workspaceId)
    scored = [
        (
            r,
            fit.assess(
                r.title,
                r.country,
                r.deadline,
                profile,
                now,
                budget_tier=r.budgetTier,
                tech_stack=r.techStack,
                locked=locked,
            ),
        )
        for r in open_rfps
        if r.id not in skipped
    ]
    soonest = lambda pair: pair[1]["daysLeft"] if pair[1]["daysLeft"] is not None else 10**6
    matches = sorted((p for p in scored if p[1]["level"]), key=lambda p: (-p[1]["score"], soonest(p)))
    others = sorted((p for p in scored if not p[1]["level"]), key=soonest)

    free_id = None
    if locked and await flags.flag_on(flags.WEEKLY_UNLOCK, user.workspaceId):
        free_id = await _unlocked_id(user.workspaceId)
        if not free_id and matches:  # first visit of the week: open the best match
            free_id = matches[0][0].id
            await _save_profile(user.workspaceId, {**profile, "unlock": {"week": _week(now), "id": free_id}})

    def card(pair):
        rfp, assessment = pair
        data = _present(rfp, saved.get(rfp.id), light=True, locked=locked and rfp.id != free_id)
        data.pop("confidenceScore", None)
        return {**data, "fit": assessment, "freeThisWeek": rfp.id == free_id}

    return {
        "profile": {
            "services": profile.get("services", []),
            "countries": profile.get("countries", []),
            "budgetTiers": profile.get("budgetTiers", []),
            "techStack": profile.get("techStack", []),
        },
        "services": [{"id": k, "label": v[0]} for k, v in fit.SERVICES.items()],
        "countries": list(fit.COUNTRIES),
        "budgetTiers": list(fit.BUDGET_TIERS),
        "techStacks": list(fit.TECH_STACKS),
        "matches": [card(p) for p in matches[:25]],
        "others": [card(p) for p in others[:10]],
        "counts": {
            "matches": len(matches),
            "open": len(scored),
            "closingThisWeek": sum(1 for p in matches if (p[1]["daysLeft"] or 99) <= 7),
        },
        "locked": locked,
    }


@router.post("/{rfp_id}/skip")
async def skip_rfp(rfp_id: str, undo: bool = False, user=Depends(get_current_user)):
    if not await RLS.get_rfp(rfp_id):
        raise HTTPException(status_code=404, detail="RFP not found")
    profile = await _workspace_profile(user.workspaceId)
    skipped = [i for i in profile.get("skipped") or [] if i != rfp_id]
    if not undo:
        skipped.append(rfp_id)
    await _save_profile(user.workspaceId, {**profile, "skipped": skipped[-MAX_SKIPPED:]})
    return {"skipped": not undo}


class StageBody(BaseModel):
    stage: str


@router.patch("/{rfp_id}/stage")
async def update_stage(rfp_id: str, body: StageBody, user=Depends(get_current_user)):
    if body.stage not in STAGES:
        raise _invalid("stage", "Unknown stage.")
    if not await RLS.set_stage(rfp_id, user.workspaceId, body.stage):
        raise HTTPException(status_code=409, detail="Add this tender to your pipeline first.")
    return {"stage": body.stage}


@router.get("/{rfp_id}")
async def get_rfp(rfp_id: str, user=Depends(get_current_user)):
    rfp = await RLS.get_rfp(rfp_id)
    if not rfp:
        raise HTTPException(status_code=404, detail="RFP not found")
    saved = await RLS.saved_rows(user.workspaceId, [rfp.id])
    locked = await is_locked(user.workspaceId) and rfp.id != await _unlocked_id(user.workspaceId)
    data = _present(rfp, saved.get(rfp.id), locked=locked)
    profile = await _workspace_profile(user.workspaceId)
    data.pop("confidenceScore", None)
    data["fit"] = fit.assess(
        rfp.title,
        rfp.country,
        rfp.deadline,
        profile,
        budget_tier=rfp.budgetTier,
        tech_stack=rfp.techStack,
        locked=locked,
    )
    data["stage"] = getattr(saved.get(rfp.id), "stage", None)
    return data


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

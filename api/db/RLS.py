from prisma.models import Rfp, SavedRfp
from api.db.client import db

BUDGET_TIERS = {"SMALL", "MEDIUM", "LARGE", "ENTERPRISE"}
COMPLEXITY_LEVELS = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}

# Candidates pulled from full text search before the other filters are applied.
SEARCH_CANDIDATES = 200


async def list_rfps(
    workspace_id: str,
    budget_tier: list[str] | None = None,
    complexity: list[str] | None = None,
    deadline_before=None,
    q: str | None = None,
    cursor: str | None = None,
    take: int = 20,
    country: str | None = None,
    categories: list[str] | None = None,
    tech_stack: list[str] | None = None,
    title_only: bool = False,
) -> list[Rfp]:
    where: dict = {"status": "COMPLETE"}
    if budget_tier:
        where["budgetTier"] = {"in": budget_tier}
    if complexity:
        where["complexity"] = {"in": complexity}
    if deadline_before:
        where["deadline"] = {"lte": deadline_before}
    if country:
        where["country"] = {"equals": country, "mode": "insensitive"}
    if categories:
        where["categories"] = {"has_some": categories}
    if tech_stack:
        where["techStack"] = {"has_some": tech_stack}

    if q:
        # Full text search picks the candidates, then every other filter still applies to them.
        if title_only:
            hits = await db.query_raw(
                """
                SELECT id FROM "Rfp"
                WHERE status = 'COMPLETE'
                AND (
                    to_tsvector('english', coalesce(title,'')) @@ plainto_tsquery('english', $1)
                    OR title ILIKE '%' || $1 || '%'
                )
                ORDER BY "createdAt" DESC
                LIMIT $2
                """,
                q, SEARCH_CANDIDATES,
            )
        else:
            hits = await db.query_raw(
                """
                SELECT id FROM "Rfp"
                WHERE status = 'COMPLETE'
                AND (
                    to_tsvector('english', coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce("issuingAgency",''))
                        @@ plainto_tsquery('english', $1)
                    OR title ILIKE '%' || $1 || '%'
                    OR "issuingAgency" ILIKE '%' || $1 || '%'
                )
                ORDER BY "createdAt" DESC
                LIMIT $2
                """,
                q, SEARCH_CANDIDATES,
            )
        where["id"] = {"in": [h["id"] for h in hits]}

    return await db.rfp.find_many(
        where=where,
        order={"createdAt": "desc"},
        take=take,
        cursor={"id": cursor} if cursor else None,
        skip=1 if cursor else 0,
    )


async def list_open(now, take: int = 300) -> list[Rfp]:
    """Every tender still open, soonest deadline first."""
    return await db.rfp.find_many(
        where={"status": "COMPLETE", "deadline": {"gt": now}}, order={"deadline": "asc"}, take=take
    )


async def set_stage(rfp_id: str, workspace_id: str, stage: str) -> bool:
    existing = await db.savedrfp.find_unique(
        where={"rfpId_workspaceId": {"rfpId": rfp_id, "workspaceId": workspace_id}}
    )
    if not existing:
        return False
    await db.savedrfp.update(where={"id": existing.id}, data={"stage": stage})
    return True


async def get_rfp(rfp_id: str) -> Rfp | None:
    return await db.rfp.find_unique(where={"id": rfp_id})


async def saved_rows(workspace_id: str, rfp_ids: list[str]) -> dict[str, SavedRfp]:
    """This workspace's saved rows for these RFPs, keyed by RFP id."""
    if not rfp_ids:
        return {}
    rows = await db.savedrfp.find_many(where={"workspaceId": workspace_id, "rfpId": {"in": rfp_ids}})
    return {r.rfpId: r for r in rows}


async def set_notes(rfp_id: str, workspace_id: str, notes: str | None) -> bool:
    """Notes belong to the workspace's saved copy of an RFP. False when the RFP is not saved."""
    existing = await db.savedrfp.find_unique(
        where={"rfpId_workspaceId": {"rfpId": rfp_id, "workspaceId": workspace_id}}
    )
    if not existing:
        return False
    await db.savedrfp.update(where={"id": existing.id}, data={"notes": notes})
    return True


async def toggle_save(
    rfp_id: str, workspace_id: str, user_id: str
) -> dict:
    existing = await db.savedrfp.find_unique(
        where={"rfpId_workspaceId": {"rfpId": rfp_id, "workspaceId": workspace_id}}
    )
    if existing:
        await db.savedrfp.delete(where={"id": existing.id})
        return {"saved": False}
    await db.savedrfp.create(
        data={"rfpId": rfp_id, "workspaceId": workspace_id, "savedById": user_id}
    )
    return {"saved": True}


async def list_saved(workspace_id: str) -> list[SavedRfp]:
    return await db.savedrfp.find_many(
        where={"workspaceId": workspace_id},
        include={"rfp": True},
        order={"createdAt": "desc"},
    )

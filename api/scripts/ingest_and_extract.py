"""Standalone async ingestion, Gemini AI extraction, and alert-matching pipeline.

Runs with zero Redis/Celery dependency (designed for GitHub Actions every 4h or Render):
1. Loads freshly scraped East Africa tenders (`web/data/uganda-tenders.json` + `east-africa-tenders.json`).
2. Upserts new tenders into Postgres (`Rfp` table).
3. If `GEMINI_API_KEY` is set, calls Gemini (`gemini-2.5-flash`) on any tender that hasn't
   been AI-extracted yet to produce real executive summaries, tech stacks, categories,
   budget tiers, complexity, and confidence scores.
4. Evaluates workspace `Alert` rules against newly ingested/extracted tenders and creates
   real in-app `Notification` records for matching workspaces.
"""

import asyncio
import hashlib
import json
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import asyncpg
import httpx

from api.scripts.seed_live_tenders import (
    _infer_categories,
    _infer_tech_stack,
    _infer_tier_and_complexity,
    _load_tenders,
    _parse_iso,
)

GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
GEMINI_ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

VALID_BUDGET_TIERS = {"SMALL", "MEDIUM", "LARGE", "ENTERPRISE"}
VALID_COMPLEXITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}

PROMPT_TEMPLATE = """You are an East African public procurement analyst for ICT firms.
Extract structured intelligence from this tender notice and return ONLY valid JSON (no markdown fences):
{{
  "summary": "2-sentence executive brief explaining scope, buyer, and why an ICT firm would bid.",
  "budget_tier": "SMALL" | "MEDIUM" | "LARGE" | "ENTERPRISE",
  "complexity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "tech_stack": ["up to 4 concrete technology/domain tags"],
  "categories": ["up to 3 procurement categories"],
  "confidence_score": 0.0 to 1.0
}}

Budget tiers: SMALL <$25k, MEDIUM $25k-$250k, LARGE $250k-$2M, ENTERPRISE >$2M.

TENDER NOTICE:
Title: {title}
Buyer: {buyer}
Country: {country}
Method: {method}
Category: {category}
Deadline: {deadline}
Tags: {tags}
"""


async def extract_with_gemini(client: httpx.AsyncClient, api_key: str, item: dict[str, Any]) -> dict[str, Any] | None:
    prompt = PROMPT_TEMPLATE.format(
        title=item.get("title", ""),
        buyer=item.get("buyer", ""),
        country=item.get("country", ""),
        method=item.get("method", "Open Tender"),
        category=item.get("category", "ICT"),
        deadline=item.get("deadline", "Not specified"),
        tags=", ".join(item.get("tags") or []),
    )
    try:
        resp = await client.post(
            GEMINI_ENDPOINT,
            headers={"x-goog-api-key": api_key},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "temperature": 0.2,
                    "responseMimeType": "application/json",
                },
            },
            timeout=25.0,
        )
        if resp.status_code != 200:
            return None
        payload = resp.json()
        text = payload["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(text)
        if not isinstance(parsed, dict):
            return None
        return parsed
    except Exception:
        return None


def _matches_alert(rfp: dict[str, Any], filters: dict[str, Any]) -> bool:
    if not filters or not isinstance(filters, dict):
        return True
    if filters.get("active") is False:
        return False

    country_filter = filters.get("country")
    if country_filter:
        allowed = [country_filter] if isinstance(country_filter, str) else list(country_filter)
        if not any(str(c).lower() == str(rfp.get("country") or "").lower() for c in allowed):
            return False

    budget_filter = filters.get("budgetTier")
    if budget_filter:
        allowed = [budget_filter] if isinstance(budget_filter, str) else list(budget_filter)
        if rfp.get("budgetTier") not in allowed:
            return False

    complexity_filter = filters.get("complexity")
    if complexity_filter:
        allowed = [complexity_filter] if isinstance(complexity_filter, str) else list(complexity_filter)
        if rfp.get("complexity") not in allowed:
            return False

    tech_filter = filters.get("techStack")
    if tech_filter:
        wanted = {str(t).lower() for t in (tech_filter if isinstance(tech_filter, list) else [tech_filter])}
        actual = {str(t).lower() for t in (rfp.get("techStack") or [])}
        if not (wanted & actual):
            return False

    return True


async def run_pipeline(database_url: str, gemini_api_key: str = "") -> dict[str, int]:
    records = _load_tenders()
    from api.db.url import asyncpg_database_url

    conn = await asyncpg.connect(asyncpg_database_url(database_url), statement_cache_size=0)
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    stats = {"processed": 0, "ai_extracted": 0, "notifications_created": 0}
    newly_processed: list[dict[str, Any]] = []

    try:
        existing_rows = await conn.fetch('SELECT id, "sourceUrl", "extractedJson" FROM "Rfp"')
        existing_by_url = {r["sourceUrl"]: r for r in existing_rows}

        async with httpx.AsyncClient() as http_client:
            for item in records:
                url = item["url"].strip()
                title = (item.get("title") or "Untitled Tender").strip()
                buyer = (item.get("buyer") or "Public Procuring Entity").strip()
                country = item["country"]
                region = item["region"]
                tags = [str(t) for t in (item.get("tags") or [])]
                raw_cat = item.get("category")
                method = item.get("method") or "Open Tender"
                source = item.get("source") or "official_portal"
                published_at = _parse_iso(item.get("published"))
                deadline = _parse_iso(item.get("deadline"))

                existing = existing_by_url.get(url)
                already_ai = False
                if existing and existing["extractedJson"]:
                    ej = existing["extractedJson"]
                    if isinstance(ej, str):
                        try:
                            ej = json.loads(ej)
                        except ValueError:
                            ej = {}
                    already_ai = bool(isinstance(ej, dict) and ej.get("ai_provider") == "gemini")

                tech_stack = _infer_tech_stack(title, tags)
                categories = _infer_categories(raw_cat, tags)
                budget_tier, complexity = _infer_tier_and_complexity(title, raw_cat)
                summary = (
                    f"{buyer} ({country}) has issued a {method.lower()} for {title}. "
                    f"Focus areas: {', '.join(tech_stack)}. Source: {source.upper()}."
                )
                confidence = 0.85
                ai_provider = "heuristic"

                if gemini_api_key and not already_ai:
                    ai = await extract_with_gemini(http_client, gemini_api_key, item)
                    if ai:
                        summary = str(ai.get("summary") or summary).strip()
                        if ai.get("budget_tier") in VALID_BUDGET_TIERS:
                            budget_tier = ai["budget_tier"]
                        if ai.get("complexity") in VALID_COMPLEXITIES:
                            complexity = ai["complexity"]
                        if isinstance(ai.get("tech_stack"), list) and ai["tech_stack"]:
                            tech_stack = [str(x)[:40] for x in ai["tech_stack"][:4]]
                        if isinstance(ai.get("categories"), list) and ai["categories"]:
                            categories = [str(x)[:40] for x in ai["categories"][:3]]
                        try:
                            c_val = float(ai.get("confidence_score", 0.9))
                            confidence = max(0.5, min(0.99, c_val))
                        except (TypeError, ValueError):
                            confidence = 0.9
                        ai_provider = "gemini"
                        stats["ai_extracted"] += 1

                raw_text = json.dumps(item, ensure_ascii=False)
                source_hash = hashlib.sha256(f"{url}|{title}|{deadline}".encode("utf-8")).hexdigest()
                extracted_json = json.dumps({
                    "source": source,
                    "method": method,
                    "external_id": item.get("id"),
                    "tags": tags,
                    "tech_stack": tech_stack,
                    "categories": categories,
                    "buyer": buyer,
                    "country": country,
                    "ai_provider": ai_provider,
                    "ai_model": GEMINI_MODEL if ai_provider == "gemini" else None,
                })

                rfp_id = existing["id"] if existing else f"rfp_{secrets.token_hex(10)}"
                await conn.execute(
                    """
                    INSERT INTO "Rfp" (
                        "id", "sourceUrl", "sourceHash", "title", "issuingAgency",
                        "country", "region", "publishedAt", "deadline",
                        "budgetCurrency", "budgetTier", "complexity",
                        "summary", "rawText", "extractedJson",
                        "techStack", "categories", "languagesRequired",
                        "confidenceScore", "status", "createdAt", "updatedAt"
                    ) VALUES (
                        $1, $2, $3, $4, $5,
                        $6, $7, $8, $9,
                        'USD', $10::"BudgetTier", $11::"ComplexityLevel",
                        $12, $13, $14::jsonb,
                        $15, $16, ARRAY['English']::text[],
                        $17, 'COMPLETE'::"RfpStatus", $18, $18
                    )
                    ON CONFLICT ("sourceUrl") DO UPDATE SET
                        "title" = EXCLUDED."title",
                        "issuingAgency" = EXCLUDED."issuingAgency",
                        "country" = EXCLUDED."country",
                        "deadline" = COALESCE(EXCLUDED."deadline", "Rfp"."deadline"),
                        "budgetTier" = EXCLUDED."budgetTier",
                        "complexity" = EXCLUDED."complexity",
                        "summary" = EXCLUDED."summary",
                        "techStack" = EXCLUDED."techStack",
                        "categories" = EXCLUDED."categories",
                        "confidenceScore" = EXCLUDED."confidenceScore",
                        "extractedJson" = EXCLUDED."extractedJson",
                        "status" = 'COMPLETE'::"RfpStatus",
                        "updatedAt" = EXCLUDED."updatedAt"
                    """,
                    rfp_id,
                    url,
                    source_hash,
                    title,
                    buyer,
                    country,
                    region,
                    published_at,
                    deadline,
                    budget_tier,
                    complexity,
                    summary,
                    raw_text,
                    extracted_json,
                    tech_stack,
                    categories,
                    confidence,
                    now,
                )
                stats["processed"] += 1
                if not existing:
                    newly_processed.append({
                        "id": rfp_id,
                        "title": title,
                        "country": country,
                        "budgetTier": budget_tier,
                        "complexity": complexity,
                        "techStack": tech_stack,
                        "issuingAgency": buyer,
                    })

        # Match workspace alerts for any newly discovered tenders
        if newly_processed:
            alerts = await conn.fetch('SELECT id, "workspaceId", name, filters FROM "Alert"')
            for rfp in newly_processed:
                for alert in alerts:
                    f = alert["filters"]
                    if isinstance(f, str):
                        try:
                            f = json.loads(f)
                        except ValueError:
                            f = {}
                    if _matches_alert(rfp, f):
                        notif_id = f"ntf_{secrets.token_hex(10)}"
                        await conn.execute(
                            """
                            INSERT INTO "Notification" ("id", "workspaceId", "alertId", "rfpId", "title", "body", "read", "createdAt")
                            VALUES ($1, $2, $3, $4, $5, $6, false, $7)
                            """,
                            notif_id,
                            alert["workspaceId"],
                            alert["id"],
                            rfp["id"],
                            f"New match for {alert['name']}",
                            f"{rfp['title']} — {rfp['issuingAgency']} ({rfp['country']})",
                            now,
                        )
                        stats["notifications_created"] += 1
    finally:
        await conn.close()

    print(f"Pipeline complete: {stats}")
    return stats


if __name__ == "__main__":
    db_url = os.environ.get("DATABASE_URL", "").strip()
    if not db_url:
        raise SystemExit("DATABASE_URL is required")
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    asyncio.run(run_pipeline(db_url, api_key))

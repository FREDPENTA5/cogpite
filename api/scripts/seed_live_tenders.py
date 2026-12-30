"""Idempotently import real East Africa tenders from web/data/*.json into Postgres.

Reads `web/data/uganda-tenders.json` and `web/data/east-africa-tenders.json`
(maintained daily by `.github/workflows/update-tenders.yml`) and upserts them
into the `Rfp` table so the logged-in dashboard always has live, verified
East Africa procurement opportunities.
"""

import asyncio
import hashlib
import json
import os
import re
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import asyncpg


ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "web" / "data"

TAG_TO_CATEGORY = {
    "ict": "ICT & Digital",
    "software": "Software Development",
    "networking": "Networking & Telecom",
    "hardware": "Hardware & Infrastructure",
    "cybersecurity": "Cybersecurity",
    "cloud": "Cloud & Data Centers",
    "erp": "ERP & Enterprise Systems",
    "consulting": "IT Consulting",
    "data": "Data & Analytics",
}

KEYWORD_TECH = [
    (r"\b(network|switch|router|fibre|fiber|lan|wan|cisco|mikrotik)\b", "Networking"),
    (r"\b(server|virtualization|data center|datacenter|storage|vmware)\b", "Data Center"),
    (r"\b(cloud|aws|azure|saas|hosting)\b", "Cloud"),
    (r"\b(erp|sap|oracle|ifmis|financial management)\b", "ERP"),
    (r"\b(cyber|security|firewall|siem|soc|audit)\b", "Cybersecurity"),
    (r"\b(software|portal|web|application|mobile|api|system)\b", "Web & Software"),
    (r"\b(laptop|desktop|tablet|printer|hardware|ups|workstation)\b", "Enterprise Hardware"),
    (r"\b(gis|bi|analytics|database|sql|warehouse)\b", "Data & Analytics"),
    (r"\b(cctv|biometric|access control|surveillance)\b", "Security Systems"),
    (r"\b(telecommunication|telecom|voip|pbx|internet|isp)\b", "Telecoms"),
]


def _parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is not None:
            dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt
    except ValueError:
        return None


def _infer_tech_stack(title: str, tags: list[str]) -> list[str]:
    found: list[str] = []
    text = f"{title} {' '.join(tags)}".lower()
    for pattern, label in KEYWORD_TECH:
        if re.search(pattern, text) and label not in found:
            found.append(label)
    if not found:
        found.append("ICT Systems")
    return found[:4]


def _infer_categories(raw_category: str | None, tags: list[str]) -> list[str]:
    cats: list[str] = []
    for t in tags:
        mapped = TAG_TO_CATEGORY.get(t.lower())
        if mapped and mapped not in cats:
            cats.append(mapped)
    if raw_category and raw_category.strip() and raw_category.strip() not in cats:
        cats.append(raw_category.strip())
    return cats[:4] or ["ICT & Digital"]


def _infer_tier_and_complexity(title: str, category: str | None) -> tuple[str, str]:
    t = f"{title} {category or ''}".lower()
    if any(k in t for k in ("national", "enterprise", "data center", "core switch", "erp", "backbone", "virtualization", "ifmis")):
        return "ENTERPRISE", "HIGH"
    if any(k in t for k in ("framework", "system", "installation", "commissioning", "portal", "software", "security", "infrastructure")):
        return "LARGE", "MEDIUM"
    if any(k in t for k in ("maintenance", "consultancy", "support", "licensing", "subscription")):
        return "MEDIUM", "MEDIUM"
    return "SMALL", "LOW"


def _load_tenders() -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    seen_urls: set[str] = set()

    ug_path = DATA_DIR / "uganda-tenders.json"
    if ug_path.exists():
        ug_data = json.loads(ug_path.read_text(encoding="utf-8"))
        for item in ug_data.get("tenders", []):
            url = (item.get("url") or "").strip()
            if not url or url in seen_urls:
                continue
            seen_urls.add(url)
            records.append({**item, "country": "Uganda", "region": "East Africa"})

    ea_path = DATA_DIR / "east-africa-tenders.json"
    if ea_path.exists():
        ea_data = json.loads(ea_path.read_text(encoding="utf-8"))
        for country_key, block in (ea_data.get("countries") or {}).items():
            country_name = country_key.strip().title()
            for item in block.get("tenders", []):
                url = (item.get("url") or "").strip()
                if not url or url in seen_urls:
                    continue
                seen_urls.add(url)
                records.append({**item, "country": country_name, "region": "East Africa"})

    return records


def _cuid() -> str:
    return "rfp_" + secrets.token_hex(10)


async def import_tenders(database_url: str) -> int:
    records = _load_tenders()
    if not records:
        print("No tender records found in web/data/*.json")
        return 0

    from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

    parts = urlsplit(database_url)
    clean_query = urlencode(
        [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
         if k not in {"connection_limit", "pool_timeout", "pgbouncer", "schema", "connect_timeout", "socket_timeout"}]
    )
    clean_url = urlunsplit((parts.scheme, parts.netloc, parts.path, clean_query, parts.fragment))
    conn = await asyncpg.connect(clean_url, statement_cache_size=0)
    upserted = 0
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    try:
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
            tech_stack = _infer_tech_stack(title, tags)
            categories = _infer_categories(raw_cat, tags)
            budget_tier, complexity = _infer_tier_and_complexity(title, raw_cat)

            summary = (
                f"{buyer} ({country}) has issued a {method.lower()} for {title}. "
                f"Focus areas: {', '.join(tech_stack)}. Source: {source.upper()}."
            )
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
            })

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
                    "summary" = EXCLUDED."summary",
                    "techStack" = EXCLUDED."techStack",
                    "categories" = EXCLUDED."categories",
                    "status" = 'COMPLETE'::"RfpStatus",
                    "updatedAt" = EXCLUDED."updatedAt"
                """,
                _cuid(),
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
                0.88,
                now,
            )
            upserted += 1
    finally:
        await conn.close()

    print(f"Upserted {upserted} real East Africa tenders into Rfp table.")
    return upserted


if __name__ == "__main__":
    db_url = os.environ.get("DATABASE_URL", "").strip()
    if not db_url:
        raise SystemExit("DATABASE_URL is required")
    asyncio.run(import_tenders(db_url))

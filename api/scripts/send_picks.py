"""Email each person the new tenders that fit their company, with the reason for each.

Goes to people who chose a daily or weekly summary in Settings. Sends only when the
`daily-picks` feature flag is on. Set PICKS_ONLY_TO to one of those addresses to send a
single test email, which ignores the flag and is not recorded.
"""
from __future__ import annotations

import asyncio
import html
import json
import os
from datetime import datetime, timedelta, timezone

import asyncpg

from api.app import mailer
from api.app.matching import fit
from api.app.matching.dedupe import unique

LIMIT = 5
REMEMBER = 200

PEOPLE = """
    SELECT u.id, u.email, u."notificationPrefs", w."matchProfile"
    FROM "User" u JOIN "Workspace" w ON w.id = u."workspaceId"
    WHERE u."notificationPrefs"->>'digest' IN ('daily', 'weekly') AND w."matchProfile" IS NOT NULL
"""
# Title, country and deadline only, so the email never gives away what unpaid plans cannot see.
# Buyer is read to spot repeats and is not put in the email.
TENDERS = """
    SELECT id, title, country, deadline, "issuingAgency" FROM "Rfp"
    WHERE status = 'COMPLETE' AND deadline > $1 ORDER BY deadline
"""
REMEMBER_SENT = """
    UPDATE "User" SET "notificationPrefs" = "notificationPrefs" || $1::jsonb WHERE id = $2
"""


def _json(value) -> dict:
    return (json.loads(value) if isinstance(value, str) else value) or {}


def picks(tenders: list, profile: dict, already: set, now: datetime) -> list:
    skipped = set(profile.get("skipped") or [])
    found = []
    for tender in tenders:
        if tender["id"] in skipped or tender["id"] in already:
            continue
        match = fit.assess(tender["title"], tender["country"], tender["deadline"], profile, now)
        if match["level"]:
            found.append((tender, match))
    found.sort(key=lambda pair: (-pair[1]["score"], pair[0]["deadline"]))
    return found[:LIMIT]


def render(found: list) -> tuple[str, str, str]:
    site = mailer.frontend_url()
    settings = f"{site}/dashboard/settings?tab=notifications"
    subject = "1 new tender fits your company" if len(found) == 1 else f"{len(found)} new tenders fit your company"
    rows = [
        (t["title"], f"Closes {t['deadline']:%d %b %Y}. {'. '.join(m['reasons'][:2])}.", f"{site}/dashboard/tender/{t['id']}")
        for t, m in found
    ]
    text = "\n\n".join(f"{title}\n{why}\n{link}" for title, why, link in rows)
    text += f"\n\nChange or stop these emails: {settings}"
    items = "".join(
        f'<p style="margin:0 0 20px"><a href="{html.escape(link)}" style="color:#18181b;font-weight:600">{html.escape(title)}</a>'
        f'<br><span style="color:#5f606a">{html.escape(why)}</span></p>'
        for title, why, link in rows
    )
    body = (
        '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#18181b">'
        f'<h1 style="font-size:20px;font-weight:600">{html.escape(subject)}</h1>{items}'
        f'<p style="font-size:12px;color:#888"><a href="{html.escape(settings)}">Change or stop these emails</a></p></div>'
    )
    return subject, text, body


async def run(conn, send=mailer.send_email, only_to: str = "", now: datetime | None = None) -> int:
    if not only_to and not await conn.fetchval('SELECT enabled FROM "FeatureFlag" WHERE key = \'daily-picks\''):
        print("daily-picks flag is off, nothing sent")
        return 0
    now = now or datetime.now(timezone.utc)
    stored = now.replace(tzinfo=None)  # the database keeps UTC without a zone
    tenders = unique(list(await conn.fetch(TENDERS, stored)), get=lambda row, key: row[key])
    sent = failed = 0
    for person in await conn.fetch(PEOPLE):
        if only_to and person["email"] != only_to:
            continue
        prefs = _json(person["notificationPrefs"])
        last = prefs.get("lastPicksAt")
        wait = timedelta(days=6) if prefs.get("digest") == "weekly" else timedelta(hours=20)
        if not only_to and last and now - datetime.fromisoformat(last) < wait:
            continue
        already = set() if only_to else set(prefs.get("sentPicks") or [])
        found = picks(tenders, _json(person["matchProfile"]), already, now)
        if not found:
            continue
        subject, text, body = render(found)
        if not await send(person["email"], subject, text, body):
            failed += 1
            continue
        sent += 1
        if not only_to:
            memory = [*(prefs.get("sentPicks") or []), *(t["id"] for t, _ in found)][-REMEMBER:]
            await conn.execute(REMEMBER_SENT, json.dumps({"sentPicks": memory, "lastPicksAt": now.isoformat()}), person["id"])
    print(f"sent {sent}, failed {failed}")
    if failed:
        raise SystemExit(1)
    if only_to and not sent:
        raise SystemExit("No test sent: does that address have a daily or weekly summary on, and open matches?")
    return sent


async def main() -> None:
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url or not mailer.email_enabled():
        raise SystemExit("DATABASE_URL, RESEND_API_KEY and EMAIL_FROM are required")
    from api.db.url import asyncpg_database_url

    conn = await asyncpg.connect(asyncpg_database_url(url), statement_cache_size=0)
    try:
        await run(conn, only_to=os.environ.get("PICKS_ONLY_TO", "").strip().lower())
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())

"""Email the weekly tender digest.

Sends only when the `weekly-digest` feature flag is on. Set DIGEST_ONLY_TO to a subscribed
address to send a single test email, which ignores the flag and does not count as a send.
"""
from __future__ import annotations

import asyncio
import html
import os
from datetime import datetime, timedelta, timezone

import asyncpg

from api.app import mailer

ALL = "All East Africa"
LIMIT = 10
# Title, country and deadline only: agency, summary and source link are what subscribers pay for.
TENDERS = """
    SELECT title, country, deadline FROM "Rfp"
    WHERE status = 'COMPLETE' AND deadline > $1 AND ($2::text IS NULL OR lower(country) = lower($2))
    ORDER BY "createdAt" DESC LIMIT $3
"""


def render(market: str, tenders: list, token: str) -> tuple[str, str, str]:
    site = mailer.frontend_url()
    stop = f"{site}/unsubscribe?token={token}"
    lines = [(t["title"], f"{t['country'] or 'East Africa'}, closes {t['deadline']:%d %b %Y}") for t in tenders]
    subject = f"This week's ICT tenders: {market}"
    text = "\n\n".join(f"{title}\n{meta}" for title, meta in lines)
    text += f"\n\nSee details: {site}/signup\n\nUnsubscribe: {stop}"
    items = "".join(
        f'<p style="margin:0 0 16px"><strong>{html.escape(title)}</strong><br>'
        f'<span style="color:#666">{html.escape(meta)}</span></p>'
        for title, meta in lines
    )
    body = (
        '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#111">'
        f'<h1 style="font-size:20px">{html.escape(subject)}</h1>{items}'
        f'<p><a href="{html.escape(site)}/signup">See tender details on Cogpite</a></p>'
        f'<p style="font-size:12px;color:#888">You asked for this digest on cogpite.com. '
        f'<a href="{html.escape(stop)}">Unsubscribe</a></p></div>'
    )
    return subject, text, body


async def run(conn, send=mailer.send_email, only_to: str = "") -> int:
    if not only_to and not await conn.fetchval('SELECT enabled FROM "FeatureFlag" WHERE key = \'weekly-digest\''):
        print("weekly-digest flag is off, nothing sent")
        return 0
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    people = await conn.fetch(
        'SELECT email, market, "unsubscribeToken", "lastSentAt" FROM "DigestSubscriber" WHERE "unsubscribedAt" IS NULL AND "confirmedAt" IS NOT NULL'
    )
    sent = failed = 0
    for person in people:
        if only_to:
            if person["email"] != only_to:
                continue
        elif person["lastSentAt"] and now - person["lastSentAt"] < timedelta(days=6):
            continue
        market = person["market"]
        tenders = await conn.fetch(TENDERS, now, None if market == ALL else market, LIMIT)
        if not tenders:
            continue
        subject, text, body = render(market, tenders, person["unsubscribeToken"])
        if not await send(person["email"], subject, text, body):
            failed += 1
            continue
        sent += 1
        if not only_to:
            await conn.execute('UPDATE "DigestSubscriber" SET "lastSentAt" = $1 WHERE email = $2', now, person["email"])
    print(f"sent {sent}, failed {failed}")
    if failed:
        raise SystemExit(1)
    if only_to and not sent:
        raise SystemExit("No test sent: is that address subscribed, with open tenders in its market?")
    return sent


async def main() -> None:
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url or not mailer.email_enabled():
        raise SystemExit("DATABASE_URL, RESEND_API_KEY and EMAIL_FROM are required")
    from api.db.url import asyncpg_database_url

    conn = await asyncpg.connect(asyncpg_database_url(url), statement_cache_size=0)
    try:
        await run(conn, only_to=os.environ.get("DIGEST_ONLY_TO", "").strip().lower())
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())

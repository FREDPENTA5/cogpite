import asyncio
import json
import sys
import types
from datetime import datetime, timedelta, timezone

from api.app.matching.dedupe import unique

NOW = datetime(2026, 12, 28, 4, tzinfo=timezone.utc)
DAY = datetime(2027, 1, 7, 12)


def _t(i, title, buyer="ICT Authority", deadline=DAY):
    return {"id": i, "title": title, "issuingAgency": buyer, "country": "Kenya", "deadline": deadline}


def test_near_identical_tenders_show_once():
    base = "Hardware, Analysts Computer, Security Software and Technology Tools"
    twin = "Hardware, Analysts Computer, SOC-Security Software and Technology tools"
    get = lambda row, key: row[key]
    assert [t["id"] for t in unique([_t("a", base), _t("b", twin)], get=get)] == ["a"]
    assert [t["id"] for t in unique([_t("a", base), _t("b", twin)], keep={"b"}, get=get)] == ["b"]
    # Lots, other buyers and other closing days stay.
    for other in (_t("c", base + " Lot 2"), _t("c", base, buyer="Treasury"), _t("c", base, deadline=DAY + timedelta(days=1))):
        assert len(unique([_t("a", base), other], get=get)) == 2


def test_picks_respect_flag_and_never_repeat():
    sys.modules.setdefault("asyncpg", types.ModuleType("asyncpg"))
    from api.scripts.send_picks import run

    class Conn:
        enabled = False
        prefs = {"digest": "daily"}
        outbox = []

        async def fetchval(self, query):
            return self.enabled

        async def fetch(self, query, *args):
            if '"User"' in query:
                return [{"id": "u", "email": "a@b.co", "notificationPrefs": json.dumps(self.prefs),
                         "matchProfile": json.dumps({"services": ["cybersecurity"], "countries": ["Kenya"]})}]
            return [_t("t1", "Supply of a perimeter firewall <x>", buyer="Secret Buyer")]

        async def execute(self, query, patch, user_id):
            self.prefs = {**self.prefs, **json.loads(patch)}

    conn = Conn()

    async def send(to, subject, text, body):
        assert "Secret Buyer" not in text + body and "&lt;x&gt;" in body and "Matches your cybersecurity" in text
        conn.outbox.append(subject)
        return True

    assert asyncio.run(run(conn, send, now=NOW)) == 0
    conn.enabled = True
    assert asyncio.run(run(conn, send, now=NOW)) == 1
    assert asyncio.run(run(conn, send, now=NOW + timedelta(days=1))) == 0
    assert conn.outbox == ["1 new tender fits your company"]

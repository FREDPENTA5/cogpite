def test_subscribe_saves_once_without_an_account(client, db):
    for market in ("Uganda", "Kenya"):
        res = client.post("/digest/subscribe", json={"email": " Jane@Example.com ", "market": market})
        assert res.json() == {"subscribed": True, "emailEnabled": False}
    assert [(r.email, r.market) for r in db.digestsubscriber.rows] == [("jane@example.com", "Kenya")]
    assert db.user.rows == []


def test_subscribe_rejects_bad_input_and_limits_repeats(client, db):
    assert client.post("/digest/subscribe", json={"email": "nope"}).status_code == 422
    assert client.post("/digest/subscribe", json={"email": "a@b.co", "market": "Mars"}).status_code == 422
    for i in range(10):
        client.post("/digest/subscribe", json={"email": f"u{i}@example.com"})
    assert client.post("/digest/subscribe", json={"email": "z@example.com"}).status_code == 429


def test_unsubscribe_and_resubscribe(client, db):
    client.post("/digest/subscribe", json={"email": "a@b.co"})
    client.post("/digest/unsubscribe", json={"token": "wrong"})
    assert db.digestsubscriber.rows[0].unsubscribedAt is None
    client.post("/digest/unsubscribe", json={"token": "tok"})
    assert db.digestsubscriber.rows[0].unsubscribedAt
    client.post("/digest/subscribe", json={"email": "a@b.co"})
    assert db.digestsubscriber.rows[0].unsubscribedAt
    client.post("/digest/confirm", json={"token": "tok"})
    assert db.digestsubscriber.rows[0].unsubscribedAt is None


def test_sender_respects_flag_test_mode_and_weekly_guard():
    import asyncio
    import sys
    import types
    from datetime import datetime

    sys.modules.setdefault("asyncpg", types.ModuleType("asyncpg"))
    from api.scripts.send_digest import run

    class Conn:
        enabled, sent_at, outbox = False, None, []

        async def fetchval(self, query):
            return self.enabled

        async def fetch(self, query, *args):
            if "DigestSubscriber" in query:
                return [{"email": "a@b.co", "market": "Uganda", "unsubscribeToken": "tok", "lastSentAt": self.sent_at}]
            return [{"title": "Servers <x>", "country": "Uganda", "deadline": datetime(2027, 1, 5)}]

        async def execute(self, query, when, email):
            self.sent_at = when

    conn = Conn()

    async def send(to, subject, text, body):
        assert "unsubscribe?token=tok" in text and "Servers &lt;x&gt;" in body
        conn.outbox.append(to)
        return True

    assert asyncio.run(run(conn, send)) == 0
    assert asyncio.run(run(conn, send, only_to="a@b.co")) == 1 and conn.sent_at is None
    conn.enabled = True
    assert asyncio.run(run(conn, send)) == 1
    assert asyncio.run(run(conn, send)) == 0

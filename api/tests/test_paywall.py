from datetime import datetime, timedelta, timezone


async def _flag(db, key, **data):
    await db.featureflag.create(data={"key": key, "enabled": True, "onFor": [], "offFor": [], **data})


def _setup(db, make_account, **flag):
    import asyncio

    account = make_account()
    asyncio.run(db.rfp.create(data={"id": "r1", "title": "Servers", "summary": "secret summary",
                                    "issuingAgency": "secret agency", "sourceUrl": "https://secret"}))
    return account


def test_unpaid_workspace_sees_only_the_teaser(client, db, make_account):
    import asyncio

    a = _setup(db, make_account)
    assert client.get("/rfps/r1", headers=a["headers"]).json()["summary"] == "secret summary"

    asyncio.run(_flag(db, "lock-unpaid"))
    for body in (client.get("/rfps/r1", headers=a["headers"]).json(),
                 client.get("/rfps", headers=a["headers"]).json()["data"][0]):
        assert body["locked"] and body["title"] == "Servers"
        assert "secret" not in str(body) and "full tender text" not in str(body)

    client.post("/rfps/r1/save", headers=a["headers"])
    assert "secret" not in client.get("/rfps/saved/list", headers=a["headers"]).text
    assert client.patch("/rfps/r1/notes", json={"notes": "x"}, headers=a["headers"]).status_code == 402


def test_paying_unlocks_and_expiry_locks_again(client, db, make_account):
    import asyncio

    a = _setup(db, make_account)
    asyncio.run(_flag(db, "lock-unpaid"))
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    workspace.planExpiresAt = datetime.now(timezone.utc) + timedelta(days=1)
    assert client.get("/rfps/r1", headers=a["headers"]).json()["summary"] == "secret summary"
    workspace.planExpiresAt = datetime.now(timezone.utc) - timedelta(days=1)
    assert client.get("/rfps/r1", headers=a["headers"]).json()["locked"]


def test_promo_price_follows_the_flag_and_overrides(client, db, make_account):
    import asyncio

    a = make_account()

    def price():
        plans = client.get("/billing/options", headers=a["headers"]).json()["mobileMoney"]["plans"]
        return plans["LOCAL_SCOUT"]["amountUgx"], plans["ENTERPRISE_HUNTER"]["amountUgx"]

    assert price() == (365_000, 1_850_000)
    asyncio.run(_flag(db, "local-scout-200k"))
    assert price() == (200_000, 1_850_000)
    db.featureflag.rows[0].offFor = [a["user"]["workspaceId"]]
    assert price() == (365_000, 1_850_000)

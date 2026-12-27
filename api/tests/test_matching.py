import asyncio
from datetime import datetime, timedelta, timezone

from api.app.matching import fit

NOW = datetime(2026, 12, 27, tzinfo=timezone.utc)
PROFILE = {"services": ["networking"], "countries": ["Uganda"]}
BUDGET = {"status": "COMPLETE", "budgetMin": 5, "budgetMax": 9, "summary": "secret", "issuingAgency": "Parliament",
          "sourceUrl": "https://x.test", "confidenceScore": 0.9}


def test_water_projects_are_not_ict():
    title = "Civil works and last mile connectivity for Sindo water supply project"
    assert fit.is_noise(title) and fit.services_in(title) == []
    assert not fit.is_noise("Supply of laptops for the water authority")


def test_fit_explains_itself():
    a = fit.assess("Supply of network switches", "Uganda", NOW + timedelta(days=20), PROFILE, NOW)
    assert a["level"] == "strong" and "Matches your networks & connectivity" in a["reasons"]
    urgent = fit.assess("Supply of network switches", "Kenya", NOW + timedelta(days=2), PROFILE, NOW)
    assert urgent["level"] == "possible" and "Only 2 days to prepare" in urgent["cautions"]
    assert fit.assess("Supply of medical equipment", "Uganda", None, {"services": ["hardware"]}, NOW)["level"] is None


def _rfp(db, rfp_id, title, days=20):
    asyncio.run(db.rfp.create(data={
        "id": rfp_id, "title": title, "country": "Uganda",
        "deadline": datetime.now(timezone.utc) + timedelta(days=days), **BUDGET,
    }))


def _flag(db, key):
    asyncio.run(db.featureflag.create(data={"key": key, "enabled": True, "onFor": [], "offFor": []}))


def test_today_ranks_matches_and_skip_removes_them(client, make_account, db):
    a = make_account()
    _rfp(db, "r1", "Supply of network switches")
    _rfp(db, "r2", "Supply of laptops")
    _rfp(db, "r3", "Last mile connectivity water supply project")
    assert client.put("/rfps/profile", json={"services": [], "countries": []}, headers=a["headers"]).status_code == 422
    client.put("/rfps/profile", json={"services": ["networking"], "countries": ["Uganda"]}, headers=a["headers"])
    body = client.get("/rfps/today", headers=a["headers"]).json()
    assert [r["id"] for r in body["matches"]] == ["r1"] and [r["id"] for r in body["others"]] == ["r2"]
    client.post("/rfps/r1/skip", headers=a["headers"])
    assert client.get("/rfps/today", headers=a["headers"]).json()["matches"] == []


def test_pipeline_stage(client, make_account, db):
    a = make_account()
    _rfp(db, "r1", "Supply of network switches")
    patch = lambda stage: client.patch("/rfps/r1/stage", json={"stage": stage}, headers=a["headers"]).status_code
    assert patch("PREPARING") == 409
    client.post("/rfps/r1/save", headers=a["headers"])
    assert patch("nonsense") == 422 and patch("PREPARING") == 200
    assert client.get("/rfps/r1", headers=a["headers"]).json()["stage"] == "PREPARING"


def test_locked_workspace_gets_reasons_but_no_locked_fields(client, make_account, db):
    a = make_account()
    _rfp(db, "r1", "Supply of network switches")
    _rfp(db, "r2", "Supply of network routers", days=25)
    _flag(db, "lock-unpaid")
    client.put("/rfps/profile", json={"services": ["networking"], "countries": ["Uganda"]}, headers=a["headers"])
    res = client.get("/rfps/today", headers=a["headers"])
    assert "secret" not in res.text and "Parliament" not in res.text and "x.test" not in res.text
    assert res.json()["matches"][0]["fit"]["reasons"]

    _flag(db, "weekly-unlock")  # one best match opens, the other stays locked
    matches = client.get("/rfps/today", headers=a["headers"]).json()["matches"]
    assert [bool(m.get("locked")) for m in matches] == [False, True]
    assert client.get("/rfps/r1", headers=a["headers"]).json()["summary"] == "secret"
    assert client.get("/rfps/r2", headers=a["headers"]).json()["locked"]

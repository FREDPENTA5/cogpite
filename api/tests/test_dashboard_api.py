"""The dashboard pages (RFP feed, saved, alerts, analytics, billing) against the API they call."""
import asyncio
import hashlib
import hmac
import json
import time
from datetime import datetime, timezone

import pytest
import stripe

from api.app.billing import stripe_setup


def run(coro):
    return asyncio.run(coro)


def seed_rfp(db, title="Fibre backbone tender", **fields):
    return run(db.rfp.create({"title": title, **fields}))


# ── RFP feed ───────────────────────────────────────────────────────────────────

def test_rfp_routes_need_a_session(client):
    assert client.get("/rfps").status_code == 401
    assert client.get("/rfps/saved/list").status_code == 401
    assert client.post("/rfps/x/save").status_code == 401
    assert client.get("/rfps/meta/categories").status_code == 401
    assert client.get("/rfps/meta/analytics").status_code == 401


def test_list_flags_saved_per_workspace_and_drops_raw_text(client, make_account, db):
    a = make_account("a@example.com", workspace="Alpha")
    b = make_account("b@example.com", workspace="Beta")
    first, second = seed_rfp(db, "One"), seed_rfp(db, "Two")

    assert client.post(f"/rfps/{first.id}/save", headers=a["headers"]).json() == {"saved": True}

    mine = {r["id"]: r for r in client.get("/rfps", headers=a["headers"]).json()["data"]}
    assert mine[first.id]["saved"] is True and mine[first.id]["isSaved"] is True
    assert mine[second.id]["saved"] is False
    assert all("rawText" not in r for r in mine.values())

    theirs = client.get("/rfps", headers=b["headers"]).json()["data"]
    assert [r["saved"] for r in theirs] == [False, False]

    assert client.get(f"/rfps/{first.id}", headers=a["headers"]).json()["saved"] is True
    assert client.get(f"/rfps/{first.id}", headers=b["headers"]).json()["saved"] is False


def test_save_toggles_and_unknown_rfp_is_404(client, make_account, db):
    a = make_account()
    rfp = seed_rfp(db)
    assert client.post(f"/rfps/{rfp.id}/save", headers=a["headers"]).json() == {"saved": True}
    assert len(db.savedrfp.rows) == 1
    assert client.post(f"/rfps/{rfp.id}/save", headers=a["headers"]).json() == {"saved": False}
    assert db.savedrfp.rows == []
    assert client.post("/rfps/nope/save", headers=a["headers"]).status_code == 404
    assert client.get("/rfps/nope", headers=a["headers"]).status_code == 404


def test_team_notes_belong_to_the_workspace_and_need_a_saved_rfp(client, make_account, db):
    a = make_account("a@example.com", workspace="Alpha")
    b = make_account("b@example.com", workspace="Beta")
    rfp = seed_rfp(db)

    unsaved = client.patch(f"/rfps/{rfp.id}/notes", json={"notes": "call the buyer"}, headers=a["headers"])
    assert unsaved.status_code == 409 and "Save this RFP" in unsaved.json()["detail"]
    assert client.patch("/rfps/nope/notes", json={"notes": "x"}, headers=a["headers"]).status_code == 404
    assert client.get(f"/rfps/{rfp.id}", headers=a["headers"]).json()["notes"] is None

    client.post(f"/rfps/{rfp.id}/save", headers=a["headers"])
    saved = client.patch(f"/rfps/{rfp.id}/notes", json={"notes": "  call the buyer  "}, headers=a["headers"])
    assert saved.status_code == 200 and saved.json() == {"notes": "call the buyer"}
    assert client.get(f"/rfps/{rfp.id}", headers=a["headers"]).json()["notes"] == "call the buyer"
    assert db.savedrfp.rows[0].notes == "call the buyer"

    # another workspace neither sees them nor can write to them
    assert client.get(f"/rfps/{rfp.id}", headers=b["headers"]).json()["notes"] is None
    assert client.patch(f"/rfps/{rfp.id}/notes", json={"notes": "mine"}, headers=b["headers"]).status_code == 409
    assert db.savedrfp.rows[0].notes == "call the buyer"

    assert client.patch(f"/rfps/{rfp.id}/notes", json={"notes": "   "}, headers=a["headers"]).json() == {"notes": None}
    assert client.patch(f"/rfps/{rfp.id}/notes", json={"notes": "x" * 10001}, headers=a["headers"]).status_code == 422


def test_saved_list_returns_only_my_workspace(client, make_account, db):
    a = make_account("a@example.com", workspace="Alpha")
    b = make_account("b@example.com", workspace="Beta")
    rfp = seed_rfp(db)
    client.post(f"/rfps/{rfp.id}/save", headers=a["headers"])
    assert len(client.get("/rfps/saved/list", headers=a["headers"]).json()) == 1
    assert client.get("/rfps/saved/list", headers=b["headers"]).json() == []


def test_feed_pages_with_a_cursor(client, make_account, db):
    a = make_account()
    for n in range(25):
        seed_rfp(db, f"Tender {n:02d}")
    first = client.get("/rfps", headers=a["headers"]).json()
    assert len(first["data"]) == 20 and first["nextCursor"] == first["data"][-1]["id"]
    assert first["data"][0]["title"] == "Tender 24"  # newest first
    second = client.get(f"/rfps?cursor={first['nextCursor']}", headers=a["headers"]).json()
    assert [r["title"] for r in second["data"]] == [f"Tender {n:02d}" for n in range(4, -1, -1)]
    assert second["nextCursor"] is None


def test_filters_narrow_the_feed(client, make_account, db):
    a = make_account()
    seed_rfp(db, "Small UG", budgetTier="SMALL", complexity="LOW", country="Uganda", categories=["Cloud"], techStack=["AWS"])
    seed_rfp(db, "Large KE", budgetTier="LARGE", complexity="HIGH", country="Kenya", categories=["Security"], techStack=["Azure"])
    seed_rfp(db, "Medium UG", budgetTier="MEDIUM", complexity="HIGH", country="Uganda", categories=["Cloud", "ERP"], techStack=[])

    def titles(query):
        res = client.get(f"/rfps?{query}", headers=a["headers"])
        assert res.status_code == 200, res.text
        return sorted(r["title"] for r in res.json()["data"])

    assert titles("budgetTier=SMALL&budgetTier=LARGE") == ["Large KE", "Small UG"]
    assert titles("complexity=HIGH") == ["Large KE", "Medium UG"]
    assert titles("country=uganda") == ["Medium UG", "Small UG"]
    assert titles("categories=Cloud") == ["Medium UG", "Small UG"]
    assert titles("categories=ERP&categories=Security") == ["Large KE", "Medium UG"]
    assert titles("techStack=Azure") == ["Large KE"]
    assert titles("country=Uganda&complexity=HIGH") == ["Medium UG"]
    assert len(titles("")) == 3


def test_bad_filter_values_are_422_not_500(client, make_account):
    a = make_account()
    res = client.get("/rfps?budgetTier=HUGE", headers=a["headers"])
    assert res.status_code == 422 and res.json()["detail"]["field"] == "budgetTier"
    assert client.get("/rfps?complexity=meh", headers=a["headers"]).status_code == 422
    assert client.get("/rfps?deadline_before=tomorrow", headers=a["headers"]).status_code == 422
    assert client.get("/rfps?deadline_before=2026-12-31", headers=a["headers"]).status_code == 200


def test_deadline_filter(client, make_account, db):
    a = make_account()
    seed_rfp(db, "Soon", deadline=datetime(2026, 12, 20, tzinfo=timezone.utc))
    seed_rfp(db, "Later", deadline=datetime(2027, 3, 1, tzinfo=timezone.utc))
    seed_rfp(db, "Undated")
    res = client.get("/rfps?deadline_before=2026-12-31T00:00:00Z", headers=a["headers"]).json()["data"]
    assert [r["title"] for r in res] == ["Soon"]


def test_text_search_still_honours_other_filters(client, make_account, db):
    a = make_account()
    one = seed_rfp(db, "Cloud migration", country="Uganda")
    two = seed_rfp(db, "Cloud hosting", country="Kenya")
    seed_rfp(db, "Road works", country="Uganda")
    db.raw_results.append([{"id": one.id}, {"id": two.id}])
    res = client.get("/rfps?q=cloud&country=Uganda", headers=a["headers"]).json()["data"]
    assert [r["title"] for r in res] == ["Cloud migration"]


# ── Alerts ─────────────────────────────────────────────────────────────────────

def test_alert_accepts_what_the_form_sends_and_returns_what_the_page_reads(client, make_account, db):
    a = make_account()
    res = client.post("/alerts", headers=a["headers"], json={
        "name": "  Uganda cloud  ",
        "filters": {"budgetTier": "SMALL", "complexity": "LOW", "country": "Uganda", "techStack": ["AWS"]},
    })
    assert res.status_code == 200, res.text
    alert = res.json()
    assert alert["name"] == "Uganda cloud"
    assert alert["active"] is True and alert["recentMatches"] == 0
    assert alert["filters"] == {"budgetTier": ["SMALL"], "complexity": ["LOW"], "country": "Uganda", "techStack": ["AWS"]}

    several = client.post("/alerts", headers=a["headers"], json={"name": "Two tiers", "filters": {"budgetTier": ["SMALL", "LARGE"]}})
    assert several.status_code == 200 and several.json()["filters"]["budgetTier"] == ["SMALL", "LARGE"]


def test_alert_needs_a_name(client, make_account):
    a = make_account()
    assert client.post("/alerts", headers=a["headers"], json={"name": "   ", "filters": {}}).status_code == 422


def test_toggle_returns_the_whole_alert_so_the_card_keeps_its_details(client, make_account, db):
    a = make_account()
    created = client.post("/alerts", headers=a["headers"], json={"name": "Watch", "filters": {"country": "Kenya"}}).json()
    run(db.notification.create({"workspaceId": a["user"]["workspaceId"], "alertId": created["id"], "title": "New match"}))

    paused = client.patch(f"/alerts/{created['id']}/toggle", json={"active": False}, headers=a["headers"]).json()
    assert paused["id"] == created["id"] and paused["name"] == "Watch"
    assert paused["active"] is False
    assert paused["filters"] == {"country": "Kenya"}  # the pause flag is not a filter
    assert paused["recentMatches"] == 1

    listed = client.get("/alerts", headers=a["headers"]).json()
    assert listed[0]["active"] is False and listed[0]["recentMatches"] == 1
    resumed = client.patch(f"/alerts/{created['id']}/toggle", json={"active": True}, headers=a["headers"]).json()
    assert resumed["active"] is True


# ── Analytics and categories ───────────────────────────────────────────────────

def test_analytics_has_every_series_the_page_reads(client, make_account):
    a = make_account()
    body = client.get("/rfps/meta/analytics", headers=a["headers"]).json()
    for key in ("by_budget_tier", "by_complexity", "by_country", "by_category", "rfps_over_time",
                "top_agencies", "avg_confidence", "deadline_this_week", "total_complete"):
        assert key in body, key


# ── Tender import dashboard ────────────────────────────────────────────────────

def test_tender_stats_need_a_session_and_sync_needs_an_admin(client, make_account, db):
    assert client.get("/tenders/stats").status_code == 401
    assert client.post("/tenders/sync").status_code == 401

    a = make_account()
    seed_rfp(db, status="PENDING")
    seed_rfp(db, status="COMPLETE")
    stats = client.get("/tenders/stats", headers=a["headers"]).json()
    assert stats["by_status"] == {"pending": 1, "processing": 0, "complete": 1} and stats["total_imported"] == 2

    next(u for u in db.user.rows if u.id == a["user"]["id"]).role = "MEMBER"
    assert client.post("/tenders/sync", headers=a["headers"]).status_code == 403


# ── Billing ────────────────────────────────────────────────────────────────────

@pytest.fixture
def stripe_on(monkeypatch):
    monkeypatch.setattr(stripe, "api_key", "sk_test_fake")
    monkeypatch.setitem(stripe_setup.PLANS["ENTERPRISE_HUNTER"], "price_id", "price_enterprise")
    monkeypatch.setitem(stripe_setup.PLANS["LOCAL_SCOUT"], "price_id", "price_local")
    calls = {}

    class Result:
        url = "https://stripe.test/session"

    def fake_checkout(**kwargs):
        calls["checkout"] = kwargs
        return Result()

    def fake_portal(**kwargs):
        calls["portal"] = kwargs
        return Result()

    monkeypatch.setattr(stripe.checkout.Session, "create", fake_checkout)
    monkeypatch.setattr(stripe.billing_portal.Session, "create", fake_portal)
    return calls


def test_checkout_sends_people_back_to_a_page_that_exists(client, make_account, stripe_on):
    a = make_account()
    res = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert res.status_code == 200 and res.json() == {"url": "https://stripe.test/session"}
    sent = stripe_on["checkout"]
    assert sent["success_url"] == "https://app.example.test/dashboard/settings?tab=billing&success=true"
    assert sent["cancel_url"] == "https://app.example.test/dashboard/settings?tab=billing&canceled=true"
    assert sent["line_items"] == [{"price": "price_enterprise", "quantity": 1}]
    assert sent["metadata"] == {"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}
    assert sent["customer_email"] == a["email"] and "customer" not in sent


def test_checkout_reuses_the_workspace_customer(client, make_account, db, stripe_on):
    a = make_account()
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    workspace.stripeCustomerId = "cus_123"
    client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert stripe_on["checkout"]["customer"] == "cus_123"
    assert "customer_email" not in stripe_on["checkout"]


def test_checkout_rejects_unknown_plans_and_missing_setup(client, make_account, stripe_on, monkeypatch):
    a = make_account()
    bad = client.post("/billing/checkout", json={"plan": "PLATINUM"}, headers=a["headers"])
    assert bad.status_code == 422 and bad.json()["detail"]["field"] == "plan"

    monkeypatch.setitem(stripe_setup.PLANS["ENTERPRISE_HUNTER"], "price_id", "")
    missing_price = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert missing_price.status_code == 503 and "not set up" in missing_price.json()["detail"]

    monkeypatch.setattr(stripe, "api_key", "")
    assert client.post("/billing/checkout", json={"plan": "LOCAL_SCOUT"}, headers=a["headers"]).status_code == 503
    assert client.post("/billing/portal", headers=a["headers"]).status_code == 503


def test_billing_is_for_admins_only(client, make_account, db, stripe_on):
    a = make_account()
    next(u for u in db.user.rows if u.id == a["user"]["id"]).role = "MEMBER"
    assert client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"]).status_code == 403
    assert client.post("/billing/portal", headers=a["headers"]).status_code == 403
    assert "checkout" not in stripe_on


def test_portal_looks_up_the_workspace_customer(client, make_account, db, stripe_on):
    a = make_account()
    none_yet = client.post("/billing/portal", headers=a["headers"])
    assert none_yet.status_code == 400 and "no subscription" in none_yet.json()["detail"]

    next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"]).stripeCustomerId = "cus_123"
    res = client.post("/billing/portal", headers=a["headers"])
    assert res.status_code == 200 and res.json() == {"url": "https://stripe.test/session"}
    assert stripe_on["portal"] == {
        "customer": "cus_123",
        "return_url": "https://app.example.test/dashboard/settings?tab=billing",
    }


def test_stripe_outage_is_a_clear_502(client, make_account, stripe_on, monkeypatch):
    a = make_account()

    def boom(**_):
        raise stripe.APIConnectionError("network down")

    monkeypatch.setattr(stripe.checkout.Session, "create", boom)
    res = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert res.status_code == 502 and "Stripe" in res.json()["detail"]


# ── Stripe webhook ─────────────────────────────────────────────────────────────

WEBHOOK_SECRET = "whsec_test_secret"


def signed(payload: dict, secret: str = WEBHOOK_SECRET):
    body = json.dumps(payload)
    stamp = int(time.time())
    digest = hmac.new(secret.encode(), f"{stamp}.{body}".encode(), hashlib.sha256).hexdigest()
    return body, {"stripe-signature": f"t={stamp},v1={digest}", "content-type": "application/json"}


def completed(metadata):
    return {"id": "evt_1", "object": "event", "type": "checkout.session.completed",
            "data": {"object": {"id": "cs_1", "object": "checkout.session", "customer": "cus_9",
                                "subscription": "sub_9", "metadata": metadata}}}


def test_webhook_upgrades_the_workspace(client, make_account, db, monkeypatch):
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", WEBHOOK_SECRET)
    a = make_account()
    body, headers = signed(completed({"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}))
    assert client.post("/webhooks/stripe", content=body, headers=headers).status_code == 200
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    assert (workspace.plan, workspace.stripeCustomerId, workspace.stripeSubscriptionId) == ("ENTERPRISE_HUNTER", "cus_9", "sub_9")


def test_webhook_rejects_bad_signatures_and_ignores_foreign_checkouts(client, make_account, db, monkeypatch):
    a = make_account()
    body, headers = signed(completed({"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}))

    monkeypatch.delenv("STRIPE_WEBHOOK_SECRET", raising=False)
    assert client.post("/webhooks/stripe", content=body, headers=headers).status_code == 503

    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", WEBHOOK_SECRET)
    assert client.post("/webhooks/stripe", content=body).status_code == 400  # no signature header
    forged_body, forged = signed(completed({"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}), secret="whsec_wrong")
    assert client.post("/webhooks/stripe", content=forged_body, headers=forged).status_code == 400
    assert client.post("/webhooks/stripe", content="not json", headers={"stripe-signature": "t=1,v1=00"}).status_code == 400

    # a checkout this app did not create has no metadata: acknowledged, nothing changed
    other_body, other = signed(completed({}))
    assert client.post("/webhooks/stripe", content=other_body, headers=other).status_code == 200
    unknown_body, unknown = signed(completed({"workspace_id": a["user"]["workspaceId"], "plan": "FREE_FOREVER"}))
    assert client.post("/webhooks/stripe", content=unknown_body, headers=unknown).status_code == 200
    assert next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"]).plan == "LOCAL_SCOUT"

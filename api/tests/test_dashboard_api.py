"""The dashboard pages (RFP feed, saved, alerts, analytics, billing) against the API they call."""
import asyncio
import hashlib
import hmac
import json
import time
from datetime import datetime, timezone

import pytest
from bachs import BachsNetworkError

from api.app.billing import bachs_setup, marzpay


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
def bachs_on(monkeypatch):
    monkeypatch.setenv("BACHS_API_KEY", "sk_sandbox_fake")
    monkeypatch.setitem(bachs_setup.PLANS["ENTERPRISE_HUNTER"], "product_id", "prod_enterprise")
    monkeypatch.setitem(bachs_setup.PLANS["LOCAL_SCOUT"], "product_id", "prod_local")
    calls = {}

    class CheckoutResult:
        checkout_url = "https://checkout.bachs.io/c/test"

    class PortalResult:
        url = "https://portal.bachs.io/s/test"

    class FakeCheckoutSessions:
        async def create(self, **kwargs):
            calls["checkout"] = kwargs
            return CheckoutResult()

    class FakeCustomerPortal:
        async def create_session(self, customer_id, **kwargs):
            calls["portal"] = {"customer_id": customer_id, **kwargs}
            return PortalResult()

    class FakeClient:
        checkout_sessions = FakeCheckoutSessions()
        customer_portal = FakeCustomerPortal()

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

    monkeypatch.setattr(bachs_setup, "_make_client", lambda: FakeClient())
    return calls


def test_checkout_sends_people_back_to_a_page_that_exists(client, make_account, bachs_on):
    a = make_account()
    res = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert res.status_code == 200 and res.json() == {"url": "https://checkout.bachs.io/c/test"}
    sent = bachs_on["checkout"]
    assert sent["success_url"] == "https://app.example.test/dashboard/settings?tab=billing&success=true"
    assert sent["cancel_url"] == "https://app.example.test/dashboard/settings?tab=billing&canceled=true"
    assert sent["product_cart"] == [{"product_id": "prod_enterprise", "quantity": 1}]
    assert sent["billing_currency"] == "USD"
    assert sent["metadata"] == {"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}
    assert sent["customer"] == {"email": a["email"], "name": "Ada Lovelace"}


def test_checkout_omits_localhost_redirect_urls(client, make_account, bachs_on, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:3000")
    a = make_account()
    res = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert res.status_code == 200
    assert "success_url" not in bachs_on["checkout"]
    assert "cancel_url" not in bachs_on["checkout"]


def test_checkout_reuses_the_workspace_customer(client, make_account, db, bachs_on):
    a = make_account()
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    workspace.bachsCustomerId = "cust_123"
    client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert bachs_on["checkout"]["customer"] == {"customer_id": "cust_123"}


def test_checkout_rejects_unknown_plans_and_missing_setup(client, make_account, bachs_on, monkeypatch):
    a = make_account()
    bad = client.post("/billing/checkout", json={"plan": "PLATINUM"}, headers=a["headers"])
    assert bad.status_code == 422 and bad.json()["detail"]["field"] == "plan"

    monkeypatch.setitem(bachs_setup.PLANS["ENTERPRISE_HUNTER"], "product_id", "")
    missing_product = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert missing_product.status_code == 503 and "not set up" in missing_product.json()["detail"]

    monkeypatch.delenv("BACHS_API_KEY", raising=False)
    assert client.post("/billing/checkout", json={"plan": "LOCAL_SCOUT"}, headers=a["headers"]).status_code == 503
    assert client.post("/billing/portal", headers=a["headers"]).status_code == 503


def test_billing_is_for_admins_only(client, make_account, db, bachs_on):
    a = make_account()
    next(u for u in db.user.rows if u.id == a["user"]["id"]).role = "MEMBER"
    assert client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"]).status_code == 403
    assert client.post("/billing/portal", headers=a["headers"]).status_code == 403
    assert "checkout" not in bachs_on


def test_portal_looks_up_the_workspace_customer(client, make_account, db, bachs_on):
    a = make_account()
    none_yet = client.post("/billing/portal", headers=a["headers"])
    assert none_yet.status_code == 400 and "no subscription" in none_yet.json()["detail"]

    next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"]).bachsCustomerId = "cust_123"
    res = client.post("/billing/portal", headers=a["headers"])
    assert res.status_code == 200 and res.json() == {"url": "https://portal.bachs.io/s/test"}
    assert bachs_on["portal"] == {"customer_id": "cust_123"}


def test_bachs_outage_is_a_clear_502(client, make_account, bachs_on, monkeypatch):
    a = make_account()

    async def boom(**_):
        raise BachsNetworkError("network down", outcome_unknown=True)

    monkeypatch.setattr(bachs_setup, "create_checkout_session", boom)
    res = client.post("/billing/checkout", json={"plan": "ENTERPRISE_HUNTER"}, headers=a["headers"])
    assert res.status_code == 502 and "Bachs" in res.json()["detail"]


# ── Bachs webhook ──────────────────────────────────────────────────────────────

WEBHOOK_SECRET = "whsec_test_secret"


def signed(payload: dict, secret: str = WEBHOOK_SECRET):
    body = json.dumps(payload)
    stamp = int(time.time())
    digest = hmac.new(secret.encode(), f"{stamp}.{body}".encode(), hashlib.sha256).hexdigest()
    return body, {"x-bachs-signature-v2": f"t={stamp},v1={digest}", "content-type": "application/json"}


def sub_event(event_type: str, metadata: dict, *, status: str = "active", product_id: str = "prod_enterprise"):
    return {
        "id": "evt_1",
        "type": event_type,
        "created_at": "2026-12-22T12:00:00Z",
        "organization_id": "acct_1TfZUjEk102Xz0C0",
        "data": {
            "subscription_id": "sub_9",
            "customer": {"customer_id": "cust_9"},
            "product_id": product_id,
            "status": status,
            "metadata": metadata,
        },
    }


def test_webhook_upgrades_and_downgrades_the_workspace(client, make_account, db, monkeypatch):
    monkeypatch.setenv("BACHS_WEBHOOK_SECRET", WEBHOOK_SECRET)
    a = make_account()
    body, headers = signed(sub_event("customer.subscription.created", {"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}))
    assert client.post("/webhooks/bachs", content=body, headers=headers).status_code == 200
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    assert (workspace.plan, workspace.bachsCustomerId, workspace.bachsSubscriptionId) == ("ENTERPRISE_HUNTER", "cust_9", "sub_9")

    # Cancellation downgrades the workspace back to LOCAL_SCOUT
    del_body, del_headers = signed(sub_event("customer.subscription.deleted", {"workspace_id": a["user"]["workspaceId"]}, status="canceled"))
    assert client.post("/webhooks/bachs", content=del_body, headers=del_headers).status_code == 200
    assert workspace.plan == "LOCAL_SCOUT"


def test_webhook_rejects_bad_signatures_and_ignores_foreign_checkouts(client, make_account, db, monkeypatch):
    a = make_account()
    body, headers = signed(sub_event("customer.subscription.created", {"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}))

    monkeypatch.delenv("BACHS_WEBHOOK_SECRET", raising=False)
    assert client.post("/webhooks/bachs", content=body, headers=headers).status_code == 503

    monkeypatch.setenv("BACHS_WEBHOOK_SECRET", WEBHOOK_SECRET)
    assert client.post("/webhooks/bachs", content=body).status_code == 400  # no signature header
    forged_body, forged = signed(sub_event("customer.subscription.created", {"workspace_id": a["user"]["workspaceId"], "plan": "ENTERPRISE_HUNTER"}), secret="whsec_wrong")
    assert client.post("/webhooks/bachs", content=forged_body, headers=forged).status_code == 400
    assert client.post("/webhooks/bachs", content="not json", headers={"x-bachs-signature-v2": "t=1,v1=00"}).status_code == 400

    # a subscription this app did not create has no metadata: acknowledged, nothing changed
    other_body, other = signed(sub_event("customer.subscription.created", {}))
    assert client.post("/webhooks/bachs", content=other_body, headers=other).status_code == 200
    unknown_body, unknown = signed(sub_event("customer.subscription.created", {"workspace_id": a["user"]["workspaceId"], "plan": "FREE_FOREVER"}, product_id="prod_other"))
    assert client.post("/webhooks/bachs", content=unknown_body, headers=unknown).status_code == 200
    assert next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"]).plan == "LOCAL_SCOUT"


# ── MarzPay Mobile Money billing ──────────────────────────────────────────────

MARZPAY_WEBHOOK_SECRET = "mp_whsec_test_secret"


@pytest.fixture
def marzpay_on(monkeypatch):
    monkeypatch.setenv("MARZPAY_API_KEY", "mp_key_test")
    monkeypatch.setenv("MARZPAY_API_SECRET", "mp_secret_test")
    monkeypatch.setenv("API_PUBLIC_URL", "https://api.example.test")
    calls = {"collect": [], "status": []}
    remote_status = {"value": "PENDING"}

    async def fake_collect_money(**kwargs):
        calls["collect"].append(kwargs)
        return {
            "transaction_uuid": "tx_marz_123",
            "reference": kwargs["reference"],
            "status": "PENDING",
            "provider_reference": None,
            "provider": marzpay.detect_uganda_provider(kwargs["phone_number"]),
            "failure_reason": None,
            "raw": {},
        }

    async def fake_get_status(tx_uuid):
        calls["status"].append(tx_uuid)
        return {
            "transaction_uuid": tx_uuid,
            "reference": None,
            "status": remote_status["value"],
            "provider_reference": "MOMO_REF_999" if remote_status["value"] == "COMPLETED" else None,
            "provider": "mtn",
            "failure_reason": "Insufficient funds" if remote_status["value"] == "FAILED" else None,
            "raw": {},
        }

    monkeypatch.setattr(marzpay, "collect_money", fake_collect_money)
    monkeypatch.setattr(marzpay, "get_collection_status", fake_get_status)
    return {"calls": calls, "remote_status": remote_status}


def marzpay_signed(payload: dict, secret: str = MARZPAY_WEBHOOK_SECRET, *, use_timestamp: bool = True):
    body = json.dumps(payload)
    headers = {"content-type": "application/json"}
    if use_timestamp:
        ts = str(int(time.time()))
        digest = hmac.new(secret.encode(), f"{ts}.{body}".encode(), hashlib.sha256).hexdigest()
        headers["x-marzpay-timestamp"] = ts
        headers["x-marzpay-signature"] = digest
    else:
        digest = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
        headers["x-marzpay-signature"] = f"sha256={digest}"
    return body, headers


def test_uganda_phone_normalization_and_network_detection():
    assert marzpay.normalize_uganda_phone("0772 123 456") == "+256772123456"
    assert marzpay.normalize_uganda_phone("+256701-123-456") == "+256701123456"
    assert marzpay.normalize_uganda_phone("256752000111") == "+256752000111"
    assert marzpay.detect_uganda_provider("+256772123456") == "mtn"
    assert marzpay.detect_uganda_provider("+256701123456") == "airtel"

    with pytest.raises(ValueError):
        marzpay.normalize_uganda_phone("+254712345678")
    with pytest.raises(ValueError):
        marzpay.normalize_uganda_phone("12345")


def test_billing_options_reports_card_and_mobile_money_config(client, make_account, marzpay_on, monkeypatch):
    monkeypatch.setenv("MARZPAY_AMOUNT_ENTERPRISE_HUNTER_UGX", "1900000")
    a = make_account()
    res = client.get("/billing/options", headers=a["headers"])
    assert res.status_code == 200
    body = res.json()
    assert body["card"]["enabled"] is False
    assert body["mobileMoney"]["enabled"] is True
    assert body["mobileMoney"]["currency"] == "UGX"
    assert body["mobileMoney"]["plans"]["ENTERPRISE_HUNTER"]["amountUgx"] == 1900000


def test_mobile_money_checkout_validates_phone_and_initiates_collection(client, make_account, db, marzpay_on):
    a = make_account()

    bad_phone = client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "not-a-phone"},
        headers=a["headers"],
    )
    assert bad_phone.status_code == 422 and bad_phone.json()["detail"]["field"] == "phone_number"

    res = client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0772 123 456"},
        headers=a["headers"],
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["status"] == "PENDING"
    assert body["phoneNumber"] == "+256772123456"
    assert body["provider"] == "mtn"
    assert body["amountUgx"] == 1850000
    assert body["transactionUuid"] == "tx_marz_123"
    assert len(db.mobilemoneypayment.rows) == 1
    assert marzpay_on["calls"]["collect"][0]["callback_url"] == "https://api.example.test/webhooks/marzpay"


def test_mobile_money_checkout_requires_admin_and_config_and_handles_outage(client, make_account, db, marzpay_on, monkeypatch):
    a = make_account()
    next(u for u in db.user.rows if u.id == a["user"]["id"]).role = "MEMBER"
    assert client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0772123456"},
        headers=a["headers"],
    ).status_code == 403

    next(u for u in db.user.rows if u.id == a["user"]["id"]).role = "OWNER"

    async def boom(**_):
        raise marzpay.MarzPayError("MarzPay timeout")

    monkeypatch.setattr(marzpay, "collect_money", boom)
    failed = client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0772123456"},
        headers=a["headers"],
    )
    assert failed.status_code == 502 and "MarzPay" in failed.json()["detail"]
    assert db.mobilemoneypayment.rows[-1].status == "FAILED"

    monkeypatch.delenv("MARZPAY_API_KEY", raising=False)
    assert client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0772123456"},
        headers=a["headers"],
    ).status_code == 503


def test_mobile_money_polling_upgrades_workspace_and_is_idempotent(client, make_account, db, marzpay_on):
    a = make_account()
    started = client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0701123456"},
        headers=a["headers"],
    ).json()
    ref = started["reference"]

    still_pending = client.get(f"/billing/mobile-money/{ref}", headers=a["headers"]).json()
    assert still_pending["status"] == "PENDING"
    assert still_pending["workspacePlan"] == "LOCAL_SCOUT"

    marzpay_on["remote_status"]["value"] = "COMPLETED"
    done = client.get(f"/billing/mobile-money/{ref}", headers=a["headers"]).json()
    assert done["status"] == "COMPLETED"
    assert done["workspacePlan"] == "ENTERPRISE_HUNTER"
    assert done["planExpiresAt"] is not None

    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    first_expiry = workspace.planExpiresAt
    assert workspace.billingProvider == "MARZPAY"

    # Polling again does not call MarzPay again or double-extend the expiry
    done_again = client.get(f"/billing/mobile-money/{ref}", headers=a["headers"]).json()
    assert done_again["status"] == "COMPLETED"
    assert workspace.planExpiresAt == first_expiry


def test_marzpay_webhook_verifies_signature_and_upgrades_idempotently(client, make_account, db, marzpay_on, monkeypatch):
    a = make_account()
    started = client.post(
        "/billing/mobile-money/checkout",
        json={"plan": "ENTERPRISE_HUNTER", "phone_number": "0772123456"},
        headers=a["headers"],
    ).json()
    ref = started["reference"]

    payload = {
        "event_type": "collection.completed",
        "transaction": {
            "uuid": "tx_marz_123",
            "reference": ref,
            "status": "completed",
            "provider_reference": "MOMO_REF_123",
        },
        "collection": {
            "provider": "mtn",
            "phone_number": "+256772123456",
        },
    }
    body, headers = marzpay_signed(payload)

    # Missing secret -> 503
    assert client.post("/webhooks/marzpay", content=body, headers=headers).status_code == 503

    monkeypatch.setenv("MARZPAY_WEBHOOK_SECRET", MARZPAY_WEBHOOK_SECRET)
    # Bad signature -> 400
    forged_body, forged_headers = marzpay_signed(payload, secret="wrong")
    assert client.post("/webhooks/marzpay", content=forged_body, headers=forged_headers).status_code == 400
    assert client.post("/webhooks/marzpay", content=body).status_code == 400

    # Valid signature -> upgrades workspace
    ok = client.post("/webhooks/marzpay", content=body, headers=headers)
    assert ok.status_code == 200 and ok.json() == {"received": True}
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    assert workspace.plan == "ENTERPRISE_HUNTER"
    assert workspace.billingProvider == "MARZPAY"
    expiry_once = workspace.planExpiresAt
    assert expiry_once is not None

    # Duplicate webhook does not double-extend
    raw_body, raw_headers = marzpay_signed(payload, use_timestamp=False)
    assert client.post("/webhooks/marzpay", content=raw_body, headers=raw_headers).status_code == 200
    assert workspace.planExpiresAt == expiry_once


def test_portal_gives_helpful_message_for_marzpay_workspaces(client, make_account, db, bachs_on):
    a = make_account()
    workspace = next(w for w in db.workspace.rows if w.id == a["user"]["workspaceId"])
    workspace.plan = "ENTERPRISE_HUNTER"
    workspace.billingProvider = "MARZPAY"
    res = client.post("/billing/portal", headers=a["headers"])
    assert res.status_code == 400 and "Mobile Money" in res.json()["detail"]

def test_only_platform_admins_can_sync(client, make_account, monkeypatch):
    a = make_account()
    monkeypatch.delenv("PLATFORM_ADMIN_EMAILS", raising=False)
    assert client.post("/tenders/sync", headers=a["headers"]).status_code == 403
    assert client.post("/tenders/sync-ppda", headers=a["headers"]).status_code == 403


def test_local_scout_alert_limit_lifts_on_enterprise(client, db, make_account):
    a = make_account()

    def add():
        return client.post("/alerts", json={"name": "x", "filters": {}}, headers=a["headers"]).status_code

    assert [add() for _ in range(4)] == [200, 200, 200, 402]
    db.workspace.rows[0].plan = "ENTERPRISE_HUNTER"
    assert add() == 200


def test_digest_needs_confirmation(client, db):
    client.post("/digest/subscribe", json={"email": "a@b.co"})
    assert db.digestsubscriber.rows[0].confirmedAt is None
    assert client.post("/digest/confirm", json={"token": "wrong"}).status_code == 404
    assert client.post("/digest/confirm", json={"token": "tok"}).status_code == 200
    assert db.digestsubscriber.rows[0].confirmedAt


def test_failure_reason_falls_back_to_marzpay_message():
    from api.app.billing.marzpay import describe_failure

    assert describe_failure({"raw": {"message": "MTN unavailable"}}) == "MTN unavailable"

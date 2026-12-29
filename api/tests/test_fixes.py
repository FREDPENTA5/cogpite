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


def test_fake_db_rejects_unwrapped_json_column(db):
    import asyncio
    import pytest

    with pytest.raises(TypeError, match="prisma.Json"):
        asyncio.run(db.alert.create({"workspaceId": "w1", "name": "bad", "filters": {"techStack": ["ICT"]}}))


def test_unhandled_500_keeps_cors_headers_and_returns_json():
    from fastapi import FastAPI, HTTPException
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.testclient import TestClient

    from api.app.main import JsonErrorMiddleware

    app = FastAPI()
    app.add_middleware(JsonErrorMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["https://cogpite.com"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/boom")
    async def boom():
        raise RuntimeError("unexpected db failure")

    @app.get("/missing")
    async def missing():
        raise HTTPException(status_code=404, detail="Not here")

    tc = TestClient(app, raise_server_exceptions=False)
    err = tc.get("/boom", headers={"Origin": "https://cogpite.com"})
    assert err.status_code == 500
    assert err.json() == {"detail": "Something went wrong on our side. Try again in a moment."}
    assert err.headers.get("access-control-allow-origin") == "https://cogpite.com"

    not_found = tc.get("/missing", headers={"Origin": "https://cogpite.com"})
    assert not_found.status_code == 404
    assert not_found.json() == {"detail": "Not here"}
    assert not_found.headers.get("access-control-allow-origin") == "https://cogpite.com"

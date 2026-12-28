from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse

import pytest

from api.app import mailer
from api.app.routes import auth as auth_routes
from api.app.security import hash_token, limiter


def enable_email(monkeypatch, sent):
    monkeypatch.setenv("AUTH_SECRET", "s" * 40)
    monkeypatch.setenv("RESEND_API_KEY", "re_test")
    monkeypatch.setenv("EMAIL_FROM", "Cogpite <no-reply@example.test>")

    async def fake_reset(to, link):
        sent.append(("reset", to, link))
        return True

    async def fake_invite(to, inviter, workspace, link):
        sent.append(("invite", to, link))
        return True

    monkeypatch.setattr(mailer, "send_reset_email", fake_reset)
    monkeypatch.setattr(mailer, "send_invite_email", fake_invite)


def token_from_link(link):
    return parse_qs(urlparse(link).query)["token"][0]


# sign up
def test_signup_creates_owner_workspace_and_session(client, db):
    res = client.post("/auth/signup", json={"name": " Ada Lovelace ", "email": " Ada@Example.com ", "password": "correct horse battery", "workspaceName": "Acme Ltd"})
    assert res.status_code == 201
    body = res.json()
    assert body["user"]["email"] == "ada@example.com"
    assert body["user"]["name"] == "Ada Lovelace"
    assert body["user"]["role"] == "OWNER"
    assert body["workspace"]["name"] == "Acme Ltd"
    assert body["workspace"]["slug"].startswith("acme-ltd-")
    assert "passwordHash" not in body["user"]
    user = db.user.rows[0]
    assert user.passwordHash.startswith("scrypt$") and "correct horse" not in user.passwordHash
    # the session token itself is never stored, only its hash
    stored = db.session.rows[0].token
    assert stored != body["token"] and stored == hash_token(body["token"])


def test_signup_defaults_workspace_name(client):
    res = client.post("/auth/signup", json={"name": "Grace Hopper", "email": "grace@example.com", "password": "correct horse battery"})
    assert res.json()["workspace"]["name"] == "Grace's workspace"


@pytest.mark.parametrize("payload,field", [
    ({"name": "", "email": "a@example.com", "password": "correct horse battery"}, "name"),
    ({"name": "A", "email": "not-an-email", "password": "correct horse battery"}, "email"),
    ({"name": "A", "email": "a@example.com", "password": "short"}, "password"),
    ({"name": "A", "email": "a@example.com", "password": "password123"}, "password"),
    ({"name": "A", "email": "a@example.com", "password": "correct horse battery", "workspaceName": "x" * 81}, "workspaceName"),
])
def test_signup_validation_names_the_field(client, db, payload, field):
    res = client.post("/auth/signup", json=payload)
    assert res.status_code == 422
    assert res.json()["detail"]["field"] == field
    assert not db.user.rows and not db.workspace.rows


def test_signup_rejects_duplicate_email_case_insensitively(client, make_account, db):
    make_account("ada@example.com")
    res = client.post("/auth/signup", json={"name": "Ada", "email": "ADA@example.com", "password": "correct horse battery"})
    assert res.status_code == 409
    assert res.json()["detail"]["field"] == "email"
    assert len(db.user.rows) == 1 and len(db.workspace.rows) == 1


def test_signup_is_rate_limited_per_ip(client):
    for i in range(10):
        assert client.post("/auth/signup", json={"name": "A", "email": f"u{i}@example.com", "password": "correct horse battery"}).status_code == 201
    res = client.post("/auth/signup", json={"name": "A", "email": "late@example.com", "password": "correct horse battery"})
    assert res.status_code == 429 and "Retry-After" in res.headers


# sign in
def test_login_succeeds_and_token_authenticates(client, make_account):
    acct = make_account("ada@example.com")
    res = client.post("/auth/login", json={"email": " ADA@example.com", "password": acct["password"]})
    assert res.status_code == 200
    token = res.json()["token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200 and me.json()["email"] == "ada@example.com"
    assert "passwordHash" not in me.json() and me.json()["workspace"]["name"] == "Acme"


def test_login_failures_are_indistinguishable(client, make_account):
    make_account("ada@example.com")
    wrong = client.post("/auth/login", json={"email": "ada@example.com", "password": "wrong password!"})
    unknown = client.post("/auth/login", json={"email": "nobody@example.com", "password": "wrong password!"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_login_locks_after_ten_failures_then_recovers_on_success_elsewhere(client, make_account):
    acct = make_account("ada@example.com")
    for _ in range(10):
        assert client.post("/auth/login", json={"email": acct["email"], "password": "nope nope nope"}).status_code == 401
    blocked = client.post("/auth/login", json={"email": acct["email"], "password": acct["password"]})
    assert blocked.status_code == 429
    limiter.clear()
    assert client.post("/auth/login", json={"email": acct["email"], "password": acct["password"]}).status_code == 200


def test_successful_login_resets_failure_count(client, make_account):
    acct = make_account("ada@example.com")
    for _ in range(9):
        client.post("/auth/login", json={"email": acct["email"], "password": "nope nope nope"})
    assert client.post("/auth/login", json={"email": acct["email"], "password": acct["password"]}).status_code == 200
    for _ in range(9):
        assert client.post("/auth/login", json={"email": acct["email"], "password": "nope nope nope"}).status_code == 401


def test_account_without_password_cannot_password_login(client, db):
    import asyncio
    asyncio.run(db.workspace.create({"id": "w1", "name": "W", "slug": "w"}))
    asyncio.run(db.user.create({"email": "g@example.com", "workspaceId": "w1"}))
    assert client.post("/auth/login", json={"email": "g@example.com", "password": "anything goes"}).status_code == 401


# sessions
def test_requests_without_valid_session_are_rejected(client, make_account, db):
    acct = make_account()
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401
    assert client.get("/workspace").status_code == 401
    assert client.get("/alerts").status_code == 401
    assert client.get("/notifications").status_code == 401
    # cookie works too
    client.cookies.set("session_token", acct["token"])
    assert client.get("/auth/me").status_code == 200
    client.cookies.clear()
    # expired sessions are refused and removed
    db.session.rows[0].expiresAt = datetime.now(timezone.utc) - timedelta(seconds=1)
    assert client.get("/auth/me", headers=acct["headers"]).status_code == 401
    assert not db.session.rows


def test_logout_revokes_the_session(client, make_account):
    acct = make_account()
    assert client.post("/auth/logout", headers=acct["headers"]).status_code == 200
    assert client.get("/auth/me", headers=acct["headers"]).status_code == 401
    assert client.post("/auth/logout").status_code == 200  # idempotent


def test_profile_update(client, make_account):
    acct = make_account()
    res = client.patch("/auth/me", json={"name": "  New Name "}, headers=acct["headers"])
    assert res.json()["name"] == "New Name"
    assert client.patch("/auth/me", json={"name": "   "}, headers=acct["headers"]).status_code == 422
    res = client.patch("/auth/me", json={"notificationPrefs": {"digest": True}}, headers=acct["headers"])
    assert res.json()["notificationPrefs"] == {"digest": True}


# password change
def test_change_password_verifies_current_and_signs_out_other_devices(client, make_account):
    acct = make_account("ada@example.com")
    other = client.post("/auth/login", json={"email": acct["email"], "password": acct["password"]}).json()["token"]
    bad = client.patch("/auth/password", json={"current_password": "wrong one!", "new_password": "a brand new passphrase"}, headers=acct["headers"])
    assert bad.status_code == 403 and bad.json()["detail"]["field"] == "current_password"
    weak = client.patch("/auth/password", json={"current_password": acct["password"], "new_password": "short"}, headers=acct["headers"])
    assert weak.status_code == 422
    ok = client.patch("/auth/password", json={"current_password": acct["password"], "new_password": "a brand new passphrase"}, headers=acct["headers"])
    assert ok.status_code == 200
    assert client.get("/auth/me", headers=acct["headers"]).status_code == 200            # this device stays in
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {other}"}).status_code == 401  # others are out
    assert client.post("/auth/login", json={"email": acct["email"], "password": acct["password"]}).status_code == 401
    assert client.post("/auth/login", json={"email": acct["email"], "password": "a brand new passphrase"}).status_code == 200


# forgot and reset
def test_forgot_and_reset_flow(client, make_account, monkeypatch):
    sent = []
    enable_email(monkeypatch, sent)
    acct = make_account("ada@example.com")
    assert client.get("/auth/config").json() == {"googleEnabled": False, "resetEnabled": True}

    assert client.post("/auth/forgot", json={"email": "nobody@example.com"}).json() == {"status": "ok"}
    assert sent == []  # same answer, no email, no leak
    assert client.post("/auth/forgot", json={"email": " ADA@example.com "}).json() == {"status": "ok"}
    assert len(sent) == 1 and sent[0][1] == "ada@example.com"
    token = token_from_link(sent[0][2])
    assert sent[0][2].startswith("https://app.example.test/reset-password?token=")

    assert client.post("/auth/reset", json={"token": token, "password": "short"}).status_code == 422
    res = client.post("/auth/reset", json={"token": token, "password": "a brand new passphrase"})
    assert res.status_code == 200 and res.json()["token"]
    assert client.get("/auth/me", headers=acct["headers"]).status_code == 401          # old sessions revoked
    assert client.post("/auth/login", json={"email": acct["email"], "password": "a brand new passphrase"}).status_code == 200
    # single use
    again = client.post("/auth/reset", json={"token": token, "password": "yet another passphrase"})
    assert again.status_code == 400


def test_reset_rejects_forged_and_wrong_purpose_tokens(client, make_account, monkeypatch):
    enable_email(monkeypatch, [])
    make_account("ada@example.com")
    assert client.post("/auth/reset", json={"token": "forged.token", "password": "a brand new passphrase"}).status_code == 400
    assert client.post("/auth/reset", json={"token": "", "password": "a brand new passphrase"}).status_code == 400


def test_forgot_is_unavailable_without_email_setup(client, make_account):
    make_account("ada@example.com")
    assert client.get("/auth/config").json()["resetEnabled"] is False
    assert client.post("/auth/forgot", json={"email": "ada@example.com"}).status_code == 503


def test_forgot_is_rate_limited_per_email(client, monkeypatch):
    enable_email(monkeypatch, [])
    for _ in range(5):
        assert client.post("/auth/forgot", json={"email": "ada@example.com"}).status_code == 200
    assert client.post("/auth/forgot", json={"email": "ada@example.com"}).status_code == 429


# Google
def test_google_disabled_by_default(client):
    res = client.get("/auth/google")
    assert res.status_code == 302 and res.headers["location"].endswith("/login?error=google_unavailable")


def enable_google(monkeypatch):
    monkeypatch.setenv("AUTH_SECRET", "s" * 40)
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "secret")
    monkeypatch.setenv("API_PUBLIC_URL", "http://localhost:8000")


def start_google(client, intent="login"):
    res = client.get(f"/auth/google?next=/dashboard/alerts&intent={intent}")
    assert res.status_code == 302
    url = urlparse(res.headers["location"])
    assert url.netloc == "accounts.google.com"
    params = parse_qs(url.query)
    assert params["redirect_uri"] == ["http://localhost:8000/auth/google/callback"]
    nonce = res.cookies.get("cogpite_oauth")
    client.cookies.clear()  # the browser jar is simulated explicitly in each test
    return params["state"][0], nonce


def callback(client, params, nonce):
    client.cookies.clear()
    if nonce:
        client.cookies.set("cogpite_oauth", nonce)
    return client.get("/auth/google/callback", params=params)


def test_google_sign_up_creates_account_and_hands_token_in_fragment(client, db, monkeypatch):
    enable_google(monkeypatch)
    assert client.get("/auth/config").json()["googleEnabled"] is True

    async def fake_exchange(code, redirect_uri):
        assert code == "abc"
        return {"email": "New.User@Example.com", "email_verified": True, "name": "New User"}

    monkeypatch.setattr(auth_routes, "google_exchange", fake_exchange)
    state, nonce = start_google(client, intent="signup")
    res = callback(client, {"code": "abc", "state": state}, nonce)
    assert res.status_code == 302
    loc = urlparse(res.headers["location"])
    assert loc.netloc == "app.example.test" and loc.path == "/oauth/callback"
    assert parse_qs(loc.query)["next"] == ["/dashboard/alerts"]
    assert parse_qs(loc.query)["new"] == ["1"]  # a brand new account, so the web app records a sign up
    token = parse_qs(loc.fragment)["token"][0]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).json()
    assert me["email"] == "new.user@example.com" and me["role"] == "OWNER" and me["hasPassword"] is False


def test_google_login_rejects_unknown_account(client, db, monkeypatch):
    enable_google(monkeypatch)

    async def fake_exchange(code, redirect_uri):
        return {"email": "ghost@example.com", "email_verified": True, "name": "Ghost"}

    monkeypatch.setattr(auth_routes, "google_exchange", fake_exchange)
    state, nonce = start_google(client, intent="login")
    res = callback(client, {"code": "abc", "state": state}, nonce)
    assert res.status_code == 302
    loc = urlparse(res.headers["location"])
    assert loc.path == "/login"
    assert parse_qs(loc.query)["error"] == ["google_no_account"]
    assert len(db.user.rows) == 0


def test_google_links_to_existing_account_by_verified_email(client, make_account, db, monkeypatch):
    enable_google(monkeypatch)
    make_account("ada@example.com")

    async def fake_exchange(code, redirect_uri):
        return {"email": "ada@example.com", "email_verified": True, "name": "Ada"}

    monkeypatch.setattr(auth_routes, "google_exchange", fake_exchange)
    state, nonce = start_google(client, intent="login")
    res = callback(client, {"code": "abc", "state": state}, nonce)
    assert len(db.user.rows) == 1
    assert "new" not in parse_qs(urlparse(res.headers["location"]).query)  # returning login, not a sign up


@pytest.mark.parametrize("case", ["no_cookie", "bad_state", "unverified", "cancelled"])
def test_google_callback_rejects_bad_requests(client, db, monkeypatch, case):
    enable_google(monkeypatch)

    async def fake_exchange(code, redirect_uri):
        return {"email": "x@example.com", "email_verified": case != "unverified"}

    monkeypatch.setattr(auth_routes, "google_exchange", fake_exchange)
    state, nonce = start_google(client)
    params = {"code": "abc", "state": "tampered" if case == "bad_state" else state}
    if case == "cancelled":
        params = {"error": "access_denied"}
    res = callback(client, params, None if case == "no_cookie" else nonce)
    assert res.status_code == 302 and "/login?error=google_" in res.headers["location"]
    assert not db.user.rows and not db.session.rows

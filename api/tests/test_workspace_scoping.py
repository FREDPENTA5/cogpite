"""Every workspace scoped route must act only on the signed in user's workspace."""
import asyncio

from api.tests.test_auth_routes import enable_email, token_from_link


def seed_alert(db, workspace_id, name="Alerts"):
    from prisma import Json

    return asyncio.run(db.alert.create({"workspaceId": workspace_id, "name": name, "filters": Json({"country": "UG"})}))


def seed_notification(db, workspace_id):
    return asyncio.run(db.notification.create({"workspaceId": workspace_id, "title": "New match"}))


def test_alerts_are_scoped_and_cross_workspace_changes_fail(client, make_account, db):
    a = make_account("a@example.com", workspace="Alpha")
    b = make_account("b@example.com", workspace="Beta")
    mine = seed_alert(db, a["user"]["workspaceId"], "mine")
    theirs = seed_alert(db, b["user"]["workspaceId"], "theirs")

    listed = client.get("/alerts", headers=a["headers"]).json()
    assert [x["name"] for x in listed] == ["mine"]
    assert client.delete(f"/alerts/{theirs.id}", headers=a["headers"]).status_code == 404
    assert client.patch(f"/alerts/{theirs.id}/toggle", json={"active": False}, headers=a["headers"]).status_code == 404
    assert any(r.id == theirs.id for r in db.alert.rows)

    assert client.patch(f"/alerts/{mine.id}/toggle", json={"active": False}, headers=a["headers"]).status_code == 200
    assert client.get("/alerts", headers=a["headers"]).json()[0]["active"] is False
    assert client.delete(f"/alerts/{mine.id}", headers=a["headers"]).status_code == 200

    created = client.post("/alerts", json={"name": "New", "filters": {"country": "KE"}}, headers=b["headers"])
    assert created.status_code == 200 and created.json()["workspaceId"] == b["user"]["workspaceId"]


def test_notifications_are_scoped(client, make_account, db):
    a = make_account("a@example.com")
    b = make_account("b@example.com")
    na = seed_notification(db, a["user"]["workspaceId"])
    nb = seed_notification(db, b["user"]["workspaceId"])

    assert [n["id"] for n in client.get("/notifications", headers=a["headers"]).json()] == [na.id]
    assert client.patch(f"/notifications/{nb.id}/read", headers=a["headers"]).status_code == 404
    assert nb.read is False
    assert client.patch(f"/notifications/{na.id}/read", headers=a["headers"]).status_code == 200
    client.patch("/notifications/read-all", headers=a["headers"])
    assert nb.read is False


def test_member_list_hides_secrets_and_other_workspaces(client, make_account):
    a = make_account("a@example.com", workspace="Alpha")
    make_account("b@example.com", workspace="Beta")
    members = client.get("/workspace/members", headers=a["headers"]).json()
    assert [m["email"] for m in members] == ["a@example.com"]
    assert "passwordHash" not in members[0] and "notificationPrefs" not in members[0]
    assert client.get("/workspace", headers=a["headers"]).json()["name"] == "Alpha"


def test_invite_flow_roles_and_acceptance(client, make_account, db, monkeypatch):
    owner = make_account("owner@example.com", workspace="Alpha")
    # no AUTH_SECRET yet: invites are refused with a clear reason rather than creating dead accounts
    res = client.post("/workspace/invite", json={"email": "m@example.com", "role": "MEMBER"}, headers=owner["headers"])
    assert res.status_code == 503 and not any(u.email == "m@example.com" for u in db.user.rows)

    next(w for w in db.workspace.rows if w.id == owner["user"]["workspaceId"]).plan = "ENTERPRISE_HUNTER"  # more than 2 seats
    sent = []
    enable_email(monkeypatch, sent)
    res = client.post("/workspace/invite", json={"email": "Admin@Example.com", "role": "admin"}, headers=owner["headers"])
    assert res.status_code == 200 and res.json()["role"] == "ADMIN" and res.json()["emailed"] is True
    assert "inviteLink" not in res.json() and "passwordHash" not in res.json()
    admin_token = token_from_link(sent[-1][2])

    # the invited admin accepts, choosing a password through the same endpoint as a reset
    accepted = client.post("/auth/reset", json={"token": admin_token, "password": "an invited passphrase"})
    assert accepted.status_code == 200 and accepted.json()["user"]["role"] == "ADMIN"
    admin = {"Authorization": f"Bearer {accepted.json()['token']}"}
    assert client.post("/auth/reset", json={"token": admin_token, "password": "another passphrase!!"}).status_code == 400

    # admins can invite members but not other admins
    assert client.post("/workspace/invite", json={"email": "x@example.com", "role": "ADMIN"}, headers=admin).status_code == 403
    assert client.post("/workspace/invite", json={"email": "x@example.com", "role": "OWNER"}, headers=admin).status_code == 422
    ok = client.post("/workspace/invite", json={"email": "member@example.com", "role": "MEMBER"}, headers=admin)
    assert ok.status_code == 200
    assert client.post("/workspace/invite", json={"email": "member@example.com", "role": "MEMBER"}, headers=admin).status_code == 409


def test_invite_link_is_returned_when_email_is_not_configured(client, make_account, monkeypatch):
    owner = make_account("owner@example.com")
    monkeypatch.setenv("AUTH_SECRET", "s" * 40)
    res = client.post("/workspace/invite", json={"email": "m@example.com", "role": "MEMBER"}, headers=owner["headers"])
    assert res.status_code == 200 and res.json()["emailed"] is False
    assert res.json()["inviteLink"].startswith("https://app.example.test/reset-password?token=")


def test_plain_members_cannot_administer(client, make_account, db, monkeypatch):
    owner = make_account("owner@example.com")
    monkeypatch.setenv("AUTH_SECRET", "s" * 40)
    link = client.post("/workspace/invite", json={"email": "m@example.com", "role": "MEMBER"}, headers=owner["headers"]).json()["inviteLink"]
    member = client.post("/auth/reset", json={"token": token_from_link(link), "password": "a member passphrase"}).json()
    h = {"Authorization": f"Bearer {member['token']}"}
    assert client.patch("/workspace", json={"name": "Hijack"}, headers=h).status_code == 403
    assert client.post("/workspace/invite", json={"email": "z@example.com", "role": "MEMBER"}, headers=h).status_code == 403
    assert client.delete(f"/workspace/members/{owner['user']['id']}", headers=h).status_code == 403
    assert client.get("/workspace/members", headers=h).status_code == 200


def test_member_removal_rules(client, make_account, db, monkeypatch):
    owner = make_account("owner@example.com", workspace="Alpha")
    other = make_account("other@example.com", workspace="Beta")
    monkeypatch.setenv("AUTH_SECRET", "s" * 40)
    link = client.post("/workspace/invite", json={"email": "m@example.com", "role": "MEMBER"}, headers=owner["headers"]).json()["inviteLink"]
    member = client.post("/auth/reset", json={"token": token_from_link(link), "password": "a member passphrase"}).json()

    assert client.delete(f"/workspace/members/{owner['user']['id']}", headers=owner["headers"]).status_code == 400   # not yourself
    assert client.delete(f"/workspace/members/{other['user']['id']}", headers=owner["headers"]).status_code == 404   # other workspace
    assert any(u.email == "other@example.com" for u in db.user.rows)

    assert client.delete(f"/workspace/members/{member['user']['id']}", headers=owner["headers"]).status_code == 200
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {member['token']}"}).status_code == 401


def test_workspace_rename_and_slug_conflicts(client, make_account):
    a = make_account("a@example.com", workspace="Alpha")
    b = make_account("b@example.com", workspace="Beta")
    slug_b = client.get("/workspace", headers=b["headers"]).json()["slug"]
    assert client.patch("/workspace", json={"name": "Alpha Renamed"}, headers=a["headers"]).json()["name"] == "Alpha Renamed"
    assert client.patch("/workspace", json={"slug": slug_b}, headers=a["headers"]).status_code == 409
    assert client.patch("/workspace", json={"name": " "}, headers=a["headers"]).status_code == 422

"""Test harness: replaces the Prisma client with a small in-memory database.

The real client needs generated code and a live Postgres, neither of which exists in CI
for this repo, so the auth logic is exercised against this fake instead.
"""
import copy
import itertools
import sys
import types
from datetime import datetime, timezone

import pytest


class Row:
    def __init__(self, **fields):
        self.__dict__.update(fields)

    def model_dump(self):
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}


DEFAULTS = {
    "user": {"name": None, "passwordHash": None, "role": "MEMBER", "notificationPrefs": None, "lastSeenAt": None},
    "workspace": {"plan": "LOCAL_SCOUT"},
    "notification": {"read": False, "userId": None, "alertId": None, "rfpId": None, "body": None},
}


def _matches(row, where):
    for key, expected in (where or {}).items():
        actual = getattr(row, key, None)
        if isinstance(expected, dict) and "in" in expected:
            if actual not in expected["in"]:
                return False
        elif actual != expected:
            return False
    return True


class Table:
    def __init__(self, db, name):
        self.db, self.name, self.rows = db, name, []
        self._ids = itertools.count(1)

    def _hydrate(self, row, include):
        if include and include.get("user") and self.name == "session":
            row.user = next((u for u in self.db.user.rows if u.id == row.userId), None)
        return row

    async def create(self, data):
        fields = {**DEFAULTS.get(self.name, {}), **data}
        if self.name in ("user", "workspace"):
            key = "email" if self.name == "user" else "slug"
            if any(getattr(r, key) == fields[key] for r in self.rows):
                raise Exception(f"Unique constraint failed on {key}")
        fields.setdefault("id", f"{self.name}_{next(self._ids)}")
        fields.setdefault("createdAt", datetime.now(timezone.utc))
        row = Row(**fields)
        self.rows.append(row)
        return row

    async def find_unique(self, where, include=None):
        return next((self._hydrate(r, include) for r in self.rows if _matches(r, where)), None)

    find_first = find_unique

    async def find_many(self, where=None, **_):
        return [r for r in self.rows if _matches(r, where)]

    async def count(self, where=None):
        return len(await self.find_many(where))

    async def update(self, where, data):
        row = await self.find_unique(where)
        if row:
            row.__dict__.update(copy.deepcopy(data))
        return row

    async def update_many(self, where, data):
        rows = await self.find_many(where)
        for r in rows:
            r.__dict__.update(data)
        return len(rows)

    async def delete(self, where):
        row = await self.find_unique(where)
        if row:
            self.rows.remove(row)
            if self.name == "user":
                self.db.session.rows[:] = [s for s in self.db.session.rows if s.userId != row.id]
        return row

    async def delete_many(self, where=None):
        rows = await self.find_many(where)
        for r in rows:
            self.rows.remove(r)
        return len(rows)


class FakeDB:
    def __init__(self):
        for name in ("user", "workspace", "session", "alert", "notification", "savedrfp"):
            setattr(self, name, Table(self, name))


fake_db = FakeDB()
_module = types.ModuleType("api.db.client")
_module.db = fake_db
sys.modules["api.db.client"] = _module


@pytest.fixture(autouse=True)
def clean_state(monkeypatch):
    from api.app.security import limiter

    for name in ("user", "workspace", "session", "alert", "notification", "savedrfp"):
        getattr(fake_db, name).rows.clear()
    limiter.clear()
    for var in ("AUTH_SECRET", "RESEND_API_KEY", "EMAIL_FROM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "API_PUBLIC_URL"):
        monkeypatch.delenv(var, raising=False)
    monkeypatch.setenv("FRONTEND_URL", "https://app.example.test")
    yield


@pytest.fixture
def db():
    return fake_db


@pytest.fixture
def client():
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from api.app.routes.alerts import router as alerts
    from api.app.routes.auth import router as auth
    from api.app.routes.notifications import router as notifications
    from api.app.routes.workspace import router as workspace

    app = FastAPI()
    for r in (auth, workspace, alerts, notifications):
        app.include_router(r)
    return TestClient(app, follow_redirects=False)


@pytest.fixture
def make_account(client):
    counter = itertools.count(1)

    def _make(email=None, password="correct horse battery", workspace="Acme", name="Ada Lovelace"):
        email = email or f"user{next(counter)}@example.com"
        res = client.post("/auth/signup", json={"name": name, "email": email, "password": password, "workspaceName": workspace})
        assert res.status_code == 201, res.text
        body = res.json()
        return {"email": email, "password": password, "token": body["token"], "user": body["user"],
                "headers": {"Authorization": f"Bearer {body['token']}"}}

    return _make

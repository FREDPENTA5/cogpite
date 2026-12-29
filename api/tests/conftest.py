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

if "prisma.models" not in sys.modules:
    try:
        import prisma.models  # noqa: F401  (real generated client, when present)
    except ImportError:
        _models = types.ModuleType("prisma.models")
        for _name in ("Rfp", "SavedRfp"):
            setattr(_models, _name, type(_name, (), {}))
        sys.modules["prisma.models"] = _models


class _FakeJson:
    """Fallback wrapper matching prisma.Json when the generated client is absent."""

    def __init__(self, data):
        self.data = data


# Prisma Json columns must be written as prisma.Json(...) (or JSON strings), never bare dicts.
try:
    import prisma as _prisma
    if not hasattr(_prisma, "Json"):
        _prisma.Json = _FakeJson
except ImportError:
    _prisma = sys.modules.setdefault("prisma", types.ModuleType("prisma"))
    _prisma.Json = _FakeJson

JSON_COLUMNS = {
    "alert": ("filters",),
    "user": ("notificationPrefs",),
    "workspace": ("matchProfile",),
    "rfp": ("extractedJson",),
}


class Row:
    def __init__(self, **fields):
        self.__dict__.update(fields)

    def model_dump(self):
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}


DEFAULTS = {
    "user": {"name": None, "passwordHash": None, "role": "MEMBER", "notificationPrefs": None, "lastSeenAt": None},
    "workspace": {"plan": "LOCAL_SCOUT", "billingProvider": None, "planExpiresAt": None, "matchProfile": None},
    "savedrfp": {"stage": "REVIEWING", "notes": None},
    "mobilemoneypayment": {"currency": "UGX", "status": "PENDING", "provider": None, "transactionUuid": None,
                           "providerReference": None, "failureReason": None, "completedAt": None},
    "rfp": {"status": "COMPLETE", "categories": [], "techStack": [], "rawText": "full tender text", "country": None,
            "budgetTier": None, "complexity": None, "deadline": None},
    "digestsubscriber": {"unsubscribeToken": "tok", "unsubscribedAt": None, "confirmedAt": None, "lastSentAt": None},
    "notification": {"read": False, "userId": None, "alertId": None, "rfpId": None, "body": None},
}


def _matches(row, where):
    for key, expected in (where or {}).items():
        if key == "rfpId_workspaceId":  # compound unique key
            if not _matches(row, expected):
                return False
            continue
        actual = getattr(row, key, None)
        if isinstance(expected, dict):
            if "in" in expected:
                if actual not in expected["in"]:
                    return False
            elif "equals" in expected:
                same = str(actual).lower() == str(expected["equals"]).lower() if expected.get("mode") == "insensitive" else actual == expected["equals"]
                if not same:
                    return False
            elif "has_some" in expected:
                if not set(actual or []) & set(expected["has_some"]):
                    return False
            elif "gt" in expected:
                if actual is None or not actual > expected["gt"]:
                    return False
            elif "lte" in expected:
                if actual is None or actual > expected["lte"]:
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
        if include and include.get("rfp") and self.name == "savedrfp":
            row.rfp = next((r for r in self.db.rfp.rows if r.id == row.rfpId), None)
        return row

    def _coerce_json(self, data):
        out = dict(data)
        for col in JSON_COLUMNS.get(self.name, ()):
            if col in out and out[col] is not None:
                val = out[col]
                if isinstance(val, str):
                    continue
                if isinstance(val, _FakeJson) or (type(val).__name__ == "Json" and hasattr(val, "data")):
                    out[col] = copy.deepcopy(val.data)
                else:
                    raise TypeError(
                        f"{self.name}.{col} is a Prisma Json column; wrap dicts/lists with prisma.Json(...)"
                    )
        return out

    async def create(self, data):
        fields = {**DEFAULTS.get(self.name, {}), **self._coerce_json(data)}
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

    async def find_many(self, where=None, order=None, take=None, skip=0, cursor=None, include=None, **_):
        rows = [self._hydrate(r, include) for r in self.rows if _matches(r, where)]
        if order and list(order.values()) == ["desc"]:
            rows.reverse()  # rows are stored oldest first
        if cursor:
            ids = [r.id for r in rows]
            rows = rows[ids.index(cursor["id"]):] if cursor["id"] in ids else rows
        rows = rows[skip:]
        return rows[:take] if take else rows

    async def count(self, where=None):
        return len(await self.find_many(where))

    async def update(self, where, data):
        row = await self.find_unique(where)
        if row:
            row.__dict__.update(copy.deepcopy(self._coerce_json(data)))
        return row

    async def update_many(self, where, data):
        coerced = self._coerce_json(data)
        rows = await self.find_many(where)
        for r in rows:
            r.__dict__.update(copy.deepcopy(coerced))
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
        for name in ("user", "workspace", "session", "alert", "notification", "savedrfp", "rfp", "mobilemoneypayment", "featureflag", "digestsubscriber"):
            setattr(self, name, Table(self, name))
        self.raw_results = []

    async def query_raw(self, query, *args, **kwargs):
        """Tests queue what the next raw SQL call should return."""
        return self.raw_results.pop(0) if self.raw_results else []


fake_db = FakeDB()
_module = types.ModuleType("api.db.client")
_module.db = fake_db
sys.modules["api.db.client"] = _module


@pytest.fixture(autouse=True)
def clean_state(monkeypatch):
    from api.app.security import limiter

    for name in ("user", "workspace", "session", "alert", "notification", "savedrfp", "rfp", "mobilemoneypayment", "featureflag", "digestsubscriber"):
        getattr(fake_db, name).rows.clear()
    fake_db.raw_results.clear()
    limiter.clear()
    for var in ("AUTH_SECRET", "RESEND_API_KEY", "EMAIL_FROM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "API_PUBLIC_URL",
                "BACHS_API_KEY", "BACHS_WEBHOOK_SECRET", "BACHS_PRODUCT_LOCAL_SCOUT", "BACHS_PRODUCT_ENTERPRISE_HUNTER",
                "MARZPAY_API_KEY", "MARZPAY_API_SECRET", "MARZPAY_WEBHOOK_SECRET", "MARZPAY_BASE_URL",
                "MARZPAY_AMOUNT_LOCAL_SCOUT_UGX", "MARZPAY_AMOUNT_ENTERPRISE_HUNTER_UGX"):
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
    from api.app.routes.billing import router as billing
    from api.app.routes.digest import router as digest
    from api.app.routes.meta import router as meta
    from api.app.routes.notifications import router as notifications
    from api.app.routes.rfps import router as rfps
    from api.app.routes.tenders import router as tenders
    from api.app.routes.webhooks import router as webhooks
    from api.app.routes.workspace import router as workspace

    app = FastAPI()
    for r in (auth, workspace, alerts, notifications, meta, rfps, billing, webhooks, tenders, digest):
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

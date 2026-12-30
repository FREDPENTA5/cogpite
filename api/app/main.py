import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
# Import DB client lazily inside lifespan to avoid startup failure when prisma client isn't generated yet
from api.app.routes.rfps import router as rfps_router
from api.app.routes.webhooks import router as webhooks_router
from api.app.routes.billing import router as billing_router
from api.app.routes.meta import router as meta_router
from api.app.routes.alerts import router as alerts_router
from api.app.routes.notifications import router as notifications_router
from api.app.routes.workspace import router as workspace_router
from api.app.routes.ws import router as ws_router
from api.app.routes.auth import router as auth_router
from api.app.routes.tenders import router as tenders_router
from api.app.routes.digest import router as digest_router


def load_dotenv(dotenv_path: Path) -> None:
    if not dotenv_path.exists():
        return

    for line in dotenv_path.read_text(encoding="utf-8").splitlines():
        line = line.lstrip("\ufeff").strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


dotenv_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Lazy import the DB client so the app can start even if prisma client hasn't been generated yet.
    try:
        from importlib import import_module
        db_module = import_module('api.db.client')
        await db_module.connect()
    except Exception as e:
        # If the prisma client isn't generated or DB connection fails at startup, log and continue.
        print(f"Warning: DB client not available at startup: {e}")
        db_module = None

    try:
        yield
    finally:
        try:
            from api.app.routes.ws import shutdown_listener
            await shutdown_listener()
        except Exception:
            pass
        if db_module is not None:
            try:
                await db_module.disconnect()
            except Exception:
                pass


logger = logging.getLogger(__name__)


class JsonErrorMiddleware:
    """Catch unhandled HTTP errors inside CORSMiddleware so browsers still receive CORS headers and JSON."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        response_started = False

        async def send_wrapper(message):
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception:
            logger.exception("Unhandled error on %s %s", scope.get("method"), scope.get("path"))
            if response_started:
                raise
            response = JSONResponse(
                status_code=500,
                content={"detail": "Something went wrong on our side. Try again in a moment."},
            )
            await response(scope, receive, send)


app = FastAPI(title="Cogpite API", lifespan=lifespan)

# CORS — allow local dev + production Vercel frontend
ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
# Add the production frontend URL from env if set (plus www/apex sibling)
frontend_url = os.environ.get("FRONTEND_URL")
if frontend_url:
    frontend_url = frontend_url.rstrip("/")
    ALLOWED_ORIGINS.append(frontend_url)
    if frontend_url.startswith("https://www."):
        ALLOWED_ORIGINS.append("https://" + frontend_url[len("https://www."):])
    elif frontend_url.startswith("https://"):
        ALLOWED_ORIGINS.append("https://www." + frontend_url[len("https://"):])

app.add_middleware(JsonErrorMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(rfps_router)
app.include_router(webhooks_router)
app.include_router(billing_router)
app.include_router(meta_router)
app.include_router(alerts_router)
app.include_router(notifications_router)
app.include_router(workspace_router)
app.include_router(ws_router)
app.include_router(auth_router)
app.include_router(tenders_router)
app.include_router(digest_router)


@app.get("/health")
async def health():
    return {"status": "ok"}

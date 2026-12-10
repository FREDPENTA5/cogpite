# Authentication

Email and password accounts with server side sessions. Google sign in, password reset and invitation emails switch on when their settings exist, and the web app hides whatever is not configured.

## How it works

- Passwords are hashed with scrypt (N 32768, r 8, p 3) and a random salt. The parameters live inside each hash, so they can be raised later without a migration.
- A session is a random 32 byte token. The database stores only its SHA-256 hash in the `Session` table, so a leaked database cannot be replayed as logins. Sessions last 30 days.
- The web app keeps the token in a cookie on its own domain and sends it as `Authorization: Bearer`. The API also accepts a `session_token` cookie.
- Every workspace scoped route reads the workspace from the signed in user. No route takes a workspace id from the request.
- Sign up and sign in are rate limited in memory (10 failed sign ins per email per 15 minutes, 10 sign ups per IP per hour). With several API instances each keeps its own counters.

## Settings

| Variable | Needed | Purpose |
| --- | --- | --- |
| `AUTH_SECRET` | For reset, invitations and Google | Random string of 16 or more characters, for example from `openssl rand -hex 32`. Sign up and sign in work without it. |
| `FRONTEND_URL` | Yes | Base URL of the web app, used in emails and redirects. |
| `API_PUBLIC_URL` | For Google | Public URL of this API, for example `https://cogpite-api.onrender.com`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | For email | Resend credentials and sender. Without them the forgot password link is hidden and invitations return a link to share by hand. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | For Google | OAuth client. Authorised redirect URI: `{API_PUBLIC_URL}/auth/google/callback`. |

Add these in the Render dashboard under the API service's Environment tab. They are not in `render.yaml` on purpose: new `sync: false` entries can leave a Blueprint sync waiting for input.

## Checking a deploy

Open `{API URL}/auth/config` in a browser. You should see `{"googleEnabled":false,"resetEnabled":false}` (the flags turn true once configured). A 404 means the service is still running an older build: open the service in Render, look at the latest deploy, and use Manual Deploy if it did not start.

## Endpoints

`POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/password`, `POST /auth/forgot`, `POST /auth/reset`, `GET /auth/config`, `GET /auth/google`, `GET /auth/google/callback`.

Errors that belong to one input come back as `{"detail": {"field": "email", "message": "..."}}`. Everything else is `{"detail": "message"}`.

## Roles

`OWNER` and `ADMIN` can rename the workspace, invite members and remove members. Only the owner can invite or remove admins. The owner cannot be removed. Triggering tender syncs needs `OWNER` or `ADMIN`.

## Tests

```
pip install fastapi httpx pytest pydantic
python -m pytest api/tests
```

The tests run against an in-memory stand in for the Prisma client, so they need no database.

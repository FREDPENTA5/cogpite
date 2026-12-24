"""Full end-to-end Playwright browser test covering the entire Cogpite user journey.

Run against production or staging:
    E2E_BASE_URL=https://cogpite.com pytest tests/e2e/test_full_user_journey.py -v
"""

import asyncio
import os
import secrets
from pathlib import Path

import asyncpg
import pytest
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("E2E_BASE_URL", "https://cogpite.com").rstrip("/")


def _cleanup_workspace_by_email(email: str) -> None:
    db_url = os.environ.get("DATABASE_URL", "").strip()
    if not db_url:
        return

    async def _delete():
        conn = await asyncpg.connect(db_url)
        try:
            row = await conn.fetchrow('SELECT "workspaceId" FROM "User" WHERE email = $1', email)
            if row:
                await conn.execute('DELETE FROM "Workspace" WHERE id = $1', row["workspaceId"])
        finally:
            await conn.close()

    asyncio.run(_delete())


def test_full_user_journey_e2e():
    email = f"e2e_{secrets.token_hex(5)}@cogpite-test.invalid"
    password = "correct horse battery 42"
    workspace_name = f"E2E Studio {secrets.token_hex(2).upper()}"
    page_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            page.set_default_timeout(30000)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            # 1. Public pages: Home, Blog Hub (Cognite-style), & Pricing (USD/UGX toggle)
            page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")
            assert "Cogpite" in page.title()
            assert page.get_by_text("AI for Procurement").first.is_visible()

            page.goto(f"{BASE_URL}/blog", wait_until="domcontentloaded")
            assert page.get_by_role("tab", name="Uganda eGP & PPDA").first.is_visible()
            assert ".md" not in page.locator("article h2").first.inner_text()
            page.get_by_role("tab", name="AI & RFP Intelligence").first.click()
            page.get_by_role("tab", name="All").first.click()

            page.goto(f"{BASE_URL}/pricing", wait_until="networkidle")
            assert page.get_by_text("Local Scout").first.is_visible()
            assert page.get_by_text("Enterprise Hunter").first.is_visible()
            page.get_by_role("tab", name="UGX · Mobile Money").click()
            page.get_by_text("UGX 365k").first.wait_for(timeout=10000)
            page.get_by_role("tab", name="USD · Card").click()

            # Mobile responsiveness check (zero horizontal overflow at 390x844)
            page.set_viewport_size({"width": 390, "height": 844})
            for path in ("/", "/blog", "/pricing", "/login"):
                page.goto(f"{BASE_URL}{path}", wait_until="domcontentloaded")
                overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                assert overflow <= 2, f"Horizontal overflow on mobile for {path}: {overflow}px"
            page.set_viewport_size({"width": 1440, "height": 900})

            # 2. Sign up and land on Dashboard with live East Africa tenders
            page.goto(f"{BASE_URL}/signup", wait_until="networkidle")
            page.locator('input[name="name"]').fill("E2E Founder")
            page.locator('input[name="email"]').fill(email)
            page.locator('input[name="password"]').fill(password)
            page.locator('input[name="organization"]').fill(workspace_name)
            page.get_by_role("button", name="Create account").click()

            page.wait_for_url(f"{BASE_URL}/dashboard**", timeout=45000)
            # Wait for real tenders to render from Supabase Postgres
            page.wait_for_selector(".rfp-card, .projects-grid button", timeout=30000)
            assert page.get_by_text("RFP Feed").is_visible()
            # Workspace pill in Sidebar reflects the signed-in workspace
            page.get_by_text(workspace_name).first.wait_for(timeout=15000)

            # 3. Session persistence: reload + simulated mobile->desktop cookie drop
            page.set_viewport_size({"width": 390, "height": 844})
            page.reload(wait_until="domcontentloaded")
            page.wait_for_url(f"{BASE_URL}/dashboard**")

            # Switch to desktop viewport and clear cookie to simulate strict mobile->desktop switch
            page.set_viewport_size({"width": 1440, "height": 900})
            context.clear_cookies()
            page.goto(f"{BASE_URL}/dashboard", wait_until="domcontentloaded")
            # Auto-recovery from localStorage bounces cleanly back to /dashboard without signing out
            page.wait_for_url(f"{BASE_URL}/dashboard**", timeout=30000)
            assert page.get_by_text("RFP Feed").is_visible()

            # 4. Core product workflow: filter by Uganda, search, save, alerts, analytics, billing
            page.get_by_role("button", name="Uganda", exact=True).click()
            page.get_by_role("button", name="All markets", exact=True).click()

            # Visit Saved, Alerts, Analytics, and Settings -> Billing
            page.goto(f"{BASE_URL}/dashboard/saved", wait_until="domcontentloaded")
            page.goto(f"{BASE_URL}/dashboard/alerts", wait_until="domcontentloaded")
            page.goto(f"{BASE_URL}/dashboard/analytics", wait_until="domcontentloaded")
            page.goto(f"{BASE_URL}/dashboard/settings?tab=billing", wait_until="domcontentloaded")
            page.get_by_text("Enterprise Hunter").first.wait_for(timeout=20000)

            # 5. Sign out & sign back in
            page.get_by_role("button", name="Sign out").click()
            page.wait_for_url(f"{BASE_URL}/login**", timeout=20000)

            page.locator('input[name="email"]').fill(email)
            page.locator('input[name="password"]').fill(password)
            page.get_by_role("button", name="Sign in").click()
            page.wait_for_url(f"{BASE_URL}/dashboard**", timeout=30000)

            browser.close()

        assert page_errors == [], f"Uncaught browser errors: {page_errors}"
    finally:
        _cleanup_workspace_by_email(email)

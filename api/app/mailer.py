"""Transactional email through the Resend HTTP API.

Disabled unless both RESEND_API_KEY and EMAIL_FROM are set, so the rest of the
auth system works without any email provider.
"""
from __future__ import annotations

import html
import logging
import os
from typing import Optional

import httpx

log = logging.getLogger("cogpite.mailer")


def email_enabled() -> bool:
    return bool(os.environ.get("RESEND_API_KEY") and os.environ.get("EMAIL_FROM"))


def frontend_url() -> str:
    return os.environ.get("FRONTEND_URL", "http://localhost:3000").rstrip("/")


async def send_email(to: str, subject: str, text: str, html_body: Optional[str] = None) -> bool:
    """Send one email. Returns False (never raises) so callers cannot leak whether an account exists."""
    if not email_enabled():
        return False
    payload = {
        "from": os.environ["EMAIL_FROM"],
        "to": [to],
        "subject": subject,
        "text": text,
    }
    if html_body:
        payload["html"] = html_body
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {os.environ['RESEND_API_KEY']}"},
                json=payload,
            )
        if res.status_code >= 300:
            log.warning("Email provider returned %s", res.status_code)
            return False
        return True
    except httpx.HTTPError as exc:
        log.warning("Email send failed: %s", exc.__class__.__name__)
        return False


def _button_page(heading: str, intro: str, label: str, url: str, footer: str) -> str:
    h, i, l, u, f = (html.escape(x, quote=True) for x in (heading, intro, label, url, footer))
    return (
        '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#111">'
        f'<h1 style="font-size:22px;font-weight:600;margin:0 0 12px">{h}</h1>'
        f'<p style="font-size:15px;line-height:1.6;color:#444;margin:0 0 24px">{i}</p>'
        f'<a href="{u}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;'
        f'padding:12px 20px;border-radius:8px;font-size:15px;font-weight:500">{l}</a>'
        f'<p style="font-size:13px;line-height:1.6;color:#777;margin:24px 0 0">{f}</p>'
        f'<p style="font-size:12px;color:#999;margin:16px 0 0;word-break:break-all">{u}</p>'
        "</div>"
    )


async def send_digest_confirmation(to: str, link: str) -> bool:
    return await send_email(
        to,
        "Confirm your Cogpite tender digest",
        f"Confirm that you want the weekly tender digest:\n\n{link}\n\nIf you did not ask for this, ignore this email.",
        _button_page(
            "Confirm your digest",
            "Confirm that you want Cogpite's weekly tender digest.",
            "Confirm",
            link,
            "If you did not ask for this, ignore this email and you will not get the digest.",
        ),
    )


async def send_reset_email(to: str, link: str) -> bool:
    return await send_email(
        to,
        "Reset your Cogpite password",
        f"Use this link to choose a new password. It expires in 1 hour and works once.\n\n{link}\n\n"
        "If you did not ask for this, you can ignore this email.",
        _button_page(
            "Reset your password",
            "Use the button below to choose a new password. The link expires in 1 hour and works once.",
            "Choose a new password",
            link,
            "If you did not ask for this, you can ignore this email. Your password will not change.",
        ),
    )


async def send_invite_email(to: str, inviter: str, workspace: str, link: str) -> bool:
    return await send_email(
        to,
        f"{inviter} invited you to {workspace} on Cogpite",
        f"{inviter} invited you to join {workspace} on Cogpite.\n\nSet your password to get started "
        f"(the link expires in 7 days):\n\n{link}",
        _button_page(
            f"Join {workspace}",
            f"{inviter} invited you to join {workspace} on Cogpite. Set a password to get started.",
            "Accept invitation",
            link,
            "This invitation link expires in 7 days.",
        ),
    )

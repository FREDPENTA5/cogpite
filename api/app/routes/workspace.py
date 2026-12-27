from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from api.app import mailer
from api.app.billing.access import is_locked, is_paid
from api.app.billing.limits import enforce_limit
from api.app.middleware.auth import get_workspace_id, require_admin, role_name
from api.app.routes.auth import INVITE_TTL_SECONDS, field_error, make_password_token, password_link
from api.app.security import auth_secret, is_valid_email, normalize_email, slugify
from api.db.client import db

router = APIRouter(prefix="/workspace", tags=["workspace"])

INVITABLE_ROLES = ("ADMIN", "MEMBER")


class WorkspaceUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None


class InviteMember(BaseModel):
    email: str
    role: str = "MEMBER"


def member_view(user) -> dict:
    """Never include password hashes or notification settings in a member listing."""
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": role_name(user.role),
        "workspaceId": user.workspaceId,
        "createdAt": user.createdAt,
        "lastSeenAt": getattr(user, "lastSeenAt", None),
    }


@router.get("")
async def get_workspace(workspace_id: str = Depends(get_workspace_id)):
    ws = await db.workspace.find_unique(where={"id": workspace_id})
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return {**ws.model_dump(), "paid": is_paid(ws), "locked": await is_locked(workspace_id)}


@router.patch("")
async def update_workspace(data: WorkspaceUpdate, user=Depends(require_admin)):
    update_data = {}
    if data.name is not None:
        name = data.name.strip()
        if not name or len(name) > 80:
            raise field_error("name", "Enter a workspace name up to 80 characters.")
        update_data["name"] = name
    if data.slug is not None:
        slug = slugify(data.slug)
        existing = await db.workspace.find_unique(where={"slug": slug})
        if existing and existing.id != user.workspaceId:
            raise field_error("slug", "That workspace URL is taken.", 409)
        update_data["slug"] = slug
    if update_data:
        return await db.workspace.update(where={"id": user.workspaceId}, data=update_data)
    return await get_workspace(user.workspaceId)


@router.get("/members")
async def list_members(workspace_id: str = Depends(get_workspace_id)):
    members = await db.user.find_many(where={"workspaceId": workspace_id})
    return [member_view(m) for m in members]


@router.post("/invite")
async def invite_member(data: InviteMember, user=Depends(require_admin)):
    email = normalize_email(data.email)
    role = data.role.strip().upper()
    if not is_valid_email(email):
        raise field_error("email", "Enter a valid email address.")
    if role not in INVITABLE_ROLES:
        raise field_error("role", "Choose Admin or Member.")
    if role == "ADMIN" and role_name(user.role) != "OWNER":
        raise HTTPException(status_code=403, detail="Only the workspace owner can invite admins.")
    if not auth_secret():
        raise HTTPException(
            status_code=503,
            detail="Invitations need AUTH_SECRET to be configured on the server.",
        )
    if await db.user.find_unique(where={"email": email}):
        raise field_error("email", "That email already has an account.", 409)

    await enforce_limit("user", user.workspaceId)
    invited = await db.user.create(
        data={"email": email, "name": email.split("@")[0], "role": role, "workspaceId": user.workspaceId}
    )
    link = password_link(make_password_token(invited, "invite", INVITE_TTL_SECONDS))
    workspace = await db.workspace.find_unique(where={"id": user.workspaceId})
    emailed = await mailer.send_invite_email(email, user.name or user.email, workspace.name, link)
    result = member_view(invited)
    result["emailed"] = emailed
    # Without an email provider the admin shares the link by hand.
    if not emailed:
        result["inviteLink"] = link
    return result


@router.delete("/members/{user_id}")
async def remove_member(user_id: str, user=Depends(require_admin)):
    target = await db.user.find_first(where={"id": user_id, "workspaceId": user.workspaceId})
    if not target:
        raise HTTPException(status_code=404, detail="Member not found")
    if target.id == user.id:
        raise HTTPException(status_code=400, detail="You cannot remove yourself.")
    target_role = role_name(target.role)
    if target_role == "OWNER":
        raise HTTPException(status_code=403, detail="The workspace owner cannot be removed.")
    if target_role == "ADMIN" and role_name(user.role) != "OWNER":
        raise HTTPException(status_code=403, detail="Only the workspace owner can remove admins.")
    await db.session.delete_many(where={"userId": target.id})
    # Saved RFPs belong to the workspace, so hand them to the admin doing the removal.
    await db.savedrfp.update_many(where={"savedById": target.id}, data={"savedById": user.id})
    await db.user.delete(where={"id": target.id})
    return {"status": "ok"}

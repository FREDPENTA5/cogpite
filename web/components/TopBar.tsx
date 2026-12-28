"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, CreditCard, LogOut, Settings } from "lucide-react";
import { api, type UserProfile, type Workspace } from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { NotificationBell } from "@/components/NotificationBell";

const ROLE: Record<string, string> = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };

const planName = (w: Workspace | null) =>
  !w ? "" : w.locked ? "No active plan" : w.plan === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout";

const initials = (value: string) =>
  value.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

/** Where you are (company and plan) on the left, who you are on the right. */
export function TopBar() {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getProfile().then(setMe).catch(() => {});
    api.getWorkspace().then(setWorkspace).catch(() => {});
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const signOut = async () => {
    // Revoke the session on the server first, then drop local session state either way.
    try { await api.logout(); } catch { /* already signed out or offline */ }
    clearSession();
    router.push("/login");
  };

  const person = me?.name?.trim() || me?.email?.split("@")[0] || "Account";
  const role = me ? ROLE[me.role] ?? "" : "";
  const item = "flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-body text-ink hover:bg-fill";

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 bg-canvas px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2 md:hidden" aria-label="Cogpite — AI for Procurement">
          <img src="/cogpite-icon.png" alt="" width={24} height={24} className="h-6 w-6 shrink-0" />
          <span className="flex flex-col leading-none">
            <span className="text-[14px] font-semibold tracking-[-0.02em] text-ink">COGPITE</span>
            <span className="mt-[2px] text-[8px] font-medium uppercase tracking-[0.14em] text-muted">
              AI for Procurement
            </span>
          </span>
        </Link>
        <p className="flex min-w-0 items-center gap-2.5 text-body">
          <span className="hidden truncate font-medium md:inline">{workspace?.name ?? ""}</span>
          {workspace && (
            workspace.locked ? (
              <Link
                href="/dashboard/settings?tab=billing"
                className="whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 text-meta font-medium text-white hover:bg-black"
              >
                Activate plan
              </Link>
            ) : (
              <span className="whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 shadow-control text-meta text-muted">
                {planName(workspace)}
              </span>
            )
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <NotificationBell />
        <div className="relative" ref={menu}>
          <button type="button" aria-haspopup="true" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen((v) => !v)} className="flex h-10 items-center gap-2.5 rounded-control px-1.5 hover:bg-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-meta font-medium text-white" aria-hidden>{initials(person)}</span>
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-[160px] truncate text-small font-medium leading-4">{person}</span>
              <span className="block text-meta text-muted">{role}</span>
            </span>
            <ChevronDown size={16} className="hidden text-muted sm:block" aria-hidden />
          </button>
          {open && (
            <div className="absolute right-0 top-12 w-60 rounded-panel bg-white p-1.5 shadow-pop">
              <div className="px-2.5 pb-2 pt-1.5">
                <p className="truncate text-body font-medium">{person}</p>
                <p className="truncate text-small text-muted">{me?.email}</p>
                <p className="mt-1 text-small text-muted">{[role, planName(workspace)].filter(Boolean).join(", ")}</p>
              </div>
              <div className="pt-1.5">
                <Link href="/dashboard/settings" className={item} onClick={() => setOpen(false)}><Settings size={16} aria-hidden />Settings</Link>
                <Link href="/dashboard/settings?tab=billing" className={item} onClick={() => setOpen(false)}><CreditCard size={16} aria-hidden />Billing</Link>
                <button type="button" className={item} onClick={signOut}><LogOut size={16} aria-hidden />Sign out</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api, type Workspace } from "@/lib/api";
import { clearSession, getToken } from "@/lib/auth";
import { BarChart3, Bell, Columns3, CreditCard, Ellipsis, LogOut, Search, Settings, Sun, type LucideIcon } from "lucide-react";

type Item = { label: string; short?: string; href: string; icon: LucideIcon };

const MAIN: Item[] = [
  { label: "Today", href: "/dashboard", icon: Sun },
  { label: "Pipeline", href: "/dashboard/pipeline", icon: Columns3 },
  { label: "All tenders", short: "Search", href: "/dashboard/all", icon: Search },
  { label: "Alerts", href: "/dashboard/alerts", icon: Bell },
];
const MORE: Item[] = [
  { label: "Insights", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Billing", href: "/dashboard/settings?tab=billing", icon: CreditCard },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [more, setMore] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    // Re-sync session cookie from localStorage backup when returning to tab or switching desktop/mobile view.
    const sync = () => { getToken(); };
    sync();
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    api.getWorkspace().then(setWorkspace).catch(() => {});
    return () => {
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => setMore(false), [pathname, searchParams]);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    const onBilling = pathname === "/dashboard/settings" && searchParams.get("tab") === "billing";
    if (href === "/dashboard/settings?tab=billing") return onBilling;
    if (href === "/dashboard/settings") return pathname === href && !onBilling;
    return pathname.startsWith(href);
  };

  const signOut = async () => {
    // Revoke the session on the server first, then drop local session state either way.
    try { await api.logout(); } catch { /* already signed out or offline */ }
    clearSession();
    router.push("/login");
  };

  const wsName = workspace?.name || "Cogpite";
  const planLabel = !workspace ? "" : workspace.locked ? "Free plan" : workspace.plan === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout";

  const row = (item: Item) => {
    const on = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={`flex h-9 items-center gap-3 rounded-control px-3.5 text-body font-semibold ${on ? "bg-ink text-white" : "text-ink hover:bg-fill"}`}
      >
        <item.icon size={17} strokeWidth={2.25} aria-hidden />
        {item.label}
      </Link>
    );
  };

  const signOutRow = (
    <button type="button" className="flex h-9 w-full items-center gap-3 rounded-control px-3.5 text-body font-semibold text-ink hover:bg-fill" onClick={signOut}>
      <LogOut size={17} strokeWidth={2.25} aria-hidden />
      Sign out
    </button>
  );

  const identity = (
    <div className="flex items-center gap-3 px-1.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-ink text-title font-bold text-white" aria-hidden>
        {wsName.trim().charAt(0).toUpperCase() || "C"}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body font-bold leading-tight">{wsName}</span>
        <span className="block text-small font-medium text-muted">{planLabel}</span>
      </span>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[208px] shrink-0 flex-col gap-6 overflow-y-auto px-3 py-5 md:flex">
        {identity}
        <nav className="flex flex-col gap-1" aria-label="Main">{MAIN.map(row)}</nav>
        <nav className="mt-auto flex flex-col gap-1" aria-label="Account">
          {MORE.map(row)}
          {signOutRow}
        </nav>
      </aside>

      {/* Phone: tabs at the bottom, where the thumb is. */}
      {more && (
        <>
          <button type="button" className="fixed inset-0 z-[95] bg-black/60 md:hidden" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[96] flex flex-col gap-1 rounded-panel bg-white p-3 md:hidden">
            <div className="pb-3 pt-1">{identity}</div>
            {MORE.map(row)}
            {signOutRow}
          </div>
        </>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-[100] flex bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_#dcdcd6] md:hidden" aria-label="Main">
        {MAIN.map((item) => {
          const on = isActive(item.href) && !more;
          return (
            <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined} className="flex flex-1 flex-col items-center gap-1 py-2">
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? "bg-ink text-white" : "text-ink"}`}><item.icon size={20} strokeWidth={2.25} aria-hidden /></span>
              <span className={`text-meta ${on ? "font-bold text-ink" : "font-semibold text-muted"}`}>{item.short ?? item.label}</span>
            </Link>
          );
        })}
        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="flex flex-1 flex-col items-center gap-1 py-2">
          <span className={`flex h-8 w-14 items-center justify-center rounded-full ${more ? "bg-ink text-white" : "text-ink"}`}><Ellipsis size={20} strokeWidth={2.25} aria-hidden /></span>
          <span className={`text-meta ${more ? "font-bold text-ink" : "font-semibold text-muted"}`}>More</span>
        </button>
      </nav>
    </>
  );
}

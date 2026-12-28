"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getToken } from "@/lib/auth";
import { BarChart3, Bell, Columns3, CreditCard, Ellipsis, Search, Settings, Sun, type LucideIcon } from "lucide-react";

type Item = { label: string; short?: string; href: string; icon: LucideIcon };

const MAIN: Item[] = [
  { label: "Today", href: "/dashboard", icon: Sun },
  { label: "Pipeline", href: "/dashboard/pipeline", icon: Columns3 },
  { label: "All tenders", short: "Search", href: "/dashboard/all", icon: Search },
  { label: "Alerts", href: "/dashboard/alerts", icon: Bell },
  { label: "Insights", href: "/dashboard/analytics", icon: BarChart3 },
];

const ACCOUNT: Item[] = [
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Billing", href: "/dashboard/settings?tab=billing", icon: CreditCard },
];

const MOBILE_MAIN = MAIN.slice(0, 4);
const MOBILE_MORE = [MAIN[4], ...ACCOUNT];

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [more, setMore] = useState(false);

  useEffect(() => {
    // Re-sync session cookie from localStorage backup when returning to tab or switching desktop/mobile view.
    const sync = () => { getToken(); };
    sync();
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);

    // Quick-jump navigation: press "g" then t/p/a/l/i/s
    let chordAt = 0;
    const ROUTES: Record<string, string> = {
      t: "/dashboard",
      p: "/dashboard/pipeline",
      a: "/dashboard/all",
      l: "/dashboard/alerts",
      i: "/dashboard/analytics",
      s: "/dashboard/settings",
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      const now = Date.now();
      if (k === "g") {
        chordAt = now;
        return;
      }
      if (chordAt && now - chordAt < 900 && ROUTES[k]) {
        chordAt = 0;
        e.preventDefault();
        router.push(ROUTES[k]);
      } else {
        chordAt = 0;
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("keydown", onKey);
    };
  }, [router]);

  useEffect(() => setMore(false), [pathname, searchParams]);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    const onBilling = pathname === "/dashboard/settings" && searchParams.get("tab") === "billing";
    if (href === "/dashboard/settings?tab=billing") return onBilling;
    if (href === "/dashboard/settings") return pathname === href && !onBilling;
    return pathname.startsWith(href);
  };

  const row = (item: Item) => {
    const on = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={`flex h-9 items-center gap-3 rounded-control px-3 text-body transition-colors ${
          on
            ? "bg-ink font-medium text-white"
            : "text-muted hover:bg-canvas hover:text-ink"
        }`}
      >
        <item.icon size={17} strokeWidth={on ? 2 : 1.75} aria-hidden />
        {item.label}
      </Link>
    );
  };

  const brand = (
    <Link href="/dashboard" className="flex h-14 shrink-0 items-center gap-2.5 border-b border-[#e6e6e1] px-4" aria-label="Cogpite — AI for Procurement, go to Today">
      <img src="/cogpite-icon.png" alt="" width={26} height={26} className="h-[26px] w-[26px] shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">COGPITE</span>
        <span className="mt-[3px] text-[8.5px] font-medium uppercase tracking-[0.16em] text-muted">
          AI for Procurement
        </span>
      </span>
    </Link>
  );

  return (
    <>
      <aside className="hidden w-[224px] shrink-0 flex-col border-r border-[#e6e6e1] bg-white md:flex">
        {brand}
        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
            Workspace
          </p>
          <nav className="flex flex-col gap-0.5" aria-label="Main">
            {MAIN.map(row)}
          </nav>
        </div>
        <nav className="border-t border-[#e6e6e1] p-3 flex flex-col gap-0.5" aria-label="Account">
          {ACCOUNT.map(row)}
        </nav>
      </aside>

      {/* Phone: tabs at the bottom, where the thumb is. */}
      {more && (
        <>
          <button type="button" className="fixed inset-0 z-[95] bg-black/60 md:hidden" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[96] flex flex-col gap-1 rounded-panel bg-white p-3 shadow-pop md:hidden">
            {MOBILE_MORE.map(row)}
          </div>
        </>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-[100] flex border-t border-[#e6e6e1] bg-white px-2 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Main">
        {MOBILE_MAIN.map((item) => {
          const on = isActive(item.href) && !more;
          return (
            <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined} className="flex flex-1 flex-col items-center gap-1 py-2">
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? "bg-ink text-white" : "text-muted"}`}><item.icon size={19} strokeWidth={on ? 2 : 1.75} aria-hidden /></span>
              <span className={`text-meta ${on ? "font-medium text-ink" : "font-normal text-muted"}`}>{item.short ?? item.label}</span>
            </Link>
          );
        })}
        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="flex flex-1 flex-col items-center gap-1 py-2">
          <span className={`flex h-8 w-14 items-center justify-center rounded-full ${more ? "bg-ink text-white" : "text-muted"}`}><Ellipsis size={19} strokeWidth={1.75} aria-hidden /></span>
          <span className={`text-meta ${more ? "font-medium text-ink" : "font-normal text-muted"}`}>More</span>
        </button>
      </nav>
    </>
  );
}

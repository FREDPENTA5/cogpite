"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { getToken } from "@/lib/auth";
import { BarChart3, Bell, Columns3, CreditCard, Ellipsis, Search, Settings, Sun, type LucideIcon } from "lucide-react";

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
  const searchParams = useSearchParams();
  const [more, setMore] = useState(false);

  useEffect(() => {
    // Re-sync session cookie from localStorage backup when returning to tab or switching desktop/mobile view.
    const sync = () => { getToken(); };
    sync();
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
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

  const row = (item: Item) => {
    const on = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={`flex h-9 items-center gap-3 rounded-control px-3.5 text-body ${on ? "bg-white font-medium text-ink shadow-control" : "text-muted hover:bg-white hover:text-ink"}`}
      >
        <item.icon size={17} strokeWidth={1.75} aria-hidden />
        {item.label}
      </Link>
    );
  };

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-2.5 py-1" aria-label="Cogpite — AI for Procurement, go to Today">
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
      <aside className="hidden w-[216px] shrink-0 flex-col gap-5 overflow-y-auto px-3 py-3 md:flex">
        {brand}
        <nav className="flex flex-col gap-1" aria-label="Main">{MAIN.map(row)}</nav>
        <nav className="mt-auto flex flex-col gap-1" aria-label="Account">
          {MORE.map(row)}
        </nav>
      </aside>

      {/* Phone: tabs at the bottom, where the thumb is. */}
      {more && (
        <>
          <button type="button" className="fixed inset-0 z-[95] bg-black/60 md:hidden" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[96] flex flex-col gap-1 rounded-panel bg-white p-3 md:hidden">
            {MORE.map(row)}
            </div>
        </>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-[100] flex bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-pop md:hidden" aria-label="Main">
        {MAIN.map((item) => {
          const on = isActive(item.href) && !more;
          return (
            <Link key={item.href} href={item.href} aria-current={on ? "page" : undefined} className="flex flex-1 flex-col items-center gap-1 py-2">
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? "bg-fill text-ink" : "text-muted"}`}><item.icon size={20} strokeWidth={1.75} aria-hidden /></span>
              <span className={`text-meta ${on ? "font-medium text-ink" : "font-normal text-muted"}`}>{item.short ?? item.label}</span>
            </Link>
          );
        })}
        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="flex flex-1 flex-col items-center gap-1 py-2">
          <span className={`flex h-8 w-14 items-center justify-center rounded-full ${more ? "bg-fill text-ink" : "text-muted"}`}><Ellipsis size={20} strokeWidth={1.75} aria-hidden /></span>
          <span className={`text-meta ${more ? "font-medium text-ink" : "font-normal text-muted"}`}>More</span>
        </button>
      </nav>
    </>
  );
}

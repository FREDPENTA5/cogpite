"use client";

import Link from "next/link";
import { tidy } from "@/lib/title";
import type { TodayTender } from "@/lib/api";

export const PANEL = "rounded-xl border border-slate-200 bg-white";
export const PRIMARY = "inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-medium text-white transition hover:bg-black disabled:opacity-50";
export const SECONDARY = "inline-flex h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 transition hover:ring-slate-900";
export const QUIET = "text-sm text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline";
export const PAGE = "mx-auto w-full max-w-[920px] px-4 pb-16 pt-16 sm:px-8 md:pt-8";

export const LEVEL: Record<string, string> = { strong: "Strong fit", good: "Good fit", possible: "Possible fit" };

export function formatDay(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "No deadline given";
}

export function daysUntil(iso: string | null): number | null {
  return iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000) : null;
}

/** Urgency reads at a glance: red within 3 days, amber within a week. */
export function Due({ days }: { days: number | null }) {
  if (days === null) return <span className="text-sm text-slate-400">No deadline</span>;
  const tone = days <= 3 ? "bg-red-50 text-red-700" : days <= 7 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700";
  const text = days < 0 ? "Closed" : days === 0 ? "Closes today" : `${days} ${days === 1 ? "day" : "days"} left`;
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${tone}`}>{text}</span>;
}

export function TenderRow({ tender, children }: { tender: TodayTender; children?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <Link href={`/dashboard/tender/${tender.id}`} className="line-clamp-2 text-[15px] font-medium leading-snug text-slate-900 hover:underline">
          {tidy(tender.title)}
        </Link>
        <p className="mt-1 text-[13px] text-slate-500">
          {[tender.issuingAgency, tender.country, tender.fit.level ? LEVEL[tender.fit.level] : null].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <Due days={tender.fit.daysLeft} />
        {children}
      </div>
    </li>
  );
}

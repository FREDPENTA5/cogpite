"use client";

import Link from "next/link";
import type { Fit } from "@/lib/api";
import { shortName } from "@/lib/tender";
import { tidy } from "@/lib/title";
import { KindIcon, LEVEL, SECONDARY, buyerOf, daysUntil, dueText, formatDay } from "./shared";

type Focused = {
  id: string; title: string; issuingAgency: string | null; country: string | null; deadline: string | null;
  summary?: string | null; fit?: Fit; freeThisWeek?: boolean; locked?: boolean;
};

/** The one tender in front of you. Says each thing once. */
export function Focus({ tender, children, heading = "h2" }: { tender: Focused; children: React.ReactNode; heading?: "h1" | "h2" }) {
  const days = daysUntil(tender.deadline);
  const name = shortName(tender.title, tender.issuingAgency);
  const Title = heading;
  const urgent = days !== null && days >= 0 && days <= 3;
  // One sentence for the fit. Time to prepare is left out: the deadline line says it.
  const why = (tender.fit?.reasons ?? [])
    .filter((r) => !/time to prepare/i.test(r))
    .map((r, i) => (i === 0 ? r : r.charAt(0).toLowerCase() + r.slice(1)).replace(/, where you bid$/, ""))
    .join(", ");
  const warnings = (tender.fit?.cautions ?? []).filter((c) => !/days? to prepare|within a day/.test(c));
  // The full procurement title belongs on the tender's own page, not beside the list.
  const showOfficial = heading === "h1" && name.toLowerCase() !== tender.title.trim().toLowerCase();

  return (
    <article className="rounded-panel border border-line bg-white p-4 text-ink sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5"><KindIcon title={tender.title} /></span>
        <div className="min-w-0">
          <Title className="text-lead font-semibold leading-tight tracking-[-0.02em]">{name}</Title>
          <p className="mt-1 text-body font-medium text-muted">{buyerOf(tender)}</p>
        </div>
      </div>

      <p className={`mt-3 text-body font-medium ${urgent ? "text-urgent" : ""}`}>
        {days === null ? "No deadline given" : `${dueText(days)}${days > 0 ? " left" : ""}, closes ${formatDay(tender.deadline)}`}
      </p>
      {tender.fit?.level && (
        <p className="mt-1 text-body font-medium">
          <span className="font-medium text-brand">{LEVEL[tender.fit.level]}.</span> {why}
        </p>
      )}
      {warnings.map((w) => <p key={w} className="mt-1 text-body font-medium text-urgent">{w}</p>)}
      {tender.summary && <p className="mt-3 line-clamp-4 text-body leading-relaxed text-muted">{tender.summary}</p>}
      {tender.freeThisWeek && <p className="mt-3 text-small font-medium">Free to read this week.</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2 [&>a]:flex-1 [&>a]:whitespace-nowrap [&>button]:flex-1 [&>button]:whitespace-nowrap">{children}</div>
      {showOfficial && (
        <p className="mt-4 break-words text-meta text-muted">Official title: {tidy(tender.title.replace(/,(?=\S)/g, ", "))}</p>
      )}
    </article>
  );
}

export function UnlockLink() {
  return <Link href="/dashboard/settings?tab=billing" className={SECONDARY}>Unlock details</Link>;
}

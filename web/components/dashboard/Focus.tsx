"use client";

import Link from "next/link";
import type { Fit } from "@/lib/api";
import { shortName } from "@/lib/tender";
import { tidy } from "@/lib/title";
import { KindTile, LEVEL, Reasons, buyerOf, daysUntil, dueText, formatDay } from "./shared";

export const ON_INK = {
  primary: "inline-flex h-9 items-center justify-center gap-2 rounded-control bg-white px-4 text-body font-bold text-ink hover:bg-fill disabled:opacity-40",
  secondary: "inline-flex h-9 items-center justify-center gap-2 rounded-control bg-ink-soft px-4 text-body font-bold text-white hover:bg-[#343744]",
  quiet: "text-body font-bold text-white underline decoration-2 underline-offset-4",
};

type Focused = {
  id: string; title: string; issuingAgency: string | null; country: string | null; deadline: string | null;
  summary?: string | null; fit?: Fit; freeThisWeek?: boolean; locked?: boolean;
};

/** The one tender in front of you, on ink so it stands apart from the list. */
export function Focus({ tender, children, heading = "h2" }: { tender: Focused; children: React.ReactNode; heading?: "h1" | "h2" }) {
  const days = tender.fit?.daysLeft ?? daysUntil(tender.deadline);
  const name = shortName(tender.title, tender.issuingAgency);
  const Title = heading;
  const urgent = days !== null && days >= 0 && days <= 3;

  return (
    <article className="rounded-panel bg-ink p-6 text-white sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <KindTile title={tender.title} large />
        {tender.fit?.level && <span className="rounded-full bg-brand px-3.5 py-1.5 text-small font-bold">{LEVEL[tender.fit.level]}</span>}
      </div>
      <Title className="mt-5 text-lead font-bold leading-[1.15] tracking-[-0.02em]">{name}</Title>
      <p className="mt-2 text-body font-semibold text-onink">{buyerOf(tender)}</p>

      <p className="mt-3 flex flex-wrap items-center gap-2 text-small font-semibold">
        <span className={`rounded-full px-2.5 py-1 font-bold ${urgent ? "bg-urgent" : "bg-ink-soft"}`}>
          {days === null ? "No deadline given" : `${dueText(days)}${days > 0 ? " left" : ""}`}
        </span>
        {days !== null && <span className="text-onink">Closes {formatDay(tender.deadline)}</span>}
      </p>

      {tender.fit && (tender.fit.reasons.length > 0 || tender.fit.cautions.length > 0) && (
        <div className="mt-4"><Reasons reasons={tender.fit.reasons} cautions={tender.fit.cautions.filter((c) => !/days? to prepare|within a day/.test(c))} onInk /></div>
      )}
      {tender.summary && <p className="mt-5 line-clamp-4 text-body leading-relaxed text-onink">{tender.summary}</p>}
      {tender.freeThisWeek && <p className="mt-5 text-small font-bold">Free to read this week.</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2 [&>a]:flex-1 [&>a]:whitespace-nowrap [&>button]:flex-1 [&>button]:whitespace-nowrap">{children}</div>
      {name.toLowerCase() !== tender.title.trim().toLowerCase() && (
        <p className="mt-4 line-clamp-2 break-words text-meta text-onink" title={tender.title}>Official title: {tidy(tender.title.replace(/,(?=\S)/g, ", "))}</p>
      )}
    </article>
  );
}

export function UnlockLink() {
  return <Link href="/dashboard/settings?tab=billing" className={ON_INK.secondary}>Unlock details</Link>;
}

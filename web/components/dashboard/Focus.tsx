"use client";

import Link from "next/link";
import type { Fit } from "@/lib/api";
import { shortName } from "@/lib/tender";
import { KindTile, LEVEL, Reasons, buyerOf, daysUntil, formatDay } from "./shared";

export const ON_INK = {
  primary: "inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[15px] font-bold text-ink hover:bg-fill disabled:opacity-40",
  secondary: "inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink-soft px-6 text-[15px] font-bold text-white hover:bg-[#343744]",
  quiet: "text-[15px] font-bold text-white underline decoration-2 underline-offset-4",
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
    <article className="rounded-[28px] bg-ink p-6 text-white sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <KindTile title={tender.title} large />
        {tender.fit?.level && <span className="rounded-full bg-brand px-3.5 py-1.5 text-sm font-bold">{LEVEL[tender.fit.level]}</span>}
      </div>
      <Title className="mt-5 text-[26px] font-bold leading-[1.15] tracking-[-0.02em]">{name}</Title>
      <p className="mt-2 text-[15px] font-semibold text-onink">{buyerOf(tender)}</p>

      <div className={`mt-5 flex items-end justify-between gap-4 rounded-2xl p-4 ${urgent ? "bg-urgent" : "bg-ink-soft"}`}>
        {days === null ? <p className="text-lg font-bold">No deadline given</p> : (
          <>
            <p className="flex items-baseline gap-2">
              <span className="text-6xl font-bold leading-none tracking-[-0.05em]">{Math.max(days, 0)}</span>
              <span className="text-base font-bold">{days === 1 ? "day left" : "days left"}</span>
            </p>
            <p className="text-right text-sm font-semibold">Closes<br />{formatDay(tender.deadline)}</p>
          </>
        )}
      </div>

      {tender.fit && (tender.fit.reasons.length > 0 || tender.fit.cautions.length > 0) && (
        <div className="mt-6"><Reasons reasons={tender.fit.reasons} cautions={tender.fit.cautions.filter((c) => !/days? to prepare|within a day/.test(c))} onInk /></div>
      )}
      {tender.summary && <p className="mt-5 line-clamp-4 text-[15px] leading-relaxed text-onink">{tender.summary}</p>}
      {tender.freeThisWeek && <p className="mt-5 text-sm font-bold">Free to read this week.</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>
      {name.toLowerCase() !== tender.title.trim().toLowerCase() && (
        <p className="mt-5 line-clamp-3 text-[13px] leading-relaxed text-onink" title={tender.title}>Official title: {tender.title}</p>
      )}
    </article>
  );
}

export function UnlockLink() {
  return <Link href="/dashboard/settings?tab=billing" className={ON_INK.secondary}>Unlock details</Link>;
}

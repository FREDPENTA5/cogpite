"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import type { Fit } from "@/lib/api";
import { shortName } from "@/lib/tender";
import { tidy } from "@/lib/title";
import { KindIcon, LEVEL, MatchBar, SECONDARY, budgetOf, buyerOf, daysUntil, dueText, formatDay, publishedAgo, tenderHref } from "./shared";

type Focused = {
  id: string;
  title: string;
  issuingAgency: string | null;
  country: string | null;
  publishedAt?: string | null;
  deadline: string | null;
  summary?: string | null;
  fit?: Fit;
  freeThisWeek?: boolean;
  locked?: boolean;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetCurrency?: string;
  budgetTier?: string | null;
  complexity?: string | null;
  techStack?: string[];
  categories?: string[];
  confidenceScore?: number | null;
};

const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

/** The one tender in front of you, with budget, complexity, tech stack, and why it fits. */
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
  const showOfficial = heading === "h1" && name.toLowerCase() !== tender.title.trim().toLowerCase();

  const budget = budgetOf(tender);
  const specs = [
    budget ? ["Budget", budget] : null,
    tender.complexity ? ["Complexity", titleCase(tender.complexity)] : null,
    // Locked, the line under the name already gives the country.
    tender.country && !tender.locked ? ["Country", tender.country] : null,
  ].filter((x): x is [string, string] => Boolean(x));

  const tags = tender.techStack?.length ? tender.techStack : tender.categories ?? [];
  const posted = publishedAgo(tender.publishedAt);

  return (
    <article key={tender.id} className="animate-panel-in rounded-panel bg-white p-5 text-ink shadow-card sm:p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5"><KindIcon title={tender.title} /></span>
        <div className="min-w-0">
          {heading === "h2" ? (
            <Title className="text-lead font-semibold leading-tight tracking-[-0.02em]">
              <Link href={tenderHref(tender.id)} className="hover:underline">
                {name}
              </Link>
            </Title>
          ) : (
            <Title className="text-lead font-semibold leading-tight tracking-[-0.02em]">{name}</Title>
          )}
          <p className="mt-1 text-body font-medium text-muted">
            {buyerOf(tender)}{posted ? ` · ${posted}` : ""}
          </p>
        </div>
      </div>

      <p className={`mt-3 text-body font-medium ${urgent ? "text-urgent" : ""}`}>
        {days === null ? "No deadline given" : `${dueText(days)}${days > 0 ? " left" : ""}, closes ${formatDay(tender.deadline)}`}
      </p>

      {specs.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-2.5 rounded-control bg-canvas p-3">
          {specs.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-meta text-muted">{label}</dt>
              <dd className="truncate text-small font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {tender.fit?.level && (
        <div className="mt-3">
          <p className="flex items-baseline gap-2">
            <span className="text-page font-semibold tabular-nums">{Math.round(tender.fit.score)}%</span>
            <span className="text-small text-muted">profile match</span>
          </p>
          <MatchBar score={tender.fit.score} className="mt-1.5 w-full" />
          <p className="mt-2 text-body font-medium">
            <span className="text-brand">{LEVEL[tender.fit.level]}.</span> {why}
          </p>
        </div>
      )}
      {warnings.map((w) => <p key={w} className="mt-1 text-body font-medium text-urgent">{w}</p>)}
      {tender.summary && <p className="mt-3 line-clamp-4 text-body leading-relaxed text-muted">{tender.summary}</p>}

      {tags.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-meta text-muted">{tender.techStack?.length ? "Tech stack" : "Categories"}</p>
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 8).map((tag) => (
              <span key={tag} className="rounded-control bg-fill px-2 py-0.5 text-meta font-medium text-ink">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Beside a list the banner already says this. The tender's own page has only this. */}
      {tender.locked && heading === "h1" && (
        <div className="mt-3 flex items-start gap-2.5 rounded-control bg-canvas p-3 text-small text-muted">
          <Lock size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-ink" aria-hidden />
          <span>Buyer details, budget, tech stack, complexity, and the official tender notice unlock with a plan.</span>
        </div>
      )}

      {tender.freeThisWeek && <p className="mt-3 text-small font-medium text-brand">Open preview this week.</p>}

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

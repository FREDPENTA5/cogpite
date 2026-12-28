"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type AnalyticsData } from "@/lib/api";
import { BigCount, H2, Loading, NARROW, PANEL } from "@/components/dashboard/shared";

/** Ranked bars with the label and number in plain type, linked directly to filtered tenders. */
function Ranked({ title, rows, hrefFor, className = "" }: {
  title: string;
  rows: { label: string; count: number }[];
  hrefFor: (label: string) => string;
  className?: string;
}) {
  const top = [...rows].sort((a, b) => b.count - a.count).slice(0, 8);
  if (!top.length) return null;
  return (
    <section className={`${PANEL} ${className}`}>
      <h2 className={H2}>{title}</h2>
      <ul className="mt-4 space-y-2">
        {top.map((r, i) => (
          <li key={r.label}>
            <Link
              href={hrefFor(r.label)}
              className="-mx-2 block rounded-control px-2 py-1.5 hover:bg-canvas"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-body font-normal text-ink" title={r.label}>{r.label}</span>
                <span className="text-body font-semibold tabular-nums text-ink">{r.count}</span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-fill">
                <div className={`h-2 rounded-full ${i === 0 ? "bg-brand" : "bg-ink"}`} style={{ width: `${(r.count / top[0].count) * 100}%` }} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InsightsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.getAnalytics().then(setData).catch(() => setFailed(true));
  }, []);

  if (failed) return <div className={NARROW}><p className={`${PANEL} text-title font-normal`}>Could not load insights. Refresh the page to try again.</p></div>;
  if (!data) return <Loading label="Loading insights" />;

  return (
    <div className={`${NARROW} animate-panel-in`}>
      <header className={PANEL}>
        <BigCount value={data.total_complete}>tenders tracked</BigCount>
        <p className="mt-4 text-body text-muted">
          <strong className="font-medium text-ink">{data.deadline_this_week}</strong> {data.deadline_this_week === 1 ? "closes" : "close"} this week. Click any bar to view matching tenders.
        </p>
      </header>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Ranked
          title="Who is buying"
          rows={data.top_agencies.map((r) => ({ label: r.agency, count: r.count }))}
          hrefFor={(agency) => `/dashboard/all?q=${encodeURIComponent(agency)}`}
        />
        <Ranked
          title="What they are buying"
          rows={data.by_category.map((r) => ({ label: r.category, count: r.count }))}
          hrefFor={(category) => `/dashboard/all?categories=${encodeURIComponent(category)}`}
        />
        <Ranked
          title="Where"
          rows={data.by_country.map((r) => ({ label: r.country, count: r.count }))}
          hrefFor={(country) => `/dashboard/all?country=${encodeURIComponent(country)}`}
          className="md:col-span-2"
        />
      </div>
    </div>
  );
}

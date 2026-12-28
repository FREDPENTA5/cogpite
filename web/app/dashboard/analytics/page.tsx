"use client";

import { useEffect, useState } from "react";
import { api, type AnalyticsData } from "@/lib/api";
import { BigCount, H2, Loading, NARROW, PANEL } from "@/components/dashboard/shared";

/** Ranked bars with the label and number in plain type, so nothing needs hovering to read. */
function Ranked({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  const top = [...rows].sort((a, b) => b.count - a.count).slice(0, 8);
  if (!top.length) return null;
  return (
    <section className={PANEL}>
      <h2 className={H2}>{title}</h2>
      <ul className="mt-4 space-y-4">
        {top.map((r, i) => (
          <li key={r.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-body font-normal" title={r.label}>{r.label}</span>
              <span className="text-title font-semibold">{r.count}</span>
            </div>
            <div className={`mt-1.5 h-2.5 rounded-full ${i === 0 ? "bg-brand" : "bg-ink"}`} style={{ width: `${(r.count / top[0].count) * 100}%` }} />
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
    <div className={NARROW}>
      <header className={PANEL}>
        <BigCount value={data.total_complete}>tenders tracked</BigCount>
        <p className="mt-4 text-body text-muted">
          <strong className="font-medium text-ink">{data.deadline_this_week}</strong> {data.deadline_this_week === 1 ? "closes" : "close"} this week.
        </p>
      </header>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Ranked title="Who is buying" rows={data.top_agencies.map((r) => ({ label: r.agency, count: r.count }))} />
        <Ranked title="What they are buying" rows={data.by_category.map((r) => ({ label: r.category, count: r.count }))} />
        <Ranked title="Where" rows={data.by_country.map((r) => ({ label: r.country, count: r.count }))} />
      </div>
    </div>
  );
}

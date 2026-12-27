"use client";

import { tidy } from "@/lib/title";
import { useEffect, useState } from "react";
import { PANEL } from "./shared";

type Past = { id: string; title: string; buyer: string; supplier: string | null; amount: number; date: string };

const ugx = (n: number) => `UGX ${new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n)}`;

/** Who won similar work, and for how much. Hidden when there is nothing comparable. */
export function PastAwards({ title, country }: { title: string; country: string | null }) {
  const [awards, setAwards] = useState<Past[]>([]);

  useEffect(() => {
    if (country !== "Uganda") return;
    fetch(`/similar-awards?title=${encodeURIComponent(title)}`)
      .then((r) => (r.ok ? r.json() : { awards: [] }))
      .then((d) => setAwards(d.awards))
      .catch(() => {});
  }, [title, country]);

  if (!awards.length) return null;
  const amounts = awards.map((a) => a.amount);

  return (
    <section className={`${PANEL} mt-6`}>
      <div className="px-5 pt-5">
        <h2 className="text-sm font-semibold text-slate-900">Who won similar work</h2>
        <p className="mt-1 text-[13px] text-slate-500">
          {awards.length > 1 ? `These ${awards.length} contracts ran from ${ugx(Math.min(...amounts))} to ${ugx(Math.max(...amounts))}. ` : ""}
          Matched on words in the title, so check the scope. Source: PPDA open data.
        </p>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {awards.map((a) => (
          <li key={a.id} className="flex items-start justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm text-slate-900">{tidy(a.title)}</p>
              <p className="mt-0.5 text-[13px] text-slate-500">{[a.supplier, a.buyer, new Date(a.date).getFullYear()].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-slate-900">{ugx(a.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

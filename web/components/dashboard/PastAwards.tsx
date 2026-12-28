"use client";

import { tidy } from "@/lib/title";
import { useEffect, useState } from "react";
import { shortName } from "@/lib/tender";
import { H2, PANEL } from "./shared";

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
    <section className={`${PANEL} mt-4`}>
      <h2 className={H2}>Who won similar work</h2>
      {awards.length > 1 && (
        <p className="mt-4 text-page font-semibold tracking-[-0.03em]">{ugx(Math.min(...amounts))} to {ugx(Math.max(...amounts))}</p>
      )}
      <ul className="mt-3 divide-y divide-[#efefe9]">
        {awards.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1">
            <div className="min-w-0">
              <p className="line-clamp-1 text-body font-medium" title={tidy(a.title)}>{a.supplier || "Supplier not named"}</p>
              <p className="mt-0.5 line-clamp-2 text-small font-medium text-muted">{shortName(a.title, a.buyer)}, {a.buyer}, {new Date(a.date).getFullYear()}</p>
            </div>
            <span className="shrink-0 text-body font-medium">{ugx(a.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-small font-medium text-muted">Matched on words in the title, so check the scope. Source: PPDA open data.</p>
    </section>
  );
}

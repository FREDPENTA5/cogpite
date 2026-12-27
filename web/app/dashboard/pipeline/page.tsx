"use client";

import { tidy } from "@/lib/title";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type SavedRfp, type Stage } from "@/lib/api";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { STAGES } from "@/components/dashboard/stages";
import { Due, PAGE, PANEL, PRIMARY, QUIET, daysUntil, formatDay } from "@/components/dashboard/shared";

const OPEN: Stage[] = ["REVIEWING", "PREPARING"];

export default function PipelinePage() {
  const [rows, setRows] = useState<SavedRfp[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listSaved().then(setRows).catch(() => { setRows([]); setError("Could not load your pipeline."); });
  }, []);

  const move = async (id: string, stage: Stage) => {
    setError("");
    try {
      await api.setStage(id, stage);
      setRows((list) => list?.map((r) => (r.rfp.id === id ? { ...r, stage } : r)) ?? null);
    } catch {
      setError("That did not save. Try again.");
    }
  };

  if (!rows) return <div className="flex justify-center py-24"><CogpiteLoader label="Loading pipeline" /></div>;

  const groups = STAGES.map((s) => ({
    ...s,
    rows: rows
      .filter((r) => (r.stage ?? "REVIEWING") === s.id)
      .sort((a, b) => (a.rfp.deadline ?? "9").localeCompare(b.rfp.deadline ?? "9")),
  })).filter((g) => g.rows.length);

  return (
    <div className={PAGE}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-600">Every bid you are working on, nearest deadline first.</p>
        </div>
        {rows.length > 0 && <Link href="/dashboard/saved" className={QUIET}>Export list</Link>}
      </header>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {rows.length === 0 && !error && (
        <div className={`${PANEL} mt-6 p-8 text-center`}>
          <p className="text-sm text-slate-600">Nothing here yet. Choose Pursue on a tender and track it from review to result.</p>
          <Link href="/dashboard" className={`${PRIMARY} mt-4`}>See your matches</Link>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.id} className="mt-8">
          <h2 className="text-sm font-semibold text-slate-900">{g.label} <span className="font-normal text-slate-400">{g.rows.length}</span></h2>
          <ul className={`${PANEL} mt-3 divide-y divide-slate-100`}>
            {g.rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <Link href={`/dashboard/tender/${r.rfp.id}`} className="line-clamp-2 text-[15px] font-medium text-slate-900 hover:underline">{tidy(r.rfp.title)}</Link>
                  <p className="mt-1 text-[13px] text-slate-500">
                    {[r.rfp.issuingAgency, r.rfp.country, `Closes ${formatDay(r.rfp.deadline)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {OPEN.includes(g.id) && <Due days={daysUntil(r.rfp.deadline)} />}
                  <select
                    aria-label={`Stage of ${r.rfp.title}`}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-900 sm:text-sm"
                    value={g.id}
                    onChange={(e) => move(r.rfp.id, e.target.value as Stage)}
                  >
                    {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

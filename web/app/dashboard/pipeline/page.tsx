"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { api, type SavedRfp, type Stage } from "@/lib/api";
import { STAGES } from "@/components/dashboard/stages";
import { BigCount, GroupLabel, TABLE, Loading, NARROW, PANEL, PRIMARY, SECONDARY, TenderRow } from "@/components/dashboard/shared";

const OPEN: Stage[] = ["REVIEWING", "PREPARING"];

function exportCsv(rows: SavedRfp[]) {
  const headers = ["Title", "Buyer", "Country", "Deadline", "Stage", "Source", "Notes"];
  const lines = rows.map((s) => [
    s.rfp.title, s.rfp.issuingAgency, s.rfp.country, s.rfp.deadline, s.stage ?? "REVIEWING",
    (s.rfp as { sourceUrl?: string }).sourceUrl, s.notes,
  ]);
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([[headers, ...lines].map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  a.download = "cogpite-pipeline.csv";
  a.click();
}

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

  if (!rows) return <Loading label="Loading pipeline" />;

  const active = rows.filter((r) => OPEN.includes(r.stage ?? "REVIEWING")).length;
  const groups = STAGES.map((s) => ({
    ...s,
    rows: rows
      .filter((r) => (r.stage ?? "REVIEWING") === s.id)
      .sort((a, b) => (a.rfp.deadline ?? "9").localeCompare(b.rfp.deadline ?? "9")),
  }));

  return (
    <div className={NARROW}>
      <header className={PANEL}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <BigCount value={active}>{active === 1 ? "bid in progress" : "bids in progress"}</BigCount>
          {rows.length > 0 && (
            <button type="button" className={SECONDARY} onClick={() => exportCsv(rows)}>
              <Download size={18} strokeWidth={2} aria-hidden /> Export CSV
            </button>
          )}
        </div>
        {rows.length > 0 && (
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Bids by stage">
            {groups.map((g) => (
              <li key={g.id} className="rounded-control border border-line p-2.5">
                <span className={`block text-lead font-semibold tabular-nums leading-none ${g.id === "WON" && g.rows.length ? "text-brand" : g.rows.length ? "" : "text-muted"}`}>{g.rows.length}</span>
                <span className="mt-1 block truncate text-meta text-muted">{g.label.replace(" bid", "")}</span>
              </li>
            ))}
          </ul>
        )}
      </header>
      {error && <p className="mt-3 rounded-control bg-urgent px-4 py-3 font-medium text-white">{error}</p>}

      {rows.length === 0 && !error && (
        <div className={`${PANEL} mt-4`}>
          <p className="text-title font-semibold">No bids yet. Choose Pursue on a tender, then track it here from review to result.</p>
          <Link href="/dashboard" className={`${PRIMARY} mt-5`}>See your matches</Link>
        </div>
      )}

      {groups.filter((g) => g.rows.length).map((g) => (
        <section key={g.id} className={`${TABLE} mt-4`}>
          <GroupLabel>{g.label}</GroupLabel>
          <ul>
            {g.rows.map((r) => (
              <TenderRow
                key={r.id}
                tender={r.rfp}
                extra={
                  <select
                    aria-label={`Stage of ${r.rfp.title}`}
                    className="mb-2 ml-8 h-8 rounded-control border border-line bg-white px-2 text-small text-ink sm:mb-0 sm:ml-0"
                    value={g.id}
                    onChange={(e) => move(r.rfp.id, e.target.value as Stage)}
                  >
                    {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                }
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

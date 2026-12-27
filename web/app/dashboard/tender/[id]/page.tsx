"use client";

import { tidy } from "@/lib/title";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { api, type Fit, type Rfp, type Stage } from "@/lib/api";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { PastAwards } from "@/components/dashboard/PastAwards";
import { STAGES } from "@/components/dashboard/stages";
import { Due, LEVEL, PAGE, PANEL, PRIMARY, SECONDARY, daysUntil, formatDay } from "@/components/dashboard/shared";

type Detail = Rfp & { fit?: Fit; stage?: Stage | null; notes?: string | null };

export default function TenderPage({ params }: { params: { id: string } }) {
  const [tender, setTender] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [notesState, setNotesState] = useState("");

  useEffect(() => {
    api.getRfp(params.id)
      .then((t) => { setTender(t as Detail); setNotes((t as Detail).notes ?? ""); })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load this tender."));
  }, [params.id]);

  if (!tender) {
    return error
      ? <div className={PAGE}><p className="text-sm text-slate-600">{error}</p><Link href="/dashboard" className={`${SECONDARY} mt-3`}>Back to Today</Link></div>
      : <div className="flex justify-center py-24"><CogpiteLoader label="Opening tender" /></div>;
  }

  const saved = Boolean(tender.saved || tender.isSaved);
  const days = tender.fit?.daysLeft ?? daysUntil(tender.deadline);
  const source = (tender as Detail & { sourceUrl?: string }).sourceUrl;

  const run = async (action: () => Promise<Partial<Detail>>) => {
    setError("");
    try {
      const change = await action();
      setTender((t) => (t ? { ...t, ...change } : t));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    }
  };

  const toggle = () => run(async () => {
    const res = await api.saveRfp(tender.id);
    if (!res.saved) setNotes("");
    return { saved: res.saved, isSaved: res.saved, stage: res.saved ? "REVIEWING" : null };
  });

  const saveNotes = async () => {
    if (notes === (tender.notes ?? "")) return;
    setNotesState("Saving");
    try {
      await api.updateNotes(tender.id, notes);
      setTender({ ...tender, notes });
      setNotesState("Saved");
    } catch {
      setNotesState("Could not save your notes. Try again.");
    }
  };

  const fact = (label: string, value: string) => (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );

  return (
    <div className={PAGE}>
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={15} aria-hidden /> Today
      </Link>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          {tender.fit?.level && <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">{LEVEL[tender.fit.level]}</span>}
          <Due days={days} />
        </div>
        <h1 className="mt-3 text-2xl font-semibold leading-snug tracking-tight text-slate-900">{tidy(tender.title)}</h1>
      </header>

      <dl className={`${PANEL} mt-5 grid grid-cols-2 gap-5 p-5 sm:grid-cols-3`}>
        {fact("Buyer", tender.locked ? "Locked" : tender.issuingAgency || "Not stated")}
        {fact("Country", tender.country || "Not stated")}
        {fact("Deadline", formatDay(tender.deadline))}
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!saved
          ? <button type="button" className={PRIMARY} onClick={toggle}>Pursue this</button>
          : (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Stage
              <select
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-base font-medium text-slate-900 sm:text-sm"
                value={tender.stage ?? "REVIEWING"}
                onChange={(e) => run(() => api.setStage(tender.id, e.target.value as Stage))}
              >
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          )}
        {tender.locked && <Link href="/dashboard/settings?tab=billing" className={saved ? PRIMARY : SECONDARY}>Unlock details</Link>}
        {source && !tender.locked && (
          <a href={source} target="_blank" rel="noreferrer" className={saved ? PRIMARY : SECONDARY}>
            Official notice <ExternalLink size={14} className="ml-2" aria-hidden />
          </a>
        )}
        {saved && <button type="button" className="ml-auto text-sm text-slate-500 hover:text-slate-900 hover:underline" onClick={toggle}>Remove from pipeline</button>}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {tender.fit && (tender.fit.reasons.length > 0 || tender.fit.cautions.length > 0) && (
        <section className={`${PANEL} mt-6 p-5`}>
          <h2 className="text-sm font-semibold text-slate-900">Should you bid?</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {tender.fit.reasons.map((r) => <li key={r} className="flex gap-2 text-slate-700"><span className="text-emerald-600" aria-hidden>✓</span>{r}</li>)}
            {tender.fit.cautions.map((c) => <li key={c} className="flex gap-2 text-amber-800"><span aria-hidden>!</span>{c}</li>)}
          </ul>
          <p className="mt-3 text-[13px] text-slate-500">Check the eligibility rules and bid security in the official notice before you commit.</p>
        </section>
      )}

      <PastAwards title={tender.title} country={tender.country} />

      {saved && !tender.locked && (
        <section className={`${PANEL} mt-6 p-5`}>
          <label htmlFor="notes" className="text-sm font-semibold text-slate-900">Team notes</label>
          <textarea
            id="notes"
            className="mt-3 min-h-[110px] w-full rounded-lg border border-slate-300 p-3 text-base text-slate-900 outline-none focus:border-slate-900 sm:text-sm"
            placeholder="Who is preparing the bid, what is missing, questions to ask the buyer"
            value={notes}
            maxLength={10000}
            onChange={(e) => { setNotes(e.target.value); setNotesState(""); }}
            onBlur={saveNotes}
          />
          <p className="mt-1 text-xs text-slate-500" aria-live="polite">{notesState}</p>
        </section>
      )}
    </div>
  );
}

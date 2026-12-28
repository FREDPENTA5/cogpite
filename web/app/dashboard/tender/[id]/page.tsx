"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { api, type Fit, type Rfp, type Stage } from "@/lib/api";
import { tidy } from "@/lib/title";
import { useToast } from "@/components/ui/Toast";
import { Focus, UnlockLink } from "@/components/dashboard/Focus";
import { PastAwards } from "@/components/dashboard/PastAwards";
import { STAGES } from "@/components/dashboard/stages";
import { H2, Loading, NARROW, PANEL, SECONDARY, chip, PRIMARY } from "@/components/dashboard/shared";

type Detail = Rfp & { fit?: Fit; stage?: Stage | null; notes?: string | null; sourceUrl?: string };

export default function TenderPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { toast } = useToast();
  const [tender, setTender] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesState, setNotesState] = useState("");

  useEffect(() => {
    api.getRfp(params.id)
      .then((t) => { setTender(t as Detail); setNotes((t as Detail).notes ?? ""); })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load this tender."));
  }, [params.id]);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  if (!tender) {
    return error
      ? <div className={NARROW}><div className={PANEL}><p className="text-title font-semibold">{error}</p><Link href="/dashboard" className={`${SECONDARY} mt-5`}>Back to Today</Link></div></div>
      : <Loading label="Opening tender" />;
  }

  const saved = Boolean(tender.saved || tender.isSaved);
  const source = tender.sourceUrl;
  const notesDirty = notes !== (tender.notes ?? "");

  const run = async (action: () => Promise<Partial<Detail>>, message?: string) => {
    setError("");
    try {
      const change = await action();
      setTender((t) => (t ? { ...t, ...change } : t));
      if (message) toast(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    }
  };

  const toggle = () => run(async () => {
    const res = await api.saveRfp(tender.id);
    if (!res.saved) setNotes("");
    toast(res.saved ? "Added to your pipeline" : "Removed from pipeline", res.saved ? "success" : "info");
    return { saved: res.saved, isSaved: res.saved, stage: res.saved ? "REVIEWING" : null };
  });

  const saveNotes = async () => {
    if (!notesDirty || notesSaving) return;
    setNotesSaving(true);
    setNotesState("Saving...");
    try {
      await api.updateNotes(tender.id, notes);
      setTender((t) => (t ? { ...t, notes } : t));
      setNotesState("Saved");
      toast("Notes saved");
    } catch {
      setNotesState("Could not save your notes. Try again.");
    } finally {
      setNotesSaving(false);
    }
  };

  const facts = [
    ["Country", tender.country],
    ["Published", tender.publishedAt ? new Date(tender.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null],
    ["Budget", tender.budgetMax ? `${tender.budgetCurrency} ${tender.budgetMax.toLocaleString("en-GB")}` : null],
    ["Technology", tender.techStack?.length ? tender.techStack.join(", ") : null],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <div className={NARROW}>
      <button type="button" onClick={goBack} className={`${SECONDARY} mb-3 bg-white`}>
        <ArrowLeft size={18} strokeWidth={2} aria-hidden /> Back
      </button>

      <Focus heading="h1" tender={{ ...tender, summary: null }}>
        {!saved && <button type="button" className={PRIMARY} onClick={toggle}>Pursue this</button>}
        {source && !tender.locked && (
          <a href={source} target="_blank" rel="noreferrer" className={saved ? PRIMARY : SECONDARY}>
            Official notice <ExternalLink size={16} strokeWidth={2} aria-hidden />
          </a>
        )}
        {tender.locked && <UnlockLink />}
      </Focus>
      {error && <p role="alert" className="mt-3 rounded-control bg-urgent px-4 py-3 font-medium text-white">{error}</p>}

      {saved && (
        <section className={`${PANEL} mt-4`}>
          <h2 className={H2}>Where is this bid?</h2>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Stage">
            {STAGES.map((s) => {
              const on = (tender.stage ?? "REVIEWING") === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  className={chip(on)}
                  onClick={() => run(() => api.setStage(tender.id, s.id), `Stage set to ${s.label}`)}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <button type="button" className="mt-5 text-body font-medium text-urgent underline decoration-2 underline-offset-4" onClick={toggle}>Remove from pipeline</button>
        </section>
      )}

      {(tender.summary || facts.length > 0) && (
        <section className={`${PANEL} mt-4`}>
          <h2 className={H2}>The brief</h2>
          {tender.summary && <p className="mt-3 max-w-[68ch] text-body leading-relaxed">{tender.summary}</p>}
          {facts.length > 0 && (
            <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-small font-normal text-muted">{label}</dt>
                  <dd className="mt-0.5 text-title font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-4 rounded-control bg-fill p-4 text-body font-normal">Before you commit, check the eligibility rules and bid security in the official notice.</p>
          <p className="mt-4 text-small font-medium text-muted">Full title: {tidy(tender.title)}</p>
        </section>
      )}

      <PastAwards title={tender.title} country={tender.country} />

      {saved && !tender.locked && (
        <section className={`${PANEL} mt-4`}>
          <label htmlFor="notes" className={H2}>Team notes</label>
          <textarea
            id="notes"
            className="mt-4 min-h-[130px] w-full rounded-control border border-fill p-4 text-body font-normal outline-none placeholder:text-muted focus:border-ink"
            placeholder="Who is preparing the bid, what is missing, questions to ask the buyer"
            value={notes}
            maxLength={10000}
            onChange={(e) => { setNotes(e.target.value); setNotesState(""); }}
            onBlur={saveNotes}
          />
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-small font-normal text-muted" aria-live="polite">{notesState || (notesDirty ? "Unsaved changes" : "")}</p>
            <button type="button" onClick={saveNotes} disabled={!notesDirty || notesSaving} className={PRIMARY}>
              {notesSaving ? "Saving..." : "Save notes"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

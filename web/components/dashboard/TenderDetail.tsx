"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, Link2, Lock } from "lucide-react";
import { api, type Fit, type Rfp, type Stage } from "@/lib/api";
import { tidy } from "@/lib/title";
import { useToast } from "@/components/ui/Toast";
import { Focus } from "@/components/dashboard/Focus";
import { PastAwards } from "@/components/dashboard/PastAwards";
import { STAGES } from "@/components/dashboard/stages";
import { H2, Loading, NARROW, PANEL, PRIMARY, SECONDARY, chip } from "@/components/dashboard/shared";

type Detail = Rfp & { fit?: Fit; stage?: Stage | null; notes?: string | null; sourceUrl?: string };

const UNLOCKS = [
  { label: "Buyer & procuring entity", desc: "Exact ministry, agency, or authority issuing the tender" },
  { label: "Budget & complexity", desc: "Estimated contract value, budget tier, and delivery complexity" },
  { label: "Tech stack & requirements", desc: "Extracted technologies, systems, and scope summary" },
  { label: "Official tender notice", desc: "Direct link to the portal notice and bid documents" },
];

const CHECKS = [
  { id: "scope", label: "Technical scope & deliverables match our team" },
  { id: "eligibility", label: "Eligibility, tax clearance & portal registration ready" },
  { id: "security", label: "Bid security / tender bond feasible" },
  { id: "timeline", label: "Submission deadline gives enough time to prepare" },
] as const;

export function TenderDetail({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [tender, setTender] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesState, setNotesState] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast("Link copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Could not copy link", "error");
    }
  };

  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem(`cogpite:checks:${id}`);
      setChecked(raw ? JSON.parse(raw) : {});
    } catch {
      setChecked({});
    }
  }, [id]);

  const toggleCheck = (key: string) => {
    setChecked((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem(`cogpite:checks:${id}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const passTender = async () => {
    if (!tender) return;
    try {
      await api.skipRfp(tender.id);
      toast("Marked as not for us", "info");
      router.push("/dashboard");
    } catch {
      setError("Could not update this tender. Try again.");
    }
  };

  useEffect(() => {
    if (!id) {
      setError("No tender specified.");
      return;
    }
    setTender(null);
    setError("");
    api.getRfp(id)
      .then((t) => { setTender(t as Detail); setNotes((t as Detail).notes ?? ""); })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load this tender."));
  }, [id]);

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

  const readyCount = CHECKS.filter((c) => checked[c.id]).length;
  const allReady = readyCount === CHECKS.length;

  return (
    <div className={`${NARROW} animate-panel-in`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={goBack} className={`${SECONDARY} bg-white`}>
          <ArrowLeft size={18} strokeWidth={2} aria-hidden /> Back
        </button>
        <button type="button" onClick={copyLink} className={`${SECONDARY} bg-white`}>
          {copied ? <><Check size={15} strokeWidth={2.5} aria-hidden /> Copied</> : <><Link2 size={15} strokeWidth={2} aria-hidden /> Copy link</>}
        </button>
      </div>

      <Focus heading="h1" tender={{ ...tender, summary: null }}>
        {tender.locked ? (
          <Link href="/dashboard/settings?tab=billing" className={PRIMARY}>
            <Lock size={15} strokeWidth={2} aria-hidden /> Unlock full brief
          </Link>
        ) : (
          <>
            {!saved && <button type="button" className={PRIMARY} onClick={toggle}>Pursue this bid</button>}
            {source && (
              <a href={source} target="_blank" rel="noreferrer" className={saved ? PRIMARY : SECONDARY}>
                Official notice <ExternalLink size={16} strokeWidth={2} aria-hidden />
              </a>
            )}
            {!saved && (
              <button type="button" onClick={passTender} className={SECONDARY}>
                Pass
              </button>
            )}
          </>
        )}
      </Focus>
      {error && <p role="alert" className="mt-3 rounded-control bg-urgent px-4 py-3 font-medium text-white">{error}</p>}

      {tender.locked && (
        <section className={`${PANEL} mt-4`}>
          <h2 className={H2}>What unlocks with a plan</h2>
          <p className="mt-1 text-body text-muted">
            Subscribe to Local Scout or Enterprise Hunter to read the full intelligence brief for this tender and every open tender in your markets.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {UNLOCKS.map((u) => (
              <div key={u.label} className="rounded-control bg-canvas p-3.5">
                <dt className="flex items-center gap-2 text-small font-medium text-ink">
                  <Lock size={13} strokeWidth={2} className="shrink-0 text-muted" aria-hidden />
                  {u.label}
                </dt>
                <dd className="mt-1 text-small text-muted">{u.desc}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/dashboard/settings?tab=billing" className={PRIMARY}>See plans &amp; subscribe</Link>
            <span className="text-small text-muted">Pay with Uganda Mobile Money or card</span>
          </div>
        </section>
      )}

      {saved && !tender.locked && (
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

      {!tender.locked && (tender.summary || facts.length > 0) && (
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

      {!tender.locked && (
        <section className={`${PANEL} mt-4`}>
          <div className="flex items-center justify-between gap-4">
            <h2 className={H2}>Go / No-Go checklist</h2>
            {allReady ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-small font-medium text-brand">
                <Check size={13} strokeWidth={2.5} aria-hidden /> Ready to bid
              </span>
            ) : (
              <span className="text-small font-medium tabular-nums text-muted">
                {readyCount} of {CHECKS.length} ready
              </span>
            )}
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-fill">
            <div
              className="h-1.5 rounded-full bg-brand transition-all duration-300"
              style={{ width: `${(readyCount / CHECKS.length) * 100}%` }}
            />
          </div>
          <ul className="mt-4 divide-y divide-[#efefe9]">
            {CHECKS.map((c) => {
              const on = Boolean(checked[c.id]);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleCheck(c.id)}
                    className="flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${on ? "border-brand bg-brand text-white" : "border-muted/40 bg-white"}`}>
                      {on && <Check size={13} strokeWidth={2.5} aria-hidden />}
                    </span>
                    <span className={`text-body ${on ? "text-muted line-through" : "text-ink"}`}>{c.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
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

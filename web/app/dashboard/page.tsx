"use client";

import { tidy } from "@/lib/title";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, type TodayResponse, type TodayTender } from "@/lib/api";
import { NotificationBell } from "@/components/NotificationBell";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Due, LEVEL, PAGE, PANEL, PRIMARY, QUIET, SECONDARY, TenderRow, formatDay } from "@/components/dashboard/shared";

export default function TodayPage() {
  const router = useRouter();
  const [data, setData] = useState<TodayResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showOthers, setShowOthers] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.today());
      setFailed(false);
    } catch (err) {
      // The API deploys a few minutes behind the site. The full list still works meanwhile.
      if (err instanceof ApiError && err.status === 404) router.replace("/dashboard/all");
      else setFailed(true);
    }
  }, [router]);

  useEffect(() => {
    // Older alert and email links carried filters on /dashboard.
    if (window.location.search) router.replace(`/dashboard/all${window.location.search}`);
    else load();
  }, [load, router]);

  const pursue = async (t: TodayTender) => {
    setBusy(t.id);
    try {
      if (!t.saved) await api.saveRfp(t.id);
      router.push(`/dashboard/tender/${t.id}`);
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : "That did not work. Try again." });
      setBusy(null);
    }
  };

  const skip = async (id: string, undo = false) => {
    try {
      await api.skipRfp(id, undo);
      setNotice(undo ? null : { text: "Removed from your matches.", undo: id });
      await load();
    } catch {
      setNotice({ text: "That did not work. Try again." });
    }
  };

  if (failed) {
    return (
      <div className={PAGE}>
        <p className="text-sm text-slate-600">Could not load your tenders. Check your connection.</p>
        <button type="button" className={`${SECONDARY} mt-3`} onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <div className="flex justify-center py-24"><CogpiteLoader label="Finding your tenders" /></div>;

  const hasProfile = data.profile.services.length > 0;
  const [top, ...rest] = data.matches;
  const sells = data.services.filter((s) => data.profile.services.includes(s.id)).map((s) => s.label.toLowerCase());
  const unlockHref = "/dashboard/settings?tab=billing";

  return (
    <div className={PAGE}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
            {!hasProfile ? "Let's find your tenders"
              : data.counts.matches === 0 ? "No matches open right now"
              : `${data.counts.matches} ${data.counts.matches === 1 ? "tender fits" : "tenders fit"} your company`}
          </h1>
          {hasProfile && !editing && (
            <p className="mt-2 text-sm text-slate-600">
              {data.counts.closingThisWeek > 0 && <strong className="font-semibold text-slate-900">{data.counts.closingThisWeek} closing this week. </strong>}
              You sell {sells.join(", ")}{data.profile.countries.length > 0 && ` in ${data.profile.countries.join(", ")}`}.{" "}
              <button type="button" className="underline underline-offset-4 hover:text-slate-900" onClick={() => setEditing(true)}>Change</button>
            </p>
          )}
        </div>
        <NotificationBell />
      </header>

      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white">
          {notice.text}{" "}
          {notice.undo && <button type="button" className="ml-2 font-semibold underline" onClick={() => skip(notice.undo!, true)}>Undo</button>}
        </p>
      )}

      {(!hasProfile || editing) && (
        <div className="mt-6">
          <ProfileForm data={data} onCancel={hasProfile ? () => setEditing(false) : undefined} onSaved={() => { setEditing(false); load(); }} />
        </div>
      )}

      {hasProfile && top && (
        <section className={`${PANEL} mt-6 p-5 sm:p-7`} aria-label="Best match">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">{LEVEL[top.fit.level ?? "possible"]}</span>
            <Due days={top.fit.daysLeft} />
            {top.freeThisWeek && <span className="text-xs font-medium text-slate-500">Free to read this week</span>}
          </div>
          <h2 className="mt-3 text-xl font-semibold leading-snug text-slate-900">
            <Link href={`/dashboard/tender/${top.id}`} className="hover:underline">{tidy(top.title)}</Link>
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">{[top.issuingAgency, top.country, `Closes ${formatDay(top.deadline)}`].filter(Boolean).join(" · ")}</p>
          <ul className="mt-4 space-y-1.5 text-sm">
            {top.fit.reasons.map((r) => <li key={r} className="flex gap-2 text-slate-700"><span className="text-emerald-600" aria-hidden>✓</span>{r}</li>)}
            {top.fit.cautions.map((c) => <li key={c} className="flex gap-2 text-amber-800"><span aria-hidden>!</span>{c}</li>)}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" className={PRIMARY} disabled={busy === top.id} onClick={() => pursue(top)}>
              {top.saved ? "Continue" : "Pursue this"}
            </button>
            {top.locked
              ? <Link href={unlockHref} className={SECONDARY}>Unlock details</Link>
              : <Link href={`/dashboard/tender/${top.id}`} className={SECONDARY}>Read the brief</Link>}
            <button type="button" className={`${QUIET} ml-auto`} onClick={() => skip(top.id)}>Not for us</button>
          </div>
        </section>
      )}

      {hasProfile && rest.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-slate-900">Also worth a look</h2>
          <ul className={`${PANEL} mt-3 divide-y divide-slate-100`}>
            {rest.map((t) => (
              <TenderRow key={t.id} tender={t}>
                <button type="button" className={QUIET} onClick={() => skip(t.id)}>Not for us</button>
              </TenderRow>
            ))}
          </ul>
        </section>
      )}

      {data.others.length > 0 && (
        <section className="mt-8">
          {hasProfile && (
            <button type="button" className={QUIET} aria-expanded={showOthers || !top} onClick={() => setShowOthers((v) => !v)}>
              {showOthers ? "Hide" : "Show"} other open tenders
            </button>
          )}
          {(showOthers || !hasProfile || !top) && (
            <ul className={`${PANEL} mt-3 divide-y divide-slate-100`}>
              {data.others.map((t) => <TenderRow key={t.id} tender={t} />)}
            </ul>
          )}
          <p className="mt-4"><Link href="/dashboard/all" className={QUIET}>Search all tenders</Link></p>
        </section>
      )}
    </div>
  );
}

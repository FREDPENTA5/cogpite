"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, type TodayResponse, type TodayTender } from "@/lib/api";
import { NotificationBell } from "@/components/NotificationBell";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Focus, UnlockLink } from "@/components/dashboard/Focus";
import { BigCount, H2, Loading, NARROW, PAGE, PANEL, PRIMARY, QUIET, SECONDARY, TenderRow, byWeek } from "@/components/dashboard/shared";

const list = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0]);

export default function TodayPage() {
  const router = useRouter();
  const [data, setData] = useState<TodayResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showOthers, setShowOthers] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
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
      setPicked(null);
      await load();
    } catch {
      setNotice({ text: "That did not work. Try again." });
    }
  };

  if (failed) {
    return (
      <div className={PAGE}>
        <div className={PANEL}>
          <p className="text-title font-bold">Could not load your tenders.</p>
          <p className="mt-1 font-medium text-muted">Check your connection, then try again.</p>
          <button type="button" className={`${PRIMARY} mt-5`} onClick={load}>Try again</button>
        </div>
      </div>
    );
  }
  if (!data) return <Loading label="Finding your tenders" />;

  const hasProfile = data.profile.services.length > 0;
  const asking = !hasProfile || editing;
  const othersOpen = showOthers || !hasProfile || data.matches.length === 0;
  const visible = [...data.matches, ...(othersOpen ? data.others : [])];
  const best = data.matches[0];
  const focused = visible.find((t) => t.id === picked) ?? best ?? visible[0];
  // "Hardware & equipment" reads as "hardware" in a sentence.
  const sells = data.services.filter((s) => data.profile.services.includes(s.id)).map((s) => s.label.split(" & ")[0].replace("ICT ", "").toLowerCase());

  const actions = (t: TodayTender) => (
    <>
      <button type="button" className={PRIMARY} disabled={busy === t.id} onClick={() => pursue(t)}>
        {t.saved ? "Continue the bid" : "Pursue this"}
      </button>
      {t.locked ? <UnlockLink /> : <Link href={`/dashboard/tender/${t.id}`} className={SECONDARY}>Read the brief</Link>}
      {t.fit.level && <button type="button" className="!flex-none !basis-full py-1 text-center text-small font-semibold text-muted hover:text-ink" onClick={() => skip(t.id)}>Not for us</button>}
    </>
  );

  const rows = (items: TodayTender[], shownAbove?: string) => (
    <ul className="mt-2">
      {items.map((t) => <TenderRow key={t.id} tender={t} selected={focused?.id === t.id} onPick={() => setPicked(t.id)} wideOnly={t.id === shownAbove} />)}
    </ul>
  );

  return (
    <div className={asking ? NARROW : `${PAGE} lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-4`}>
      <div className="min-w-0">
        <section className={PANEL}>
          <header>
            <div className="flex items-center justify-between gap-4">
              <p className="text-body font-semibold text-muted">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
              <NotificationBell />
            </div>
            <div className="mt-3">
              {!hasProfile
                ? <h1 className="text-page font-bold leading-tight tracking-[-0.03em]">Let&rsquo;s find your tenders</h1>
                : <BigCount value={data.counts.matches}>{data.counts.matches === 1 ? "tender fits your company" : "tenders fit your company"}</BigCount>}
            </div>
            {hasProfile && !editing && (
              <p className="mt-4 text-body font-medium leading-relaxed text-muted">
                You sell {list(sells)}{data.profile.countries.length > 0 && ` in ${list(data.profile.countries)}`}.{" "}
                <button type="button" className={`${QUIET} text-ink`} onClick={() => setEditing(true)}>Change</button>
              </p>
            )}
          </header>

          {notice && (
            <p role="status" className="mt-5 flex items-center justify-between gap-4 rounded-control bg-ink px-4 py-3 text-body font-semibold text-white">
              {notice.text}
              {notice.undo && <button type="button" className="font-bold underline decoration-2 underline-offset-4" onClick={() => skip(notice.undo!, true)}>Undo</button>}
            </p>
          )}

          {asking && (
            <div className="mt-5">
              <ProfileForm data={data} onCancel={hasProfile ? () => setEditing(false) : undefined} onSaved={() => { setEditing(false); load(); }} />
            </div>
          )}

          {/* On a phone there is no side panel, so the best match leads. */}
          {hasProfile && best && !asking && <div className="mt-5 lg:hidden"><Focus tender={best}>{actions(best)}</Focus></div>}

          {hasProfile && byWeek(data.matches).map((g) => (
            <section key={g.label} className={`mt-5 ${g.rows.every((t) => t.id === best?.id) ? "hidden lg:block" : ""}`}>
              <h2 className={H2}>{g.label}</h2>
              {rows(g.rows, best?.id)}
            </section>
          ))}

          {hasProfile && data.matches.length === 0 && !asking && (
            <p className="mt-4 text-title font-bold">Nothing open fits right now. New tenders show up here as they are published.</p>
          )}
        </section>

        {data.others.length > 0 && (
          <section className={`${PANEL} mt-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={H2}>Other open tenders</h2>
              {hasProfile && data.matches.length > 0 && (
                <button type="button" className={SECONDARY} aria-expanded={showOthers} onClick={() => setShowOthers((v) => !v)}>
                  {showOthers ? "Hide them" : "Show them"}
                </button>
              )}
            </div>
            {othersOpen && <div className="mt-2">{rows(data.others)}</div>}
            <p className="mt-4"><Link href="/dashboard/all" className={QUIET}>Search all tenders</Link></p>
          </section>
        )}
      </div>

      {focused && !asking && (
        <aside className="sticky top-5 hidden max-h-[calc(100dvh-40px)] overflow-y-auto rounded-panel lg:block" aria-label="Selected tender">
          <Focus tender={focused}>{actions(focused)}</Focus>
        </aside>
      )}
    </div>
  );
}

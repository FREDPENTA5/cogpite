"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, type TodayResponse, type TodayTender } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Focus, UnlockLink } from "@/components/dashboard/Focus";
import { useListKeyboard } from "@/components/dashboard/useListKeyboard";
import { BigCount, GroupLabel, H2, Loading, PAGE, PANEL, PRIMARY, QUIET, SECONDARY, TABLE, TableHead, budgetOf, TenderRow, UnlockBanner, byWeek, tenderHref } from "@/components/dashboard/shared";

const list = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0]);

export default function TodayPage() {
  const router = useRouter();
  const { toast } = useToast();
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
      router.push(tenderHref(t.id));
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : "That did not work. Try again." });
      setBusy(null);
    }
  };

  const quickSave = useCallback(async (t: TodayTender) => {
    const nextSaved = !(t.saved || t.isSaved);
    const patch = (arr: TodayTender[], val: boolean) =>
      arr.map((x) => (x.id === t.id ? { ...x, saved: val, isSaved: val } : x));
    setData((prev) => (prev ? { ...prev, matches: patch(prev.matches, nextSaved), others: patch(prev.others, nextSaved) } : prev));
    toast(nextSaved ? "Saved to your pipeline" : "Removed from pipeline", nextSaved ? "success" : "info");
    try {
      const res = await api.saveRfp(t.id);
      if (res.saved !== nextSaved) {
        setData((prev) => (prev ? { ...prev, matches: patch(prev.matches, res.saved), others: patch(prev.others, res.saved) } : prev));
      }
    } catch {
      setData((prev) => (prev ? { ...prev, matches: patch(prev.matches, !nextSaved), others: patch(prev.others, !nextSaved) } : prev));
      toast("Could not update pipeline. Try again.", "error");
    }
  }, [toast]);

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

  const hasProfile = Boolean(data && data.profile.services.length > 0);
  const asking = !hasProfile || editing;
  const othersOpen = showOthers || !hasProfile || (data?.matches.length ?? 0) === 0;
  const visible = data ? [...byWeek(data.matches).flatMap((g) => g.rows), ...(othersOpen ? data.others : [])] : [];
  const best = data?.matches[0];
  const focused = visible.find((t) => t.id === picked) ?? best ?? visible[0];

  useListKeyboard({
    items: visible,
    selectedId: focused?.id,
    onSelect: setPicked,
    onOpen: (t) => router.push(tenderHref(t.id)),
    onSave: quickSave,
    enabled: Boolean(data) && !asking,
  });

  if (failed) {
    return (
      <div className={PAGE}>
        <div className={PANEL}>
          <p className="text-title font-semibold">Could not load your tenders.</p>
          <p className="mt-1 font-medium text-muted">Check your connection, then try again.</p>
          <button type="button" className={`${PRIMARY} mt-5`} onClick={load}>Try again</button>
        </div>
      </div>
    );
  }
  if (!data) return <Loading label="Finding your tenders" />;

  // "Hardware & equipment" reads as "hardware" in a sentence.
  const sells = data.services.filter((s) => data.profile.services.includes(s.id)).map((s) => s.label.split(" & ")[0].replace("ICT ", "").toLowerCase());

  const actions = (t: TodayTender) => (
    <>
      <button type="button" className={PRIMARY} disabled={busy === t.id} onClick={() => pursue(t)}>
        {t.saved ? "Continue the bid" : "Pursue this"}
      </button>
      {t.locked ? <UnlockLink /> : <Link href={tenderHref(t.id)} className={SECONDARY}>Read the brief</Link>}
      {t.fit.level && <button type="button" className="!flex-none !basis-full py-1 text-center text-small font-normal text-muted hover:text-ink" onClick={() => skip(t.id)}>Not for us</button>}
    </>
  );

  const showBudget = !data.locked && [...data.matches, ...data.others].some((t) => budgetOf(t));

  const rows = (items: TodayTender[], shownAbove?: string) => (
    <ul className="divide-y divide-[#efefe9]">
      {items.map((t) => (
        <TenderRow
          key={t.id}
          table
          showBudget={showBudget}
          tender={t}
          selected={!asking && focused?.id === t.id}
          onPick={!asking ? () => setPicked(t.id) : undefined}
          onQuickSave={!t.locked ? () => quickSave(t) : undefined}
          wideOnly={t.id === shownAbove}
        />
      ))}
    </ul>
  );

  return (
    <div className={`${PAGE} animate-panel-in`}>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {!hasProfile
            ? <h1 className="text-page font-semibold tracking-[-0.02em]">Let&rsquo;s find your tenders</h1>
            : <BigCount value={data.counts.matches}>{data.counts.matches === 1 ? "tender fits your company" : "tenders fit your company"}</BigCount>}
          {hasProfile && !editing && (
            <p className="mt-0.5 text-body text-muted">
              You sell {list(sells)}{data.profile.countries.length > 0 && ` in ${list(data.profile.countries)}`}.
            </p>
          )}
        </div>
        {hasProfile && !editing && <button type="button" className={SECONDARY} onClick={() => setEditing(true)}>Edit company profile</button>}
      </header>

      {data.locked && <UnlockBanner />}

      {!asking && (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <div className="rounded-panel bg-white p-4 shadow-card">
            <p className="text-meta text-muted">Matches for you</p>
            <p className="mt-1 text-page font-semibold tabular-nums text-ink">{data.counts.matches}</p>
          </div>
          <div className="rounded-panel bg-white p-4 shadow-card">
            <p className="text-meta text-muted">Closing this week</p>
            <p className={`mt-1 text-page font-semibold tabular-nums ${data.counts.closingThisWeek > 0 ? "text-urgent" : "text-ink"}`}>{data.counts.closingThisWeek}</p>
          </div>
          <Link href="/dashboard/all" className="rounded-panel bg-white p-4 shadow-card transition-colors hover:bg-fill/40">
            <p className="text-meta text-muted">Open tenders</p>
            <p className="mt-1 text-page font-semibold tabular-nums text-ink">{data.counts.open}</p>
          </Link>
        </div>
      )}

      {notice && (
        <p role="status" className="mb-4 flex items-center justify-between gap-4 rounded-control bg-ink px-4 py-3 text-body text-white">
          {notice.text}
          {notice.undo && <button type="button" className="font-medium underline underline-offset-4" onClick={() => skip(notice.undo!, true)}>Undo</button>}
        </p>
      )}

      {asking && (
        <section className={`${PANEL} mb-4 max-w-[760px]`}>
          <ProfileForm data={data} onCancel={hasProfile ? () => setEditing(false) : undefined} onSaved={() => { setEditing(false); load(); }} />
        </section>
      )}

      <div className={asking ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5"}>
        <div className="min-w-0">
          {/* On a phone there is no side panel, so the best match leads. */}
          {hasProfile && best && !asking && <div className="mb-4 lg:hidden"><Focus tender={best}>{actions(best)}</Focus></div>}

          {hasProfile && data.matches.length > 0 && (
            <section className={TABLE} aria-label="Your matches">
              {!asking && <TableHead showBudget={showBudget} locked={data.locked} />}
              {byWeek(data.matches).map((g) => (
                <div key={g.label} className={g.rows.every((t) => t.id === best?.id) ? "hidden lg:block" : ""}>
                  <GroupLabel>{g.label}</GroupLabel>
                  {rows(g.rows, best?.id)}
                </div>
              ))}
            </section>
          )}

          {hasProfile && data.matches.length === 0 && !asking && (
            <p className={`${PANEL} text-body`}>Nothing open fits right now. New tenders show up here as they are published.</p>
          )}

          {data.others.length > 0 && (
            <section className={`${TABLE} mt-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
                <h2 className={H2}>Other open tenders</h2>
                <span className="flex items-center gap-4">
                  <Link href="/dashboard/all" className={QUIET}>Search all</Link>
                  {hasProfile && data.matches.length > 0 && (
                    <button type="button" className={SECONDARY} aria-expanded={showOthers} onClick={() => setShowOthers((v) => !v)}>
                      {showOthers ? "Hide them" : "Show them"}
                    </button>
                  )}
                </span>
              </div>
              {othersOpen && (
                <div>
                  <TableHead showBudget={showBudget} locked={data.locked} />
                  {rows(data.others)}
                </div>
              )}
            </section>
          )}
        </div>

        {focused && !asking && (
          <aside className="sticky top-[72px] hidden max-h-[calc(100dvh-88px)] overflow-y-auto rounded-panel lg:block" aria-label="Selected tender">
            <Focus tender={focused}>{actions(focused)}</Focus>
          </aside>
        )}
      </div>
    </div>
  );
}

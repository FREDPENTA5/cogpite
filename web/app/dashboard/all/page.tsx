"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { api, type Rfp, type RfpFilters } from "@/lib/api";
import { NotificationBell } from "@/components/NotificationBell";
import { Focus, ON_INK, UnlockLink } from "@/components/dashboard/Focus";
import { Loading, PAGE, PANEL, PRIMARY, QUIET, SECONDARY, INPUT, TenderRow, byWeek, chip, daysUntil, H2 } from "@/components/dashboard/shared";

// Links from Alerts open the list already filtered, e.g. /dashboard/all?country=Kenya
const FILTER_KEYS = ["budgetTier", "complexity", "country", "categories", "techStack"] as const;
const FILTER_LABELS: Record<(typeof FILTER_KEYS)[number], string> = {
  budgetTier: "Budget", complexity: "Complexity", country: "Country", categories: "Category", techStack: "Tech",
};

function filtersFromUrl(): RfpFilters {
  const params = new URLSearchParams(window.location.search);
  const out: RfpFilters = {};
  for (const key of FILTER_KEYS) {
    const values = params.getAll(key).filter(Boolean);
    if (values.length) out[key] = values;
  }
  return out;
}

export default function AllTendersPage() {
  const [rfps, setRfps] = useState<Rfp[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState<RfpFilters>({});
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("All");
  const searchRef = useRef<HTMLInputElement>(null);

  const load = (active: RfpFilters) => {
    setRfps(null);
    setFailed(false);
    api.listRfps(active)
      .then((res) => { setRfps(res.data ?? []); setCursor(res.nextCursor ?? null); })
      .catch(() => { setRfps([]); setCursor(null); setFailed(true); });
  };

  useEffect(() => {
    const fromUrl = filtersFromUrl();
    setFilters(fromUrl);
    load(fromUrl);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "")) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const loadMore = () => {
    if (!cursor) return;
    setLoadingMore(true);
    api.listRfps({ ...filters, cursor })
      .then((res) => { setRfps((prev) => [...(prev ?? []), ...(res.data ?? [])]); setCursor(res.nextCursor ?? null); })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  const clear = () => {
    window.history.replaceState(null, "", window.location.pathname);
    setFilters({});
    setQuery("");
    setCountry("All");
    load({});
  };

  const save = async (id: string) => {
    try {
      const res = await api.saveRfp(id);
      setRfps((prev) => prev?.map((r) => (r.id === id ? { ...r, saved: res.saved, isSaved: res.saved } : r)) ?? null);
    } catch { /* the button keeps its old label, which is still true */ }
  };

  if (!rfps) return <Loading label="Loading tenders" />;

  const q = query.trim().toLowerCase();
  const shown = rfps.filter((r) =>
    (!q || [r.title, r.summary, r.issuingAgency].some((v) => v?.toLowerCase().includes(q))) &&
    (country === "All" || r.country?.toLowerCase() === country.toLowerCase()) &&
    (daysUntil(r.deadline) ?? 1) >= 0);
  const focused = shown.find((r) => r.id === picked) ?? byWeek(shown)[0]?.rows[0];
  const activeFilters = FILTER_KEYS.flatMap((key) => {
    const value = filters[key];
    const values = Array.isArray(value) ? value : value ? [value] : [];
    return values.length ? [`${FILTER_LABELS[key]}: ${values.join(", ")}`] : [];
  });

  return (
    <div className={`${PAGE} lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-4`}>
      <div className="min-w-0">
        <section className={PANEL}>
          <header className="flex items-center justify-between gap-4">
            <h1 className="text-4xl font-bold tracking-[-0.035em]">All tenders</h1>
            <NotificationBell />
          </header>
          <div className="relative mt-5">
            <Search size={20} strokeWidth={2.5} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
            <input ref={searchRef} className={`${INPUT} pl-12`} placeholder="Search by name or buyer" aria-label="Search tenders" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Country">
            {["All", "Uganda", "Kenya", "Rwanda", "Tanzania"].map((c) => (
              <button key={c} type="button" aria-pressed={country === c} className={chip(country === c)} onClick={() => setCountry(c)}>{c}</button>
            ))}
          </div>
          {activeFilters.length > 0 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold">
              {activeFilters.map((label) => (
                <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-white">{label}</span>
              ))}
              <button type="button" className={`${QUIET} inline-flex items-center gap-1`} onClick={clear}><X size={15} strokeWidth={2.5} aria-hidden />Clear filters</button>
            </p>
          )}

          {byWeek(shown).map((g) => (
            <section key={g.label} className="mt-8">
              <h2 className={H2}>{g.label}</h2>
              <ul className="mt-2">
                {g.rows.map((r) => <TenderRow key={r.id} tender={r} selected={focused?.id === r.id} onPick={() => setPicked(r.id)} />)}
              </ul>
            </section>
          ))}

          {shown.length === 0 && (
            <div className="mt-8">
              <p className="text-lg font-bold">{failed ? "Could not load tenders." : q || country !== "All" || activeFilters.length ? "Nothing matches that." : "No open tenders yet."}</p>
              {failed
                ? <button type="button" className={`${PRIMARY} mt-4`} onClick={() => load(filters)}>Try again</button>
                : (q || country !== "All" || activeFilters.length > 0) && <button type="button" className={`${PRIMARY} mt-4`} onClick={clear}>Show everything</button>}
            </div>
          )}
          {cursor && (
            <button type="button" className={`${SECONDARY} mt-6 w-full`} onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Loading" : "Load more"}
            </button>
          )}
        </section>
      </div>

      {focused && (
        <aside className="sticky top-5 hidden max-h-[calc(100dvh-40px)] overflow-y-auto rounded-[28px] lg:block" aria-label="Selected tender">
          <Focus tender={focused}>
            <button type="button" className={ON_INK.primary} onClick={() => save(focused.id)}>
              {focused.saved || focused.isSaved ? "Remove from pipeline" : "Pursue this"}
            </button>
            {focused.locked ? <UnlockLink /> : <Link href={`/dashboard/tender/${focused.id}`} className={ON_INK.secondary}>Read the brief</Link>}
          </Focus>
        </aside>
      )}
    </div>
  );
}

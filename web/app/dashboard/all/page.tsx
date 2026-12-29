"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { api, type BudgetTier, type Complexity, type Rfp, type RfpFilters } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Focus, UnlockLink } from "@/components/dashboard/Focus";
import { useListKeyboard } from "@/components/dashboard/useListKeyboard";
import { Loading, PAGE, PRIMARY, QUIET, SECONDARY, INPUT, TenderRow, TABLE, TableHead, budgetOf, GroupLabel, UnlockBanner, byWeek, chip, daysUntil, tenderHref } from "@/components/dashboard/shared";

// Links from Alerts open the list already filtered, e.g. /dashboard/all?country=Kenya
const FILTER_KEYS = ["budgetTier", "complexity", "country", "categories", "techStack"] as const;
const FILTER_LABELS: Record<(typeof FILTER_KEYS)[number], string> = {
  budgetTier: "Budget", complexity: "Complexity", country: "Country", categories: "Category", techStack: "Tech",
};

const BUDGETS: BudgetTier[] = ["SMALL", "MEDIUM", "LARGE", "ENTERPRISE"];
const COMPLEXITIES: Complexity[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

function filtersFromUrl(): { filters: RfpFilters; q: string; country: string } {
  const params = new URLSearchParams(window.location.search);
  const filters: RfpFilters = {};
  for (const key of FILTER_KEYS) {
    if (key === "country") continue;
    const values = params.getAll(key).filter(Boolean);
    if (values.length) filters[key] = values;
  }
  const country = params.get("country") || "All";
  const q = params.get("q") || "";
  return { filters, q, country };
}

export default function AllTendersPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [rfps, setRfps] = useState<Rfp[] | null>(null);
  const [fetching, setFetching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState<RfpFilters>({});
  const [page, setPage] = useState(0);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [country, setCountry] = useState("All");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const tableTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { filters: initialFilters, q, country: initialCountry } = filtersFromUrl();
    setFilters(initialFilters);
    setQuery(q);
    setDebouncedQuery(q);
    setCountry(initialCountry);
    setInitialized(true);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "")) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 280);
    return () => clearTimeout(t);
  }, [query]);

  const buildRequestParams = useCallback((): RfpFilters => {
    const params: RfpFilters = { ...filters };
    if (debouncedQuery) params.q = debouncedQuery;
    if (country !== "All") params.country = country;
    return params;
  }, [filters, debouncedQuery, country]);

  const load = useCallback((params: RfpFilters, pageCursor: string | null = null) => {
    setFailed(false);
    setFetching(true);
    api.listRfps(pageCursor ? { ...params, cursor: pageCursor } : params)
      .then((res) => {
        setRfps(res.data ?? []);
        setNextCursor(res.nextCursor ?? null);
        setPicked(null);
      })
      .catch(() => { setRfps([]); setNextCursor(null); setFailed(true); })
      .finally(() => setFetching(false));
  }, []);

  useEffect(() => {
    if (!initialized) return;
    setPage(0);
    setCursors([null]);
    load(buildRequestParams(), null);
  }, [initialized, buildRequestParams, load]);

  const goToPage = (targetPage: number, targetCursor: string | null) => {
    setPage(targetPage);
    load(buildRequestParams(), targetCursor);
    tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const goNext = () => {
    if (!nextCursor || fetching) return;
    const nextIdx = page + 1;
    setCursors((prev) => {
      const copy = prev.slice(0, nextIdx);
      copy[nextIdx] = nextCursor;
      return copy;
    });
    goToPage(nextIdx, nextCursor);
  };

  const goPrev = () => {
    if (page === 0 || fetching) return;
    const prevIdx = page - 1;
    goToPage(prevIdx, cursors[prevIdx] ?? null);
  };

  const toggleFilterValue = (key: "budgetTier" | "complexity", value: string) => {
    setFilters((prev) => {
      const current = Array.isArray(prev[key]) ? prev[key] : prev[key] ? [prev[key] as string] : [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      const updated = { ...prev };
      if (next.length) updated[key] = next;
      else delete updated[key];
      return updated;
    });
  };

  const clear = () => {
    window.history.replaceState(null, "", window.location.pathname);
    setFilters({});
    setQuery("");
    setDebouncedQuery("");
    setCountry("All");
  };

  const quickSave = useCallback(async (r: Rfp) => {
    const nextSaved = !(r.saved || r.isSaved);
    setRfps((prev) => prev?.map((x) => (x.id === r.id ? { ...x, saved: nextSaved, isSaved: nextSaved } : x)) ?? null);
    toast(nextSaved ? "Saved to your pipeline" : "Removed from pipeline", nextSaved ? "success" : "info");
    try {
      const res = await api.saveRfp(r.id);
      if (res.saved !== nextSaved) {
        setRfps((prev) => prev?.map((x) => (x.id === r.id ? { ...x, saved: res.saved, isSaved: res.saved } : x)) ?? null);
      }
    } catch {
      setRfps((prev) => prev?.map((x) => (x.id === r.id ? { ...x, saved: !nextSaved, isSaved: !nextSaved } : x)) ?? null);
      toast("Could not update pipeline. Try again.", "error");
    }
  }, [toast]);

  const pursue = async (r: Rfp) => {
    setBusyId(r.id);
    try {
      if (!r.saved && !r.isSaved) await api.saveRfp(r.id);
      router.push(tenderHref(r.id));
    } catch (err) {
      toast(err instanceof Error ? err.message : "That did not work. Try again.", "error");
      setBusyId(null);
    }
  };

  const shown = (rfps ?? []).filter((r) => (daysUntil(r.deadline) ?? 1) >= 0);
  const grouped = byWeek(shown);
  const ordered = grouped.flatMap((g) => g.rows);
  const isLocked = (rfps ?? []).some((r) => r.locked);
  const showBudget = !isLocked && shown.some((r) => budgetOf(r));
  const focused = ordered.find((r) => r.id === picked) ?? ordered[0];

  useListKeyboard({
    items: ordered,
    selectedId: focused?.id,
    onSelect: setPicked,
    onOpen: (r) => router.push(tenderHref(r.id)),
    onSave: quickSave,
    enabled: Boolean(rfps) && ordered.length > 0,
  });

  if (!rfps) return <Loading label="Loading tenders" />;
  const activeFilters = FILTER_KEYS.flatMap((key) => {
    const value = key === "country" ? (country !== "All" ? country : undefined) : filters[key];
    const values = Array.isArray(value) ? value : value ? [value] : [];
    return values.length ? [`${FILTER_LABELS[key]}: ${values.join(", ")}`] : [];
  });
  const selectedBudgets = Array.isArray(filters.budgetTier) ? filters.budgetTier : filters.budgetTier ? [filters.budgetTier] : [];
  const selectedComplexities = Array.isArray(filters.complexity) ? filters.complexity : filters.complexity ? [filters.complexity] : [];
  const hasAnyFilter = Boolean(debouncedQuery || country !== "All" || activeFilters.length > 0);

  return (
    <div className={`${PAGE} animate-panel-in lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-4`}>
      <div className="min-w-0" ref={tableTopRef}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h1 className="text-page font-semibold tracking-[-0.02em]">All tenders</h1>
          <span className="text-meta tabular-nums text-muted">
            {fetching ? "Updating..." : page > 0 ? `Page ${page + 1}` : ""}
          </span>
        </div>
        {isLocked && <UnlockBanner />}
        <div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} strokeWidth={2} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input ref={searchRef} className={`${INPUT} pl-9 pr-9`} placeholder={isLocked ? "Search by name" : "Search by name or buyer"} aria-label="Search tenders" value={query} onChange={(e) => setQuery(e.target.value)} />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => { setQuery(""); searchRef.current?.focus(); }}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-fill hover:text-ink"
                >
                  <X size={14} strokeWidth={2} aria-hidden />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#e2e2dc] bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted sm:inline">/</kbd>
              )}
            </div>
            <button
              type="button"
              aria-expanded={showMoreFilters}
              onClick={() => setShowMoreFilters((v) => !v)}
              className={chip(showMoreFilters || selectedBudgets.length > 0 || selectedComplexities.length > 0)}
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal size={14} strokeWidth={2} aria-hidden />
                Filters
              </span>
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Country">
            {["All", "Uganda", "Kenya", "Rwanda", "Tanzania"].map((c) => (
              <button key={c} type="button" aria-pressed={country === c} className={chip(country === c)} onClick={() => setCountry(c)}>{c}</button>
            ))}
          </div>
          {showMoreFilters && (
            <div className="mt-3 space-y-3 rounded-panel bg-white p-4 shadow-card">
              {isLocked && (
                <p className="text-small text-muted">
                  Budget and complexity filters unlock with a plan.{" "}
                  <Link href="/dashboard/settings?tab=billing" className={`${QUIET} text-small text-ink`}>See plans</Link>
                </p>
              )}
              <div className={isLocked ? "opacity-50" : ""}>
                <p className="mb-2 text-small font-medium text-muted">Budget</p>
                <div className="flex flex-wrap gap-2">
                  {BUDGETS.map((b) => (
                    <button key={b} type="button" disabled={isLocked} aria-pressed={selectedBudgets.includes(b)} className={chip(selectedBudgets.includes(b))} onClick={() => toggleFilterValue("budgetTier", b)}>
                      {titleCase(b)}
                    </button>
                  ))}
                </div>
              </div>
              <div className={isLocked ? "opacity-50" : ""}>
                <p className="mb-2 text-small font-medium text-muted">Complexity</p>
                <div className="flex flex-wrap gap-2">
                  {COMPLEXITIES.map((c) => (
                    <button key={c} type="button" disabled={isLocked} aria-pressed={selectedComplexities.includes(c)} className={chip(selectedComplexities.includes(c))} onClick={() => toggleFilterValue("complexity", c)}>
                      {titleCase(c)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {activeFilters.length > 0 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-small font-medium">
              {activeFilters.map((label) => (
                <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-white">{label}</span>
              ))}
              <button type="button" className={`${QUIET} inline-flex items-center gap-1`} onClick={clear}><X size={15} strokeWidth={2} aria-hidden />Clear filters</button>
            </p>
          )}

          {shown.length > 0 && (
            <section className={`${TABLE} mt-4 transition-opacity duration-150 ${fetching ? "opacity-60" : "opacity-100"}`} aria-label="Tenders">
              <TableHead showBudget={showBudget} locked={isLocked} />
              {grouped.map((g) => (
                <div key={g.label}>
                  <GroupLabel>{g.label}</GroupLabel>
                  <ul className="divide-y divide-[#efefe9]">
                    {g.rows.map((r) => (
                      <TenderRow
                        key={r.id}
                        table
                        showBudget={showBudget}
                        tender={r}
                        selected={focused?.id === r.id}
                        onPick={() => setPicked(r.id)}
                        onQuickSave={!r.locked ? () => quickSave(r) : undefined}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {shown.length === 0 && (
            <div className="mt-5">
              <p className="text-title font-semibold">{failed ? "Could not load tenders." : hasAnyFilter ? "Nothing matches that." : "No open tenders yet."}</p>
              {failed
                ? <button type="button" className={`${PRIMARY} mt-4`} onClick={() => load(buildRequestParams(), cursors[page] ?? null)}>Try again</button>
                : hasAnyFilter && <button type="button" className={`${PRIMARY} mt-4`} onClick={clear}>Show everything</button>}
            </div>
          )}

          {(page > 0 || nextCursor) && (
            <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3 rounded-panel bg-white px-4 py-3 shadow-card">
              <button
                type="button"
                onClick={goPrev}
                disabled={page === 0 || fetching}
                className={SECONDARY}
              >
                <ChevronLeft size={16} strokeWidth={2} aria-hidden /> Previous
              </button>
              <span className="text-small font-medium tabular-nums text-muted">
                Page {page + 1}
              </span>
              <button
                type="button"
                onClick={goNext}
                disabled={!nextCursor || fetching}
                className={SECONDARY}
              >
                Next <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </button>
            </nav>
          )}
        </div>
      </div>

      {focused && (
        <aside className="sticky top-[72px] hidden max-h-[calc(100dvh-88px)] overflow-y-auto rounded-panel lg:block" aria-label="Selected tender">
          <Focus tender={focused}>
            <button type="button" className={PRIMARY} disabled={busyId === focused.id} onClick={() => pursue(focused)}>
              {focused.saved || focused.isSaved ? "Continue the bid" : "Pursue this"}
            </button>
            {focused.locked ? <UnlockLink /> : <Link href={tenderHref(focused.id)} className={SECONDARY}>Read the brief</Link>}
          </Focus>
        </aside>
      )}
    </div>
  );
}

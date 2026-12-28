"use client";

import Link from "next/link";
import { AppWindow, Bookmark, FileText, Laptop, Lock, MessagesSquare, Network, ScanLine, ShieldCheck, type LucideIcon } from "lucide-react";
import { KIND_LABEL, kindOf, shortName, type Kind } from "@/lib/tender";

// Surfaces and controls. One solid ink button per view; everything else is a solid grey fill.
export const PAGE = "mx-auto w-full max-w-[1240px] px-3 pb-10 pt-4 sm:px-6 md:pt-6";
export const NARROW = "mx-auto w-full max-w-[920px] px-3 pb-10 pt-4 sm:px-6 md:pt-6";
export const PANEL = "rounded-panel bg-white p-5 shadow-card sm:p-6";
/** A card whose rows run edge to edge. */
export const TABLE = "overflow-hidden rounded-panel bg-white p-2 shadow-card";
export const H2 = "text-title font-semibold tracking-tight";
export const BTN = "inline-flex min-h-9 items-center justify-center gap-2 rounded-control px-4 py-2 text-center text-body font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100";
export const PRIMARY = `${BTN} bg-ink text-white hover:bg-ink-soft`;
export const SECONDARY = `${BTN} bg-white text-ink shadow-control hover:bg-canvas`;
export const QUIET = "text-body font-medium underline decoration-2 underline-offset-4 transition-colors hover:text-brand";
export const INPUT = "h-9 w-full min-w-0 rounded-control bg-white px-3 shadow-control text-[16px] sm:text-body font-medium text-ink outline-none transition-shadow placeholder:text-muted focus:ring-2 focus:ring-ink/15";
export const chip = (on: boolean) => `h-8 rounded-full px-3.5 text-small font-medium transition-all duration-150 active:scale-[0.97] ${on ? "bg-ink text-white" : "bg-white text-ink shadow-control hover:bg-canvas"}`;

export const LEVEL: Record<string, string> = { strong: "Strong fit", good: "Good fit", possible: "Possible fit" };

export function formatDay(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "No deadline given";
}

export const tenderHref = (id: string) => `/dashboard/tender?id=${encodeURIComponent(id)}`;

export function isFresh(iso?: string | null): boolean {
  if (!iso) return false;
  const ageMs = Date.now() - new Date(iso).getTime();
  return ageMs >= 0 && ageMs <= 48 * 3_600_000;
}

export function publishedAgo(iso?: string | null): string | null {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 14) return `Posted ${days}d ago`;
  return `Posted ${formatDay(iso)}`;
}

export function UnlockBanner() {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-panel bg-white px-4 py-3 shadow-card">
      <p className="flex items-center gap-2.5 text-small text-ink">
        <Lock size={15} strokeWidth={2} className="shrink-0 text-muted" aria-hidden />
        <span>
          <strong className="font-medium">Preview mode.</strong> Subscribe to unlock buyer names, budgets, tech stacks, and official tender notices.
        </span>
      </p>
      <Link href="/dashboard/settings?tab=billing" className={`${PRIMARY} h-8 min-h-8 px-3 text-small`}>
        See plans
      </Link>
    </div>
  );
}

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const left = (new Date(iso).getTime() - Date.now()) / 86_400_000;
  // A deadline that has passed is closed, even by an hour. Rounding up would call it today.
  return left < 0 ? Math.floor(left) : Math.ceil(left);
}

export function dueText(days: number | null): string {
  if (days === null) return "No date";
  if (days < 0) return "Closed";
  if (days === 0) return "Today";
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** Colour is spent only on urgency: solid red within 3 days, plain type otherwise. */
export function Due({ days }: { days: number | null }) {
  const soon = days !== null && days >= 0 && days <= 3;
  return <span className={`whitespace-nowrap text-small tabular-nums ${soon ? "font-medium text-urgent" : "text-ink"}`}>{dueText(days)}</span>;
}

const ICONS: Record<Kind, LucideIcon> = {
  cybersecurity: ShieldCheck, networking: Network, digitisation: ScanLine,
  software: AppWindow, hardware: Laptop, consultancy: MessagesSquare, other: FileText,
};
const KIND_TEXT: Record<Kind, string> = {
  cybersecurity: "text-kind-cybersecurity", networking: "text-kind-networking", digitisation: "text-kind-digitisation",
  software: "text-kind-software", hardware: "text-kind-hardware", consultancy: "text-kind-consultancy", other: "text-kind-other",
};

/** The kind of work: a small coloured icon that never outweighs the name. */
export function KindIcon({ title }: { title: string }) {
  const kind = kindOf(title);
  const Icon = ICONS[kind];
  return (
    <span role="img" aria-label={KIND_LABEL[kind]} title={KIND_LABEL[kind]} className={`flex shrink-0 ${KIND_TEXT[kind]}`}>
      <Icon size={20} strokeWidth={2} aria-hidden />
    </span>
  );
}

type Listed = {
  id: string;
  title: string;
  issuingAgency: string | null;
  country: string | null;
  publishedAt?: string | null;
  deadline: string | null;
  summary?: string | null;
  saved?: boolean;
  isSaved?: boolean;
  locked?: boolean;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetCurrency?: string;
  budgetTier?: string | null;
  complexity?: string | null;
  techStack?: string[];
  categories?: string[];
  confidenceScore?: number | null;
  fit?: { level: "strong" | "good" | "possible" | null; score: number };
};

export const buyerOf = (t: Listed) => t.issuingAgency || t.country || "Buyer not stated";

const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

export function budgetOf(t: Listed): string | null {
  const fmt = (n: number) => new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const cur = t.budgetCurrency || "USD";
  if (t.budgetMin && t.budgetMax && t.budgetMin !== t.budgetMax) return `${cur} ${fmt(t.budgetMin)}–${fmt(t.budgetMax)}`;
  if (t.budgetMax) return `${cur} ${fmt(t.budgetMax)}`;
  if (t.budgetMin) return `${cur} ${fmt(t.budgetMin)}+`;
  if (t.budgetTier) return titleCase(t.budgetTier);
  return null;
}

const NOISE_CATEGORIES = new Set([
  "ict & digital",
  "non consultancy services",
  "non-consulting services",
  "non-consultancy services",
  "consultancy services",
  "goods",
  "supplies",
  "works",
  "services",
  "other",
]);

function sectorOf(categories?: string[]): string | null {
  if (!categories?.length) return null;
  const meaningful = categories.find((c) => !NOISE_CATEGORIES.has(c.trim().toLowerCase()));
  return meaningful ?? null;
}

const COLS_WITH_BUDGET = "lg:grid lg:grid-cols-[20px_minmax(0,1fr)_minmax(0,170px)_96px_68px]";
const COLS_COMPACT = "lg:grid lg:grid-cols-[20px_minmax(0,1fr)_minmax(0,180px)_72px]";

/** How much of the company profile a tender meets, as a number and a bar. */
export function MatchBar({ score, className = "w-9" }: { score: number; className?: string }) {
  return (
    <span className={`block h-1 overflow-hidden rounded-full bg-line ${className}`} aria-hidden>
      <span className={`block h-full rounded-full ${score >= 85 ? "bg-brand" : "bg-ink"}`} style={{ width: `${score}%` }} />
    </span>
  );
}

export function TableHead({ showBudget = true }: { showBudget?: boolean }) {
  return (
    <div className={`hidden gap-3 border-b border-[#efefe9] px-3 pb-2 pt-2 text-meta text-muted ${showBudget ? COLS_WITH_BUDGET : COLS_COMPACT}`} aria-hidden>
      <span />
      <span>Tender</span>
      {/* Budget is hidden only on locked lists, where this column shows the country. */}
      <span>{showBudget ? "Buyer" : "Country"}</span>
      {showBudget && <span>Budget</span>}
      <span className="text-right">Closes in</span>
    </div>
  );
}

/** One tender: what kind, what it is, 1-line scope, clean metadata, who is buying, budget (when unlocked), how long is left, and quick save. */
export function TenderRow({ tender, selected, onPick, onQuickSave, extra, wideOnly, table, showBudget = true }: {
  tender: Listed;
  selected?: boolean;
  /** On wide screens a click shows the tender beside the list. */
  onPick?: () => void;
  /** Optional 1-click bookmark/pursue toggle right on the row. */
  onQuickSave?: () => void;
  extra?: React.ReactNode;
  /** Already shown above the list on a phone. */
  wideOnly?: boolean;
  /** Line up in columns under a TableHead. */
  table?: boolean;
  /** Hide Budget column when list is locked to avoid repeating Lock on every row. */
  showBudget?: boolean;
}) {
  const name = shortName(tender.title, tender.issuingAgency);
  const budget = budgetOf(tender);
  const fresh = isFresh(tender.publishedAt);
  const posted = publishedAgo(tender.publishedAt);
  const sector = sectorOf(tender.categories);
  const tech = (tender.techStack ?? []).slice(0, 3);
  const moreTech = (tender.techStack?.length ?? 0) - tech.length;
  const saved = Boolean(tender.saved || tender.isSaved);
  const score = tender.fit?.level ? Math.round(tender.fit.score) : null;

  const metaParts = [sector, tender.complexity ? `${titleCase(tender.complexity)} complexity` : null, posted].filter(Boolean);
  const cols = showBudget ? COLS_WITH_BUDGET : COLS_COMPACT;

  return (
    <li
      data-tender-id={tender.id}
      className={`${wideOnly ? "hidden lg:flex" : "flex"} flex-wrap items-center gap-x-2 rounded-control px-3 transition-colors duration-150 ${selected ? "lg:bg-fill" : "hover:bg-canvas"}`}
    >
      <Link
        href={tenderHref(tender.id)}
        aria-current={selected ? "true" : undefined}
        className={`flex min-w-0 flex-1 items-start gap-3 py-3 lg:items-center ${table ? cols : ""} ${extra ? "basis-full sm:basis-0" : ""}`}
        onClick={(e) => {
          if (onPick && window.matchMedia("(min-width: 1024px)").matches && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            onPick();
          }
        }}
      >
        <span className="mt-0.5 lg:mt-0"><KindIcon title={tender.title} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={`line-clamp-2 text-body font-medium leading-snug ${table ? "lg:line-clamp-1" : ""}`} title={name}>{name}</span>
            {fresh && <span className="shrink-0 rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-medium leading-none text-white">New</span>}
            {score !== null && (
              <span className="flex shrink-0 items-center gap-1.5 text-meta font-medium tabular-nums" title={`${score}% profile match`}>
                <MatchBar score={score} />
                {score}%
              </span>
            )}
            {saved && !extra && (
              <span className="hidden shrink-0 rounded-full bg-ink/10 px-2 py-0.5 text-[11px] font-medium leading-none text-ink sm:inline">
                In pipeline
              </span>
            )}
          </span>
          {tender.summary && !tender.locked && (
            <span className="mt-0.5 line-clamp-1 text-small text-muted">{tender.summary}</span>
          )}
          <span className={`mt-0.5 block truncate text-small text-muted ${table ? "lg:hidden" : ""}`}>
            {[buyerOf(tender), budget, sector, posted].filter(Boolean).join(" · ")}
          </span>
          {table && metaParts.length > 0 && (
            <span className="mt-0.5 hidden truncate text-meta text-muted lg:block">
              {metaParts.join(" · ")}
            </span>
          )}
          {tech.length > 0 && (
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {tech.map((tag) => (
                <span key={tag} className="rounded-control bg-fill px-1.5 py-0.5 text-meta text-ink">
                  {tag}
                </span>
              ))}
              {moreTech > 0 && <span className="text-meta text-muted">+{moreTech}</span>}
            </span>
          )}
        </span>
        {table && <span className="hidden truncate text-small text-muted lg:block" title={buyerOf(tender)}>{buyerOf(tender)}</span>}
        {table && showBudget && (
          <span className="hidden truncate text-small text-ink lg:block" title={budget ?? undefined}>
            {budget ?? <span className="text-muted">—</span>}
          </span>
        )}
        <span className="text-right"><Due days={daysUntil(tender.deadline)} /></span>
      </Link>
      {onQuickSave && !tender.locked && (
        <button
          type="button"
          onClick={onQuickSave}
          aria-label={saved ? `Remove ${name} from pipeline` : `Save ${name} to pipeline`}
          aria-pressed={saved}
          title={saved ? "In pipeline (click to remove)" : "Save to pipeline"}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-control transition-all duration-150 active:scale-95 ${
            saved
              ? "bg-ink text-white hover:bg-ink-soft"
              : "text-muted hover:bg-white hover:text-ink hover:shadow-control"
          }`}
        >
          <Bookmark size={15} strokeWidth={2} className={saved ? "fill-current" : ""} aria-hidden />
        </button>
      )}
      {extra}
    </li>
  );
}

/** A band inside a table that names the rows under it. */
export function GroupLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="px-3 pb-1 pt-4 text-small font-semibold text-ink">{children}</h2>;
}

const WEEKS = [
  { label: "This week", test: (d: number | null) => d !== null && d <= 7 },
  { label: "Next week", test: (d: number | null) => d !== null && d > 7 && d <= 14 },
  { label: "Later", test: (d: number | null) => d === null || d > 14 },
];

/** Deadline is the thing that changes what you do next, so it sets the grouping. */
export function byWeek<T extends Listed>(list: T[]): { label: string; rows: T[] }[] {
  const sorted = [...list].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  return WEEKS.map((w) => ({ label: w.label, rows: sorted.filter((t) => w.test(daysUntil(t.deadline))) })).filter((g) => g.rows.length);
}

/** A page's headline: the number that matters, inside its sentence. */
export function BigCount({ value, children }: { value: number; children: React.ReactNode }) {
  return (
    <h1 className="text-page font-semibold tracking-[-0.02em]">
      <span className="tabular-nums">{value}</span> {children}
    </h1>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div className={PAGE} role="status" aria-label={label}>
      <div className={`${PANEL} animate-pulse motion-reduce:animate-none`}>
        <div className="h-20 w-32 rounded-control bg-fill" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="mt-4 flex items-center gap-4">
            <div className="h-5 w-5 rounded bg-fill" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/5 rounded bg-fill" />
              <div className="h-3 w-2/5 rounded bg-fill" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

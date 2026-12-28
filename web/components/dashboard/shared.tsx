"use client";

import Link from "next/link";
import { AppWindow, FileText, Laptop, MessagesSquare, Network, ScanLine, ShieldCheck, type LucideIcon } from "lucide-react";
import { KIND_LABEL, kindOf, shortName, type Kind } from "@/lib/tender";

// Surfaces and controls. One solid ink button per view; everything else is a solid grey fill.
export const PAGE = "mx-auto w-full max-w-[1240px] px-3 pb-10 pt-4 sm:px-6 md:pt-6";
export const NARROW = "mx-auto w-full max-w-[760px] px-3 pb-10 pt-4 sm:px-6 md:pt-6";
export const PANEL = "rounded-panel border border-line bg-white p-4 sm:p-5";
/** A card whose rows run edge to edge. */
export const TABLE = "overflow-hidden rounded-panel border border-line bg-white";
export const H2 = "text-title font-semibold tracking-tight";
export const BTN = "inline-flex min-h-9 items-center justify-center gap-2 rounded-control px-4 py-2 text-center text-body font-medium disabled:cursor-not-allowed disabled:opacity-40";
export const PRIMARY = `${BTN} bg-ink text-white hover:bg-ink-soft`;
export const SECONDARY = `${BTN} border border-line bg-white text-ink hover:bg-fill`;
export const QUIET = "text-body font-medium underline decoration-2 underline-offset-4 hover:text-brand";
export const INPUT = "h-9 w-full min-w-0 rounded-control border border-line bg-white px-3 text-[16px] sm:text-body font-medium text-ink outline-none placeholder:text-muted focus:border-ink";
export const chip = (on: boolean) => `h-8 rounded-control border px-3 text-small font-medium ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-fill"}`;

export const LEVEL: Record<string, string> = { strong: "Strong fit", good: "Good fit", possible: "Possible fit" };

export function formatDay(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "No deadline given";
}

export function daysUntil(iso: string | null): number | null {
  return iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000) : null;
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

type Listed = { id: string; title: string; issuingAgency: string | null; country: string | null; deadline: string | null; locked?: boolean };

export const buyerOf = (t: Listed) => t.issuingAgency || t.country || "Buyer not stated";

const COLUMNS = "lg:grid lg:grid-cols-[20px_minmax(0,1fr)_minmax(0,220px)_72px]";

export function TableHead() {
  return (
    <div className={`hidden gap-3 border-b border-line px-4 py-2 text-meta text-muted ${COLUMNS}`} aria-hidden>
      <span />
      <span>Tender</span>
      <span>Buyer</span>
      <span className="text-right">Closes in</span>
    </div>
  );
}

/** One tender: what kind, what it is, who is buying, how long is left. */
export function TenderRow({ tender, selected, onPick, extra, wideOnly, table }: {
  tender: Listed;
  selected?: boolean;
  /** On wide screens a click shows the tender beside the list. */
  onPick?: () => void;
  extra?: React.ReactNode;
  /** Already shown above the list on a phone. */
  wideOnly?: boolean;
  /** Line up in columns under a TableHead. */
  table?: boolean;
}) {
  const name = shortName(tender.title, tender.issuingAgency);
  return (
    <li className={`${wideOnly ? "hidden lg:flex" : "flex"} flex-wrap items-center gap-x-3 border-b border-line px-4 last:border-b-0 ${selected ? "lg:bg-fill" : "hover:bg-fill"}`}>
      <Link
        href={`/dashboard/tender/${tender.id}`}
        aria-current={selected ? "true" : undefined}
        className={`flex min-w-0 flex-1 items-center gap-3 py-2.5 ${table ? COLUMNS : ""} ${extra ? "basis-full sm:basis-0" : ""}`}
        onClick={(e) => {
          if (onPick && window.matchMedia("(min-width: 1024px)").matches && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            onPick();
          }
        }}
      >
        <KindIcon title={tender.title} />
        <span className="min-w-0 flex-1">
          <span className={`line-clamp-2 text-body font-medium leading-snug ${table ? "lg:line-clamp-1" : ""}`} title={name}>{name}</span>
          <span className={`mt-0.5 block truncate text-small text-muted ${table ? "lg:hidden" : ""}`}>{buyerOf(tender)}</span>
        </span>
        {table && <span className="hidden truncate text-small text-muted lg:block" title={buyerOf(tender)}>{buyerOf(tender)}</span>}
        <span className="text-right"><Due days={daysUntil(tender.deadline)} /></span>
      </Link>
      {extra}
    </li>
  );
}

/** A band inside a table that names the rows under it. */
export function GroupLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="border-b border-line bg-canvas px-4 py-1.5 text-small font-semibold text-muted">{children}</h2>;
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

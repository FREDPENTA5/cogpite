"use client";

import Link from "next/link";
import { AppWindow, Check, FileText, Laptop, MessagesSquare, Network, ScanLine, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { KIND_LABEL, kindOf, shortName, type Kind } from "@/lib/tender";

// Surfaces and controls. One solid ink button per view; everything else is a solid grey fill.
export const PAGE = "mx-auto w-full max-w-[1200px] px-3 pb-10 pt-3 sm:px-5 md:py-5 md:pl-2";
export const NARROW = "mx-auto w-full max-w-[860px] px-3 pb-10 pt-3 sm:px-5 md:py-5 md:pl-2";
export const PANEL = "rounded-[28px] bg-white p-5 sm:p-7";
export const H2 = "text-xl font-bold tracking-tight";
export const BTN = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-2 text-center text-[15px] font-bold disabled:cursor-not-allowed disabled:opacity-40";
export const PRIMARY = `${BTN} bg-ink text-white hover:bg-black`;
export const SECONDARY = `${BTN} bg-fill text-ink hover:bg-[#d8d8d2]`;
export const QUIET = "text-[15px] font-bold underline decoration-2 underline-offset-4 hover:text-brand";
export const INPUT = "h-12 w-full min-w-0 rounded-2xl border-2 border-fill bg-white px-4 text-base font-medium text-ink outline-none placeholder:text-muted focus:border-ink";
export const chip = (on: boolean) => `h-11 rounded-2xl px-4 text-[15px] font-bold ${on ? "bg-ink text-white" : "bg-fill text-ink hover:bg-[#d8d8d2]"}`;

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
  if (days !== null && days >= 0 && days <= 3) {
    return <span className="whitespace-nowrap rounded-full bg-urgent px-3 py-1.5 text-sm font-bold text-white">{dueText(days)}</span>;
  }
  return <span className={`whitespace-nowrap text-[15px] ${days !== null && days >= 0 && days <= 7 ? "font-bold text-ink" : "font-semibold text-muted"}`}>{dueText(days)}</span>;
}

const ICONS: Record<Kind, LucideIcon> = {
  cybersecurity: ShieldCheck, networking: Network, digitisation: ScanLine,
  software: AppWindow, hardware: Laptop, consultancy: MessagesSquare, other: FileText,
};
const TILE: Record<Kind, string> = {
  cybersecurity: "bg-kind-cybersecurity", networking: "bg-kind-networking", digitisation: "bg-kind-digitisation",
  software: "bg-kind-software", hardware: "bg-kind-hardware", consultancy: "bg-kind-consultancy", other: "bg-kind-other",
};

/** The kind of work, readable before a word is: one colour and one icon per kind. */
export function KindTile({ title, large }: { title: string; large?: boolean }) {
  const kind = kindOf(title);
  const Icon = ICONS[kind];
  return (
    <span
      role="img"
      aria-label={KIND_LABEL[kind]}
      title={KIND_LABEL[kind]}
      className={`flex shrink-0 items-center justify-center text-white ${TILE[kind]} ${large ? "h-16 w-16 rounded-[20px]" : "h-[52px] w-[52px] rounded-2xl"} ${kind === "cybersecurity" ? "ring-1 ring-inset ring-white/25" : ""}`}
    >
      <Icon size={large ? 30 : 24} strokeWidth={2} aria-hidden />
    </span>
  );
}

type Listed = { id: string; title: string; issuingAgency: string | null; country: string | null; deadline: string | null; locked?: boolean };

export const buyerOf = (t: Listed) => t.issuingAgency || t.country || "Buyer not stated";

/** One tender: what kind, what it is, who is buying, how long is left. */
export function TenderRow({ tender, selected, onPick, extra }: {
  tender: Listed;
  selected?: boolean;
  /** On wide screens a click shows the tender beside the list. */
  onPick?: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <li className={`-mx-3 flex flex-wrap items-center gap-x-4 rounded-2xl px-3 ${selected ? "lg:bg-fill" : "hover:bg-[#f4f4f1]"}`}>
      <Link
        href={`/dashboard/tender/${tender.id}`}
        aria-current={selected ? "true" : undefined}
        className={`flex min-w-0 flex-1 items-center gap-4 py-3 ${extra ? "basis-full sm:basis-0" : ""}`}
        onClick={(e) => {
          if (onPick && window.matchMedia("(min-width: 1024px)").matches && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            onPick();
          }
        }}
      >
        <KindTile title={tender.title} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.01em]">{shortName(tender.title, tender.issuingAgency)}</span>
          <span className="mt-0.5 block truncate text-sm text-muted">{buyerOf(tender)}</span>
        </span>
        <Due days={daysUntil(tender.deadline)} />
      </Link>
      {extra}
    </li>
  );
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

export function Reasons({ reasons, cautions, onInk }: { reasons: string[]; cautions: string[]; onInk?: boolean }) {
  return (
    <ul className="space-y-3">
      {[...cautions.map((text) => ({ text, bad: true })), ...reasons.map((text) => ({ text, bad: false }))].map((r) => (
        <li key={r.text} className={`flex items-center gap-3 text-[15px] font-semibold ${onInk ? "text-white" : "text-ink"}`}>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white ${r.bad ? "bg-urgent" : "bg-brand"}`} aria-hidden>
            {r.bad ? <TriangleAlert size={15} strokeWidth={2.5} /> : <Check size={16} strokeWidth={3} />}
          </span>
          {r.text}
        </li>
      ))}
    </ul>
  );
}

/** A page's headline: one large number with a sentence under it. */
export function BigCount({ value, children }: { value: number; children: React.ReactNode }) {
  return (
    <h1>
      <span className="block text-[88px] font-bold leading-[0.9] tracking-[-0.055em] sm:text-[104px]">{value}</span>
      <span className="mt-2 block text-xl font-semibold tracking-tight text-muted sm:text-2xl">{children}</span>
    </h1>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div className={PAGE} role="status" aria-label={label}>
      <div className={`${PANEL} animate-pulse motion-reduce:animate-none`}>
        <div className="h-20 w-32 rounded-2xl bg-fill" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="mt-6 flex items-center gap-4">
            <div className="h-[52px] w-[52px] rounded-2xl bg-fill" />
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

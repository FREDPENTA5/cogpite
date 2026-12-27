import { Lock } from "lucide-react";
import { allAwards, awardsUpdatedAt } from "@/lib/awards";
import { openTenders, type Tender } from "@/lib/uganda";
import { countryOpenTenders } from "@/lib/east-africa";

// A real slice of the product instead of a slogan: open ICT tenders closing soon, from the same
// feeds as the public tender pages. Falls back to recent Uganda awards if too few are open.

function compact(amount: number, currency: string): string {
  const units: [number, string][] = [[1e9, "B"], [1e6, "M"], [1e3, "K"]];
  for (const [size, suffix] of units) {
    if (amount >= size) {
      const value = amount / size;
      return `${currency} ${value >= 100 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, "")}${suffix}`;
    }
  }
  return `${currency} ${Math.round(amount)}`;
}

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// Some source titles are shouted in capitals or cut off mid sentence. Skip those in the preview.
const readable = (title: string) => title !== title.toUpperCase() && !title.trim().endsWith("...");

// The feeds' keyword tagging also catches civil works ("last mile connectivity" water projects).
const notIct = /water|pipeline|sewer|civil works|road|borehole/i;

// Kenyan notices are often all capitals. Title case keeps names like hospitals readable.
const ACRONYMS = new Set(["ICT", "IT", "LAN", "WAN", "UPS", "ERP", "CCTV", "PC"]);
const SMALL = new Set(["and", "of", "for", "the", "to", "at", "in", "on", "with", "a", "an"]);

function tidy(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title.replace(/[A-Z']+/g, (word, at: number) => {
    if (ACRONYMS.has(word)) return word;
    const lower = word.toLowerCase();
    return at > 0 && SMALL.has(lower) ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}

function closingSoon(): { tender: Tender; country: string; days: number }[] {
  const feeds: [string, Tender[]][] = [
    ["Uganda", openTenders("ict")],
    ["Kenya", countryOpenTenders("kenya")],
    ["Rwanda", countryOpenTenders("rwanda")],
    ["Tanzania", countryOpenTenders("tanzania")],
  ];
  const lists = feeds.map(([country, list]) =>
    list
      .filter((t) => t.tags.includes("ict") && !notIct.test(t.title))
      .map((tender) => ({ tender, country, days: Math.floor((new Date(tender.deadline).getTime() - Date.now()) / 86_400_000) }))
      .filter((row) => row.days >= 1),
  );
  // Take turns between countries so one busy portal does not fill the panel.
  const picked: { tender: Tender; country: string; days: number }[] = [];
  for (let i = 0; picked.length < 5 && lists.some((l) => l[i]); i++) {
    for (const list of lists) if (list[i] && picked.length < 5) picked.push(list[i]);
  }
  return picked.sort((a, b) => a.days - b.days);
}

export function AuthAside() {
  const open = closingSoon();
  const showOpen = open.length >= 3;
  const recent = allAwards().filter((a) => a.amount > 0 && readable(a.title)).slice(0, 5);
  const updated = awardsUpdatedAt
    ? new Date(awardsUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <aside className="hidden items-center justify-center self-start border-l border-black/[0.06] bg-[#f5f5f2] px-12 py-16 dark:border-white/10 dark:bg-[#111613] lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[46%] lg:max-w-[680px]">
      <div className="w-full max-w-[480px]">
        <p className="text-[22px] leading-[1.35] tracking-tight text-slate-900 dark:text-slate-100">
          {showOpen
            ? "ICT tenders across East Africa are closing soon. Don't find out too late."
            : "Track open ICT tenders across East Africa, and see who won the ones already awarded in Uganda."}
        </p>

        {showOpen && (
          <div className="mt-8 overflow-hidden rounded-xl border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)] dark:border-white/10 dark:bg-[#0b0f0d]">
            <div className="border-b border-black/[0.06] px-5 py-3.5 text-sm font-medium text-slate-900 dark:border-white/10 dark:text-slate-100">
              Open now
            </div>
            <ul className="divide-y divide-black/[0.06] dark:divide-white/10">
              {open.map(({ tender, country, days }) => (
                <li key={tender.id} className="flex items-start justify-between gap-5 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-slate-900 dark:text-slate-100">{tidy(tender.title)}</p>
                    <p className="mt-1 truncate text-[12.5px] text-slate-500 dark:text-slate-400">{tender.buyer} · {country}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{days} {days === 1 ? "day" : "days"} left</p>
                    <p className="mt-1 flex items-center justify-end gap-1 text-[12px] text-slate-400">
                      <Lock size={11} aria-hidden /> Details
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!showOpen && recent.length > 0 && (
        <>
        <div className="mt-8 overflow-hidden rounded-xl border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)] dark:border-white/10 dark:bg-[#0b0f0d]">
          <div className="border-b border-black/[0.06] px-5 py-3.5 text-sm font-medium text-slate-900 dark:border-white/10 dark:text-slate-100">
            Recently awarded
          </div>
          <ul className="divide-y divide-black/[0.06] dark:divide-white/10">
            {recent.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-5 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-slate-900 dark:text-slate-100">{a.title}</p>
                  <p className="mt-1 truncate text-[12.5px] text-slate-500 dark:text-slate-400">
                    {a.buyer}
                    {a.suppliers[0] ? ` · ${a.suppliers[0]}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{compact(a.amount, a.currency)}</p>
                  <p className="mt-1 text-[12px] text-slate-400">{day(a.date)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-[12.5px] text-slate-500 dark:text-slate-400">
          Source: PPDA open contracting data (ODC-By).{updated ? ` Updated ${updated}.` : ""}
        </p>
        </>
        )}
      </div>
    </aside>
  );
}

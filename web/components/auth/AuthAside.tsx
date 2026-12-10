import { allAwards, awardsUpdatedAt } from "@/lib/awards";

// A real slice of the product instead of a slogan: the latest contracts awarded in Uganda,
// from the same PPDA open contracting data that powers /uganda-tenders/awarded.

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

export function AuthAside() {
  const recent = allAwards().filter((a) => a.amount > 0 && readable(a.title)).slice(0, 5);
  const updated = awardsUpdatedAt
    ? new Date(awardsUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <aside className="hidden items-center justify-center self-start border-l border-black/[0.06] bg-[#f5f5f2] px-12 py-16 dark:border-white/10 dark:bg-[#111613] lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[46%] lg:max-w-[680px]">
      <div className="w-full max-w-[480px]">
        <p className="text-[22px] leading-[1.35] tracking-tight text-slate-900 dark:text-slate-100">
          Track open ICT tenders across East Africa, and see who won the ones already awarded in Uganda.
        </p>

        {recent.length > 0 && (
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
                  <p className="text-[13px] font-medium tabular-nums text-slate-900 dark:text-slate-100">{compact(a.amount, a.currency)}</p>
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

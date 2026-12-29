"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

const DURATION_MS = 5500;

const VIEWS = [
  {
    id: "today",
    title: "Single source of truth",
    desc: "All East African tenders in one unified, searchable dashboard.",
    url: "cogpite.com/dashboard",
    src: "/screenshots/dashboard-today.png",
    alt: "Cogpite Today dashboard showing matched East African ICT tenders, budgets, tech stack, and selected tender brief",
  },
  {
    id: "detail",
    title: "AI extraction",
    desc: "We parse notices instantly and surface budget tier, tech stack, and complexity.",
    url: "cogpite.com/dashboard/tender",
    src: "/screenshots/dashboard-detail.png",
    alt: "Cogpite tender detail page showing extracted budget, complexity, tech stack, bid stage, and brief",
  },
  {
    id: "alerts",
    title: "Real-time alerts",
    desc: "Get notified the moment a contract matching your criteria is published.",
    url: "cogpite.com/dashboard/alerts",
    src: "/screenshots/dashboard-alerts.png",
    alt: "Cogpite Alerts screen showing custom country, category, budget, and tech-stack alert rules",
  },
] as const;

export default function ProductShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      setActive((i) => (i + 1) % VIEWS.length);
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, [active, paused]);

  const step = (delta: number) => {
    setActive((i) => (i + delta + VIEWS.length) % VIEWS.length);
  };

  const current = VIEWS[active];

  return (
    <div
      className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="lg:col-span-5">
        <h2 className="text-[28px] sm:text-[36px] font-normal text-[#0b0c10] mb-4 tracking-[-0.03em] leading-[1.12]">
          The operating system for East African GovCon.
        </h2>
        <p className="text-[15px] text-[#5d606e] mb-8 leading-[1.65]">
          Stop managing your pipeline in fragmented spreadsheets and disconnected folders. Cogpite brings your entire capture process into one clean, structured workspace.
        </p>

        <ul className="divide-y divide-[#e7e9f0] border-t border-b border-[#e7e9f0]">
          {VIEWS.map((view, idx) => {
            const on = idx === active;
            return (
              <li key={view.id} className="relative">
                <button
                  type="button"
                  aria-pressed={on}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => setActive(idx)}
                  className={`w-full py-4 flex items-start gap-3 text-left transition-opacity duration-200 ${
                    on ? "opacity-100" : "opacity-55 hover:opacity-85"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 flex-shrink-0 mt-1 transition-colors ${
                      on ? "text-[#0b0c10]" : "text-[#8b8e9b]"
                    }`}
                  />
                  <div>
                    <h3 className="text-[14.5px] font-medium text-[#0b0c10]">{view.title}</h3>
                    <p className="text-[13.5px] text-[#5d606e] mt-0.5 leading-[1.55]">{view.desc}</p>
                  </div>
                </button>
                {on && (
                  <span
                    key={`${view.id}-${active}`}
                    aria-hidden
                    style={{ animationPlayState: paused ? "paused" : "running" }}
                    className="animate-showcase-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#0b0c10]"
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-[12px] bg-white border border-[#e3e5ec] shadow-[0_18px_48px_rgba(11,12,16,0.08)] overflow-hidden">
          {/* Minimal browser chrome with live route & step controls */}
          <div className="flex items-center justify-between gap-3 border-b border-[#eceef3] bg-[#fafbfc] px-3.5 py-2">
            <div className="flex items-center gap-1.5" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e4ea]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e4ea]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e4ea]" />
            </div>

            <div className="min-w-0 truncate rounded-[6px] bg-white px-3 py-0.5 text-[11.5px] text-[#5d606e] border border-[#eceef3]">
              {current.url}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] tabular-nums text-[#8b8e9b] mr-0.5">
                {active + 1} / {VIEWS.length}
              </span>
              <button
                type="button"
                aria-label="Previous screen"
                onClick={() => step(-1)}
                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[#5d606e] hover:bg-[#eceef3] hover:text-[#0b0c10] transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Next screen"
                onClick={() => step(1)}
                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[#5d606e] hover:bg-[#eceef3] hover:text-[#0b0c10] transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden />
              </button>
            </div>
          </div>

          {/* Clickable real screenshot stage with smooth directional glide */}
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={`Viewing ${current.title}. Click to view next screen.`}
            className="relative block aspect-[16/10] w-full overflow-hidden bg-[#f5f5f7] text-left cursor-pointer"
          >
            {VIEWS.map((view, idx) => {
              const isCurrent = idx === active;
              return (
                <img
                  key={view.id}
                  src={view.src}
                  alt={view.alt}
                  width={1440}
                  height={900}
                  loading={idx === 0 ? "eager" : "lazy"}
                  className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-500 ease-out ${
                    isCurrent
                      ? "opacity-100 translate-y-0 scale-100"
                      : "opacity-0 translate-y-1.5 scale-[0.992] pointer-events-none"
                  }`}
                />
              );
            })}
          </button>
        </div>
      </div>
    </div>
  );
}

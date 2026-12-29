"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";

const DURATION_MS = 8500;

const VIEWS = [
  {
    id: "today",
    title: "Single source of truth",
    desc: "All East African tenders in one unified, searchable dashboard.",
    src: "/screenshots/dashboard-today.webp",
    alt: "Cogpite Today dashboard showing matched East African ICT tenders, budgets, tech stack, and selected tender brief",
    zoomOrigin: "62% 62%",
    zoomScale: 1.24,
  },
  {
    id: "detail",
    title: "AI extraction",
    desc: "We parse notices instantly and surface budget tier, tech stack, and complexity.",
    src: "/screenshots/dashboard-detail.webp",
    alt: "Cogpite tender detail page showing extracted budget, complexity, tech stack, bid stage, and brief",
    zoomOrigin: "58% 36%",
    zoomScale: 1.38,
  },
  {
    id: "alerts",
    title: "Real-time alerts",
    desc: "Get notified the moment a contract matching your criteria is published.",
    src: "/screenshots/dashboard-alerts.webp",
    alt: "Cogpite Alerts screen showing custom country, category, budget, and tech-stack alert rules",
    zoomOrigin: "58% 34%",
    zoomScale: 1.44,
  },
] as const;

export default function ProductShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [fullView, setFullView] = useState(false);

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
        <div className="rounded-[10px] bg-white p-1.5 border border-[#e7e9f0] shadow-[0_16px_44px_rgba(11,12,16,0.08)]">
          {/* Clickable real screenshot stage with smooth Screen-Studio-style focus zoom */}
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={`Viewing ${current.title}. Click to view next screen.`}
            className="relative block aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-[#f5f5f7] text-left cursor-pointer"
          >
            {VIEWS.map((view, idx) => {
              const isCurrent = idx === active;
              const zoomStyle: CSSProperties = {
                transformOrigin: view.zoomOrigin,
                ["--zoom-scale" as string]: String(view.zoomScale),
                animationPlayState: paused ? "paused" : "running",
              };
              return (
                <div
                  key={view.id}
                  className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                    isCurrent ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                >
                  <img
                    key={isCurrent ? `${view.id}-${fullView ? "full" : "zoom"}` : view.id}
                    src={view.src}
                    alt={view.alt}
                    width={1440}
                    height={900}
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    style={fullView ? undefined : zoomStyle}
                    className={`h-full w-full object-cover object-top transition-transform duration-500 ease-out ${
                      !fullView && isCurrent ? "animate-showcase-zoom" : "scale-100"
                    }`}
                  />
                </div>
              );
            })}
          </button>
        </div>

        {/* Quiet counter + zoom toggle + prev/next tucked cleanly below the frame */}
        <div className="mt-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <span className="text-[12px] tabular-nums text-[#8b8e9b]">
              0{active + 1} / 0{VIEWS.length}
            </span>
            <button
              type="button"
              onClick={() => setFullView((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] text-[#5d606e] hover:text-[#0b0c10] transition-colors"
            >
              {fullView ? (
                <><Minimize2 className="w-3 h-3" aria-hidden /> Focus zoom</>
              ) : (
                <><Maximize2 className="w-3 h-3" aria-hidden /> Full screen</>
              )}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous screen"
              onClick={() => step(-1)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e3e5ec] bg-white text-[#5d606e] hover:border-[#0b0c10] hover:text-[#0b0c10] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next screen"
              onClick={() => step(1)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e3e5ec] bg-white text-[#5d606e] hover:border-[#0b0c10] hover:text-[#0b0c10] transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

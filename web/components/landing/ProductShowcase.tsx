"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

const VIEWS = [
  {
    id: "today",
    title: "Single source of truth",
    desc: "All East African tenders in one unified, searchable dashboard.",
    src: "/screenshots/dashboard-today.png",
    alt: "Cogpite Today dashboard showing matched East African ICT tenders, budgets, tech stack, and selected tender brief",
  },
  {
    id: "detail",
    title: "AI extraction",
    desc: "We parse notices instantly and surface budget tier, tech stack, and complexity.",
    src: "/screenshots/dashboard-detail.png",
    alt: "Cogpite tender detail page showing extracted budget, complexity, tech stack, bid stage, and brief",
  },
  {
    id: "alerts",
    title: "Real-time alerts",
    desc: "Get notified the moment a contract matching your criteria is published.",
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
    const timer = setInterval(() => {
      setActive((i) => (i + 1) % VIEWS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused]);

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
              <li key={view.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPaused(true);
                    setActive(idx);
                  }}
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
              </li>
            );
          })}
        </ul>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-[10px] bg-white p-1.5 border border-[#e7e9f0] shadow-[0_16px_44px_rgba(11,12,16,0.08)]">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-[#f5f5f7]">
            {VIEWS.map((view, idx) => (
              <img
                key={view.id}
                src={view.src}
                alt={view.alt}
                width={1440}
                height={900}
                loading={idx === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
                  idx === active ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

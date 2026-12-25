"use client";

import React, { useEffect, useState } from "react";

const MESSAGES = [
  { title: "High confidence match", body: "Min. of Health infrastructure. 94% match with your stack." },
  { title: "2 RFPs closing this week", body: "Payment portal (Rwanda) and data centre (Kenya)." },
  { title: "New RFP published", body: "Payment portal redesign matches your Next.js and Python stack." },
  { title: "Deadline extended", body: "Municipal parking AI RFP now closes 14 days later." },
];

const SLOT = 92; // px between notification tops

function useNotifications() {
  const [items, setItems] = useState([0]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setItems([2, 1, 0]);
      return;
    }
    let next = 1;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const id = next++;
      setItems((list) => [id, ...list].slice(0, 4));
      timer = setTimeout(tick, id < 3 ? 1100 : 2800);
    };
    timer = setTimeout(tick, 1200);
    return () => clearTimeout(timer);
  }, []);
  return items;
}

function StatusIcons() {
  return (
    <div className="flex items-center gap-[5px]" aria-hidden="true">
      <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
        <rect x="0" y="7" width="3" height="4" rx="1" />
        <rect x="4.6" y="5" width="3" height="6" rx="1" />
        <rect x="9.2" y="2.5" width="3" height="8.5" rx="1" />
        <rect x="13.8" y="0" width="3" height="11" rx="1" />
      </svg>
      <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
        <path d="M7.5 2.2c2 0 3.9.8 5.3 2.1l1.4-1.4C12.4 1.1 10 0 7.5 0S2.6 1.1.8 2.9l1.4 1.4C3.6 3 5.5 2.2 7.5 2.2Z" />
        <path d="M7.5 5.8c1 0 2 .4 2.8 1.1l1.4-1.4C10.6 4.4 9.1 3.7 7.5 3.7s-3.1.7-4.2 1.8l1.4 1.4c.8-.7 1.8-1.1 2.8-1.1Z" />
        <path d="M7.5 11 9.8 8.6a3.3 3.3 0 0 0-4.6 0L7.5 11Z" />
      </svg>
      <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
        <rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="currentColor" strokeOpacity=".4" />
        <rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor" />
        <path d="M25 4.5c.8.3 1.3 1.1 1.3 2s-.5 1.7-1.3 2v-4Z" fill="currentColor" fillOpacity=".45" />
      </svg>
    </div>
  );
}

function Phone() {
  const items = useNotifications();
  return (
    <div className="relative h-[620px] w-[300px]">
      {/* Side buttons, seated against the frame */}
      <span className="absolute -left-[3px] top-[112px] h-[28px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -left-[3px] top-[164px] h-[54px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -left-[3px] top-[230px] h-[54px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -right-[3px] top-[186px] h-[84px] w-[4px] rounded-r-[2px] bg-[#55565b]" />

      {/* Titanium rim, black bezel, screen */}
      <div className="relative h-full rounded-[54px] bg-[linear-gradient(145deg,#8d8f94,#3a3b3f_22%,#2a2b2e_70%,#7c7e83)] p-[3px] shadow-[0_40px_80px_-20px_rgba(11,12,16,0.4),0_18px_36px_-18px_rgba(11,12,16,0.35)]">
        <div className="h-full rounded-[51px] bg-black p-[9px]">
          <div className="relative h-full overflow-hidden rounded-[43px] bg-[linear-gradient(180deg,#f4f5f7_0%,#e6e8ec_100%)] text-[#0b0c10]">
            <div className="absolute left-1/2 top-[10px] z-20 h-[27px] w-[88px] -translate-x-1/2 rounded-full bg-black" />

            <div className="flex h-[48px] items-center justify-between pl-[30px] pr-[20px]">
              <span className="text-[13px] font-semibold tabular-nums">9:41</span>
              <StatusIcons />
            </div>

            <div className="mt-[18px] text-center">
              <p className="text-[13px] font-medium text-[#5d606e]">Monday, 9 June</p>
              <p className="text-[68px] font-semibold leading-[1.05] tracking-[-0.03em] tabular-nums">9:41</p>
            </div>

            <ul className="absolute inset-x-[10px] top-[196px]" aria-label="Example Cogpite alerts">
              {items.map((id, i) => {
                const m = MESSAGES[id % MESSAGES.length];
                return (
                  <li
                    key={id}
                    className="absolute inset-x-0 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `translateY(${i * SLOT}px) scale(${i > 2 ? 0.94 : 1})`, opacity: i > 2 ? 0 : 1 }}
                  >
                    <div className="notif-in flex h-[84px] gap-2.5 rounded-[22px] border border-black/[0.04] bg-white p-3 shadow-[0_6px_18px_rgba(11,12,16,0.08)]">
                      <img src="/apple-touch-icon.png" width={34} height={34} alt="" className="h-[34px] w-[34px] shrink-0 rounded-[9px] ring-1 ring-black/10" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-[12.5px] font-semibold">{m.title}</p>
                          <span className="shrink-0 text-[10.5px] text-[#8a8d99]">{i === 0 ? "now" : `${i * 3}m ago`}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-[1.35] text-[#5d606e]">{m.body}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="absolute bottom-[9px] left-1/2 h-[5px] w-[108px] -translate-x-1/2 rounded-full bg-[#0b0c10]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PhoneHero() {
  return (
    <div className="relative mx-auto mt-6 h-[580px] max-w-[1100px] select-none overflow-hidden sm:mt-8 sm:h-[660px] md:h-[850px]">
      <div className="absolute left-1/2 top-[280px] h-[400px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-[100%] bg-[#dcf2e1] opacity-75 blur-[70px]" />
      <div className="absolute left-1/2 top-[280px] h-[300px] w-[550px] -translate-x-1/2 -translate-y-1/2 rounded-[100%] bg-[#c5e6ce] opacity-70 blur-[50px]" />

      {/* Source layer keeps the original 620px geometry so every position stays as designed */}
      <div className="hero-sources absolute inset-x-0 top-0 h-[620px]">
          {/* Sweeping Circular Arc */}
          <svg className="hidden md:block absolute top-0 left-0 w-full h-[600px] z-10" viewBox="0 0 1100 600" fill="none">
            <path id="arcPath" d="M 100,500 A 450 350 0 0 1 1000,500" fill="none" stroke="#e2e8f0" strokeWidth="1.2" />
            {/* Arc top → Phone top (center dashed) */}
            <path d="M 550,150 L 550,230" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 4" />
            {/* Arc → PPRA Kenya pill (upper-left on arc) */}
            <path d="M 350,195 L 352,145" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 4" />
            {/* Arc → RPPA Rwanda pill (upper-right on arc) */}
            <path d="M 700,195 L 693,145" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 4" />
            {/* Arc → Min. of Health card (left side) */}
            <path d="M 170,385 L 100,195" fill="none" stroke="#e2e8f0" strokeWidth="1" />
            {/* Arc → Nairobi City card (right side) */}
            <path d="M 880,340 L 830,300" fill="none" stroke="#e2e8f0" strokeWidth="1" />
          </svg>

          {/* ─── Floating Pills (Scrape Sources) — sit ON the arc ─── */}
          <div className="hidden md:block absolute top-[50%] left-[5%] z-20">
            <div className="orbit flex px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2" style={{ animationDelay: "-2.3s" }}>
              <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=ppda.go.ug&sz=32" alt="" className="w-4 h-4 rounded-sm" />
              PPDA Uganda
            </div>
          </div>
          <div className="hidden md:block absolute top-[22%] left-[32%] z-20">
            <div className="orbit flex px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2" style={{ animationDelay: "-4.6s" }}>
              <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=ppra.go.ke&sz=32" alt="" className="w-4 h-4 rounded-sm" />
              PPRA Kenya
            </div>
          </div>
          <div className="hidden md:block absolute top-[22%] left-[63%] z-20">
            <div className="orbit flex px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2" style={{ animationDelay: "-6.9s" }}>
              <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=rppa.gov.rw&sz=32" alt="" className="w-4 h-4 rounded-sm" />
              RPPA Rwanda
            </div>
          </div>
          <div className="hidden md:block absolute top-[80%] left-[75%] z-20">
            <div className="orbit flex px-4 py-1.5 bg-white/90 backdrop-blur rounded-[10px] shadow-[0_2px_15px_rgb(0,0,0,0.06)] border border-[#f1f1f1] text-[13px] font-normal text-[#555] items-center gap-2" style={{ animationDelay: "-9.2s" }}>
              <img width={16} height={16} src="https://www.google.com/s2/favicons?domain=devex.com&sz=32" alt="" className="w-4 h-4 rounded-sm" />
              DevEx Tenders
            </div>
          </div>

          {/* ─── Floating Card 1 (Upper-Left, outside phone) ─── */}
          <div className="hidden md:block absolute top-[30%] left-[3%] z-20">
            <div className="orbit w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]" style={{ animationDelay: "-11.5s" }}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=health.go.ug&sz=32" alt="" className="w-5 h-5 rounded" />
                  <span className="font-semibold text-[12px] text-[#222]">Min. of Health</span>
                </div>
                <span className="text-[9px] text-[#666]">now</span>
              </div>
              <p className="text-[10px] text-[#666] leading-[1.5]">
                Core Infrastructure Upgrade RFP published. Enterprise tier budget.
              </p>
            </div>
          </div>

          {/* ─── Floating Card 2 (Lower-Left, below the arc) ─── */}
          <div className="hidden md:block absolute top-[62%] left-[2%] z-20">
            <div className="orbit w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]" style={{ animationDelay: "-13.8s" }}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=gov.rw&sz=32" alt="" className="w-5 h-5 rounded" />
                  <span className="font-semibold text-[12px] text-[#222]">Rwanda Gov</span>
                </div>
                <span className="text-[9px] text-[#666]">6m ago</span>
              </div>
              <p className="text-[10px] text-[#666] leading-[1.5]">
                Payment Portal Redesign matched your Next.js/Python tech stack.
              </p>
            </div>
          </div>

          {/* ─── Floating Card 3 (Right, mid-height) ─── */}
          <div className="hidden md:block absolute top-[48%] left-[73%] z-20">
            <div className="orbit w-[220px] bg-white/90 backdrop-blur p-3 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#f1f1f1]" style={{ animationDelay: "-16.1s" }}>
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <img width={20} height={20} src="https://www.google.com/s2/favicons?domain=nairobi.go.ke&sz=32" alt="" className="w-5 h-5 rounded" />
                  <span className="font-semibold text-[12px] text-[#222]">Nairobi City</span>
                </div>
                <span className="text-[9px] text-[#666]">10m ago</span>
              </div>
              <p className="text-[10px] text-[#666] leading-[1.5]">
                Municipal Parking AI RFP deadline extended by 14 days.
              </p>
            </div>
          </div>
      </div>

      <div className="absolute left-1/2 top-4 z-30 origin-top -translate-x-1/2 scale-[0.9] sm:scale-100 md:top-[198px]">
        <div className="phone-rise">
          <Phone />
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";

const MESSAGES = [
  { title: "High confidence match", body: "Min. of Health infrastructure. 94% match with your stack." },
  { title: "2 RFPs closing this week", body: "Payment portal (Rwanda) and data centre (Kenya)." },
  { title: "New RFP published", body: "Payment portal redesign matches your Next.js and Python stack." },
  { title: "Deadline extended", body: "Municipal parking AI RFP now closes 14 days later." },
];

const SOURCES = [
  { name: "PPDA Uganda", domain: "ppda.go.ug", pos: "left-[9%] top-[22%]" },
  { name: "PPRA Kenya", domain: "ppra.go.ke", pos: "right-[10%] top-[18%]" },
  { name: "RPPA Rwanda", domain: "rppa.gov.rw", pos: "left-[13%] top-[62%]" },
  { name: "DevEx Tenders", domain: "devex.com", pos: "right-[12%] top-[57%]" },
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
      <svg width="17" height="11" viewBox="0 0 17 11" fill="white">
        <rect x="0" y="7" width="3" height="4" rx="1" />
        <rect x="4.6" y="5" width="3" height="6" rx="1" />
        <rect x="9.2" y="2.5" width="3" height="8.5" rx="1" />
        <rect x="13.8" y="0" width="3" height="11" rx="1" />
      </svg>
      <svg width="15" height="11" viewBox="0 0 15 11" fill="white">
        <path d="M7.5 2.2c2 0 3.9.8 5.3 2.1l1.4-1.4C12.4 1.1 10 0 7.5 0S2.6 1.1.8 2.9l1.4 1.4C3.6 3 5.5 2.2 7.5 2.2Z" />
        <path d="M7.5 5.8c1 0 2 .4 2.8 1.1l1.4-1.4C10.6 4.4 9.1 3.7 7.5 3.7s-3.1.7-4.2 1.8l1.4 1.4c.8-.7 1.8-1.1 2.8-1.1Z" />
        <path d="M7.5 11 9.8 8.6a3.3 3.3 0 0 0-4.6 0L7.5 11Z" />
      </svg>
      <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
        <rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="white" strokeOpacity=".4" />
        <rect x="2" y="2" width="18" height="9" rx="2" fill="white" />
        <path d="M25 4.5c.8.3 1.3 1.1 1.3 2s-.5 1.7-1.3 2v-4Z" fill="white" fillOpacity=".45" />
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
          <div className="relative h-full overflow-hidden rounded-[43px] bg-[radial-gradient(120%_70%_at_80%_100%,#2f6b47_0%,#14291f_45%,#07090a_100%)] text-white">
            <div className="absolute left-1/2 top-[10px] z-20 h-[27px] w-[88px] -translate-x-1/2 rounded-full bg-black" />

            <div className="flex h-[48px] items-center justify-between pl-[30px] pr-[20px]">
              <span className="text-[13px] font-semibold tabular-nums">9:41</span>
              <StatusIcons />
            </div>

            <div className="mt-[18px] text-center">
              <p className="text-[13px] font-medium text-white/80">Monday, 9 June</p>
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
                    <div className="notif-in flex h-[84px] gap-2.5 rounded-[22px] border border-white/10 bg-white/[0.14] p-3 backdrop-blur-xl">
                      <img src="/apple-touch-icon.png" width={34} height={34} alt="" className="h-[34px] w-[34px] shrink-0 rounded-[9px]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-[12.5px] font-semibold">{m.title}</p>
                          <span className="shrink-0 text-[10.5px] text-white/60">{i === 0 ? "now" : `${i * 3}m ago`}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-[1.35] text-white/80">{m.body}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="absolute bottom-[9px] left-1/2 h-[5px] w-[108px] -translate-x-1/2 rounded-full bg-white/80" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PhoneHero() {
  return (
    <div className="relative mx-auto mt-10 h-[560px] max-w-[1100px] select-none sm:mt-14 sm:h-[680px]">
      <div className="absolute left-1/2 top-1/2 h-[380px] w-[620px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#cdebd6] opacity-70 blur-[80px]" />

      {SOURCES.map((s, i) => (
        <div key={s.name} className={`source-chip absolute hidden lg:block ${s.pos}`} style={{ animationDelay: `${300 + i * 140}ms` }}>
          <div className="source-float flex items-center gap-2 rounded-[10px] border border-[#eceef2] bg-white px-4 py-2 text-[13px] text-[#444] shadow-[0_8px_24px_rgba(11,12,16,0.07)]" style={{ animationDelay: `${i * -1.7}s` }}>
            <img width={16} height={16} src={`https://www.google.com/s2/favicons?domain=${s.domain}&sz=32`} alt="" className="h-4 w-4 rounded-sm" />
            {s.name}
          </div>
        </div>
      ))}

      <div className="absolute left-1/2 top-0 origin-top -translate-x-1/2 scale-[0.86] sm:scale-100">
        <div className="phone-rise">
          <Phone />
        </div>
      </div>
    </div>
  );
}

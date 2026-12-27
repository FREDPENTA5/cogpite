"use client";

import React, { useEffect, useState } from "react";
import SourceOrbit from "./SourceOrbit";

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

/** The visitor's own date. Empty in the server HTML so a cached page never shows an old day. */
function useToday() {
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }));
  }, []);
  return today;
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
  const today = useToday();
  return (
    <div className="relative h-[620px] w-[300px]">
      {/* Side buttons, seated against the frame */}
      <span className="absolute -left-[3px] top-[112px] h-[28px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -left-[3px] top-[164px] h-[54px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -left-[3px] top-[230px] h-[54px] w-[4px] rounded-l-[2px] bg-[#55565b]" />
      <span className="absolute -right-[3px] top-[186px] h-[84px] w-[4px] rounded-r-[2px] bg-[#55565b]" />

      {/* Titanium rim, black bezel, screen */}
      <div className="relative h-full rounded-[52px] bg-[linear-gradient(145deg,#8d8f94,#3a3b3f_22%,#2a2b2e_70%,#7c7e83)] p-[2.5px] shadow-[0_40px_80px_-20px_rgba(11,12,16,0.4),0_18px_36px_-18px_rgba(11,12,16,0.35)]">
        <div className="h-full rounded-[49.5px] bg-black p-[4.5px]">
          <div className="relative h-full overflow-hidden rounded-[45px] bg-[linear-gradient(180deg,#f4f5f7_0%,#e6e8ec_100%)] text-[#0b0c10]">
            <div className="absolute left-1/2 top-[10px] z-20 h-[27px] w-[88px] -translate-x-1/2 rounded-full bg-black" />

            <div className="flex h-[48px] items-center justify-between pl-[30px] pr-[20px]">
              <span className="text-[13px] font-semibold tabular-nums">9:41</span>
              <StatusIcons />
            </div>

            <div className="mt-[18px] text-center">
              <p className="h-[20px] text-[13px] font-medium text-[#5d606e]">{today}</p>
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
    <div className="relative mt-6 sm:mt-8 lg:-mt-10">
      {/* Full width, so the glow is never clipped and melts into the white section below */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_640px_340px_at_50%_340px,rgba(75,85,246,0.14),rgba(75,85,246,0.06)_50%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[220px] bg-gradient-to-b from-transparent to-white" />

      <div className="relative mx-auto h-[580px] max-w-[1100px] select-none overflow-hidden sm:h-[660px] md:h-[850px] lg:h-[890px]">
      <SourceOrbit />

      <div className="absolute left-1/2 top-4 z-30 origin-top -translate-x-1/2 scale-[0.9] sm:scale-100 md:top-[100px] lg:top-[240px]">
        <div className="phone-rise">
          <Phone />
        </div>
      </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";

const icon = (domain: string) => `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

function Pill({ domain, name }: { domain: string; name: string }) {
  return (
    <div className="flex items-center gap-2 whitespace-nowrap rounded-[10px] border border-[#f1f1f1] bg-white/90 px-4 py-1.5 text-[13px] font-normal text-[#555] shadow-[0_2px_15px_rgb(0,0,0,0.06)] backdrop-blur">
      <img width={16} height={16} src={icon(domain)} alt="" className="h-4 w-4 rounded-sm" />
      {name}
    </div>
  );
}

function Card({ domain, name, time, text }: { domain: string; name: string; time: string; text: string }) {
  return (
    <div className="w-[220px] rounded-xl border border-[#f1f1f1] bg-white/90 p-3 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur">
      <div className="mb-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img width={20} height={20} src={icon(domain)} alt="" className="h-5 w-5 rounded" />
          <span className="text-[12px] font-semibold text-[#222]">{name}</span>
        </div>
        <span className="text-[9px] text-[#666]">{time}</span>
      </div>
      <p className="text-[10px] leading-[1.5] text-[#666]">{text}</p>
    </div>
  );
}

// Cards and pills alternate so neighbours on the arc never collide
const ITEMS = [
  <Card key="health" domain="health.go.ug" name="Min. of Health" time="now" text="Core Infrastructure Upgrade RFP published. Enterprise tier budget." />,
  <Pill key="kenya" domain="ppra.go.ke" name="PPRA Kenya" />,
  <Card key="rwanda" domain="gov.rw" name="Rwanda Gov" time="6m ago" text="Payment Portal Redesign matched your Next.js/Python tech stack." />,
  <Pill key="ppda" domain="ppda.go.ug" name="PPDA Uganda" />,
  <Card key="nairobi" domain="nairobi.go.ke" name="Nairobi City" time="10m ago" text="Municipal Parking AI RFP deadline extended by 14 days." />,
  <Pill key="rppa" domain="rppa.gov.rw" name="RPPA Rwanda" />,
  <Pill key="devex" domain="devex.com" name="DevEx Tenders" />,
];

const START = -8; // degrees below the left end of the arc
const SWEEP = 196;
const LAP_SECONDS = 42;
const CENTRE_Y = 560;
const RADIUS_Y = 450;

export default function SourceOrbit() {
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [width, setWidth] = useState(1100);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rx = Math.min(470, width / 2 - 114);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const turn = still ? 0.04 : (now - start) / 1000 / LAP_SECONDS;
      refs.current.forEach((node, i) => {
        if (!node) return;
        const t = (i / ITEMS.length + turn) % 1;
        const angle = ((START + t * SWEEP) * Math.PI) / 180;
        const x = width / 2 - rx * Math.cos(angle);
        const y = CENTRE_Y - RADIUS_Y * Math.sin(angle);
        const fade = Math.max(0, Math.min(1, t / 0.09, (1 - t) / 0.09));
        node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        node.style.opacity = String(fade);
      });
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [width, rx]);

  return (
    <div ref={box} className="hero-sources absolute inset-0 hidden lg:block">
      <svg className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        <path d={`M ${width / 2 - rx} ${CENTRE_Y} A ${rx} ${RADIUS_Y} 0 0 1 ${width / 2 + rx} ${CENTRE_Y}`} stroke="#e2e8f0" strokeWidth="1.2" />
        <path d={`M ${width / 2} ${CENTRE_Y - RADIUS_Y} V 240`} stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 4" />
      </svg>
      {ITEMS.map((item, i) => (
        <div key={item.key} ref={(n) => { refs.current[i] = n; }} className="absolute left-0 top-0 opacity-0 will-change-transform">
          {item}
        </div>
      ))}
    </div>
  );
}

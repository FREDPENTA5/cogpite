import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Reveal from "./Reveal";

const PORTALS = [
  { name: "PPDA Uganda", domain: "ppda.go.ug", note: "Uganda tenders", href: "/uganda-tenders", tint: "#d9a406" },
  { name: "PPRA Kenya", domain: "ppra.go.ke", note: "Kenya tenders", href: "/kenya-tenders", tint: "#b3261e" },
  { name: "RPPA Rwanda", domain: "rppa.gov.rw", note: "Rwanda tenders", href: "/rwanda-tenders", tint: "#1976c9" },
  { name: "DevEx", domain: "devex.com", note: "Donor funded work", href: null, tint: "#f29423" },
];

export default function SourceStrip() {
  return (
    <section className="border-t border-[#e7e9f0] bg-white py-14 md:py-20" aria-labelledby="sources-heading">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-6 lg:px-10">
        <Reveal className="mb-8 md:mb-10">
          <h2 id="sources-heading" className="mb-3 text-[26px] font-normal leading-[1.15] tracking-[-0.03em] text-[#0b0c10] sm:text-[34px]">
            Straight from the portals you already trust.
          </h2>
          <p className="max-w-xl text-[15px] leading-[1.65] text-[#5d606e]">
            Cogpite gathers RFPs from East Africa&apos;s top procurement portals into one feed.
          </p>
        </Reveal>

        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PORTALS.map((p, i) => {
            const card = (
              <>
                <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-[12px]" style={{ backgroundColor: `${p.tint}1a` }}>
                  <img width={28} height={28} src={`https://www.google.com/s2/favicons?domain=${p.domain}&sz=64`} alt="" className="h-7 w-7 object-contain" />
                </span>
                <span className="block text-[15.5px] font-medium text-[#0b0c10]">{p.name}</span>
                <span className="mt-1 flex items-center gap-1 text-[13px] text-[#5d606e]">
                  {p.note}
                  {p.href && <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
                </span>
              </>
            );
            const box = "block h-full rounded-[10px] border border-[#e7e9f0] bg-white p-5 sm:p-6";
            return (
              <li key={p.name}>
                <Reveal delay={i * 90} className="h-full">
                  {p.href ? (
                    <Link href={p.href} className={`group ${box} transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(11,12,16,0.08)]`}>{card}</Link>
                  ) : (
                    <div className={box}>{card}</div>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Reveal from "./Reveal";

const PORTALS = [
  { name: "PPDA Uganda", domain: "ppda.go.ug", note: "Uganda tenders", href: "/uganda-tenders" },
  { name: "PPRA Kenya", domain: "ppra.go.ke", note: "Kenya tenders", href: "/kenya-tenders" },
  { name: "RPPA Rwanda", domain: "rppa.gov.rw", note: "Rwanda tenders", href: "/rwanda-tenders" },
  { name: "DevEx", domain: "devex.com", note: "Donor-funded work", href: null },
];

export default function SourceStrip() {
  return (
    <section className="bg-white py-12 md:py-16" aria-labelledby="sources-heading">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-6 lg:px-10">
        <Reveal className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="sources-heading" className="text-[24px] font-normal leading-[1.15] tracking-[-0.03em] text-[#0b0c10] sm:text-[30px]">
              Where your tenders come from
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-[1.6] text-[#5d606e]">
              Cogpite gathers tenders from East Africa&apos;s top procurement portals into one feed.
            </p>
          </div>
        </Reveal>

        <ul className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-b border-[#e7e9f0] py-6 lg:grid-cols-4">
          {PORTALS.map((p, i) => {
            const inner = (
              <>
                <img
                  width={28}
                  height={28}
                  src={`https://www.google.com/s2/favicons?domain=${p.domain}&sz=64`}
                  alt=""
                  className="h-7 w-7 shrink-0 rounded-[6px] object-contain"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-medium text-[#0b0c10] group-hover:text-black">
                    {p.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[13px] text-[#5d606e]">
                    {p.note}
                    {p.href && (
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    )}
                  </span>
                </span>
              </>
            );
            const row = "flex items-center gap-3.5 rounded-[8px] px-2 py-2 -mx-2 transition-colors";
            return (
              <li key={p.name}>
                <Reveal delay={i * 70}>
                  {p.href ? (
                    <Link href={p.href} className={`group ${row} hover:bg-[#f7f8fb]`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className={row}>{inner}</div>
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

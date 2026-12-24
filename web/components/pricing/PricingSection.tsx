'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

type Currency = 'USD' | 'UGX'

export default function PricingSection() {
  const [currency, setCurrency] = useState<Currency>('USD')

  return (
    <div className="w-full">
      {/* Subtle inline currency toggle — zero bloated pill chrome */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="inline-flex items-center gap-1 border border-[#e7e9f0] bg-white p-1 rounded-[6px]" role="tablist" aria-label="Billing currency">
          <button
            type="button"
            role="tab"
            aria-selected={currency === 'USD'}
            onClick={() => setCurrency('USD')}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-[4px] transition-colors ${
              currency === 'USD'
                ? 'bg-[#0b0c10] text-white'
                : 'text-[#5d606e] hover:text-[#0b0c10]'
            }`}
          >
            USD · Card
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={currency === 'UGX'}
            onClick={() => setCurrency('UGX')}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-[4px] transition-colors ${
              currency === 'UGX'
                ? 'bg-[#0b0c10] text-white'
                : 'text-[#5d606e] hover:text-[#0b0c10]'
            }`}
          >
            UGX · Mobile Money
          </button>
        </div>
        <p className="text-[13px] text-[#5d606e]">
          {currency === 'USD'
            ? 'Visa & Mastercard monthly billing via Bachs'
            : 'MTN MoMo & Airtel Money (30-day access) via MarzPay'}
        </p>
      </div>

      {/* Bachs-inspired Split Architectural Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#e7e9f0] rounded-[8px] overflow-hidden bg-white">
        {/* Left 2/3: Two transparent plans side-by-side */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#e7e9f0]">
          {/* Local Scout */}
          <div className="p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <p className="text-[13px] font-medium text-[#5d606e] mb-5">Local Scout</p>
              <div className="flex items-baseline gap-1.5 mb-3">
                <span className="text-[36px] sm:text-[44px] font-normal text-[#0b0c10] tracking-[-0.04em] leading-none tabular-nums">
                  {currency === 'USD' ? '$99' : 'UGX 365k'}
                </span>
                <span className="text-[14px] text-[#5d606e]">
                  {currency === 'USD' ? '/mo' : '/30 days'}
                </span>
              </div>
              <p className="text-[13.5px] text-[#5d606e] leading-relaxed mb-7">
                1 country of coverage, 3 alert rules, 2 team seats, and up to 50 saved tenders.
              </p>
            </div>
            <div className="flex items-center gap-4 pt-2">
              <Link
                href="/signup?plan=local"
                className="inline-flex items-center gap-1.5 bg-[#4b55f6] hover:bg-[#3b45e6] text-white text-[13.5px] font-medium px-4 py-2.5 rounded-[6px] transition-colors"
              >
                Get started
                <ChevronRight className="w-4 h-4" />
              </Link>
              <Link href="/pricing#compare" className="text-[13.5px] font-medium text-[#4b55f6] hover:underline">
                See details
              </Link>
            </div>
          </div>

          {/* Enterprise Hunter */}
          <div className="p-7 sm:p-9 flex flex-col justify-between bg-[#fafbfe]">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <p className="text-[13px] font-medium text-[#0b0c10]">Enterprise Hunter</p>
                <span className="text-[11px] font-medium text-[#4b55f6] uppercase tracking-[0.08em]">Recommended</span>
              </div>
              <div className="flex items-baseline gap-1.5 mb-3">
                <span className="text-[36px] sm:text-[44px] font-normal text-[#0b0c10] tracking-[-0.04em] leading-none tabular-nums">
                  {currency === 'USD' ? '$499' : 'UGX 1.85M'}
                </span>
                <span className="text-[14px] text-[#5d606e]">
                  {currency === 'USD' ? '/mo' : '/30 days'}
                </span>
              </div>
              <p className="text-[13.5px] text-[#5d606e] leading-relaxed mb-7">
                Uganda, Kenya, Rwanda &amp; Tanzania, AI tech-stack &amp; budget extraction, real-time alerts, unlimited seats, and API access.
              </p>
            </div>
            <div className="flex items-center gap-4 pt-2">
              <Link
                href="/signup?plan=enterprise"
                className="inline-flex items-center gap-1.5 bg-[#0b0c10] hover:bg-black text-white text-[13.5px] font-medium px-4 py-2.5 rounded-[6px] transition-colors"
              >
                Upgrade to Hunter
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right 1/3: Signature Bachs Cobalt Custom Panel */}
        <div
          className="lg:col-span-4 p-7 sm:p-9 flex flex-col justify-between text-white"
          style={{
            backgroundColor: '#4b55f6',
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        >
          <div>
            <p className="text-[13px] font-medium text-white/80 mb-5">Custom</p>
            <p className="text-[20px] sm:text-[22px] font-normal leading-[1.35] tracking-[-0.02em] text-white mb-8">
              Dedicated portal scrapers, custom ERP/CRM webhooks, and multi-entity seats for large bid teams.
            </p>
          </div>
          <div>
            <Link
              href="/demo"
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-[#0b0c10] text-[13.5px] font-medium px-4 py-2.5 rounded-[6px] transition-colors"
            >
              Talk to us
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

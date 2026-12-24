'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, ArrowRight, ShieldCheck, CreditCard, Smartphone } from 'lucide-react'

type Currency = 'USD' | 'UGX'

const TIERS = [
  {
    id: 'LOCAL_SCOUT',
    name: 'Local Scout',
    badge: null as string | null,
    blurb: 'For ICT firms bidding consistently in one East African market.',
    usd: '$99',
    usdUnit: '/month',
    ugx: 'UGX 365,000',
    ugxUnit: '/30 days',
    cta: 'Start with Local Scout',
    href: '/signup?plan=local',
    highlighted: false,
    features: [
      'Live tender feed for 1 country (e.g. Uganda)',
      'Standard search & budget/deadline filters',
      '3 custom alert rules',
      '2 team seats & 50 saved tenders',
      'Deadline countdown & tracking',
    ],
  },
  {
    id: 'ENTERPRISE_HUNTER',
    name: 'Enterprise Hunter',
    badge: 'Most popular',
    blurb: 'For growing firms and integrators winning contracts across East Africa.',
    usd: '$499',
    usdUnit: '/month',
    ugx: 'UGX 1,850,000',
    ugxUnit: '/30 days',
    cta: 'Get Enterprise Hunter',
    href: '/signup?plan=enterprise',
    highlighted: true,
    features: [
      'Everything in Local Scout',
      'All 4 markets: Uganda, Kenya, Rwanda & Tanzania',
      'AI extraction of tech stack, budget tier & complexity',
      'Real-time email & webhook alerts',
      'Unlimited alert rules, team seats & saved tenders',
      'REST API access & priority bid-team support',
    ],
  },
] as const

export default function PricingSection({ compact = false }: { compact?: boolean }) {
  const [currency, setCurrency] = useState<Currency>('USD')

  return (
    <div className="w-full">
      {/* Currency / Payment Rail Toggle */}
      <div className={`flex flex-col items-center ${compact ? 'mb-10' : 'mb-12'}`}>
        <div
          role="tablist"
          aria-label="Billing currency"
          className="inline-flex items-center p-1 rounded-full bg-[#f1f3f6] border border-[#e6e8ec]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={currency === 'USD'}
            onClick={() => setCurrency('USD')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium transition-all ${
              currency === 'USD'
                ? 'bg-white text-[#111827] shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-[#6b7280] hover:text-[#111827]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            USD · Card
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={currency === 'UGX'}
            onClick={() => setCurrency('UGX')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium transition-all ${
              currency === 'UGX'
                ? 'bg-white text-[#111827] shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-[#6b7280] hover:text-[#111827]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            UGX · Mobile Money
          </button>
        </div>
        <p className="mt-3 text-[12.5px] text-[#6b7280] text-center">
          {currency === 'USD'
            ? 'Billed monthly in USD via Visa or Mastercard (powered by Bachs).'
            : 'Pay in Uganda Shillings with MTN MoMo or Airtel Money (powered by MarzPay).'}
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
        {TIERS.map((tier) => {
          const dark = tier.highlighted
          const price = currency === 'USD' ? tier.usd : tier.ugx
          const unit = currency === 'USD' ? tier.usdUnit : tier.ugxUnit

          return (
            <section
              key={tier.id}
              className={`relative rounded-2xl p-7 sm:p-8 flex flex-col transition-all ${
                dark
                  ? 'bg-[#111827] text-white border border-[#1f2937] shadow-[0_20px_50px_rgba(15,23,42,0.16)]'
                  : 'bg-white text-[#111827] border border-[#e6e8ec] shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <h3 className="text-[20px] font-semibold tracking-[-0.02em]">{tier.name}</h3>
                {tier.badge && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-[#2563eb] text-white">
                    {tier.badge}
                  </span>
                )}
              </div>

              <p className={`text-[14px] leading-relaxed mb-7 ${dark ? 'text-slate-300' : 'text-[#6b7280]'}`}>
                {tier.blurb}
              </p>

              <div className="mb-7 pb-7 border-b border-current/10">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[36px] sm:text-[42px] font-semibold tracking-[-0.03em] tabular-nums leading-none">
                    {price}
                  </span>
                  <span className={`text-[14px] ${dark ? 'text-slate-400' : 'text-[#6b7280]'}`}>
                    {unit}
                  </span>
                </div>
              </div>

              <ul className="space-y-3.5 mb-8 flex-1 text-[14px]">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                        dark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#f1f3f6] text-[#111827]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span className={dark ? 'text-slate-200' : 'text-[#374151]'}>{feat}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={tier.href}
                className={`inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-[10px] text-[14px] font-medium transition-colors ${
                  dark
                    ? 'bg-white text-[#111827] hover:bg-slate-100'
                    : 'bg-[#111827] text-white hover:bg-black'
                }`}
              >
                {tier.cta}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </section>
          )
        })}
      </div>

      {/* Trust Strip */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-[#6b7280]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Instant workspace activation
        </span>
        <span>Visa &amp; Mastercard via Bachs</span>
        <span>MTN MoMo &amp; Airtel Money via MarzPay</span>
        <span>Cancel or switch anytime</span>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, AlertTriangle, ArrowRight, RotateCcw } from 'lucide-react'

type CountryKey = 'Uganda' | 'Kenya' | 'Rwanda' | 'Tanzania'

type CheckItem = {
  id: string
  label: string
  detail: string
  critical: boolean
  weight: number
  guideHref?: string
  guideLabel?: string
}

const CHECKS: Record<CountryKey, { portal: string; items: CheckItem[] }> = {
  Uganda: {
    portal: 'eGP 2.0 (egpuganda.go.ug)',
    items: [
      {
        id: 'ug-egp',
        label: 'Active eGP 2.0 supplier registration approved',
        detail: 'Unregistered firms cannot submit electronic bids on egpuganda.go.ug.',
        critical: true,
        weight: 20,
        guideHref: '/blog/egp-2-0-supplier-registration-uganda',
        guideLabel: 'eGP 2.0 registration guide',
      },
      {
        id: 'ug-ursb-ura',
        label: 'URSB & URA TIN records match identically',
        detail: 'Company name or director mismatches block eGP validation and preliminary evaluation.',
        critical: true,
        weight: 15,
      },
      {
        id: 'ug-licence',
        label: 'Valid Trading Licence & current Tax Clearance Certificate',
        detail: 'Mandatory pass/fail documents in PPDA preliminary checks.',
        critical: true,
        weight: 15,
        guideHref: '/blog/why-government-tenders-are-rejected-uganda',
        guideLabel: 'Why bids get rejected',
      },
      {
        id: 'ug-nita',
        label: 'NITA-U / technical certifications verified (if required)',
        detail: 'Many Ugandan ICT systems tenders require NITA-U compliance or vendor partner letters.',
        critical: false,
        weight: 15,
        guideHref: '/blog/nita-u-n7-approval',
        guideLabel: 'NITA-U N7 guide',
      },
      {
        id: 'ug-security',
        label: 'Bid Security or Bid Securing Declaration arranged',
        detail: 'Must match the exact amount and 28-day validity rule beyond bid validity.',
        critical: true,
        weight: 20,
        guideHref: '/blog/bid-security-uganda',
        guideLabel: 'Bid security rules',
      },
      {
        id: 'ug-buffer',
        label: '48+ hours remaining before closing deadline',
        detail: 'PPDA advises uploading at least 48 hours early; files must stay under 25 MB.',
        critical: false,
        weight: 15,
        guideHref: '/blog/how-to-use-egp-2-0-uganda',
        guideLabel: 'eGP bidding steps',
      },
    ],
  },
  Kenya: {
    portal: 'e-GP Kenya (egpkenya.go.ke)',
    items: [
      {
        id: 'ke-egp',
        label: 'Approved supplier account on egpkenya.go.ke',
        detail: 'Mandatory for all national and county tenders since 1 July 2025.',
        critical: true,
        weight: 20,
        guideHref: '/blog/how-to-use-egp-kenya',
        guideLabel: 'e-GP Kenya guide',
      },
      {
        id: 'ke-tcc',
        label: 'Valid KRA Tax Compliance Certificate (TCC) & matching BRS/CR12',
        detail: 'Real-time KRA iTax and BRS checks disqualify expired TCCs or stale CR12s.',
        critical: true,
        weight: 20,
      },
      {
        id: 'ke-icta',
        label: 'Required ICT Authority (ICTA) grade & category active',
        detail: 'Most Kenyan ICT tenders enforce a minimum ICTA tier (ICTA 8 to ICTA 1) at preliminary evaluation.',
        critical: true,
        weight: 20,
        guideHref: '/blog/ict-tenders-in-kenya',
        guideLabel: 'ICTA & Kenya ICT guide',
      },
      {
        id: 'ke-bond',
        label: 'Digital e-tender security linked from approved bank/insurer',
        detail: 'Amount and validity must match the Tender Data Sheet exactly.',
        critical: true,
        weight: 15,
      },
      {
        id: 'ke-agpo',
        label: 'AGPO certificate verified (if bidding on 30% reserved tenders)',
        detail: 'Required for youth, women, or PWD reserved opportunities.',
        critical: false,
        weight: 10,
      },
      {
        id: 'ke-buffer',
        label: '24+ hours remaining for final encrypted submission',
        detail: 'Saving a draft is not submitting — confirm you receive the electronic receipt.',
        critical: false,
        weight: 15,
      },
    ],
  },
  Rwanda: {
    portal: 'Umucyo (umucyo.gov.rw)',
    items: [
      {
        id: 'rw-govca',
        label: 'GovCA digital certificate issued and mapped to Umucyo user',
        detail: 'You cannot log in or sign bids on Umucyo without an active GovCA certificate.',
        critical: true,
        weight: 25,
        guideHref: '/blog/how-to-use-umucyo-rwanda',
        guideLabel: 'Umucyo & GovCA guide',
      },
      {
        id: 'rw-rdb',
        label: 'Current RDB business registration & RRA tax clearance',
        detail: 'Verified during supplier approval and preliminary bid checks.',
        critical: true,
        weight: 20,
        guideHref: '/blog/ict-tenders-in-rwanda',
        guideLabel: 'Rwanda RPPA guide',
      },
      {
        id: 'rw-win',
        label: 'Windows workstation tested with certificate login',
        detail: 'RPPA specifies Windows as the supported OS for Umucyo certificate login.',
        critical: false,
        weight: 15,
      },
      {
        id: 'rw-security',
        label: 'Bid security / guarantee confirmed per bidding document',
        detail: 'Check whether a bank or insurer guarantee is specified in the BDS.',
        critical: true,
        weight: 20,
      },
      {
        id: 'rw-buffer',
        label: 'Submission files tested well before closing day',
        detail: 'Do not leave your first Umucyo login or upload for the closing hour.',
        critical: false,
        weight: 20,
      },
    ],
  },
  Tanzania: {
    portal: 'NeST (nest.go.tz)',
    items: [
      {
        id: 'tz-nest',
        label: 'Approved & paid tenderer registration on nest.go.tz',
        detail: 'NeST replaced TANePS; registration renews every 12 months.',
        critical: true,
        weight: 20,
        guideHref: '/blog/how-to-use-nest-tanzania',
        guideLabel: 'NeST Tanzania guide',
      },
      {
        id: 'tz-ewallet',
        label: 'NeST e-wallet funded via GePG control number',
        detail: 'Required to pay applicable system and tender fees before submission.',
        critical: true,
        weight: 20,
      },
      {
        id: 'tz-sign',
        label: 'Digital signature configured for authorized user',
        detail: 'PPRA guidelines require digital signatures to finalize tasks in NeST.',
        critical: true,
        weight: 20,
      },
      {
        id: 'tz-compliance',
        label: 'BRELA, TRA tax clearance, and business licence current',
        detail: 'Mandatory legal compliance documents checked during evaluation.',
        critical: true,
        weight: 20,
        guideHref: '/blog/ict-tenders-in-tanzania',
        guideLabel: 'Tanzania PPRA guide',
      },
      {
        id: 'tz-buffer',
        label: 'Clarifications & uploads completed before server-time cut-off',
        detail: 'NeST runs on Data Center server time and rejects late submissions automatically.',
        critical: false,
        weight: 20,
      },
    ],
  },
}

const COUNTRIES: CountryKey[] = ['Uganda', 'Kenya', 'Rwanda', 'Tanzania']

export default function ReadinessChecker() {
  const [country, setCountry] = useState<CountryKey>('Uganda')
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  const current = CHECKS[country]
  const toggle = (id: string) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }))
  const reset = () => {
    const next = { ...checked }
    for (const item of current.items) delete next[item.id]
    setChecked(next)
  }

  const score = current.items.reduce((sum, item) => sum + (checked[item.id] ? item.weight : 0), 0)
  const missingCritical = current.items.filter((item) => item.critical && !checked[item.id])
  const status =
    score >= 85 && missingCritical.length === 0
      ? { label: 'Bid Ready (Go)', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : score >= 50 && missingCritical.length <= 1
        ? { label: 'Almost Ready — Fix Blockers First', tone: 'text-amber-800 bg-amber-50 border-amber-200' }
        : { label: 'High Disqualification Risk (No-Go Until Fixed)', tone: 'text-rose-800 bg-rose-50 border-rose-200' }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Select country">
          {COUNTRIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={country === c}
              onClick={() => setCountry(c)}
              className={`px-4 py-2 rounded-full text-[14px] font-medium transition-colors ${
                country === c ? 'bg-[#111] text-white' : 'bg-[#f4f4f5] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 text-[13px] text-slate-500 hover:text-slate-900"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset {country}
        </button>
      </div>

      <p className="text-[13px] text-slate-500 mb-4">
        Portal checked: <strong className="text-slate-800">{current.portal}</strong> — tick every requirement your firm currently has in place.
      </p>

      <div className={`rounded-xl border p-4 mb-6 transition-colors ${status.tone}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            {missingCritical.length === 0 && score >= 85 ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="text-[15px] font-semibold">{status.label}</span>
          </div>
          <span className="text-[20px] font-semibold tabular-nums">{score} / 100</span>
        </div>
        <div className="h-2 w-full rounded-full bg-black/10 overflow-hidden mb-2">
          <div
            className="h-full rounded-full bg-current transition-all duration-200"
            style={{ width: `${score}%` }}
          />
        </div>
        {missingCritical.length > 0 ? (
          <p className="text-[13px] leading-relaxed">
            <strong>{missingCritical.length} mandatory gate{missingCritical.length === 1 ? '' : 's'} remaining:</strong>{' '}
            {missingCritical.map((m) => m.label).join('; ')}.
          </p>
        ) : (
          <p className="text-[13px] leading-relaxed">
            All mandatory compliance gates for {country} are checked. Your firm is ready to qualify and submit bids.
          </p>
        )}
      </div>

      <div className="space-y-3 mb-8">
        {current.items.map((item) => {
          const isOn = !!checked[item.id]
          return (
            <label
              key={item.id}
              className={`flex items-start gap-3.5 rounded-xl border p-4 cursor-pointer select-none transition-colors ${
                isOn ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="checkbox"
                checked={isOn}
                onChange={() => toggle(item.id)}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#111] cursor-pointer"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-medium text-[#111]">{item.label}</span>
                  {item.critical && (
                    <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      Mandatory gate
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                {item.guideHref && (
                  <Link
                    href={item.guideHref}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-block text-[12px] font-medium text-[#477a56] hover:underline mt-1.5"
                  >
                    Read {item.guideLabel} →
                  </Link>
                )}
              </div>
            </label>
          )
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl bg-[#f3f7f4] border border-[#d7e5db] p-5">
        <div>
          <p className="text-[15px] font-semibold text-[#111]">Automate {country} tender discovery &amp; AI qualification</p>
          <p className="text-[13px] text-slate-600 mt-0.5">
            Cogpite watches {current.portal} and donor portals daily, extracts requirements with AI, and alerts your team first.
          </p>
        </div>
        <Link
          href={`/signup?market=${encodeURIComponent(country)}&source=readiness_checker`}
          className="inline-flex items-center justify-center gap-1.5 bg-[#111] text-white text-[14px] font-medium px-5 py-2.5 rounded-[10px] hover:bg-black transition-colors whitespace-nowrap shrink-0"
        >
          Track {country} tenders
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

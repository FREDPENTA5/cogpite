'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { track } from '@/lib/analytics'

const MARKETS = ['Uganda', 'Kenya', 'Rwanda', 'Tanzania', 'All East Africa'] as const

export default function DigestBox({ market = 'Uganda', className = '' }: { market?: string; className?: string }) {
  const router = useRouter()
  const initialMarket = MARKETS.includes(market as (typeof MARKETS)[number]) ? market : 'Uganda'
  const [email, setEmail] = useState('')
  const [selectedMarket, setSelectedMarket] = useState(initialMarket)
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid work email address.')
      return
    }
    setError('')
    track('digest_signup_intent', { market: selectedMarket })
    const params = new URLSearchParams({ email: trimmed, market: selectedMarket, intent: 'digest' })
    router.push(`/signup?${params.toString()}`)
  }

  return (
    <aside className={`mt-10 rounded-2xl border border-slate-200 bg-white p-6 md:p-7 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#477a56] mb-1">Weekly ICT tender digest</p>
          <h2 className="text-[18px] md:text-[20px] font-semibold text-[#111] tracking-tight">
            Get matching {selectedMarket} ICT tenders in your inbox
          </h2>
          <p className="text-[14px] text-slate-600 mt-1">
            Receive open tenders, deadlines, and scope summaries without checking portals manually.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2.5" noValidate>
        <label className="sr-only" htmlFor={`digest-email-${initialMarket}`}>Work email</label>
        <input
          id={`digest-email-${initialMarket}`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
          className="flex-1 min-w-0 rounded-[10px] border border-slate-300 px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]"
        />
        <label className="sr-only" htmlFor={`digest-market-${initialMarket}`}>Market</label>
        <select
          id={`digest-market-${initialMarket}`}
          value={selectedMarket}
          onChange={(e) => setSelectedMarket(e.target.value)}
          className="rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]"
        >
          {MARKETS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <button
          type="submit"
          className="bg-[#111] text-white text-[14px] font-medium px-5 py-2.5 rounded-[10px] hover:bg-black transition-colors whitespace-nowrap"
        >
          Start alerts
        </button>
      </form>
      {error && <p className="mt-2 text-[13px] text-red-600">{error}</p>}
    </aside>
  )
}

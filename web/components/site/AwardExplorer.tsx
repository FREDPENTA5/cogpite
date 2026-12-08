'use client'

import { useMemo, useRef, useState } from 'react'
import { Download, Search, X } from 'lucide-react'
import AwardList from '@/components/site/AwardList'
import { track } from '@/lib/analytics'
import {
  CATEGORY_LABELS,
  awardStats,
  categoryBreakdown,
  formatMoneyShort,
  normAwardName,
  type Award,
} from '@/lib/awards-shared'

const PAGE_SIZE = 40
type SortBy = 'newest' | 'highest' | 'lowest'
type MethodFilter = 'all' | 'open' | 'limited' | 'unspecified'

function escapeCsv(value: string | number): string {
  const s = String(value ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function AwardExplorer({ awards }: { awards: Award[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [method, setMethod] = useState<MethodFilter>('all')
  const [sortBy, setSortBy] = useState<SortBy>('newest')
  const [buyerFilter, setBuyerFilter] = useState<string | null>(null)
  const [supplierFilter, setSupplierFilter] = useState<string | null>(null)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const resultsRef = useRef<HTMLElement>(null)

  const overallStats = useMemo(() => awardStats(awards), [awards])
  const categories = useMemo(() => categoryBreakdown(awards), [awards])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const bNorm = buyerFilter ? normAwardName(buyerFilter) : null
    const sNorm = supplierFilter ? normAwardName(supplierFilter) : null

    const out = awards.filter((a) => {
      if (category !== 'all' && !a.tags.includes(category)) return false
      if (method === 'open' && a.method !== 'open') return false
      if (method === 'limited' && a.method !== 'limited') return false
      if (method === 'unspecified' && Boolean(a.method)) return false
      if (bNorm && normAwardName(a.buyer) !== bNorm) return false
      if (sNorm && !a.suppliers.some((s) => normAwardName(s) === sNorm)) return false
      if (q) {
        const hay = `${a.title} ${a.buyer} ${a.suppliers.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'highest') return [...out].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date))
    if (sortBy === 'lowest') return [...out].sort((a, b) => a.amount - b.amount || b.date.localeCompare(a.date))
    return [...out].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
  }, [awards, query, category, method, sortBy, buyerFilter, supplierFilter])

  const filteredStats = useMemo(() => awardStats(filtered), [filtered])
  const hasFilters = Boolean(query.trim() || category !== 'all' || method !== 'all' || buyerFilter || supplierFilter)

  const resetAll = () => {
    setQuery('')
    setCategory('all')
    setMethod('all')
    setBuyerFilter(null)
    setSupplierFilter(null)
    setVisible(PAGE_SIZE)
  }

  const jumpToResults = () => {
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const toggleCategory = (slug: string) => {
    const next = category === slug ? 'all' : slug
    setCategory(next)
    setVisible(PAGE_SIZE)
    track('award_filter', { filter_type: 'category', value: next })
  }

  const selectSupplier = (name: string) => {
    const next = supplierFilter && normAwardName(supplierFilter) === normAwardName(name) ? null : name
    setSupplierFilter(next)
    setVisible(PAGE_SIZE)
    if (next) {
      track('award_filter', { filter_type: 'supplier', value: next.slice(0, 80) })
      jumpToResults()
    }
  }

  const selectBuyer = (name: string) => {
    const next = buyerFilter && normAwardName(buyerFilter) === normAwardName(name) ? null : name
    setBuyerFilter(next)
    setVisible(PAGE_SIZE)
    if (next) {
      track('award_filter', { filter_type: 'buyer', value: next.slice(0, 80) })
      jumpToResults()
    }
  }

  const exportCsv = () => {
    const header = ['Date', 'Title', 'Buyer', 'Suppliers', 'Currency', 'Amount', 'Method', 'Categories']
    const rows = filtered.map((a) => [
      a.date.slice(0, 10),
      a.title,
      a.buyer,
      a.suppliers.join('; '),
      a.currency,
      a.amount,
      a.method ?? '',
      a.tags.filter((t) => t !== 'ict').join('; '),
    ])
    const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `uganda-ict-awards-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    track('award_export_csv', { count: filtered.length })
  }

  const maxCatUgx = categories[0]?.ugx || 1
  const maxSupUgx = overallStats.topSuppliers[0]?.ugx || 1
  const maxBuyUgx = overallStats.topBuyers[0]?.ugx || 1

  return (
    <div className="space-y-12">
      {overallStats.count > 0 && (
        <section aria-label="Summary">
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Awards', String(overallStats.count)],
              ['Total value (UGX awards)', formatMoneyShort(overallStats.totalUgx)],
              ['Winning suppliers', String(overallStats.supplierCount)],
              ['Buying entities', String(overallStats.buyerCount)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl ring-1 ring-slate-200 p-4 bg-white">
                <dt className="text-[12px] text-slate-500 mb-1">{label}</dt>
                <dd className="text-[22px] font-light text-[#111] tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {categories.length > 0 && (
        <section aria-label="Spend by ICT category">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="text-[20px] font-semibold tracking-tight">Spend by ICT category</h2>
            <p className="text-[13px] text-slate-500">Click any category to filter contracts below</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {categories.map((c) => {
              const active = category === c.slug
              const pct = Math.max(6, Math.round((c.ugx / maxCatUgx) * 100))
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => toggleCategory(c.slug)}
                  aria-pressed={active}
                  className={`text-left rounded-xl p-4 ring-1 transition ${
                    active ? 'ring-[#477a56] bg-[#f3f7f4]' : 'ring-slate-200 bg-white hover:ring-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[14px] font-medium text-slate-900">{c.label}</span>
                    <span className="text-[12px] text-slate-500">{c.count}</span>
                  </div>
                  <p className="text-[13px] text-slate-600 mb-2.5">
                    {c.ugx > 0 ? formatMoneyShort(c.ugx) : `${c.count} contracts`}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-[#6b8f71]" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {overallStats.count > 0 && (
        <section className="grid md:grid-cols-2 gap-10">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2 className="text-[20px] font-semibold tracking-tight">Largest winners by value</h2>
              <span className="text-[12px] text-slate-500">Click to filter</span>
            </div>
            <ol className="space-y-3 text-[14px]">
              {overallStats.topSuppliers.map((s) => {
                const active = Boolean(supplierFilter && normAwardName(supplierFilter) === normAwardName(s.name))
                const pct = Math.max(4, Math.round((s.ugx / maxSupUgx) * 100))
                return (
                  <li key={s.name}>
                    <button
                      type="button"
                      onClick={() => selectSupplier(s.name)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 -mx-2.5 transition ${
                        active ? 'bg-[#f3f7f4] ring-1 ring-[#477a56]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between gap-4 mb-1">
                        <span className="font-medium text-slate-900 truncate">{s.name}</span>
                        <span className="text-slate-600 whitespace-nowrap">
                          {formatMoneyShort(s.ugx)} · {s.count} {s.count === 1 ? 'award' : 'awards'}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-slate-700" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2 className="text-[20px] font-semibold tracking-tight">Biggest ICT buyers by value</h2>
              <span className="text-[12px] text-slate-500">Click to filter</span>
            </div>
            <ol className="space-y-3 text-[14px]">
              {overallStats.topBuyers.map((b) => {
                const active = Boolean(buyerFilter && normAwardName(buyerFilter) === normAwardName(b.name))
                const pct = Math.max(4, Math.round((b.ugx / maxBuyUgx) * 100))
                return (
                  <li key={b.name}>
                    <button
                      type="button"
                      onClick={() => selectBuyer(b.name)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 -mx-2.5 transition ${
                        active ? 'bg-[#f3f7f4] ring-1 ring-[#477a56]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between gap-4 mb-1">
                        <span className="font-medium text-slate-900 truncate">{b.name}</span>
                        <span className="text-slate-600 whitespace-nowrap">
                          {formatMoneyShort(b.ugx)} · {b.count} {b.count === 1 ? 'award' : 'awards'}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-[#477a56]" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      )}

      <section id="awards-results" ref={resultsRef} aria-label="Contract explorer" className="scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight">Contract explorer</h2>
            <p className="text-[13px] text-slate-500 mt-1">
              Showing {Math.min(visible, filtered.length)} of {filtered.length} matching {filtered.length === 1 ? 'contract' : 'contracts'}
              {filtered.length > 0 && filteredStats.totalUgx > 0 && (
                <> · {formatMoneyShort(filteredStats.totalUgx)} total · {filteredStats.supplierCount} suppliers</>
              )}
            </p>
          </div>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:border-slate-500 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV ({filtered.length})
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-[#fafafa] p-4 md:p-5 mb-6 space-y-4">
          <div className="grid md:grid-cols-[1fr_auto_auto] gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="award-search" className="sr-only">Search awarded contracts</label>
              <input
                id="award-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setVisible(PAGE_SIZE)
                }}
                placeholder="Search contract title, winning supplier, or ministry / agency..."
                className="w-full rounded-[10px] border border-slate-300 bg-white pl-10 pr-9 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div>
              <label htmlFor="award-method" className="sr-only">Procurement method</label>
              <select
                id="award-method"
                value={method}
                onChange={(e) => {
                  const v = e.target.value as MethodFilter
                  setMethod(v)
                  setVisible(PAGE_SIZE)
                  track('award_filter', { filter_type: 'method', value: v })
                }}
                className="w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]"
              >
                <option value="all">All methods</option>
                <option value="open">Open bidding</option>
                <option value="limited">Limited / selective</option>
                <option value="unspecified">Method not stated</option>
              </select>
            </div>

            <div>
              <label htmlFor="award-sort" className="sr-only">Sort contracts</label>
              <select
                id="award-sort"
                value={sortBy}
                onChange={(e) => {
                  const v = e.target.value as SortBy
                  setSortBy(v)
                  track('award_filter', { filter_type: 'sort', value: v })
                }}
                className="w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#6b8f71]/40 focus:border-[#6b8f71]"
              >
                <option value="newest">Newest first</option>
                <option value="highest">Highest value</option>
                <option value="lowest">Lowest value</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleCategory('all')}
              className={`rounded-full px-3 py-1 text-[13px] transition ${
                category === 'all' ? 'bg-[#111] text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400'
              }`}
            >
              All ({awards.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => toggleCategory(c.slug)}
                className={`rounded-full px-3 py-1 text-[13px] transition ${
                  category === c.slug
                    ? 'bg-[#477a56] text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400'
                }`}
              >
                {c.label} ({c.count})
              </button>
            ))}
          </div>

          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-[13px]">
              <span className="text-slate-500">Active:</span>
              {buyerFilter && (
                <button
                  type="button"
                  onClick={() => setBuyerFilter(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-300 text-slate-800 hover:bg-slate-50"
                >
                  Buyer: {buyerFilter}
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {supplierFilter && (
                <button
                  type="button"
                  onClick={() => setSupplierFilter(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-300 text-slate-800 hover:bg-slate-50"
                >
                  Supplier: {supplierFilter}
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {category !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-300 text-slate-800 hover:bg-slate-50"
                >
                  Category: {CATEGORY_LABELS[category] ?? category}
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button type="button" onClick={resetAll} className="text-[#477a56] hover:underline ml-auto font-medium">
                Reset filters
              </button>
            </div>
          )}
        </div>

        <AwardList
          awards={filtered.slice(0, visible)}
          emptyText="No awarded contracts match those filters. Try clearing one of the active filters or searching a broader keyword."
        />

        {filtered.length > visible && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="bg-[#111] text-white text-[14px] px-5 py-2.5 rounded-[10px] hover:bg-black transition-colors"
            >
              Show {Math.min(PAGE_SIZE, filtered.length - visible)} more
            </button>
            <button
              type="button"
              onClick={() => setVisible(filtered.length)}
              className="bg-white text-[#111] text-[14px] px-5 py-2.5 rounded-[10px] border border-[#d4d4d4] hover:border-[#999] transition-colors"
            >
              Show all {filtered.length}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

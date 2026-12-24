'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, X } from 'lucide-react'

export interface BlogCardPost {
  slug: string
  title: string
  description: string
  updated: string
  updatedFormatted: string
  minutes: number
  category: BlogCategory
}

export type BlogCategory =
  | 'Uganda eGP & PPDA'
  | 'Kenya, Rwanda & Tanzania'
  | 'AI & RFP Intelligence'
  | 'Bid Strategy & Compliance'
  | 'Market & Awards Data'

const CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Uganda eGP & PPDA',
  'Kenya, Rwanda & Tanzania',
  'AI & RFP Intelligence',
  'Bid Strategy & Compliance',
  'Market & Awards Data',
]

const COVER_THEME: Record<BlogCategory, { bg: string; panel: string; label: string }> = {
  'Uganda eGP & PPDA': {
    bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #16324f 100%)',
    panel: 'rgba(30, 58, 138, 0.72)',
    label: 'UGANDA EGP',
  },
  'Kenya, Rwanda & Tanzania': {
    bg: 'linear-gradient(135deg, #111827 0%, #1e3a5f 60%, #1d4ed8 100%)',
    panel: 'rgba(23, 37, 84, 0.78)',
    label: 'EAST AFRICA',
  },
  'AI & RFP Intelligence': {
    bg: 'linear-gradient(135deg, #0b0c10 0%, #1e1b4b 55%, #3730a3 100%)',
    panel: 'rgba(49, 46, 129, 0.78)',
    label: 'AI INTELLIGENCE',
  },
  'Bid Strategy & Compliance': {
    bg: 'linear-gradient(135deg, #111827 0%, #1f2937 55%, #334155 100%)',
    panel: 'rgba(15, 23, 42, 0.8)',
    label: 'BID STRATEGY',
  },
  'Market & Awards Data': {
    bg: 'linear-gradient(135deg, #0c192c 0%, #134e4a 65%, #0f766e 100%)',
    panel: 'rgba(17, 24, 39, 0.78)',
    label: 'MARKET DATA',
  },
}

export default function BlogHub({ posts }: { posts: BlogCardPost[] }) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      )
    })
  }, [posts, selectedCategory, query])

  return (
    <div>
      {/* Cognite-Style Centered Editorial Header */}
      <header className="text-center max-w-2xl mx-auto pt-2 pb-10">
        <h1 className="text-[38px] sm:text-[48px] md:text-[54px] font-semibold text-[#1e2438] leading-[1.08] tracking-[-0.025em] mb-4">
          Blog
        </h1>
        <p className="text-[15.5px] sm:text-[17px] text-[#4b5563] leading-[1.6] mb-4">
          Everything you need to know about public procurement, eGP portals, and AI tender intelligence across Uganda, Kenya, Rwanda, and Tanzania.
        </p>
        <Link
          href="/signup?intent=digest"
          className="inline-block text-[14px] font-medium text-[#2563eb] hover:text-[#1d4ed8] transition-colors mb-7"
        >
          Receive new tender insights in your inbox
        </Link>

        {/* Clean Rectangular Search Box (Cognite style) */}
        <div className="max-w-[440px] mx-auto relative">
          <Search className="w-4 h-4 text-[#9ca3af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search site content"
            aria-label="Search site content"
            className="w-full pl-10 pr-9 py-2.5 text-[14px] rounded-[6px] border border-[#d5d9e2] bg-white text-[#0b0c10] placeholder:text-[#6b7280] focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6b7280] hover:text-[#0b0c10]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Cognite-Style Minimal Horizontal Text Filter Bar (No chunky pills) */}
      <div
        role="tablist"
        aria-label="Filter blog posts by topic"
        className="flex items-center gap-6 overflow-x-auto border-b border-[#e7e9f0] mb-8 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar"
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap pb-3 text-[13.5px] font-medium border-b-2 transition-colors shrink-0 ${
                active
                  ? 'border-[#2563eb] text-[#0b0c10]'
                  : 'border-transparent text-[#5d606e] hover:text-[#0b0c10]'
              }`}
            >
              {cat}
            </button>
          )
        })}
      </div>

      {/* Cognite-Style 3-Column Visual Editorial Card Grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#e7e9f0] rounded-[8px] bg-[#f7f8fb] p-12 text-center">
          <p className="text-[15px] font-medium text-[#0b0c10] mb-1">No matching articles</p>
          <p className="text-[14px] text-[#5d606e] mb-4">Try another keyword or clear your topic filter.</p>
          <button
            type="button"
            onClick={() => { setSelectedCategory('All'); setQuery('') }}
            className="px-4 py-2 rounded-[6px] bg-[#0b0c10] text-white text-[13px] font-medium"
          >
            Show all articles
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => {
            const theme = COVER_THEME[p.category]
            return (
              <li key={p.slug}>
                <Link
                  href={`/blog/${p.slug}`}
                  className="group flex flex-col h-full rounded-[8px] overflow-hidden bg-white border border-[#e7e9f0] hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)] transition-shadow"
                >
                  {/* Branded Editorial Cover (Cognite split-overlay card style) */}
                  <div
                    className="relative h-[176px] w-full overflow-hidden flex"
                    style={{ background: theme.bg }}
                  >
                    {/* Subtle architectural grid lines on right half */}
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                      }}
                    />
                    {/* Left Branded Overlay Panel (just like Cognite's blog card covers) */}
                    <div
                      className="relative z-10 w-[62%] h-full p-4 flex flex-col justify-between backdrop-blur-[2px]"
                      style={{ background: theme.panel }}
                    >
                      <div className="flex items-center gap-1.5">
                        <img src="/cogpite-icon.png" alt="" width={16} height={16} className="w-4 h-4 brightness-0 invert opacity-90" />
                        <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80">
                          COGPITE BLOG
                        </span>
                      </div>
                      <p className="text-[13px] font-medium text-white leading-[1.3] line-clamp-3">
                        {p.title}
                      </p>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2563eb] mb-2">
                      {theme.label}
                    </span>
                    <h2 className="text-[16px] font-medium text-[#0b0c10] leading-[1.35] tracking-[-0.01em] mb-2 group-hover:text-[#2563eb] transition-colors">
                      {p.title}
                    </h2>
                    <p className="text-[13.5px] text-[#5d606e] leading-relaxed line-clamp-2 flex-1">
                      {p.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#f1f3f6] flex items-center justify-between text-[12px] text-[#6b7280]">
                      <span>{p.updatedFormatted}</span>
                      <span>{p.minutes} min read</span>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

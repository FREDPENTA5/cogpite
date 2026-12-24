'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, ArrowUpRight, Clock, X } from 'lucide-react'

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

const CATEGORY_ACCENT: Record<BlogCategory, string> = {
  'Uganda eGP & PPDA': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  'Kenya, Rwanda & Tanzania': 'bg-blue-50 text-blue-700 border-blue-200/70',
  'AI & RFP Intelligence': 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  'Bid Strategy & Compliance': 'bg-amber-50 text-amber-800 border-amber-200/70',
  'Market & Awards Data': 'bg-slate-100 text-slate-700 border-slate-200/80',
}

export default function BlogHub({ posts }: { posts: BlogCardPost[] }) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: posts.length }
    for (const p of posts) {
      map[p.category] = (map[p.category] || 0) + 1
    }
    return map
  }, [posts])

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

  const showEditorialHero = selectedCategory === 'All' && !query.trim()
  const leadPost = showEditorialHero
    ? posts.find((p) => p.slug === 'ict-tenders-in-uganda') ?? posts[0]
    : null
  const spotlightPosts = showEditorialHero
    ? [
        posts.find((p) => p.slug === 'ai-tender-intelligence-software-guide'),
        posts.find((p) => p.slug === 'best-tender-alert-platforms-east-africa'),
      ].filter((p): p is BlogCardPost => Boolean(p && p.slug !== leadPost?.slug))
    : []

  const heroSlugs = new Set([leadPost?.slug, ...spotlightPosts.map((p) => p.slug)].filter(Boolean))
  const gridPosts = showEditorialHero ? filtered.filter((p) => !heroSlugs.has(p.slug)) : filtered

  return (
    <div>
      {/* Editorial Header + Search */}
      <header className="mb-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#e6e8ec]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-medium bg-[#f1f3f6] text-[#374151] mb-4">
              Cogpite Insights &amp; Playbooks
            </span>
            <h1 className="text-[32px] sm:text-[42px] md:text-[50px] font-medium text-[#111827] leading-[1.08] tracking-[-0.03em] mb-4">
              Procurement intelligence, written for East African bid teams.
            </h1>
            <p className="text-[15.5px] sm:text-[17px] text-[#6b7280] leading-relaxed">
              Source-checked playbooks on eGP 2.0 Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania, PPDA compliance, and AI tender workflows.
            </p>
          </div>

          <div className="w-full lg:w-[320px] flex-shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9ca3af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guides, portals, rules…"
                aria-label="Search guides"
                className="w-full pl-10 pr-9 py-2.5 text-[14px] rounded-xl border border-[#e6e8ec] bg-[#f8f9fb] text-[#111827] placeholder:text-[#9ca3af] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] transition-all"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6b7280] hover:text-[#111827]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cognite-Style Horizontal Category Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter guides by topic"
          className="flex items-center gap-2 overflow-x-auto py-4 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat
            const count = counts[cat] || 0
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium border transition-all flex-shrink-0 ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#4b5563] border-[#e6e8ec] hover:border-[#cbd5e1] hover:text-[#111827]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                    active ? 'bg-white/15 text-white' : 'bg-[#f1f3f6] text-[#6b7280]'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </header>

      {/* Cognite-Style Featured Top Band (1 Lead + 2 Spotlights) */}
      {showEditorialHero && leadPost && (
        <section aria-label="Featured guides" className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-14">
          <Link
            href={`/blog/${leadPost.slug}`}
            className="lg:col-span-7 group flex flex-col justify-between rounded-2xl bg-[#111827] text-white p-7 sm:p-9 border border-[#1f2937] hover:bg-[#0b1120] transition-colors"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                  Featured Playbook
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-[12px] text-slate-400">{leadPost.category}</span>
              </div>
              <h2 className="text-[24px] sm:text-[32px] font-medium tracking-[-0.025em] leading-[1.15] mb-4 group-hover:text-emerald-200 transition-colors">
                {leadPost.title}
              </h2>
              <p className="text-[15px] text-slate-300 leading-relaxed max-w-xl">
                {leadPost.description}
              </p>
            </div>
            <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-[13px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {leadPost.minutes} min read · Updated {leadPost.updatedFormatted}
              </span>
              <span className="inline-flex items-center gap-1 text-white font-medium group-hover:translate-x-0.5 transition-transform">
                Read guide <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </Link>

          <div className="lg:col-span-5 flex flex-col gap-5">
            {spotlightPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex-1 flex flex-col justify-between rounded-2xl bg-[#f8f9fb] border border-[#e6e8ec] p-6 hover:bg-white hover:border-[#cbd5e1] hover:shadow-[0_6px_24px_rgba(15,23,42,0.05)] transition-all"
              >
                <div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border mb-3 ${CATEGORY_ACCENT[post.category]}`}
                  >
                    {post.category}
                  </span>
                  <h3 className="text-[18px] font-medium text-[#111827] leading-snug tracking-[-0.015em] mb-2 group-hover:text-[#2563eb] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-[13.5px] text-[#6b7280] leading-relaxed line-clamp-2">
                    {post.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-[12px] text-[#6b7280]">
                  <span>{post.updatedFormatted} · {post.minutes} min read</span>
                  <ArrowUpRight className="w-4 h-4 text-[#9ca3af] group-hover:text-[#111827] transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Results / Grouped Library */}
      <section aria-label="Guide library">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[18px] sm:text-[20px] font-medium text-[#111827] tracking-[-0.015em]">
            {selectedCategory === 'All' && !query.trim()
              ? 'All procurement playbooks'
              : `${selectedCategory === 'All' ? 'Matching guides' : selectedCategory} (${gridPosts.length})`}
          </h2>
          {(selectedCategory !== 'All' || query.trim()) && (
            <button
              type="button"
              onClick={() => { setSelectedCategory('All'); setQuery('') }}
              className="text-[13px] font-medium text-[#2563eb] hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {gridPosts.length === 0 ? (
          <div className="rounded-2xl border border-[#e6e8ec] bg-[#f8f9fb] p-12 text-center">
            <p className="text-[15px] font-medium text-[#111827] mb-1">No matching guides found</p>
            <p className="text-[14px] text-[#6b7280] mb-4">Try a different keyword or browse all topics.</p>
            <button
              type="button"
              onClick={() => { setSelectedCategory('All'); setQuery('') }}
              className="px-4 py-2 rounded-lg bg-[#111827] text-white text-[13px] font-medium"
            >
              View all guides
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {gridPosts.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/blog/${p.slug}`}
                  className="group flex flex-col h-full rounded-2xl bg-white border border-[#e6e8ec] p-6 hover:border-[#cbd5e1] hover:shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${CATEGORY_ACCENT[p.category]}`}
                    >
                      {p.category}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#cbd5e1] group-hover:text-[#111827] transition-colors flex-shrink-0" />
                  </div>
                  <h3 className="text-[16.5px] font-medium text-[#111827] leading-snug tracking-[-0.01em] mb-2.5 group-hover:text-[#2563eb] transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-[13.5px] text-[#6b7280] leading-relaxed flex-1">
                    {p.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-[#f1f3f6] flex items-center justify-between text-[12px] text-[#9ca3af]">
                    <span>{p.updatedFormatted}</span>
                    <span>{p.minutes} min read</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

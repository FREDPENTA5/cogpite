'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'

const NAV = [
  { href: '/features', label: 'Features' },
  { href: '/uganda-tenders', label: 'Tenders' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/blog', label: 'Guides' },
]

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  return (
    <header className="fixed top-0 w-full z-50 bg-white/85 backdrop-blur-md border-b border-black/[0.04]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 min-w-[140px]" aria-label="Cogpite home">
          <img src="/cogpite-icon.png" alt="" width={24} height={24} className="h-6 w-6" />
          <span className="text-[17px] font-medium text-[#111] tracking-tight">Cogpite</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-[14px] text-[#444] hover:text-black transition-colors">
              {n.label}
            </Link>
          ))}
          <Link href="/login" className="text-[14px] text-[#444] hover:text-black transition-colors">
            Sign in
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3 min-w-[210px] justify-end">
          <Link href="/demo" className="text-[14px] text-[#444] hover:text-black transition-colors px-3 py-2">
            Demo
          </Link>
          <Link
            href="/signup?source=header"
            className="text-[14px] font-medium text-white bg-[#111] px-5 py-2 rounded-full hover:bg-black transition-colors"
          >
            Get started
          </Link>
        </div>

        <button onClick={() => setOpen(!open)} className="md:hidden p-2 -mr-2 text-[#111]" aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden absolute top-[72px] left-0 w-full bg-white border-b border-slate-100 shadow-lg px-6 py-6 flex flex-col gap-5">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="text-[16px] font-medium text-[#111]">
              {n.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="text-[16px] font-medium text-[#111]">
            Sign in
          </Link>
          <Link
            href="/signup?source=header_mobile"
            onClick={() => setOpen(false)}
            className="text-[16px] font-medium text-white bg-[#111] text-center py-3 rounded-xl mt-1"
          >
            Create free account
          </Link>
          <Link
            href="/demo"
            onClick={() => setOpen(false)}
            className="text-[15px] font-medium text-[#111] text-center py-2.5 rounded-xl border border-slate-300"
          >
            Book a demo
          </Link>
        </div>
      )}
    </header>
  )
}

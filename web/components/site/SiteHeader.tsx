'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'

const NAV = [
  { href: '/features', label: 'Features' },
  { href: '/uganda-tenders', label: 'Tenders' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/blog', label: 'Guides' },
]

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname?.startsWith(href))

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#e6e8ec]/80">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 h-[68px] md:h-[72px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 min-w-[130px]" aria-label="Cogpite home">
          <img src="/cogpite-icon.png" alt="" width={24} height={24} className="h-6 w-6" />
          <span className="text-[17px] font-semibold text-[#111827] tracking-[-0.02em]">Cogpite</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`text-[14px] transition-colors ${
                isActive(n.href) ? 'text-[#111827] font-medium' : 'text-[#4b5563] hover:text-[#111827]'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 min-w-[220px] justify-end">
          <Link href="/login" className="text-[14px] font-medium text-[#4b5563] hover:text-[#111827] transition-colors px-3 py-2">
            Sign in
          </Link>
          <Link
            href="/signup?source=header"
            className="text-[13.5px] font-medium text-white bg-[#111827] px-4 py-2 rounded-[10px] hover:bg-black transition-colors"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-1.5 rounded-lg text-[#111827] hover:bg-[#f1f3f6] transition-colors"
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <>
          <div
            className="md:hidden fixed inset-0 top-[68px] bg-black/20 backdrop-blur-[1px] z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="md:hidden absolute top-[68px] inset-x-0 z-50 bg-white border-b border-[#e6e8ec] shadow-[0_20px_40px_rgba(15,23,42,0.12)] px-5 pt-4 pb-6 flex flex-col gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`py-3 px-3 rounded-xl text-[15.5px] font-medium transition-colors ${
                  isActive(n.href) ? 'bg-[#f1f3f6] text-[#111827]' : 'text-[#374151] hover:bg-[#f8f9fb]'
                }`}
              >
                {n.label}
              </Link>
            ))}
            <div className="h-px bg-[#f1f3f6] my-2" />
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="py-3 px-3 rounded-xl text-[15.5px] font-medium text-[#111827] hover:bg-[#f8f9fb]"
            >
              Sign in
            </Link>
            <div className="grid grid-cols-1 gap-2.5 mt-2">
              <Link
                href="/signup?source=header_mobile"
                onClick={() => setOpen(false)}
                className="text-[15px] font-medium text-white bg-[#111827] text-center py-3 rounded-xl hover:bg-black transition-colors"
              >
                Create free account
              </Link>
              <Link
                href="/demo"
                onClick={() => setOpen(false)}
                className="text-[14.5px] font-medium text-[#111827] text-center py-2.5 rounded-xl border border-[#e6e8ec] bg-[#f8f9fb]"
              >
                Book a demo
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  )
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'

const NAV = [
  { href: '/features', label: 'Features' },
  { href: '/uganda-tenders', label: 'Tenders' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/blog', label: 'Blog' },
]

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname?.startsWith(href))

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/92 backdrop-blur-md border-b border-[#e7e9f0]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 h-[68px] md:h-[72px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Cogpite — AI for Procurement">
          <img src="/cogpite-icon.png" alt="" width={26} height={26} className="h-[26px] w-[26px]" />
          <div className="flex flex-col leading-none">
            <span className="text-[16px] font-semibold text-[#0b0c10] tracking-[-0.02em]">COGPITE</span>
            <span className="text-[8.5px] font-medium uppercase tracking-[0.16em] text-[#5d606e] mt-[3px]">
              AI for Procurement
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`text-[14px] transition-colors ${
                isActive(n.href) ? 'text-[#0b0c10] font-medium' : 'text-[#5d606e] hover:text-[#0b0c10]'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 justify-end">
          <Link href="/login" className="text-[14px] text-[#5d606e] hover:text-[#0b0c10] transition-colors px-3 py-2">
            Sign in
          </Link>
          <Link
            href="/signup?source=header"
            className="text-[13.5px] font-medium text-white bg-[#0b0c10] px-4 py-2 rounded-[6px] hover:bg-black transition-colors"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-1.5 rounded-[6px] text-[#0b0c10] hover:bg-[#f1f3f6] transition-colors"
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
          <div className="md:hidden absolute top-[68px] inset-x-0 z-50 bg-white border-b border-[#e7e9f0] shadow-[0_20px_40px_rgba(11,12,16,0.1)] px-5 pt-4 pb-6 flex flex-col gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`py-3 px-3 rounded-[6px] text-[15px] font-medium transition-colors ${
                  isActive(n.href) ? 'bg-[#f7f8fb] text-[#0b0c10]' : 'text-[#5d606e] hover:bg-[#f7f8fb] hover:text-[#0b0c10]'
                }`}
              >
                {n.label}
              </Link>
            ))}
            <div className="h-px bg-[#e7e9f0] my-2" />
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="py-3 px-3 rounded-[6px] text-[15px] font-medium text-[#0b0c10] hover:bg-[#f7f8fb]"
            >
              Sign in
            </Link>
            <div className="grid grid-cols-1 gap-2.5 mt-2">
              <Link
                href="/signup?source=header_mobile"
                onClick={() => setOpen(false)}
                className="text-[14.5px] font-medium text-white bg-[#0b0c10] text-center py-3 rounded-[6px] hover:bg-black transition-colors"
              >
                Get started
              </Link>
              <Link
                href="/demo"
                onClick={() => setOpen(false)}
                className="text-[14.5px] font-medium text-[#0b0c10] text-center py-2.5 rounded-[6px] border border-[#d5d9e2] bg-white"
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

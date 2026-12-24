import Link from 'next/link'
import { SITE } from '@/lib/site'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/ai-rfp-software', label: 'AI RFP Software' },
      { href: '/ai-tender-intelligence', label: 'AI Tender Intelligence' },
      { href: '/tools/tender-readiness-checker', label: 'Tender Readiness Checker' },
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/demo', label: 'Book a demo' },
      { href: '/signup', label: 'Create an account' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Tenders',
    links: [
      { href: '/uganda-tenders', label: 'Uganda tenders' },
      { href: '/kenya-tenders', label: 'Kenya tenders' },
      { href: '/rwanda-tenders', label: 'Rwanda tenders' },
      { href: '/tanzania-tenders', label: 'Tanzania tenders' },
      { href: '/uganda-tenders/ict', label: 'Open ICT tenders in Uganda' },
    ],
  },
  {
    title: 'Guides',
    links: [
      { href: '/blog/best-tender-alert-platforms-east-africa', label: 'Best tender platforms (2026)' },
      { href: '/blog/ai-tender-intelligence-software-guide', label: 'AI tools for tenders & RFPs' },
      { href: '/blog/egp-2-0-supplier-registration-uganda', label: 'eGP supplier registration' },
      { href: '/blog/how-to-use-egp-kenya', label: 'e-GP Kenya guide' },
      { href: '/blog', label: 'All guides' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy policy' },
      { href: '/terms', label: 'Terms of service' },
    ],
  },
]

export default function SiteFooter() {
  return (
    <footer className="bg-white border-t border-[#e7e9f0] pt-14 md:pt-20 pb-10">
      <div className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-10 mb-12">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5 mb-5" aria-label="Cogpite home">
              <img src="/cogpite-icon.png" alt="" width={26} height={26} className="h-[26px] w-[26px]" />
              <div className="flex flex-col leading-none">
                <span className="text-[15px] font-semibold text-[#0b0c10] tracking-[0.06em] uppercase">
                  COGPITE
                </span>
                <span className="mt-[3px] text-[8.5px] font-medium text-[#5d606e] tracking-[0.14em] uppercase">
                  AI for Procurement
                </span>
              </div>
            </Link>
            <p className="text-[13.5px] text-[#5d606e] leading-[1.6]">
              Procurement intelligence for ICT firms in East Africa. Based in {SITE.city}, {SITE.country}.
            </p>
            <a href={`mailto:${SITE.email}`} className="block mt-4 text-[13.5px] text-[#0b0c10] hover:text-[#4b55f6] transition-colors">
              {SITE.email}
            </a>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-[#0b0c10] font-medium mb-4 text-[13.5px]">{col.title}</h2>
              <ul className="space-y-2.5 text-[13.5px] text-[#5d606e]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-[#0b0c10] transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pt-8 border-t border-[#e7e9f0] flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#5d606e]">
          <p>© {new Date().getFullYear()} Cogpite. All rights reserved.</p>
          <div className="flex gap-6">
            <a href={SITE.twitter} rel="me noopener" target="_blank" className="hover:text-[#0b0c10] transition-colors">X (Twitter)</a>
            <a href={SITE.linkedin} rel="me noopener" target="_blank" className="hover:text-[#0b0c10] transition-colors">LinkedIn</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'
import FavoriteLink from '@/components/site/FavoriteLink'
import { getAllPosts, formatDate } from '@/lib/blog'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Tender Guides for ICT Firms in East Africa',
  description:
    'Practical guides to finding, qualifying and winning government and donor ICT tenders in Uganda: eGP registration, bid security, evaluation and more.',
  alternates: { canonical: '/blog', types: { 'application/rss+xml': `${SITE.url}/blog/rss.xml` } },
  openGraph: { url: '/blog', title: 'Cogpite tender guides' },
}

export default function BlogIndex() {
  const posts = getAllPosts()
  const pillar = posts.find((p) => p.slug === 'ict-tenders-in-uganda')
  const rest = posts.filter((p) => p !== pillar)
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Guides', href: '/blog' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          '@id': `${SITE.url}/blog#blog`,
          name: 'Cogpite tender guides',
          url: `${SITE.url}/blog`,
          publisher: { '@id': `${SITE.url}/#organization` },
          blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE.url}/blog/${p.slug}`, datePublished: p.published })),
        }}
      />
      <header className="max-w-3xl mb-12">
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Tender &amp; RFP guides</h1>
        <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-4">
          Practical, source-checked guides on how public procurement and AI RFP software work across Uganda, Kenya, Rwanda, and
          Tanzania—written for ICT firms, systems integrators, and B2B bid managers who want to qualify opportunities faster and win
          more contracts.
        </p>
        <p className="text-[15px] text-slate-500 leading-relaxed">
          Covers supplier registration and bidding on eGP 2.0 Uganda, e-GP Kenya, Umucyo Rwanda, and NeST Tanzania, alongside bid
          security, PPDA/PPRA evaluation rules, ICTA accreditation, AGPO reservations, awarded contract data, and AI tender
          intelligence workflows.
        </p>
      </header>

      {pillar && (
        <Link href={`/blog/${pillar.slug}`} className="block rounded-2xl bg-slate-900 text-white p-7 md:p-10 mb-10 hover:bg-black transition">
          <span className="text-[12px] uppercase tracking-[0.18em] text-emerald-300">Start here</span>
          <h2 className="text-[24px] md:text-[32px] font-normal tracking-tight mt-3 mb-3">{pillar.title}</h2>
          <p className="text-slate-300 text-[15px] max-w-2xl leading-relaxed">{pillar.description}</p>
        </Link>
      )}

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {rest.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="flex flex-col h-full rounded-2xl ring-1 ring-slate-200 p-6 hover:ring-slate-400 transition">
              <h2 className="text-[17px] font-semibold text-slate-900 leading-snug mb-2">{p.title}</h2>
              <p className="text-[14px] text-slate-500 leading-relaxed flex-1">{p.description}</p>
              <span className="text-[12px] text-slate-400 mt-4">
                {formatDate(p.updated)} · {p.minutes} min read
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <FavoriteLink className="mt-12" />
    </Page>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import FavoriteLink from '@/components/site/FavoriteLink'
import DigestBox from '@/components/site/DigestBox'
import TenderList from '@/components/site/TenderList'
import AwardList from '@/components/site/AwardList'
import { allAwards } from '@/lib/awards'
import { GUIDE_GROUPS, LANDINGS, PILLAR_SLUG, openTenders } from '@/lib/uganda'
import { getPost } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

// Re-check hourly so closed tenders drop off the list.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Bids & Tenders in Uganda Today: Open Government & NGO ICT Tenders',
  description:
    'Browse open bids and tenders in Uganda today: live eGP 2.0, PPDA, NGO and donor ICT tenders, awarded contracts database, plus free weekly deadline alerts.',
  alternates: { canonical: '/uganda-tenders' },
  openGraph: {
    url: '/uganda-tenders',
    title: 'Bids & Tenders in Uganda Today: Open Government & NGO ICT Tenders',
    images: DEFAULT_OG_IMAGES,
  },
}

export default function UgandaHub() {
  const pillar = getPost(PILLAR_SLUG)
  const latest = openTenders('ict').slice(0, 8)
  const awarded = allAwards().slice(0, 3)
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Uganda tenders', href: '/uganda-tenders' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Uganda tenders for ICT firms',
          url: `${SITE.url}/uganda-tenders`,
          isPartOf: { '@id': `${SITE.url}/#website` },
          about: { '@type': 'Country', name: 'Uganda' },
        }}
      />
      <header className="max-w-3xl mb-10">
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Bids &amp; tenders in Uganda today</h1>
        <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-6">
          Open government (eGP 2.0 &amp; PPDA), NGO, and donor-funded ICT tenders in Uganda—updated hourly—plus live contract awards and
          practical guides to registration, bid security, local content rules and evaluation.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="#tender-digest"
            className="bg-[#111] text-white text-[14px] font-medium px-5 py-2.5 rounded-[10px] hover:bg-black transition-colors"
          >
            Get free Uganda tender alerts
          </a>
          <a href="#closing-soon" className="text-[14px] font-medium text-[#477a56] hover:underline">
            Jump to open tenders today →
          </a>
          <Link href="/uganda-tenders/awarded" className="text-[14px] font-medium text-slate-600 hover:text-black hover:underline">
            View awarded contracts
          </Link>
        </div>
      </header>

      {pillar && (
        <Link href={`/blog/${pillar.slug}`} className="block rounded-2xl bg-slate-900 text-white p-7 md:p-10 mb-14 hover:bg-black transition">
          <span className="text-[12px] uppercase tracking-[0.18em] text-emerald-300">The complete guide</span>
          <h2 className="text-[24px] md:text-[32px] font-normal tracking-tight mt-3 mb-3">{pillar.title}</h2>
          <p className="text-slate-300 text-[15px] max-w-2xl leading-relaxed">{pillar.description}</p>
        </Link>
      )}

      <section className="mb-16">
        <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Open tenders by category</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LANDINGS.map((l) => {
            const n = openTenders(l.slug).length
            return (
              <li key={l.slug}>
                <Link href={`/uganda-tenders/${l.slug}`} className="flex items-center justify-between gap-3 rounded-xl ring-1 ring-slate-200 px-5 py-4 hover:ring-slate-400 transition">
                  <span className="text-[15px] text-slate-900">{l.title}</span>
                  {n > 0 && <span className="text-[12px] text-slate-500 whitespace-nowrap">{n} open</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {latest.length > 0 && (
        <section id="closing-soon" className="mb-16 max-w-3xl scroll-mt-28">
          <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Closing soon: open tenders in Uganda today</h2>
          <TenderList tenders={latest} emptyText="" />
          <p className="mt-4 text-[14px]">
            <Link href="/uganda-tenders/ict" className="text-[#477a56] hover:underline">See all open ICT tenders in Uganda</Link>
          </p>
        </section>
      )}

      {awarded.length > 0 && (
        <section className="mb-16 max-w-3xl">
          <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Recently awarded ICT contracts</h2>
          <AwardList awards={awarded} emptyText="" />
          <p className="mt-4 text-[14px]">
            <Link href="/uganda-tenders/awarded" className="text-[#477a56] hover:underline">See who won recent ICT contracts in Uganda</Link>
          </p>
        </section>
      )}

      <section className="mb-6">
        <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Guides</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {GUIDE_GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-slate-500 mb-3">{g.title}</h3>
              <ul className="space-y-2.5">
                {g.slugs.map(getPost).filter(Boolean).map((p) => (
                  <li key={p!.slug}>
                    <Link href={`/blog/${p!.slug}`} className="text-[15px] text-slate-900 hover:underline">{p!.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="max-w-3xl">
        <DigestBox market="Uganda" />
        <CtaBox
          title="Stop checking eGP 2.0 and NGO portals by hand"
          text="Cogpite tracks Uganda government, PPDA, NGO and donor tenders daily, extracts the technical requirements and alerts your team before deadlines."
          primaryHref="/signup?market=Uganda&source=uganda_hub_bottom"
          primaryLabel="Start free account"
          secondaryHref="/uganda-tenders/awarded"
          secondaryLabel="Explore awarded contracts"
        />
        <FavoriteLink className="mt-6" />
      </div>
    </Page>
  )
}

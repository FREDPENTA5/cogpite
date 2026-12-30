import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import AwardExplorer from '@/components/site/AwardExplorer'
import DigestBox from '@/components/site/DigestBox'
import { allAwards, awardStats, awardsIndexable, awardsSource, awardsUpdatedAt } from '@/lib/awards'
import { getPost } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const revalidate = 3600

const GUIDES = ['qualify-a-government-tender-in-30-minutes', 'government-tender-evaluation-uganda', 'egp-vs-ppda-gpp-uganda', 'how-to-bid-for-government-tenders-in-uganda']

export function generateMetadata(): Metadata {
  const title = 'Awarded ICT Contracts in Uganda (PPDA Data)'
  const description =
    'Recently awarded ICT contracts in Uganda from PPDA open data: the winning supplier, the buying entity, the contract value and the award date, plus the biggest buyers and winners.'
  return {
    title,
    description,
    alternates: { canonical: '/uganda-tenders/awarded' },
    openGraph: { url: '/uganda-tenders/awarded', title, description, images: DEFAULT_OG_IMAGES },
    robots: awardsIndexable() ? undefined : { index: false, follow: true },
  }
}

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kampala' })

export default function AwardedPage() {
  const awards = allAwards()
  const stats = awardStats(awards)
  const guides = GUIDES.map(getPost).filter(Boolean)
  const url = `${SITE.url}/uganda-tenders/awarded`

  return (
    <Page
      wide
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Uganda tenders', href: '/uganda-tenders' },
        { name: 'Awarded ICT contracts', href: '/uganda-tenders/awarded' },
      ]}
    >
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Awarded ICT contracts in Uganda',
            url,
            isPartOf: { '@id': `${SITE.url}/#website` },
            about: { '@type': 'Country', name: 'Uganda' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Dataset',
            name: 'Uganda Awarded Government ICT Contracts',
            description:
              'Recently awarded government ICT contracts in Uganda compiled from PPDA open contracting data (ODC-By), including winning suppliers, procuring entities, values, and award dates.',
            url,
            license: 'https://opendatacommons.org/licenses/by/1-0/',
            spatialCoverage: { '@type': 'Place', name: 'Uganda' },
            ...(stats.from && stats.to ? { temporalCoverage: `${stats.from.slice(0, 10)}/${stats.to.slice(0, 10)}` } : {}),
            creator: { '@type': 'Organization', '@id': `${SITE.url}/#organization`, name: SITE.name, url: SITE.url },
            publisher: { '@type': 'Organization', '@id': `${SITE.url}/#organization`, name: SITE.name, url: SITE.url },
          },
        ]}
      />
      <header className="max-w-3xl">
        <h1 className="text-[32px] md:text-[46px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Awarded ICT contracts in Uganda</h1>
        <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-3">
          Who won recent government ICT contracts, which entity bought, and for how much. Use it to see which buyers spend on ICT, what contracts
          of your size look like and who you will be bidding against.
        </p>
        <p className="text-[13px] text-slate-500 mb-10">
          {stats.count} {stats.count === 1 ? 'award' : 'awards'}
          {stats.from && stats.to && (
            <>
              {' '}between <time dateTime={stats.from}>{fmtDay(stats.from)}</time> and <time dateTime={stats.to}>{fmtDay(stats.to)}</time>
            </>
          )}
          {awardsUpdatedAt && (
            <>
              {' '}· updated <time dateTime={awardsUpdatedAt}>{fmtDay(awardsUpdatedAt)}</time>
            </>
          )}
        </p>
      </header>

      <AwardExplorer awards={awards} />

      <section className="mt-14 mb-12 max-w-3xl">
        <h2 className="text-[20px] font-semibold tracking-tight mb-3">About this data</h2>
        <p className="text-[14px] text-slate-600 leading-relaxed mb-3">
          Source: {awardsSource}. Awards are picked out by ICT keywords in the contract title, so a few may be misfiled and some ICT contracts
          with vague titles will be missing. Values are as recorded by the buying entity{stats.ugxCount < stats.count ? ' and totals count UGX awards only' : ''}. For a notice or contract that matters to
          you, check the official record on the{' '}
          <a href="https://gpp.ppda.go.ug/" target="_blank" rel="noopener nofollow" className="text-[#477a56] hover:underline">PPDA portal</a>.
        </p>
        <p className="text-[14px] text-slate-600 leading-relaxed">
          Looking for work you can still bid on?{' '}
          <Link href="/uganda-tenders/ict" className="text-[#477a56] hover:underline">See open ICT tenders in Uganda</Link>.
        </p>
      </section>

      <div className="max-w-3xl">
        <DigestBox market="Uganda" />

        <CtaBox
          title="Know what a contract is worth before you bid"
          text="Cogpite reads each bidding document, pulls out the budget, scope and requirements, and alerts your team when a tender matches your firm."
        />

        <section className="mt-14">
          <h2 className="text-[20px] font-semibold tracking-tight mb-4">Guides</h2>
          <ul className="space-y-3 text-[15px]">
            {guides.map((g) => (
              <li key={g!.slug}>
                <Link href={`/blog/${g!.slug}`} className="text-[#477a56] hover:underline">{g!.title}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[14px]">
            <Link href="/uganda-tenders" className="text-slate-600 hover:underline">All Uganda tender categories and guides</Link>
          </p>
        </section>
      </div>
    </Page>
  )
}

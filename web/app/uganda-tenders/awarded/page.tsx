import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import AwardList from '@/components/site/AwardList'
import { allAwards, awardStats, awardsIndexable, awardsSource, awardsUpdatedAt, formatMoney, formatMoneyShort } from '@/lib/awards'
import { getPost } from '@/lib/blog'
import { SITE } from '@/lib/site'

export const revalidate = 3600

const SHOWN = 60
const GUIDES = ['qualify-a-government-tender-in-30-minutes', 'government-tender-evaluation-uganda', 'egp-vs-ppda-gpp-uganda', 'how-to-bid-for-government-tenders-in-uganda']

export function generateMetadata(): Metadata {
  const title = 'Awarded ICT Contracts in Uganda: Who Won and for How Much'
  const description =
    'Recently awarded ICT contracts in Uganda from PPDA open data: the winning supplier, the buying entity, the contract value and the award date, plus the biggest buyers and winners.'
  return {
    title,
    description,
    alternates: { canonical: '/uganda-tenders/awarded' },
    openGraph: { url: '/uganda-tenders/awarded', title, description },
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
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Uganda tenders', href: '/uganda-tenders' },
        { name: 'Awarded ICT contracts', href: '/uganda-tenders/awarded' },
      ]}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Awarded ICT contracts in Uganda',
          url,
          isPartOf: { '@id': `${SITE.url}/#website` },
          about: { '@type': 'Country', name: 'Uganda' },
        }}
      />
      <h1 className="text-[32px] md:text-[46px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Awarded ICT contracts in Uganda</h1>
      <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-3 max-w-3xl">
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

      {stats.count > 0 && (
        <section aria-label="Summary" className="mb-12">
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Awards', String(stats.count)],
              ['Total value (UGX awards)', formatMoneyShort(stats.totalUgx)],
              ['Winning suppliers', String(stats.supplierCount)],
              ['Buying entities', String(stats.buyerCount)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl ring-1 ring-slate-200 p-4">
                <dt className="text-[12px] text-slate-500 mb-1">{label}</dt>
                <dd className="text-[22px] font-light text-[#111] tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {stats.count > 0 && (
        <section className="mb-12 grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight mb-4">Largest winners by value</h2>
            <ol className="space-y-2.5 text-[15px]">
              {stats.topSuppliers.map((s) => (
                <li key={s.name} className="flex justify-between gap-4">
                  <span className="text-slate-900">{s.name}</span>
                  <span className="text-slate-500 whitespace-nowrap">{formatMoneyShort(s.ugx)} · {s.count} {s.count === 1 ? 'award' : 'awards'}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight mb-4">Biggest ICT buyers by value</h2>
            <ol className="space-y-2.5 text-[15px]">
              {stats.topBuyers.map((b) => (
                <li key={b.name} className="flex justify-between gap-4">
                  <span className="text-slate-900">{b.name}</span>
                  <span className="text-slate-500 whitespace-nowrap">{formatMoneyShort(b.ugx)} · {b.count} {b.count === 1 ? 'award' : 'awards'}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="mb-12">
        <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Latest awards</h2>
        <AwardList
          awards={awards.slice(0, SHOWN)}
          emptyText="Award data for this page is being compiled. It is refreshed daily from PPDA open data and appears here as soon as ICT awards are found."
        />
        {awards.length > SHOWN && <p className="mt-4 text-[13px] text-slate-500">Showing the latest {SHOWN} of {awards.length} awards.</p>}
      </section>

      <section className="mb-12 max-w-3xl">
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
    </Page>
  )
}

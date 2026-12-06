import Page from '@/components/site/Page'
import { formatDate } from '@/lib/blog'

export type LegalSection = { heading: string; body: (string | string[])[] }

// Renders a legal page from plain sections. A string is a paragraph;
// an array of strings is a bulleted list.
export default function LegalPage({
  title,
  path,
  updated,
  intro,
  sections,
}: {
  title: string
  path: string
  updated: string
  intro: string
  sections: LegalSection[]
}) {
  return (
    <Page crumbs={[{ name: 'Home', href: '/' }, { name: title, href: path }]}>
      <h1 className="text-[32px] md:text-[44px] font-normal text-[#111] leading-[1.15] tracking-[-0.02em] mb-4">{title}</h1>
      <p className="text-[14px] text-slate-500 mb-8">
        Last updated <time dateTime={updated}>{formatDate(updated)}</time>
      </p>
      <div className="article">
        <p>{intro}</p>
        {sections.map((s, i) => (
          <section key={s.heading}>
            <h2 id={`s${i + 1}`}>
              {i + 1}. {s.heading}
            </h2>
            {s.body.map((b, j) =>
              Array.isArray(b) ? (
                <ul key={j}>
                  {b.map((li) => (
                    <li key={li}>{li}</li>
                  ))}
                </ul>
              ) : (
                <p key={j}>{b}</p>
              ),
            )}
          </section>
        ))}
      </div>
    </Page>
  )
}

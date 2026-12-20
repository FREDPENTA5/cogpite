import { NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/blog'
import { SITE } from '@/lib/site'

export const revalidate = 3600

export function GET() {
  const posts = getAllPosts()
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.name} is an AI-powered tender and RFP intelligence platform built in ${SITE.city}, ${SITE.country} for ICT and B2B firms across East Africa. It automatically monitors government and donor procurement portals in Uganda, Kenya, Rwanda, and Tanzania, reads tender documents with AI to extract scope, budget tier, tech stack, and deadlines, scores each tender against a company profile, and sends real-time alerts for strong matches.`,
    '',
    '## Key facts',
    '',
    `- Headquarters: ${SITE.city}, ${SITE.country}`,
    '- Category: AI Tender Intelligence Platform, AI RFP Software, Government Tender Alerts',
    '- Coverage: Uganda (eGP 2.0 / PPDA), Kenya (e-GP / PPRA), Rwanda (Umucyo / RPPA), Tanzania (NeST / PPRA), plus World Bank and donor-funded tenders',
    '- Plans: Local Scout ($99/month, 1 country, 3 alert rules, 2 seats, 50 saved tenders) and Enterprise Hunter ($499/month, all 4 countries, AI tech-stack/budget extraction, unlimited alerts & seats, real-time email & webhook alerts, API access)',
    `- Contact: ${SITE.email}`,
    '',
    '## Product & Tools',
    '',
    `- [Home](${SITE.url}/): AI tender and RFP intelligence platform overview`,
    `- [AI RFP Software](${SITE.url}/ai-rfp-software): AI RFP discovery, document extraction, match scoring, and comparison vs. Loopio, Responsive, 1up, and AutogenAI`,
    `- [AI Tender Intelligence](${SITE.url}/ai-tender-intelligence): how Cogpite automates upstream tender monitoring and qualification`,
    `- [Free Tender Readiness Checker](${SITE.url}/tools/tender-readiness-checker): interactive go/no-go eligibility calculator for Uganda, Kenya, Rwanda, and Tanzania government bids`,
    `- [Features](${SITE.url}/features): multi-portal discovery, AI extraction, match scoring, alert rules, pipeline analytics, workspaces, and API`,
    `- [Pricing](${SITE.url}/pricing): Local Scout ($99/mo) and Enterprise Hunter ($499/mo) plans`,
    `- [Book a demo](${SITE.url}/demo): request a live walkthrough`,
    `- [About](${SITE.url}/about): the company and founder`,
    '',
    '## Live country tender hubs',
    '',
    `- [Uganda tenders hub](${SITE.url}/uganda-tenders): live open ICT tenders and procurement guides for Uganda`,
    `- [Awarded ICT contracts in Uganda](${SITE.url}/uganda-tenders/awarded): interactive explorer of recent PPDA ICT contract awards`,
    `- [Kenya tenders](${SITE.url}/kenya-tenders): e-GP, PPIP live open ICT tenders, PPRA, ICTA, and AGPO rules`,
    `- [Rwanda tenders](${SITE.url}/rwanda-tenders): Umucyo, RPPA, Law No. 031/2022, and open donor ICT tenders`,
    `- [Tanzania tenders](${SITE.url}/tanzania-tenders): NeST, PPRA, and open donor ICT tenders`,
    '',
    '## Guides on East African public procurement & AI RFP software',
    '',
    ...posts.map((p) => `- [${p.title}](${SITE.url}/blog/${p.slug}): ${p.description}`),
    '',
    '## Optional',
    '',
    `- [Full LLM reference](${SITE.url}/llms-full.txt)`,
    `- [Blog index](${SITE.url}/blog)`,
    `- [RSS feed](${SITE.url}/blog/rss.xml)`,
    `- [Sitemap](${SITE.url}/sitemap.xml)`,
    `- [X (Twitter)](${SITE.twitter})`,
    `- [LinkedIn](${SITE.linkedin})`,
    '',
  ]

  return new NextResponse(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

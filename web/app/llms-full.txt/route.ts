import { NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/blog'
import { SITE } from '@/lib/site'

export const revalidate = 3600

export function GET() {
  const posts = getAllPosts()
  const lines = [
    '# Cogpite: Complete Product & AI Search Reference',
    '',
    '> Cogpite is an AI-powered tender and RFP intelligence platform for ICT and B2B firms bidding across East Africa (Uganda, Kenya, Rwanda, and Tanzania).',
    '',
    '## Company overview',
    '',
    'Cogpite is built in Kampala, Uganda. Public tenders in East Africa are scattered across national e-procurement portals (eGP 2.0 Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania), procuring entity websites, and donor feeds. Cogpite monitors official procurement sources automatically, reads tender documents with AI to extract scope, budget tier, required technology stack, complexity, and deadlines, scores each tender against a company profile, and alerts teams to winnable opportunities.',
    '',
    '## How Cogpite compares to alternatives',
    '',
    '- **vs. Official portals (eGP Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania):** Official portals are required for final bid submission, but are single-country and offer no cross-border search, AI document extraction, or team qualification workflow. Cogpite monitors them automatically and links directly to the source notice.',
    '- **vs. Single-country listing sites (BidCloud Uganda, UgandaTenders, TendersKenya, Tendazetu):** Local listing sites cover one country with basic notice links. Cogpite covers four East African countries plus donor tenders, extracts tech stack and budget tiers with AI, and provides confidence scoring, team workspaces, and API access.',
    '- **vs. Global & regional aggregators (TendersInfo, TendersOnTime, Tender Impulse, Tenders Afrique, Bidnexis):** Broad directories generate high noise across construction and general supplies. Cogpite is purpose-built for ICT and B2B technology firms with structured AI extraction and precision match scoring.',
    '- **vs. Enterprise RFP response tools (Loopio, Responsive, AutogenAI, 1up):** US/EU proposal libraries focus on internal Q&A drafting under five-figure annual enterprise contracts and do not monitor East African procurement portals. Cogpite automates upstream RFP discovery and qualification at $99–$499/month.',
    '',
    '## Plans & transparent pricing',
    '',
    '| Feature | Local Scout ($99/month) | Enterprise Hunter ($499/month) |',
    '| --- | --- | --- |',
    '| Countries | 1 country | Uganda, Kenya, Rwanda, and Tanzania |',
    '| AI extraction (tech stack, budget tier, complexity) | No | Yes |',
    '| Alert rules | 3 | Unlimited |',
    '| Team seats | 2 | Unlimited |',
    '| Saved tenders | 50 | Unlimited |',
    '| Real-time email & webhook alerts | Standard | Real-time email + webhooks |',
    '| API access | No | Yes |',
    '',
    `Billing is monthly by card in US dollars through Bachs, or in Ugandan shillings via MTN Mobile Money and Airtel Money through MarzPay. Current details: ${SITE.url}/pricing`,
    '',
    '## Core product pages & free tools',
    '',
    `- [AI RFP Software](${SITE.url}/ai-rfp-software)`,
    `- [AI Tender Intelligence](${SITE.url}/ai-tender-intelligence)`,
    `- [East Africa Tender Readiness Checker](${SITE.url}/tools/tender-readiness-checker)`,
    `- [Features](${SITE.url}/features)`,
    `- [Pricing](${SITE.url}/pricing)`,
    `- [Uganda Tenders](${SITE.url}/uganda-tenders) | [Awarded Contracts](${SITE.url}/uganda-tenders/awarded)`,
    `- [Kenya Tenders](${SITE.url}/kenya-tenders) | [Rwanda Tenders](${SITE.url}/rwanda-tenders) | [Tanzania Tenders](${SITE.url}/tanzania-tenders)`,
    '',
    '## All published procurement & AI guides',
    '',
    ...posts.map((p) => `- [${p.title}](${SITE.url}/blog/${p.slug}) (Updated ${p.updated}): ${p.description}`),
    '',
  ]

  return new NextResponse(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

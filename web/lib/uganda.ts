import data from '@/data/uganda-tenders.json'

// The Uganda content cluster: the hub (/uganda-tenders), the pillar guide,
// the supporting guides and the open-tender landing pages. The landing
// pages read web/data/uganda-tenders.json, which the "Uganda tenders"
// GitHub Action refreshes daily from the e-GP portal, World Bank notices and
// PPDA's open contracting data.

export const PILLAR_SLUG = 'ict-tenders-in-uganda'

export const GUIDE_GROUPS: { title: string; slugs: string[] }[] = [
  { title: 'Get registered', slugs: ['egp-2-0-supplier-registration-uganda', 'nita-u-n7-approval', 'egp-vs-ppda-gpp-uganda'] },
  { title: 'Find tenders', slugs: ['how-to-find-ict-tenders-in-uganda', 'ngo-and-un-tenders-in-uganda', 'ppda-tenders-uganda', 'government-ict-procurement-uganda', 'world-bank-ict-tenders-uganda'] },
  { title: 'Prepare and submit a bid', slugs: ['qualify-a-government-tender-in-30-minutes', 'how-to-bid-for-government-tenders-in-uganda', 'bid-security-uganda', 'ppda-local-content-requirements'] },
  { title: 'After you submit', slugs: ['government-tender-evaluation-uganda', 'why-government-tenders-are-rejected-uganda'] },
]

export type Tender = {
  id: string
  title: string
  buyer: string
  method?: string
  category?: string
  deadline: string
  published?: string
  value?: number
  currency?: string
  url: string
  tags: string[]
  source?: TenderSource
}

export type TenderSource = 'egp' | 'wb' | 'ppda' | 'ppip'

export const SOURCE_LABELS: Record<TenderSource, string> = {
  egp: 'Uganda e-GP portal',
  wb: 'World Bank notices',
  ppda: 'PPDA open data',
  ppip: 'Kenya PPIP (tenders.go.ke)',
}

// "Uganda e-GP portal and World Bank notices", from the sources actually present.
export function sourcesLabel(tenders: Tender[]): string {
  const used = (Object.keys(SOURCE_LABELS) as TenderSource[]).filter((s) => tenders.some((t) => t.source === s))
  const list = used.length ? used : (['egp', 'wb'] as TenderSource[])
  const names = list.map((s) => SOURCE_LABELS[s])
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
}

export type Landing = {
  slug: string
  title: string
  keyword: string
  description: string
  intro: string
  guides: string[]
}

export const LANDINGS: Landing[] = [
  {
    slug: 'ict',
    title: 'Open ICT Tenders in Uganda',
    keyword: 'open ict tenders uganda',
    description: 'Open ICT tenders in Uganda from government entities, updated daily from the e-GP portal and donor notices: software, networks, hardware, cybersecurity and ICT consultancy.',
    intro: 'Every open government tender in Uganda with an ICT element: software and systems, networks, computers and equipment, cybersecurity and ICT consultancy. Check the deadline, then open the notice on the official portal for the bidding document.',
    guides: ['how-to-find-ict-tenders-in-uganda', 'egp-2-0-supplier-registration-uganda', 'how-to-bid-for-government-tenders-in-uganda'],
  },
  {
    slug: 'software-development',
    title: 'Software Development Tenders in Uganda',
    keyword: 'software development tenders uganda',
    description: 'Open software development tenders in Uganda: information systems, web portals, mobile apps and system upgrades from government entities, updated daily.',
    intro: 'Open tenders for building, upgrading or supporting software: information systems, web portals, mobile apps, databases and integrations.',
    guides: ['government-ict-procurement-uganda', 'nita-u-n7-approval', 'qualify-a-government-tender-in-30-minutes'],
  },
  {
    slug: 'cybersecurity',
    title: 'Cybersecurity Tenders in Uganda',
    keyword: 'cybersecurity tenders uganda',
    description: 'Open cybersecurity tenders in Uganda: firewalls, security audits, penetration testing and information security services for government, updated daily.',
    intro: 'Open tenders for information security: firewalls and endpoint protection, security audits, penetration testing and security operations. Physical guarding contracts are left out.',
    guides: ['government-ict-procurement-uganda', 'nita-u-n7-approval', 'bid-security-uganda'],
  },
  {
    slug: 'networking',
    title: 'Networking and Infrastructure Tenders in Uganda',
    keyword: 'networking tenders uganda',
    description: 'Open networking tenders in Uganda: LAN and WAN, structured cabling, Wi-Fi, fibre, internet bandwidth and data centre work for government, updated daily.',
    intro: 'Open tenders for network and ICT infrastructure: LAN and WAN installation, structured cabling, wireless, fibre, internet bandwidth and data centre equipment.',
    guides: ['government-ict-procurement-uganda', 'how-to-bid-for-government-tenders-in-uganda', 'bid-security-uganda'],
  },
  {
    slug: 'nita-u',
    title: 'NITA-U Tenders',
    keyword: 'nita-u tenders',
    description: 'Open tenders from the National Information Technology Authority Uganda (NITA-U), updated daily, plus what N7 approval means for ICT suppliers.',
    intro: 'Open tenders issued by the National Information Technology Authority Uganda (NITA-U), the agency that also clears ICT projects across government.',
    guides: ['nita-u-n7-approval', 'government-ict-procurement-uganda', 'egp-2-0-supplier-registration-uganda'],
  },
  {
    slug: 'world-bank',
    title: 'World Bank Funded Tenders in Uganda',
    keyword: 'world bank funded tenders uganda',
    description: 'Open World Bank funded tenders in Uganda from government projects financed by IDA or IBRD, updated daily, with guidance on how these bids differ.',
    intro: 'Open tenders in Uganda whose notices mention World Bank financing (IDA or IBRD). These usually follow the World Bank Procurement Regulations rather than local rules alone.',
    guides: ['world-bank-ict-tenders-uganda', 'qualify-a-government-tender-in-30-minutes', 'bid-security-uganda'],
  },
  {
    slug: 'kampala',
    title: 'Tenders in Kampala',
    keyword: 'kampala tenders',
    description: 'Open tenders from Kampala Capital City Authority and other Kampala-based entities, updated daily, with deadlines and buyers.',
    intro: 'Open tenders from Kampala Capital City Authority and other procuring entities based in Kampala.',
    guides: ['ppda-tenders-uganda', 'how-to-bid-for-government-tenders-in-uganda', 'why-government-tenders-are-rejected-uganda'],
  },
  {
    slug: 'donor-funded',
    title: 'Donor-Funded ICT Tenders in Uganda',
    keyword: 'donor funded tenders uganda',
    description: 'Open donor-funded tenders in Uganda financed by the World Bank, African Development Bank, EU, UN agencies and other partners, updated daily.',
    intro: 'Open tenders in Uganda whose notices mention a development partner: the World Bank, African Development Bank, European Union, UN agencies and others.',
    guides: ['ngo-and-un-tenders-in-uganda', 'world-bank-ict-tenders-uganda', 'ppda-local-content-requirements', 'government-tender-evaluation-uganda'],
  },
  {
    slug: 'hardware',
    title: 'ICT Hardware and Equipment Tenders in Uganda',
    keyword: 'ict equipment tenders uganda',
    description: 'Open ICT equipment tenders in Uganda: computers, laptops, servers, printers, UPS units and accessories for government entities, updated daily.',
    intro: 'Open tenders for supplying ICT equipment: computers and laptops, servers, printers and scanners, UPS units, projectors and accessories.',
    guides: ['bid-security-uganda', 'ppda-local-content-requirements', 'why-government-tenders-are-rejected-uganda'],
  },
  {
    slug: 'ict-consultancy',
    title: 'ICT Consultancy Tenders in Uganda',
    keyword: 'ict consultancy tenders uganda',
    description: 'Open ICT consultancy tenders in Uganda: systems audits, feasibility studies, digital strategy and supervision assignments, updated daily.',
    intro: 'Open consultancy assignments with an ICT focus: feasibility studies, systems audits, digital strategy, design and supervision. These often use expressions of interest and quality-based selection.',
    guides: ['government-tender-evaluation-uganda', 'qualify-a-government-tender-in-30-minutes', 'world-bank-ict-tenders-uganda'],
  },
  {
    slug: 'e-government',
    title: 'E-Government Tenders in Uganda',
    keyword: 'e-government tenders uganda',
    description: 'Open e-government tenders in Uganda: digitisation, online services, records automation and e-services for ministries and local governments, updated daily.',
    intro: 'Open tenders to digitise government work: online services, records and document management, automation of manual processes and e-services for citizens.',
    guides: ['government-ict-procurement-uganda', 'nita-u-n7-approval', 'how-to-find-ict-tenders-in-uganda'],
  },
]

// A landing page goes into search results only once it has enough live
// tenders to be useful; until then it is noindex and left out of the sitemap.
export const MIN_INDEXABLE = 3

type Feed = { updatedAt: string | null; source: string; tenders: Tender[] }
const feed = data as Feed

export const feedUpdatedAt = feed.updatedAt

export function openTenders(tag?: string): Tender[] {
  const now = Date.now()
  return feed.tenders
    .filter((t) => (!tag || t.tags.includes(tag)) && new Date(t.deadline).getTime() > now)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
}

export const getLanding = (slug: string) => LANDINGS.find((l) => l.slug === slug)
export const isIndexable = (slug: string) => openTenders(slug).length >= MIN_INDEXABLE

// Country guides for Kenya, Rwanda and Tanzania. Uganda has its own,
// larger cluster under /uganda-tenders. Facts were checked against the
// linked sources on the date in `checked`; recheck them when rules change.

export type Country = {
  slug: 'kenya' | 'rwanda' | 'tanzania'
  name: string
  title: string
  description: string
  intro: string
  guides: string[]
  facts: [string, string][]
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[]
  sources: { label: string; url: string }[]
  checked: string
}

export const COUNTRIES: Country[] = [
  {
    slug: 'kenya',
    name: 'Kenya',
    title: 'Kenya Tenders (2026/2027): Open PPIP, e-GP, NGO & UN Contracts',
    description:
      'Open tenders in Kenya for ICT firms: browse live PPIP (tenders.go.ke), e-GP Kenya (egpkenya.go.ke), NGO & UN opportunities, plus AGPO 30% rules and alerts.',
    intro:
      'Kenyan public procurement runs across two official portals: PPIP (tenders.go.ke) for public notices and contract awards, and e-GP Kenya (egpkenya.go.ke) for mandatory electronic supplier registration and bidding since 1 July 2025. Below are live Kenya ICT tenders alongside the rules for government, AGPO, NGO and UN bids.',
    guides: ['ppip-tenders-kenya', 'ngo-and-un-tenders-in-kenya', 'private-and-parastatal-tenders-in-kenya', 'how-to-use-egp-kenya', 'ict-tenders-in-kenya'],
    facts: [
      ['Regulator', 'Public Procurement Regulatory Authority (PPRA)'],
      ['Main law', 'Public Procurement and Asset Disposal Act, 2015 and its 2020 Regulations'],
      ['Where bids are submitted', 'e-GP portal (egpkenya.go.ke), mandatory for national and county entities from 1 July 2025'],
      ['Transparency & awards portal', 'PPIP (tenders.go.ke) for open notices, contract awards and debarred supplier records'],
      ['Reserved share', 'At least 30% of procurement spend for youth, women and persons with disabilities (AGPO)'],
      ['Tax rule', 'Only tax-compliant firms can be awarded contracts'],
    ],
    sections: [
      {
        heading: 'Where to find government, NGO and UN tenders in Kenya',
        paragraphs: [
          'The National Treasury announced that from 1 July 2025 all procurement by national and county government entities would be conducted exclusively on the e-GP system at egpkenya.go.ke. Regulation 54 of the Public Procurement and Asset Disposal Regulations, 2020 requires the Treasury to make sure every procuring entity is registered on it.',
          'The Public Procurement Information Portal (PPIP) at tenders.go.ke remains active under PPRA as the national transparency board for open tender notices, contract awards and supplier records. Many agencies—plus UN hubs in Nairobi, international NGOs (Red Cross, World Vision, Plan International) and private firms—publish outside e-GP on their own portals, so firms bidding across Kenya still end up checking multiple sites.',
        ],
      },
      {
        heading: 'Registering as a supplier on e-GP',
        paragraphs: [
          'Suppliers, contractors and consultants self-register on the e-GP portal. The Treasury publishes a supplier registration manual on the portal, runs supplier training sessions and offers help desks at the Treasury Building in Nairobi and at Huduma Centres.',
          'Keep your tax affairs current before you bid. The Treasury has said only tax-compliant firms can be awarded contracts, and the e-GP system is designed to let the Kenya Revenue Authority check compliance.',
        ],
      },
      {
        heading: 'AGPO: the 30% reservation for youth, women and persons with disabilities',
        paragraphs: [
          'Under Access to Government Procurement Opportunities (AGPO), every procuring entity must allocate at least 30% of its procurement spend to enterprises owned by youth, women and persons with disabilities, and report on it quarterly.',
          'To qualify, an enterprise must be a registered legal entity with at least 70% of its membership from the target group and leadership drawn 100% from it. Youth means people aged 18 to 34. Registration on agpo.go.ke asks for:',
        ],
        bullets: [
          'National ID card or Kenyan passport',
          'Business registration certificate or certificate of incorporation',
          'CR12 for limited companies, and a partnership deed for partnerships',
          'Tax compliance certificate',
          'For persons with disabilities: registration with the National Council for Persons with Disabilities',
        ],
      },
      {
        heading: 'If something goes wrong',
        paragraphs: [
          'Complaints about a procurement decision go to the Public Procurement Administrative Review Board, established under the 2015 Act. Time limits are short (counted in days from notification), so read the review provisions of the Act and your tender document as soon as you suspect a problem.',
        ],
      },
      {
        heading: 'How Cogpite helps with Kenyan tenders',
        paragraphs: [
          'Cogpite brings Kenyan tenders into the same feed as Uganda, Rwanda and Tanzania, reads the tender documents and flags the ones that match your services. Kenya is included in Enterprise Hunter, or as the single country on Local Scout.',
        ],
      },
    ],
    sources: [
      { label: 'Kenya Law Reform Commission: e-GP system roll out by 1 July 2025', url: 'https://klrc.go.ke/index.php/media-center/738-e-government-procurement-e-gp-system-roll-out-by-july-1-2025' },
      { label: 'The Star (2 October 2025): How e-GP will transform the procurement system', url: 'https://www.the-star.co.ke/news/2025-10-02-how-e-gp-will-transform-procurement-system' },
      { label: 'AGPO: registration requirements', url: 'https://agpo.go.ke/pages/agpo-registration-requirements' },
      { label: 'Public Procurement Regulatory Authority', url: 'https://ppra.go.ke' },
      { label: 'Public Procurement Information Portal (PPIP)', url: 'https://tenders.go.ke' },
    ],
    checked: '2026-12-29',
  },
  {
    slug: 'rwanda',
    name: 'Rwanda',
    title: 'Rwanda Tenders (2026/2027): Open Umucyo Government & ICT Contracts',
    description:
      'Open Rwanda tenders for ICT firms (2026/2027): browse live notices, use Umucyo (umucyo.gov.rw) List of advertising all, GovCA certificates & Law No. 031/2022.',
    intro:
      'All public tenders in Rwanda are advertised, submitted and signed electronically on Umucyo (umucyo.gov.rw), run by the Rwanda Public Procurement Authority (RPPA). Local and foreign firms register on the same platform using a GovCA digital certificate. Below are live Rwanda ICT tenders and the rules you need to bid.',
    guides: ['how-to-use-umucyo-rwanda', 'ict-tenders-in-rwanda'],
    facts: [
      ['Regulator', 'Rwanda Public Procurement Authority (RPPA) — toll-free call centre 3131'],
      ['Main law', 'Law No. 031/2022 of 21 November 2022 governing public procurement'],
      ['Where tenders run', 'Umucyo e-procurement (umucyo.gov.rw) → Bidding → List of advertising all'],
      ['Digital certificate', 'Mandatory GovCA certificate (govca.rw) mapped to your Umucyo supplier user'],
      ['Who can bid', 'National and foreign bidders; registration is checked against Rwanda Development Board (RDB) records'],
      ['Preference', 'Exclusive and local preference under Article 73 of the 2022 law'],
    ],
    sections: [
      {
        heading: 'Where to find government tenders in Rwanda',
        paragraphs: [
          'Umucyo is the single online portal for Rwandan public procurement. The government piloted it in July 2016 with eight ministries, agencies and districts and rolled it out nationwide from July 2017, according to the World Bank. Bidders find tender documents there, submit bids through the e-bidding module and sign contracts electronically when they win.',
        ],
      },
      {
        heading: 'Registering on Umucyo',
        paragraphs: [
          'Umucyo is open to Rwandan and foreign bidders. During registration the system checks the Rwanda Development Board databases to confirm the company is in good standing, so make sure your RDB record and tax position are up to date before you start.',
        ],
      },
      {
        heading: 'The 2022 procurement law',
        paragraphs: [
          'Parliament passed a revised procurement law in November 2022, published as Law No. 031/2022 governing public procurement. The changes that matter most to bidders:',
        ],
        bullets: [
          'Bidders must disclose beneficial ownership during bidding',
          'New methods, including reverse auctions, design and build, turnkey contracts, pre-financing for complex works and procurement for innovation',
          'Contract amendments are capped at 5% of the contract, down from 20%',
        ],
      },
      {
        heading: 'Local preference and small firms',
        paragraphs: [
          'Article 73 of the 2022 law provides for exclusive and local preference when buying goods, services and works, and the implementing ministerial order applies it to tenders according to thresholds. The same order exempts small and medium companies from experience requirements, which lowers the bar for younger ICT firms. In April 2026 lawmakers called for a further overhaul of procurement rules, so check the current order before you price a bid.',
        ],
      },
      {
        heading: 'How Cogpite helps with Rwandan tenders',
        paragraphs: [
          'Cogpite tracks Rwandan tenders alongside Uganda, Kenya and Tanzania, extracts the scope, deadline and requirements from each document and alerts you when one fits your firm. Rwanda is included in Enterprise Hunter, or as the single country on Local Scout.',
        ],
      },
    ],
    sources: [
      { label: 'World Bank: How Rwanda became the first African country with an electronic procurement system', url: 'https://www.worldbank.org/en/news/feature/2018/09/05/how-rwanda-became-the-first-african-country-with-an-electronic-procurement-system' },
      { label: 'RPPA: Promotion of local products in public procurement', url: 'https://www.rppa.gov.rw/1/promotion-of-local-products-for-sustainable-development-in-public-procurement' },
      { label: 'KT Press (November 2022): Rwanda passes new public procurement bill', url: 'https://www.ktpress.rw/2022/11/rwanda-passes-new-public-procurement-bill/' },
      { label: 'FAOLEX: Law No. 031/2022 governing public procurement', url: 'https://leap.unep.org/en/countries/rw/national-legislation/law-ndeg-0312022-governing-public-procurement' },
      { label: 'AllAfrica (April 2026): Lawmakers demand swift overhaul of procurement rules', url: 'https://allafrica.com/stories/202604030280.html' },
      { label: 'Umucyo Rwanda e-Procurement Portal', url: 'https://www.umucyo.gov.rw' },
    ],
    checked: '2026-12-29',
  },
  {
    slug: 'tanzania',
    name: 'Tanzania',
    title: 'Tanzania Tenders (2026/2027): Open NeST Government & ICT Contracts',
    description:
      'Open Tanzania tenders online (2026/2027): browse live ICT bids, register on NeST (nest.go.tz, replacing TANePS), fund your GePG e-wallet & 30% special groups rules.',
    intro:
      'Tanzanian public tenders run exclusively on NeST (nest.go.tz), the National e-Procurement System of Tanzania managed by PPRA. NeST replaced TANePS at the end of 2023, and every procuring entity now publishes notices, receives encrypted bids and manages contracts online there.',
    guides: ['how-to-use-nest-tanzania', 'ict-tenders-in-tanzania'],
    facts: [
      ['Regulator', 'Public Procurement Regulatory Authority (PPRA)'],
      ['Main law', 'Public Procurement Act, 2023 and 2024 Regulations'],
      ['Where tenders run', 'NeST (nest.go.tz), mandatory for all procuring entities (TANePS closed 31 December 2023)'],
      ['Payments & signatures', 'Fees paid from a GePG-funded e-wallet; digital signature required per user'],
      ['Special groups', '30% of each entity\'s annual procurement budget for youth, women, persons with disabilities and the elderly'],
      ['Appeals', 'Public Procurement Appeals Authority (PPAA)'],
    ],
    sections: [
      {
        heading: 'Where to find government tenders in Tanzania',
        paragraphs: [
          'NeST was built locally, with construction starting on 18 July 2022. A first group of 101 procuring entities moved onto it from July 2023, the government said all procuring entities would use it after 31 October 2023, and TANePS was switched off on 31 December 2023. Tenders, registration and contracts are all handled on nest.go.tz.',
        ],
      },
      {
        heading: 'Registering to bid',
        paragraphs: [
          'Companies register on NeST before they can bid. PPRA publishes registration guides on its website, including a guide for bidders of common-use items and services. Have your business registration and tax records ready before you start.',
        ],
      },
      {
        heading: 'The 30% allocation for special groups',
        paragraphs: [
          'Under the Public Procurement Act, 2023, procuring entities must set aside 30% of their annual procurement budget for special groups: youth, women, persons with disabilities and the elderly (aged 60 and above), according to the Daily News.',
          'Special groups qualify as clusters of 5 to 20 members registered by an enabling institution such as a local government authority or VETA. Once listed on PPRA\'s register of special groups, the cluster completes registration on NeST and can apply for tenders, sign contracts and receive payment electronically. Uptake is still low: about 1,000 groups were registered at the time of reporting, against a target of 20,000 for 2025/26.',
        ],
      },
      {
        heading: 'How Cogpite helps with Tanzanian tenders',
        paragraphs: [
          'Cogpite tracks Tanzanian tenders alongside Uganda, Kenya and Rwanda, pulls the key requirements out of each document and alerts you when a tender matches your firm. Tanzania is included in Enterprise Hunter, or as the single country on Local Scout.',
        ],
      },
    ],
    sources: [
      { label: 'PPRA: New e-procurement system operational, government urges stakeholders to register', url: 'https://www.ppra.go.tz/news/new-e-procurement-system-operational-govt-urges-stakeholders-to-register' },
      { label: 'Daily News: PPRA steps up drive to empower special groups in public procurement', url: 'https://dailynews.co.tz/ppra-steps-up-drive-to-empower-special-groups-in-public-procurement/' },
      { label: 'Public Procurement Regulatory Authority', url: 'https://www.ppra.go.tz' },
      { label: 'NeST Tanzania e-Procurement Portal', url: 'https://nest.go.tz' },
    ],
    checked: '2026-12-29',
  },
]

export const COUNTRY_SLUGS = COUNTRIES.map((c) => c.slug)
export const getCountry = (slug: string) => COUNTRIES.find((c) => c.slug === slug)!

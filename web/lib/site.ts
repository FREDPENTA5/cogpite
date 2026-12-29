// One place for the business details every page and every piece of
// structured data uses. Keep them identical everywhere: search engines
// trust a site name and address more when every page agrees.
export const SITE = {
  name: 'Cogpite',
  url: 'https://cogpite.com',
  domain: 'cogpite.com',
  // Google's documented link for adding a site to a reader's favorites. It
  // takes the bare domain: Google does not accept a folder such as /blog.
  favoritesUrl: 'https://www.google.com/preferences/favorites?q=cogpite.com',
  email: 'hello@cogpite.com',
  city: 'Kampala',
  // Google Analytics 4 measurement ID. Until Cogpite has its own data stream this
  // is kewicare.com's ID, so both sites are read together and reports tell them
  // apart by Hostname. Set NEXT_PUBLIC_GA_ID in Vercel to switch to a stream of
  // its own without a code change.
  gaId: process.env.NEXT_PUBLIC_GA_ID || 'G-98FLEWZEX5',
  // Amplitude browser keys are public: they can send events but not read data.
  amplitudeKey: process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY || 'f1afafd33cf23cf062ff757a3aae2d07',
  country: 'Uganda',
  countryCode: 'UG',
  twitter: 'https://twitter.com/cogpite',
  twitterHandle: '@cogpite',
  linkedin: 'https://linkedin.com/company/cogpite',
  logo: 'https://cogpite.com/cogpite-logo-1000px.png',
  ogImage: '/og-image.png',
  description:
    'AI-powered procurement intelligence for East African ICT firms. Discover, qualify and win government and donor tenders in Uganda, Kenya, Rwanda and Tanzania.',
} as const

export const DEFAULT_OG_IMAGES = [
  {
    url: '/og-image.png',
    width: 1200,
    height: 630,
    alt: 'Cogpite | AI for Procurement',
  },
]

export const PLANS = [
  {
    id: 'LOCAL_SCOUT',
    name: 'Local Scout',
    price: 99,
    blurb: 'For small firms bidding in one market.',
    cta: 'Start with Local Scout',
    href: '/signup?plan=local',
    features: [
      'Tender search with standard filters (budget and deadline)',
      'One country of coverage, for example Uganda',
      '3 alert rules',
      '2 team seats',
      'Save up to 50 tenders',
      'Deadline tracking',
    ],
  },
  {
    id: 'ENTERPRISE_HUNTER',
    name: 'Enterprise Hunter',
    price: 499,
    blurb: 'For firms chasing contracts across East Africa.',
    cta: 'Upgrade to Hunter',
    href: '/signup?plan=enterprise',
    features: [
      'Everything in Local Scout',
      'All East African portals: Uganda, Kenya, Rwanda, Tanzania',
      'AI extraction of tech stack, budget tier and complexity',
      'Real-time email and webhook alerts',
      'Unlimited alert rules, team seats and saved tenders',
      'API access',
      'Priority support',
    ],
  },
] as const

export const abs = (path: string) => (path.startsWith('http') ? path : `${SITE.url}${path}`)

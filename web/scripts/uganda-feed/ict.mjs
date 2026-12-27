// Decides whether a notice or contract title is ICT work and which landing
// pages (web/lib/uganda.ts slugs) it belongs on. Shared by every source.

const has = (text, words) => words.some((w) => new RegExp(`(^|[^a-z0-9])${w}($|[^a-z0-9])`, 'i').test(text))

export const RULES = {
  ict: ['ict', 'information technology', 'information and communication', 'computers?', 'laptops?', 'software', 'hardware', 'networks?', 'networking', 'servers?', 'cyber\\w*', 'data cent(?:re|er)s?', 'erp', 'website', 'web portal', 'internet', 'lan', 'wan', 'wi-?fi', 'e-?government', 'e-?services', 'management information systems?', 'mis', 'database', 'cloud', 'biometric\\w*', 'cctv', 'telecom\\w*', 'ups', 'unified threat management', 'data warehouse', 'data lake', 'business intelligence', 'pbx', 'ip-?pbx', 'voip', 'ip telephony', 'access control', 'video conferencing', 'audio[- ]visual', 'digital transformation', 'microsoft 365', 'office 365', 'cloud-?based', 'saas', 'oracle'],
  'software-development': ['software', 'mobile app\\w*', 'web portal', 'website', 'web-?based', 'erp', 'management information systems?', 'information systems?', 'system development', 'e-?services', 'database', 'data warehouse', 'data lake', 'business intelligence', 'analytics implementation', 'analytics platform', 'cloud-?based', 'saas', 'crm', 'hrmis', 'ifms', 'payroll system', 'billing system', 'time (?:and|&) attendance', 'workflow system', 'microsoft 365', 'office 365', 'oracle'],
  cybersecurity: ['cyber\\w*', 'information security', 'penetration test\\w*', 'security audit', 'firewalls?', 'antivirus', 'anti-virus', 'siem', 'iso 27001', 'vulnerability', 'unified threat management', 'utm', 'endpoint security', 'endpoint protection', 'security operations', 'ddos', 'edr', 'xdr', 'dlp', 'pam', 'pki', 'ssl', 'tls'],
  networking: ['networks?', 'networking', 'lan', 'wan', 'wi-?fi', 'cabling', 'routers?', 'switches', 'fib(?:re|er)', 'connectivity', 'vsat', 'internet', 'bandwidth', 'pbx', 'ip-?pbx', 'voip', 'ip telephony', 'sd-?wan', 'mpls', 'vpn', 'access points?', 'structured cabling', 'nas', 'network attached storage'],
  hardware: ['computers?', 'laptops?', 'desktops?', 'servers?', 'printers?', 'tablets?', 'projectors?', 'ups', 'scanners?', 'hardware', 'ict equipment', 'data storage', 'storage devices?'],
  'e-government': ['e-?government', 'e-?services', 'digiti[sz]\\w*', 'online systems?', 'records management', 'document management', 'automation', 'e-?payment', 'e-?citizen'],
  'world-bank': ['world bank', 'international development association', 'ibrd'],
  'donor-funded': ['world bank', 'international development association', 'ibrd', 'african development bank', 'afdb', 'undp', 'unicef', 'usaid', 'european union', 'giz', 'donor\\w*', 'development partners?'],
}

// Phrases that contain an ICT word but are not ICT work. They are blanked
// out before the keyword rules run, so "road network" or "desktop calendars"
// cannot make a tender look like ICT, while a title that also names real
// ICT items ("computers, toner and cartridges") still matches on those.
const NOT_ICT = [
  // Water and power projects describe household hookups this way.
  /\blast[\s-]+mile\s+connectivity\b/gi,
  /\b(?:road|roads|water|power|electricity|electrical|irrigation|sewer(?:age)?|distribution|transmission|drainage|pipe|pipeline|rail|railway|transport|supply|market|highway|street|feeder)\s+networks?\b/gi,
  /\bnetworks?\s+of\s+(?:roads?|water|pipes?)\b/gi,
  /\b(?:building|plumbing|electrical|paints?|ironmongery|agricultural|timber|construction)\s+(?:materials?\s*(?:,|and|&)\s*)?hardware\b/gi,
  /\bhardware\s+(?:stores?|shops?)\b/gi,
  /\b(?:proposed\s+)?(?:construction|rehabilitation|renovation|completion|erection|building)\s+of\s+[^.;]{0,60}?\bcomputer\s+lab(?:oratory)?(?:\s+block)?\b/gi,
  /\b(?:desk|desktop|wall|table|office)\s+(?:&\s*|and\s+)?(?:desk|desktop|wall)?\s*(?:calendars?|diar(?:y|ies)|organi[sz]ers?)\b/gi,
  /\b(?:toner|cartridges?|ink|staple\w*)\b[^.;]{0,60}?\b(?:printers?|photocopiers?|copiers?|scanners?)\b/gi,
  /\b(?:printers?|photocopiers?|copiers?)\s+(?:toners?|cartridges?|ink)\b/gi,
  /\b(?:baggage|luggage|body|x-?ray|metal)\s+(?:scanners?|detectors?)\b/gi,
  /\b(?:pick|follow|set|start|clean|check|make|top)[\s-]+ups?\b/gi,
  // A newspaper advert for a bid notice is not the ICT work the notice is about.
  /\bpublication\s+of\s+(?:a\s+|the\s+)?(?:bid|tender|procurement)\s+notices?\b.*$/gi,
  /\b(?:calendars?|diar(?:y|ies)|stationery|toner|cartridges?|staple\w*|photocopy|photocopying|printing paper)\b/gi,
]

const clean = (text) => NOT_ICT.reduce((t, re) => t.replace(re, ' '), text)

// Returns [] when the text has no ICT signal, otherwise the matching tags
// (always including "ict").
export function tagsFor({ title, description, buyer, category, country = 'uganda' }) {
  const text = clean(`${title ?? ''} ${description ?? ''} ${category ?? ''}`.toLowerCase())
  const tags = new Set()
  for (const [tag, words] of Object.entries(RULES)) if (has(text, words)) tags.add(tag)
  if (country === 'uganda') {
    if (/nita-?u|national information technology authority/i.test(buyer ?? '')) tags.add('nita-u')
    if (/kampala|kcca/i.test(`${buyer ?? ''} ${title ?? ''}`)) tags.add('kampala')
  }
  if (/consult/i.test(text.replace(/non[-\s]?consult\w*/g, ' ')) && tags.size > 0) tags.add('ict-consultancy')
  // "world-bank" or "kampala" alone is not ICT, so require a real ICT signal.
  const ictSignal = ['ict', 'software-development', 'cybersecurity', 'networking', 'hardware', 'e-government', 'nita-u'].some((t) => tags.has(t))
  if (!ictSignal) return []
  tags.add('ict')
  return [...tags]
}

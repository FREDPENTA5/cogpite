/**
 * Turns long procurement titles into names a person can scan, and works out what kind of
 * work a tender is. Both read the title only, which unpaid workspaces can already see.
 */
import { tidy } from "./title";

export type Kind = "cybersecurity" | "networking" | "digitisation" | "software" | "hardware" | "consultancy" | "other";

// Same words as api/app/matching/fit.py, most specific first: a tile shows one kind.
const KINDS: [Kind, RegExp][] = [
  ["cybersecurity", /\b(?:cyber\w*|security (?:audit|software|operations?)|penetration|firewalls?|antivirus|siem|soc|pki|public key|endpoint|vulnerability|information security|ddos)\b/i],
  ["digitisation", /\b(?:digiti[sz]\w*|records management|document management|archiv\w*|e-government|e-services?|automation)\b/i],
  ["networking", /\b(?:networks?|networking|lan|wan|wi-?fi|switches|routers?|cabling|fib(?:re|er)|internet|bandwidth|wireless|pbx|voip)\b/i],
  ["consultancy", /\b(?:consultan\w*|advisory|feasibility|ict audit|systems audit|strategy)\b/i],
  ["software", /\b(?:software|system|erp|website|portal|applications?|mobile app|database|platform|licen[cs]es?|microsoft|oracle|saas)\b/i],
  ["hardware", /\b(?:computers?|laptops?|desktops?|servers?|printers?|tablets?|projectors?|scanners?|ups|hardware|equipment|storage)\b/i],
];

export const KIND_LABEL: Record<Kind, string> = {
  cybersecurity: "Cybersecurity", networking: "Networks", digitisation: "Digitisation",
  software: "Software", hardware: "Hardware", consultancy: "Consultancy", other: "Other",
};

export function kindOf(title: string): Kind {
  // Furniture for a security centre is not security work.
  if (/\b(?:furniture|refurbishment)\b/i.test(title)) return "other";
  return KINDS.find(([, words]) => words.test(title))?.[0] ?? "other";
}

const VERB = "(?:supply|delivery|installation|configuration|integration|testing|training|commissioning|design|implementation|deployment|optimi[sz]ation|support|maintenance|procurement|provision|acquisition|development|capacity building|maintenance support)";
const LEADING = [
  /^\s*(?:re-?advertisement|re-?tender)\s*[:\-–]\s*/i,
  /^\s*(?:(?:re-?)?tender|request for (?:proposals?|quotations?)|expression of interest|eoi|rfp|rfq)\s+(?:for\s+)?(?:the\s+)?/i,
  // "Supply, delivery and installation of ..." says how, not what.
  new RegExp(`^\\s*${VERB}(?:\\s*(?:,|and|&)\\s*(?:and\\s+)?${VERB})*\\s+(?:services?\\s+)?(?:(?:of|for)\\s+)?(?:the\\s+)?`, "i"),
  /^\s*(?:consultancy services|services)\s+(?:for|to)\s+(?:the\s+)?/i,
  /^\s*(?:an?|the|works for)\s+/i,
];
const TRAILING = [
  /\s*\((?:framework|three|lot)[^)]*\)\s*$/i,
  /\s+under\s+(?:a\s+)?framework.*$/i,
  /\s+for a period of.*$/i,
  /:\s*lot\s*1\b.*$/i,
  /[\s.]+$/,
];
// Cut here only while the name is still long, working back from the end, so
// "Firewall for the data centre" survives and "Services for X for the Office of Y" keeps X.
const LONG_TAIL = [/^(.*\S)\s+(?:for|at)\s+.*$/i, /^(.*\S)\s+(?:for|at)\s+.*$/i, /^([^,]*),.*$/, /^(.*?)\s+(?:with|and associated)\s+.*$/i];

/** `buyer` is shown beside the name, so "... for <buyer>" is dropped from it. */
export function shortName(title: string, buyer?: string | null): string {
  let name = title.replace(/_/g, " ").replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ").trim();
  // Uganda e-GP nests "Category - Sub category - THE ACTUAL THING" and "Category - the thing".
  const parts = name.split(/\s+[-–]\s+/);
  if (parts.length > 1 && /^(?:information technology|ict |computer programming)/i.test(parts[0])) {
    const last = parts[parts.length - 1];
    name = /^combined with/i.test(last) ? last.replace(/^combined with\s*\(?|\)\s*$/gi, "") : last;
  }
  for (let pass = 0; pass < 2; pass++) for (const re of LEADING) name = name.replace(re, "");
  for (const re of TRAILING) name = name.replace(re, "");
  if (buyer) {
    const escaped = buyer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const cut = name.replace(new RegExp(`\\s+(?:for|at)\\s+(?:the\\s+)?${escaped}$`, "i"), "");
    if (cut.length >= 8) name = cut;
  }
  name = name.replace(/(\d+)\s*\((?:one|two|three|four|five|six|seven|eight|nine|ten)\)/gi, "$1")
    .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\s*\((\d+)\)/gi, "$1");
  // Specifications and add-ons are for the tender's own page. Cut them only while the name is long.
  for (const re of [/\s*\([^)]*\)/g, /\s+\/\s+.*$/, /\s+and\s+(?:a|an)\s+.*$/i, /\s+and\s+(?:technology tools|related \w+|associated \w+|accessories)$/i]) {
    if (name.length <= 48) break;
    const cut = name.replace(re, "").trim();
    if (cut.length >= 16) name = cut;
  }
  for (const re of LONG_TAIL) {
    if (name.length <= 52) break;
    const cut = name.replace(re, "$1");
    if (cut.length >= 16) name = cut;
  }
  name = name.replace(/,\s*support$/i, "");
  if (name.length < 8) name = title.trim();
  name = tidy(name)
    .replace(/\b(Ict|Ip|Cctv|Ddos|Gps|Pki|Waf|Adc|Erp|Lan|Wan|Ups|Soc)\b/g, (w) => w.toUpperCase())
    .replace(/\bDDOS\b/g, "DDoS");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Kenyan notices are often all capitals. Title case keeps names like hospitals readable.
const ACRONYMS = new Set(["ICT", "IT", "LAN", "WAN", "UPS", "ERP", "CCTV", "PC"]);
const SMALL = new Set(["and", "of", "for", "the", "to", "at", "in", "on", "with", "a", "an"]);

export function tidy(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title.replace(/[A-Z']+/g, (word, at: number) => {
    if (ACRONYMS.has(word)) return word;
    const lower = word.toLowerCase();
    return at > 0 && SMALL.has(lower) ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}


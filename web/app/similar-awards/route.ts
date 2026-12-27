import { NextResponse, type NextRequest } from "next/server";
import { allAwards } from "@/lib/awards";
import { tagsFor } from "@/scripts/uganda-feed/ict.mjs";

// Past Uganda ICT contracts of the same kind as a tender title, from the public PPDA awards data.
const KINDS = ["software-development", "cybersecurity", "networking", "hardware", "e-government", "ict-consultancy"];

export function GET(request: NextRequest) {
  const title = (request.nextUrl.searchParams.get("title") ?? "").slice(0, 300);
  const kinds = (tagsFor({ title, description: "", buyer: "", category: "" }) as string[]).filter((t) => KINDS.includes(t));
  const words = new Set(title.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  ["supply", "delivery", "installation", "commissioning", "provision", "procurement", "services"].forEach((w) => words.delete(w));

  const similar = allAwards()
    .filter((a) => a.currency === "UGX" && a.amount > 0 && a.tags.some((t) => kinds.includes(t)))
    .map((a) => ({ a, shared: (a.title.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length }))
    .filter((x) => x.shared > 0)
    .sort((x, y) => y.shared - x.shared || y.a.date.localeCompare(x.a.date))
    .slice(0, 5)
    .map(({ a }) => ({ id: a.id, title: a.title, buyer: a.buyer, supplier: a.suppliers[0] ?? null, amount: a.amount, date: a.date }));

  return NextResponse.json({ awards: similar });
}

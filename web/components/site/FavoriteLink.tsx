import { Star } from 'lucide-react'
import { SITE } from '@/lib/site'

// Google lets readers add a whole site (a domain or subdomain, never a
// folder such as /blog) to their favorites, so Cogpite shows up more often
// in their Top Stories and AI answers. This is Google's documented link
// format, so it works with Next page transitions and loads no third-party
// script. The link always points at the domain, wherever it is placed.
export default function FavoriteLink({ className = '' }: { className?: string }) {
  return (
    <aside className={`rounded-2xl ring-1 ring-slate-200 p-5 md:p-6 flex flex-col sm:flex-row sm:items-center gap-4 ${className}`}>
      <div className="flex-1">
        <h2 className="text-[16px] font-semibold text-[#111] tracking-tight mb-1">Keep Cogpite in your Google results</h2>
        <p className="text-[14px] text-slate-600 leading-relaxed">
          Add Cogpite to your Google favorites and our new tender guides appear more often in your Top Stories and AI answers.
        </p>
      </div>
      <a
        href={SITE.favoritesUrl}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#111] px-5 py-2.5 text-[14px] text-white hover:bg-black"
      >
        <Star className="h-4 w-4" aria-hidden="true" />
        Add to Google favorites
      </a>
    </aside>
  )
}

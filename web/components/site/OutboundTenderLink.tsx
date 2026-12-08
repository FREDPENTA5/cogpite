'use client'

import { track } from '@/lib/analytics'

export default function OutboundTenderLink({
  href,
  title,
  source,
  country,
  buyer,
}: {
  href: string
  title: string
  source?: string
  country: string
  buyer: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener nofollow"
      className="hover:underline"
      onClick={() => track('tender_outbound_click', { source: source ?? 'unknown', country, buyer: buyer.slice(0, 80) })}
    >
      {title}
    </a>
  )
}

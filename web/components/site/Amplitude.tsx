'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import * as amplitude from '@amplitude/analytics-browser'
import { SITE } from '@/lib/site'

let started = false

// Production only, like Google Analytics. Amplitude's own page URL capture is off
// because reset and sign-in links carry tokens; only the path is sent.
export default function Amplitude() {
  const pathname = usePathname()

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return
    if (!started) {
      started = true
      amplitude.init(SITE.amplitudeKey, {
        autocapture: {
          attribution: true,
          sessions: true,
          pageViews: false,
          pageUrlEnrichment: false,
          formInteractions: false,
          fileDownloads: false,
          elementInteractions: false,
        },
      })
    }
    amplitude.track('Page Viewed', { path: pathname })
  }, [pathname])

  return null
}

'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackAmplitude } from '@/lib/analytics'

// Production only, like Google Analytics. Only the path is sent so reset and
// sign-in tokens in query strings or hashes are never captured.
export default function Amplitude() {
  const pathname = usePathname()

  useEffect(() => {
    trackAmplitude('Page Viewed', { path: pathname })
  }, [pathname])

  return null
}

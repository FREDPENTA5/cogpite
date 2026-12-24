// Sends analytics events to both Google Analytics 4 and Amplitude.
// Does nothing where scripts are not loaded (local work, previews, blocked scripts),
// so it is always safe to call.
import * as amplitude from '@amplitude/analytics-browser'
import { SITE } from '@/lib/site'

type Params = Record<string, string | number | boolean>
type Gtag = (...args: unknown[]) => void

let amplitudeStarted = false

// Production only, like Google Analytics. Amplitude's own page URL capture is off
// because reset and sign-in links carry tokens; only explicit paths and events are sent.
export function initAmplitude(): boolean {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') return false
  if (!SITE.amplitudeKey) return false
  if (!amplitudeStarted) {
    amplitudeStarted = true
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
  return true
}

export function trackAmplitude(event: string, params: Params = {}) {
  try {
    if (!initAmplitude()) return
    amplitude.track(event, params)
  } catch {
    // Analytics must never break the page.
  }
}

export function track(event: string, params: Params = {}) {
  trackAmplitude(event, params)

  try {
    const send = () => {
      const gtag = (window as unknown as { gtag?: Gtag }).gtag
      if (!gtag) return false
      gtag('event', event, params)
      return true
    }
    if (send()) return
    // The snippet loads after the page does. An event fired right after a redirect, such as a
    // Google sign up, waits for it for a few seconds instead of being lost.
    let tries = 0
    const timer = setInterval(() => {
      if (send() || ++tries >= 20) clearInterval(timer)
    }, 250)
  } catch {
    // Analytics must never break the page.
  }
}

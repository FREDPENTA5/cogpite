// Sends a Google Analytics 4 event. Does nothing where the snippet is not
// loaded (local work, previews, blocked scripts), so it is always safe to call.
type Params = Record<string, string | number | boolean>
type Gtag = (...args: unknown[]) => void

export function track(event: string, params: Params = {}) {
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

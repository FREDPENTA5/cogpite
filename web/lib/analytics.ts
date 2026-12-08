// Sends a Google Analytics 4 event. Does nothing where the snippet is not
// loaded (local work, previews, blocked scripts), so it is always safe to call.
type Params = Record<string, string | number | boolean>

export function track(event: string, params: Params = {}) {
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void }
    w.gtag?.('event', event, params)
  } catch {
    // Analytics must never break the page.
  }
}

// Small text helpers shared by the sources.
export const decode = (s) =>
  String(s ?? '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

export const iso = (v) => {
  const t = Date.parse(v ?? '')
  return Number.isNaN(t) ? undefined : new Date(t).toISOString()
}

// Uganda is UTC+3 all year. A deadline given only as a date closes at the
// end of that day, Kampala time.
export const endOfDayKampala = (yyyyMmDd) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd ?? '')) return undefined
  return iso(`${yyyyMmDd}T23:59:59+03:00`)
}

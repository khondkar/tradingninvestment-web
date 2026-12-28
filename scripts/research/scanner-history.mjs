// The full traces are compact (eight significant digits). Preserve the more
// precise endpoint prices used in annual and rolling returns when available.
export function savedCloses(traces, performance, ticker) {
  const series = traces.funds[ticker]
  if (!series) return new Map()
  const endpoints = performance.funds[ticker]
  const rows = new Map()
  series.closes.forEach((value, i) => {
    if (value == null) return
    const day = traces.dates[series.offset + i]
    rows.set(day, endpoints?.[day] ?? value)
  })
  return rows
}

export function agrees(a, b) {
  return Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0 &&
    Math.abs(a - b) <= Math.max(0.000005, Math.abs(b) * 0.0000006)
}

// A split or a long outage can leave the old series on a different price
// basis. In that case request full history instead of splicing the two.
export function appendCloses(saved, recent, quote) {
  const rows = Object.entries(recent).sort(([a], [b]) => a.localeCompare(b))
  if (!rows.length || rows.some(([day, value]) =>
    !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(value) || value <= 0
  )) throw Error('invalid daily closes')
  const [end, last] = rows.at(-1)
  const previous = [...saved.keys()].at(-1)
  if (end !== quote?.sessionDate || !agrees(last, quote.price) || end < previous)
    throw Error('daily closes disagree with quote or regress in time')
  if (!previous || !Object.hasOwn(recent, previous)) return null
  const merged = new Map(saved)
  let prior = previous
  for (const [day, close] of rows) {
    if (day <= previous) {
      if (saved.has(day) && !agrees(close, saved.get(day))) return null
      continue
    }
    if (Date.parse(day) - Date.parse(prior) > 14 * 86400000) return null
    merged.set(day, close)
    prior = day
  }
  return merged
}

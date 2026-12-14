export const measures = ['total_return', 'real_total_return', 'price_return'] as const
export type Measure = typeof measures[number]
export type Observation = Record<Measure, number> & { year: number; is_ytd: boolean }
export const holdingPeriods = [1, 5, 10, 15, 20, 30] as const

// A partial period must never displace a complete year in a trailing or rolling return.
export function completeYears<T extends Observation>(data: T[]): T[] {
  const rows = data.filter(row => !row.is_ytd).sort((a, b) => a.year - b.year)
  if (!rows.length) throw new Error('No complete calendar years')
  for (const [i, row] of rows.entries()) {
    if (row.year !== rows[0].year + i || !Number.isInteger(row.year)) throw new Error('Invalid calendar year sequence')
    if (measures.some(key => !Number.isFinite(row[key]) || row[key] < -100)) throw new Error('Invalid annual return in ' + row.year)
  }
  return rows
}

export function summarize(rows: Observation[], key: Measure) {
  if (!rows.length) throw new Error('Empty period')
  const multiple = rows.reduce((wealth, r) => wealth * (1 + r[key] / 100), 1)
  return {
    mean: rows.reduce((sum, r) => sum + r[key], 0) / rows.length,
    cagr: rows.length === 1 ? rows[0][key] : (multiple ** (1 / rows.length) - 1) * 100,
    multiple,
  }
}

export function median(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b)
  const mid = Math.floor(ordered.length / 2)
  return ordered.length % 2 ? ordered[mid] : (ordered[mid - 1] + ordered[mid]) / 2
}

// Input has already passed completeYears. Move the start by one calendar year at a time.
export function rolling(rows: Observation[], length: number) {
  if (!Number.isInteger(length) || length < 1 || length > rows.length) throw new Error('Invalid holding period')
  return rows.slice(length - 1).map((last, i) => {
    const slice = rows.slice(i, i + length)
    return {
      start: slice[0].year, end: last.year,
      price_return: summarize(slice, 'price_return').cagr,
      total_return: summarize(slice, 'total_return').cagr,
      real_total_return: summarize(slice, 'real_total_return').cagr,
    }
  })
}

// Compound each path independently. The wealth gap includes the later
// returns on reinvested dividends, and can shrink in a falling market.
export function dividendPath(rows: Observation[], principal = 10000) {
  let price = principal, total = principal
  return rows.map(row => {
    price *= 1 + row.price_return / 100
    total *= 1 + row.total_return / 100
    const gap = total - price
    return { year: row.year, price, total, gap, share: total > 0 ? 100 * gap / total : null }
  })
}

// A single investment held through each successively later December.
// Pass the same validated complete calendar years used by rolling().
export function fromInception(rows: Observation[]) {
  let price = 1, total = 1, real = 1
  return rows.map((row, i) => {
    price *= 1 + row.price_return / 100
    total *= 1 + row.total_return / 100
    real *= 1 + row.real_total_return / 100
    const annualized = (value: number) => (value ** (1 / (i + 1)) - 1) * 100
    return {
      start: rows[0].year, end: row.year,
      price_return: annualized(price), total_return: annualized(total), real_total_return: annualized(real),
    }
  })
}

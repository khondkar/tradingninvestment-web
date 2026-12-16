export type Observation = { year: number, value: number }

export const distributionColors = { gain: '#00623e', loss: '#b34740', mode: '#1964cf' } as const

type YearEnd = { date: string, cpi: number, close: number, xcmp?: number }

export function adjustedReturns(ends: YearEnd[]) {
  return ends.slice(1).map((row, index) => {
    const previous = ends[index]
    const year = Number(row.date.slice(0,4))
    const ratio = row.cpi / previous.cpi
    const price = row.close / previous.close
    const gross = row.xcmp && previous.xcmp ? row.xcmp / previous.xcmp : undefined
    return {
      year, partial: row.date.slice(5,7) !== '12',
      price: (price - 1) * 100, realPrice: (price / ratio - 1) * 100,
      inflation: (ratio - 1) * 100,
      total: gross == null ? undefined : (gross - 1) * 100,
      real: gross == null ? undefined : (gross / ratio - 1) * 100,
    }
  }).reverse()
}

// Bin unrounded returns. A value on the boundary belongs to the bar on its right.
export function distribution(rows: Observation[], width: number) {
  if (!rows.length) return []
  const indices = rows.map(r => Math.floor(r.value / width))
  const first = Math.min(...indices), last = Math.max(...indices)
  const bins = Array.from({length: last - first + 1}, (_, i) => ({
    lo: (first + i) * width, hi: (first + i + 1) * width, years: [] as Observation[],
  }))
  rows.forEach((row, i) => bins[indices[i] - first].years.push(row))
  return bins
}

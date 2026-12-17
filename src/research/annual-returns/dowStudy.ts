import type { IndexPoint } from './nasdaqStudy'

// The independent Dow and Nasdaq refreshes can finish in either order. Use
// complete common sessions only and never join across a hole in the history.
export function dowStudy(prices: IndexPoint[], recent: IndexPoint[], through: string) {
  const prior = prices.filter(p => p.date <= through)
  if (!prior.length || !recent.length || recent.at(-1)?.date !== through)
    throw Error('Unexpected Dow comparison dates')
  const last = prior.at(-1)!.date
  const overlap = recent.findIndex(p => p.date === last)
  if (overlap === -1) return prior
  for (const [i, point] of recent.entries()) {
    if ((i && recent[i-1].date >= point.date) ||
        ![point.dow,point.nasdaq,point.sp500].every(v=>Number.isFinite(v) && v > 0))
      throw Error('Invalid Dow comparison prices on ' + point.date)
  }
  return [...prior, ...recent.slice(overlap + 1)]
}

export function parseDia(csv: string, through: string) {
  const [header,...lines] = csv.trim().split(/\r?\n/)
  if (header !== 'Date,AdjustedClose' || !lines.length) throw Error('Invalid DIA history')
  const result = lines.map((line, i) => {
    const [date, value] = line.split(',')
    if (!(+value > 0) || !Number.isFinite(+value) || !Number.isFinite(Date.parse(date)) ||
        (i && date <= lines[i-1].slice(0,10))) throw Error('Invalid DIA close on ' + date)
    return {date, dia:+value}
  })
  if (result[0].date !== '1998-01-20' || result.at(-1)?.date !== through)
    throw Error('Unexpected DIA date range')
  return result
}

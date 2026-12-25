import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { historyData } from './dow-history.ts'
import { parseStudy } from '../src/research/annual-returns/nasdaqStudy.ts'

// Use the lab calendar for monthly observations, including the latest partial
// month. Only the compact chart series is sent to the comparison widget.
export function comparisonData(dowCsv: string, study: string, dates: { through: string, totalThrough: string }) {
  const { prices } = parseStudy(study, dates.through, dates.totalThrough)
  const monthly = new Map<string, [string, number, number, number]>()
  for (const { date, sp500, dow, nasdaq } of prices) {
    if (date >= '1971-12-01') monthly.set(date.slice(0, 7), [date, sp500, dow, nasdaq])
  }
  // The Dow history chart accounts for early Saturday closes and the
  // corrected 1927 close that serves as the starting point for 1928.
  const dowReturns = historyData(dowCsv).years.filter(row => !row.partial && row.year >= 1928)
    .map(({ year, pct }) => [year, pct])
  return { monthly: [...monthly.values()], dowReturns }
}

export function marketComparison(): Plugin {
  const id = 'virtual:market-comparison'
  let root = ''
  return {
    name: 'market-comparison',
    configResolved(config) { root = config.root },
    resolveId(source) { if (source === id) return '\0' + id },
    load(source) {
      if (source !== '\0' + id) return
      const read = (path: string) => {
        const file = resolve(root, 'src/data/market', path)
        this.addWatchFile(file)
        return readFileSync(file, 'utf8')
      }
      const data = comparisonData(read('dow/daily.csv'), read('nasdaq/study.csv'), JSON.parse(read('nasdaq/holdings.json')))
      return 'export const monthly=' + JSON.stringify(data.monthly) + ',dowReturns=' + JSON.stringify(data.dowReturns)
    },
  }
}

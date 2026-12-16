import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

import { priceHistory } from '../src/research/annual-returns/priceHistory.ts'

export const nasdaqHistory = priceHistory

export function nasdaqData(): Plugin {
  const id = 'virtual:nasdaq-history'
  const daily = resolve('src/data/market/nasdaq/daily.csv')
  const annual = resolve('src/data/charts/nasdaqAnnualReturns.json')
  const name = 'data/nasdaq-annual-returns.csv'
  function csv() {
    const { data, current_year } = JSON.parse(readFileSync(annual, 'utf8'))
    const rows = data.map((r: { year: number, value: number }) => [r.year, r.value])
    if (current_year) rows.push([current_year.year, current_year.return_pct])
    return 'Year,Return (%)\n' + rows.map((row: number[]) => row.join(',')).join('\n') + '\n'
  }
  return {
    name: 'nasdaq-index-history',
    resolveId(source) { if (source === id) return '\0' + id },
    load(source) {
      if (source !== '\0' + id) return
      this.addWatchFile(daily)
      this.addWatchFile(annual)
      const history = nasdaqHistory(readFileSync(daily, 'utf8'))
      const ytd = JSON.parse(readFileSync(annual, 'utf8')).current_year
      if (ytd && ytd.through_date !== history.risk.through) throw Error('Mismatched Nasdaq closes')
      return 'export default ' + JSON.stringify(history)
    },
    configureServer(server) {
      server.middlewares.use('/' + name, (_, res) => {
        res.setHeader('Content-Type', 'text/csv')
        res.end(csv())
      })
    },
    generateBundle(options) {
      if (options.dir && !this.environment.config.build.ssr) this.emitFile({type:'asset', fileName:name, source:csv()})
    }
  }
}

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { declines } from './research/daily-drawdowns.mjs'

// Build the optional comparison separately. Opening a stock page does not
// download the S&P 500 series or the stock's full daily observations.
export function stockComparison(ticker, stock, benchmark, tail = 'Date,Close') {
  function prices(csv) {
    const [header, ...rows] = csv.trim().split(/\r?\n/)
    const close = header.split(',').indexOf('Close')
    return new Map(rows.map(row => {
      const values = row.split(',')
      const price = Number(values[close])
      if (!(price > 0)) throw Error('Invalid closing price on ' + values[0])
      return [values[0], price]
    }))
  }
  const sp = prices(benchmark)
  const last = [...sp.keys()].at(-1)
  for (const [date, close] of prices(tail)) if (date > last) sp.set(date, close)
  const sessions = [...prices(stock)].flatMap(([date, close]) =>
    sp.has(date) ? [{date, close, sp500: sp.get(date)}] : [])
  const asset = declines(sessions, 'close')
  const index = declines(sessions, 'sp500')
  const history = {
    asset: ticker, benchmark: 'S&P 500', dataset: ticker + ' and S&P 500 daily drawdowns',
    asset_type: 'stock', price_basis: 'close', source: 'Yahoo Finance and TNI daily closes',
    methodology: 'Drawdowns from closing peaks on common trading dates',
    range: { first_date: sessions[0].date, last_date: sessions.at(-1).date, daily_observations: sessions.length },
    asset_summary: asset.summary, benchmark_summary: index.summary,
    data: sessions.map(({date}, i) => ({date, asset_drawdown_pct: asset.drawdowns[i], benchmark_drawdown_pct: index.drawdowns[i]})),
  }
  return { history, episodes: asset.episodes }
}

export function stockComparisonPlugin() {
  const match = /^virtual:stock-comparison\/(aapl|nvda|gs)$/
  return {
    name: 'stock-market-comparison',
    resolveId(id) { if (match.test(id)) return '\0' + id },
    load(id) {
      if (!id.startsWith('\0')) return
      const symbol = match.exec(id.slice(1))?.[1]
      if (!symbol) return
      const read = ticker => {
        const file = resolve('src/data/market', ticker, 'daily.csv')
        this.addWatchFile(file)
        return readFileSync(file, 'utf8')
      }
      const tail = resolve('src/data/market/stock-sp500-tail.csv')
      this.addWatchFile(tail)
      return 'export default ' + JSON.stringify(stockComparison(symbol.toUpperCase(),
        read(symbol), read('sp500'), readFileSync(tail, 'utf8')))
    },
  }
}

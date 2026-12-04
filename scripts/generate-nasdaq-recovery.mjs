// Use the same peak-to-recovery definition as the SPY study, on price-index closes.
import fs from 'node:fs'
import { declines } from './research/daily-drawdowns.mjs'

const market = new URL('../src/data/market/', import.meta.url)
function closes(index) {
  const [header, ...records] = fs.readFileSync(new URL(index + '/daily.csv', market), 'utf8').trim().split(/\r?\n/)
  const column = header.split(',').indexOf('Close')
  const rows = new Map()
  let previous = ''
  for (const record of records) {
    const fields = record.split(',')
    const date = fields[0]
    const close = Number(fields[column])
    if (date <= previous || !(close > 0)) throw Error('Invalid ' + index + ' close on ' + date)
    rows.set(date, close)
    previous = date
  }
  return rows
}
const sp500 = closes('sp500')
const sessions = []
for (const [date, nasdaq] of closes('nasdaq')) {
  if (sp500.has(date)) sessions.push({date, nasdaq, sp500:sp500.get(date)})
}
const asset = declines(sessions, 'nasdaq')
const benchmark = declines(sessions, 'sp500')
const history = {
  asset:'Nasdaq Composite', benchmark:'S&P 500 price index', dataset:'Nasdaq and S&P 500 daily drawdowns',
  asset_type:'index', price_basis:'close', source:'TNI daily price-index closes',
  methodology:'Drawdown from each index’s running peak over common trading dates',
  range:{first_date:sessions[0].date, last_date:sessions.at(-1).date, daily_observations:sessions.length},
  asset_summary:asset.summary, benchmark_summary:benchmark.summary,
  data:sessions.map(({date},i) => ({date, asset_drawdown_pct:asset.drawdowns[i], benchmark_drawdown_pct:benchmark.drawdowns[i]}))
}
fs.writeFileSync(new URL('../src/data/charts/nasdaqRecovery.json', import.meta.url),
  JSON.stringify({history, episodes:asset.episodes})+'\n')

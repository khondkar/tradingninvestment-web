// Pre-UPRO Yahoo adjusted closes from github.com/Setooooo/etf-insight, data/raw/SPY.csv.
// Join both Yahoo snapshots at their common closing date to preserve daily returns.
import fs from 'node:fs'
import { declines } from './research/daily-drawdowns.mjs'
const charts = new URL('../src/data/charts/', import.meta.url)
const market = new URL('../src/data/market/', import.meta.url)
const {data} = JSON.parse(fs.readFileSync(new URL('uproVsSpyDrawdowns.json', charts)))
function prices(file) {
  const [header, ...rows] = fs.readFileSync(new URL(file, market), 'utf8').trim().split(/\r?\n/)
  const column = header.split(',').indexOf('Adj Close')
  return rows.map(line => {
    const fields = line.split(',')
    return [fields[0], Number(fields[column])]
  })
}
const early = prices('spy/pre-upro.csv')
const [join, anchor] = early.pop()
if (join !== data[0].date) throw Error('Missing common SPY closing date')
const factor = data[0].benchmark_adjusted_close / anchor
const history = [...early.map(([date, value]) => [date, value * factor]),
  ...data.map(row => [row.date, row.benchmark_adjusted_close])]
const index = new Map(prices('sp500/daily.csv'))
const sessions = history.map(([date, value]) => {
  if (!(value > 0 && index.get(date) > 0)) throw Error('Missing synchronized close on ' + date)
  return {date, spy: value, index: index.get(date)}
})
const spy = declines(sessions, 'spy'), benchmark = declines(sessions, 'index')
const range = {first_date: sessions[0].date, last_date: sessions.at(-1).date, daily_observations: sessions.length}
const comparison = {dataset: 'SPY vs S&P 500 drawdowns', asset: 'SPY', benchmark: 'S&P 500 price index',
  asset_type: 'etf', price_basis: 'adjusted_close', source: 'Yahoo Finance SPY and TNI S&P 500 index history',
  methodology: 'running_peak_drawdown', range, asset_summary: spy.summary, benchmark_summary: benchmark.summary,
  data: sessions.map((r,i) => ({date:r.date, asset_drawdown_pct:spy.drawdowns[i], benchmark_drawdown_pct:benchmark.drawdowns[i]}))}
fs.writeFileSync(new URL('spyEpisodes.json', charts), JSON.stringify({range, episodes:spy.episodes}, null, 2) + '\n')
fs.writeFileSync(new URL('spyVsIndexDrawdowns.json', charts), JSON.stringify(comparison) + '\n')

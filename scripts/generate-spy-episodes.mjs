// Pre-UPRO Yahoo adjusted closes from github.com/Setooooo/etf-insight, data/raw/SPY.csv.
// Join both Yahoo snapshots at their common closing date to preserve daily returns.
import fs from 'node:fs'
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
function declines(key) {
  const episodes = [], drawdowns = []
  let peak = sessions[0], low = peak
  function record(recovery) {
    const loss = 100 * (low[key] / peak[key] - 1)
    if (loss <= -10) episodes.push({peak: peak.date, trough: low.date, recovery, loss: +loss.toFixed(4)})
  }
  for (const day of sessions) {
    if (day[key] >= peak[key]) { record(day.date); peak = low = day }
    else if (day[key] < low[key]) low = day
    drawdowns.push(+(100 * (day[key] / peak[key] - 1)).toFixed(4))
  }
  record(null)
  const worst = [...episodes].sort((a,b) => a.loss - b.loss)[0]
  const days = (a,b) => (Date.parse(b) - Date.parse(a)) / 86400000
  const summary = {max_drawdown_pct: worst.loss, peak_date: worst.peak, trough_date: worst.trough,
    recovery_date: worst.recovery, calendar_days_peak_to_trough: days(worst.peak, worst.trough),
    calendar_days_trough_to_recovery: worst.recovery && days(worst.trough, worst.recovery),
    total_calendar_days_underwater: worst.recovery && days(worst.peak, worst.recovery),
    current_drawdown_pct: drawdowns.at(-1)}
  return {episodes, drawdowns, summary}
}
const spy = declines('spy'), benchmark = declines('index')
const range = {first_date: sessions[0].date, last_date: sessions.at(-1).date, daily_observations: sessions.length}
const comparison = {dataset: 'SPY vs S&P 500 drawdowns', asset: 'SPY', benchmark: 'S&P 500 price index',
  asset_type: 'etf', price_basis: 'adjusted_close', source: 'Yahoo Finance SPY and TNI S&P 500 index history',
  methodology: 'running_peak_drawdown', range, asset_summary: spy.summary, benchmark_summary: benchmark.summary,
  data: sessions.map((r,i) => ({date:r.date, asset_drawdown_pct:spy.drawdowns[i], benchmark_drawdown_pct:benchmark.drawdowns[i]}))}
fs.writeFileSync(new URL('spyEpisodes.json', charts), JSON.stringify({range, episodes:spy.episodes}, null, 2) + '\n')
fs.writeFileSync(new URL('spyVsIndexDrawdowns.json', charts), JSON.stringify(comparison) + '\n')

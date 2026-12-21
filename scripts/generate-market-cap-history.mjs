// Node 24. Run with a local Yahoo chart-response folder, or --download.
// The site serves a fixed research snapshot, never the raw provider files.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { baseline, snapshots } from '../src/research/market-cap-towers/snapshots.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const cutoff = '2026-12-04'
const companies = {
  "IBM": "IBM",
  "Standard Oil of New Jersey": "XOM",
  "General Electric": "GE",
  "Exxon": "XOM",
  "Standard Oil of California": "CVX",
  "Philip Morris": "MO",
  "Merck": "MRK",
  "Bristol-Myers Squibb": "BMY",
  "Microsoft": "MSFT",
  "Cisco Systems": "CSCO",
  "Walmart": "WMT",
  "ExxonMobil": "XOM",
  "Intel": "INTC",
  "Citigroup": "C",
  "Apple": "AAPL",
  "Johnson & Johnson": "JNJ",
  "Procter & Gamble": "PG",
  "JPMorgan Chase": "JPM",
  "Alphabet": "GOOGL",
  "Amazon": "AMZN",
  "Facebook": "META",
  "Berkshire Hathaway": "BRK-B",
  "Visa": "V",
  "Nvidia": "NVDA",
  "Tesla": "TSLA",
  "Meta Platforms": "META",
  "Broadcom": "AVGO"
}
export function seriesFor(year, name) {
  // No company in the early lists has a complete, matched daily window here.
  if (year < 1969) return null
  if (name === 'AT&T') return year === 2009 ? 'T' : null
  return companies[name] ?? null
}
const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000
const pct = ratio => Math.round((ratio - 1) * 10000) / 100

export function measure(rows, first, last) {
  // rows include any follow-up observations after the five-year window.
  const start = rows.findIndex(([d]) => d === first)
  const end = rows.findIndex(([d]) => d === last)
  if (start < 0 || end <= start) throw Error('Missing or reversed boundaries ' + first + ' / ' + last)
  let running = start, peak = start, low = start, worst = 1
  const points = []
  for (let i = start; i <= end; i++) {
    const [date, value] = rows[i]
    if (!(value > 0) || !Number.isFinite(value) || (i > start && date <= rows[i-1][0])) throw Error('Bad close ' + date)
    if (value >= rows[running][1]) running = i
    const ratio = value / rows[running][1]
    if (ratio < worst) {
      worst = ratio
      peak = running
      low = i
    }
    // Store percentage changes only. Keep month ends and the exact event dates.
    points.push([date, pct(value / rows[start][1]), pct(ratio)])
  }
  const highDate = rows[peak][0], lowDate = rows[low][0]
  const recovered = worst === 1 ? null :
    rows.slice(low + 1).find(([, v]) => v >= rows[peak][1])?.[0] ?? null
  const dates = new Set([first, last, highDate, lowDate, recovered])
  // Recovery uses a fixed target. Do not reset this peak when year five ends.
  const follow = rows.slice(low, recovered ? rows.findIndex(([d]) => d === recovered) + 1 : undefined)
  const bottom = follow.reduce((a,b) => a[1] <= b[1] ? a : b)
  const recovery = follow.filter(([d], i) => follow.length <= 125 || dates.has(d) || d === bottom[0] ||
    d.slice(0,7) !== follow[i + 1]?.[0].slice(0,7))
    .map(([d,v]) => [d, pct(v / rows[peak][1])])
  return {
    start: first, end: last, sessions: end - start + 1,
    gain: pct(rows[end][1] / rows[start][1]), drawdown: pct(worst),
    peak: highDate, trough: lowDate, recovered,
    declineDays: days(highDate, lowDate),
    recoveryDays: recovered ? days(lowDate, recovered) : null,
    underwaterDays: recovered ? days(highDate, recovered) : null,
    recovery,
    points: points.filter(([date], i) => dates.has(date) || date.slice(0,7) !== points[i + 1]?.[0].slice(0,7)),
  }
}

export function validateSeries(symbol, rows, calendar) {
  if (rows.length !== calendar.length || !rows.length) throw Error('Missing sessions for ' + symbol)
  for (const [i, [date, value]] of rows.entries()) {
    if (date !== calendar[i][0] || (i && date <= rows[i-1][0]) || !Number.isFinite(value) || value <= 0)
      throw Error(symbol + ' invalid session ' + date)
  }
}

async function fetchRows(symbol, input) {
  let data
  if (input === '--download') {
    const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + symbol +
      '?period1=-631152000&period2=1796688000&interval=1d&includeAdjustedClose=true'
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
    if (!res.ok) throw Error(symbol + ' history HTTP ' + res.status)
    data = await res.json()
  } else {
    data = JSON.parse(readFileSync(resolve(input, symbol + '.json'), 'utf8'))
  }
  const info = data.chart.result?.[0]
  if (info?.meta.symbol !== symbol || info.meta.currency !== 'USD' || info.meta.dataGranularity !== '1d')
    throw Error('Wrong instrument or interval for ' + symbol)
  const values = info.indicators.adjclose[0].adjclose
  return info.timestamp.map((t, i) => [new Date(1000 * t).toISOString().slice(0,10), values[i]])
}

async function generate(input) {
  if (!input) throw Error('Pass a folder of Yahoo daily chart responses or --download')
  const dow = readFileSync(resolve(root,'src/data/market/dow/daily.csv'),'utf8').trim().split(/\r?\n/).slice(1)
    .map(line => { const [date, close] = line.split(','); return [date, Number(close)] })
    .filter(([date]) => date <= cutoff)
  validateSeries('DJIA', dow, dow)
  if (dow.at(-1)[0] !== cutoff) throw Error('Missing cutoff close')
  const closeOn = date => {
    const found = dow.findLast(([d]) => d <= date)?.[0]
    if (!found || days(found,date) > 4) throw Error('Missing close near ' + date)
    return found
  }
  const loaded = new Map([['DJIA',dow]])
  const output = []
  for (const { year, companies } of [baseline,...snapshots]) {
    const monthDay = year === 2026 ? '-12-04' : '-12-31'
    const start = closeOn((year - 5) + monthDay), rankDate = closeOn(year + monthDay)
    const end = year === 2026 ? null : closeOn((year + 5) + monthDay)
    const calendar = dow.filter(([d]) => d >= start)
    for (const [rank, [name, cap]] of [['Dow Jones Industrial Average',''],...companies].entries()) {
      const symbol = rank === 0 ? 'DJIA' : seriesFor(year, name)
      if (symbol && !loaded.has(symbol)) loaded.set(symbol, await fetchRows(symbol, input))
      const rows = symbol && loaded.get(symbol).filter(([d]) => d >= start && d <= cutoff)
      if (rows) validateSeries(symbol, rows, calendar)
      const source = rank === 0 ? 'https://tradingninvestment.com/100-years-dow-jones-industrial-average-djia-events-history-chart/' :
        symbol ? 'https://finance.yahoo.com/quote/' + symbol + '/history/' : ''
      output.push({year, rank, name, cap, rankDate, symbol, source,
        before: rows ? measure(rows, start, rankDate) : null,
        after: rows && end ? measure(rows, rankDate, end) : null})
    }
  }
  const matched = output.filter(r => r.rank && r.after)
  const interim = output.filter(r => r.rank && r.year === 2026 && r.before)
  if (matched.length !== 41 || interim.length !== 8) throw Error('Check company mappings before publishing.')
  writeFileSync(resolve(root, 'src/research/market-cap-towers/history.json'),
    '{"cutoff":"' + cutoff + '","records":[\n' + output.map(r=>JSON.stringify(r)).join(',\n') + '\n]}\n')
  console.log(matched.length, 'paired companies,', interim.length, 'interim and 11 distinct Dow windows')
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await generate(process.argv[2])

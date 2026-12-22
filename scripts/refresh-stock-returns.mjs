// Generate stock pages from completed US market sessions. Never mix an
// intraday quote, a dividend-adjusted price and a split-only price series.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const charts = 'src/data/charts/'
const stocks = [
  { ticker: 'AAPL', name: 'Apple Inc.', first: '1980-12-12' },
  { ticker: 'CAT', name: 'Caterpillar', first: '1980-01-02' },
  // NVDA runs in refresh-nvda-board.mjs with the six funds in the same workflow.
  { ticker: 'GS', name: 'Goldman Sachs', first: '1999-05-04' },
]
const read = path => readFileSync(resolve(root, path), 'utf8')
const json = data => JSON.stringify(data, null, 2) + '\n'
const round = (v, n = 4) => Number(v.toFixed(n))
const rate = (end, start) => 100 * (end / start - 1)
const iso = n => new Date(n * 1000).toISOString().slice(0, 10)
const seconds = date => Date.parse(date + 'T00:00:00Z') / 1000
const positive = n => Number.isFinite(n) && n > 0

export async function fetchText(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TNI Research)' },
    signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error(response.status + ' from ' + url.hostname)
  return response.text()
}

export function closes(result, ticker, first, through, required, closeTime) {
  if (result?.meta?.symbol !== ticker || result.meta.currency !== 'USD' ||
      result.meta.dataGranularity !== '1d') throw Error('Incorrect daily series for ' + ticker)
  if (closeTime != null && (!Number.isFinite(result.meta.regularMarketTime) || result.meta.regularMarketTime < closeTime))
    throw Error(ticker + ' feed has not confirmed the ' + through + ' market close')
  const quote = result.indicators.quote[0].close
  const adjusted = result.indicators.adjclose[0].adjclose
  let previous = ''
  const rows = result.timestamp.map((time, i) => {
    const date = iso(time)
    if (date <= previous || !positive(quote[i]) || !positive(adjusted[i]))
      throw Error('Invalid ' + ticker + ' observation on ' + date)
    previous = date
    return { date, close: round(quote[i], 9), adjusted: round(adjusted[i], 9) }
  })
  if (rows[0]?.date !== first || rows.at(-1)?.date !== through)
    throw Error(ticker + ' expected history from ' + first + ' through ' + through)
  const dates = new Set(rows.map(row => row.date))
  for (const date of required) {
    if (date >= first && date <= through && !dates.has(date))
      throw Error(ticker + ' missing trading date ' + date)
  }
  return rows
}

export async function download(stock, through, required, {checkArchive = true, closeTime, volumeDays = 0} = {}) {
  const { first, ticker } = stock
  const path = ticker === '^GSPC' ? 'src/data/market/stock-sp500-tail.csv' : 'src/data/market/' + ticker.toLowerCase() + '/daily.csv'
  if (checkArchive && existsSync(resolve(root, path))) {
    const old = read(path).trim().split(/\r?\n/).slice(1).map(row => row.slice(0, 10))
    if (old.at(-1) > through) throw Error('Refusing to move ' + ticker + ' backwards')
    required = [...required, ...old]
  }
  // Fetch full history so stock splits and dividend adjustments apply to
  // both sides of every historical return calculation.
  for (const host of ['query1', 'query2']) {
    const url = new URL('https://' + host + '.finance.yahoo.com/v8/finance/chart/' + ticker)
    url.search = new URLSearchParams({ interval: '1d', period1: seconds(first),
      period2: seconds(through) + 86400, includeAdjustedClose: 'true' })
    try {
      const data = JSON.parse(await fetchText(url))
      const result = data.chart.result?.[0]
      const rows = closes(result, ticker, first, through, required, closeTime)
      if (volumeDays) {
        const volume = result.indicators.quote[0].volume
        if (volume?.length !== rows.length || rows.length < volumeDays ||
            !volume.slice(-volumeDays).every(v => Number.isSafeInteger(v) && v > 0))
          throw Error(ticker + ' incomplete trading volume through ' + through)
        return {...stock, path, rows, volumes: volume.slice(-volumeDays)}
      }
      return { ...stock, path, rows }
    } catch (error) {
      if (host === 'query2') throw error
      console.warn(host + ': ' + error.message)
    }
  }
}

// The index archive may lag its metadata. Keep only the missing tail for
// the stock comparisons here, leaving the separate S&P 500 job untouched.
async function benchmarkTail(through, required) {
  const last = read('src/data/market/sp500/daily.csv').trim().split(/\r?\n/).at(-1)
  const [first, , , , close] = last.split(',')
  if (first >= through) return 'Date,Close\n'
  const { rows } = await download({ ticker: '^GSPC', first }, through, required)
  if (Math.abs(rows[0].close - Number(close)) > 0.01) throw Error('S&P 500 overlap mismatch')
  return ['Date,Close', ...rows.slice(1).map(r => r.date + ',' + r.close)].join('\n') + '\n'
}

export function inflationSeries(text, through) {
  const [header, ...lines] = text.trim().split(/\r?\n/)
  if (!header.endsWith(',CPIAUCNS')) throw Error('Expected US CPI-U')
  const cpi = {}
  for (const line of lines) {
    const [date, value] = line.split(',')
    const month = date.slice(0, 7)
    if (month >= '1980-12' && month < through.slice(0, 7) && positive(+value)) cpi[month] = +value
  }
  const last = Object.keys(cpi).at(-1)
  if (!last) throw Error('Empty CPI history')
  return Object.fromEntries(Object.entries(cpi).filter(([month]) => month.endsWith('-12') || month === last))
}

export function buildReturns({ ticker, name, rows }, cpi) {
  const months = new Map(rows.map(r => [r.date.slice(0, 7), r]))
  const ends = [...new Map(rows.map(r => [r.date.slice(0, 4), r])).values()]
  const last = ends.at(-1).date
  const year = Number(last.slice(0, 4))
  const methods = ends.slice(1).map((row, i) => ({
    year: Number(row.date.slice(0, 4)), price_return: round(rate(row.close, ends[i].close)),
    total_return: round(rate(row.adjusted, ends[i].adjusted)), is_ytd: row.date === last,
    data_through: row.date, price_source: 'Yahoo Finance ' + ticker + ' Close',
    total_return_source: 'Yahoo Finance ' + ticker + ' Adjusted Close', methodology: 'yahoo_close_and_adjusted_close',
  }))
  const data = methods.filter(r => !r.is_ytd).map(r => ({
    year: r.year, value: r.price_return, label: String(r.year),
    status: r.price_return < 0 ? 'negative' : 'positive',
  }))
  const n = data.length
  const sorted = [...data].sort((a, b) => a.value - b.value)
  const positiveYears = sorted.filter(r => r.value >= 0).length
  const extreme = r => ({ year: r.year, return_pct: round(r.value, 2) })
  const start = data[0].year
  if (year - start !== n) throw Error('Incomplete annual series for ' + ticker)
  const annual = {
    symbol: name, ticker, metric: 'Annual Price Return %', return_type: 'price_return',
    source: 'Yahoo Finance / ' + ticker, development_source_only: true,
    methodology: {
      calculation: 'Annual price return compares the final split-adjusted close of each year with the previous year-end close. It excludes dividends.',
      current_year: 'The current year is shown separately as YTD and excluded from historical statistics.',
    },
    summary: {
      completed_years_analyzed: n, start_year: start, end_year: year - 1, positive_years: positiveYears,
      negative_years: n - positiveYears, positive_year_pct: round(100 * positiveYears / n, 2),
      negative_year_pct: round(100 * (n - positiveYears) / n, 2),
      average_annual_return_pct: round(sorted.reduce((s, r) => s + r.value, 0) / n, 2),
      median_annual_return_pct: round((sorted[Math.floor(n / 2)].value + sorted[Math.floor((n - 1) / 2)].value) / 2, 2),
      best_year: extreme(sorted.at(-1)), worst_year: extreme(sorted[0]),
    },
    current_year: { year, label: year + ' YTD', return_pct: methods.at(-1).price_return, through_date: last },
    data,
  }
  const adjusted = Object.entries(cpi).filter(([month]) => month >= ends[0].date.slice(0, 7)).map(([month, cpi]) => {
    const row = months.get(month)
    if (!row || !positive(cpi)) throw Error('Missing matched month ' + month)
    return { date: row.date, close: row.close, adjusted: row.adjusted, cpi }
  })
  adjusted.forEach((row, i) => {
    if (+row.date.slice(0, 4) !== start - 1 + i ||
        (i !== adjusted.length - 1 && row.date.slice(5, 7) !== '12'))
      throw Error('Missing December CPI or closing price')
  })
  const real = adjusted.slice(1).map((r, i) => {
    const previous = adjusted[i]
    const ratio = r.cpi / previous.cpi
    return { year: +r.date.slice(0, 4), partial: r.date.slice(5, 7) !== '12',
      date: r.date, realPrice: round(rate(r.close / previous.close, ratio)),
      real: round(rate(r.adjusted / previous.adjusted, ratio)), inflation: round((ratio - 1) * 100) }
  })
  const returns = { dataset: name + ' price return and total return', ticker, start_year: start,
    end_year: year, current_year_is_ytd: true, data: methods, real }
  const csv = ['Year,Price return (%),Total return (%),Close date,Real total return (%),CPI matched close date',
    ...methods.map((m, i) => [m.year + (m.is_ytd ? ' YTD' : ''), m.price_return, m.total_return,
      m.data_through, real[i]?.real, real[i]?.date].join(','))].join('\n') + '\n'
  return { annual, returns, csv }
}

export async function refresh(through, required = []) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(through) || iso(seconds(through)) !== through)
    throw Error('Pass the latest completed Nasdaq session as YYYY-MM-DD')
  const today = iso(Date.now() / 1000)
  if (through > today || (through === today && process.env.EXPECTED_CLOSE !== through))
    throw Error('Same-day refresh requires the completed exchange session check')
  const calendar = read('src/data/market/nasdaq/daily.csv').trim().split(/\r?\n/).slice(1).map(s => s.slice(0,10))
  const files = new Map()
  const cpiPath = 'src/data/market/stock-cpi.json'
  const prior = existsSync(resolve(root, cpiPath)) ? JSON.parse(read(cpiPath)) : null
  let cpi
  try {
    cpi = inflationSeries(await fetchText(new URL('https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS')), through)
    if (prior && Object.keys(cpi).at(-1) < Object.keys(prior).at(-1)) throw Error('Stale inflation data')
  } catch (error) {
    if (!prior) throw error
    console.warn('Keeping last verified CPI-U observations:', error.message)
    cpi = prior
  }
  files.set(cpiPath, json(cpi))
  let sessions
  for (const stock of stocks) {
    const source = await download(stock, through, [...calendar, ...required])
    if (!sessions) sessions = source.rows.map(row => row.date)
    else if (source.rows.at(-1).date !== sessions.at(-1)) throw Error('Mismatched stock dates')
    const { annual, returns, csv } = buildReturns(source, cpi)
    const id = stock.ticker.toLowerCase()
    files.set(source.path, ['Date,Close,Adj Close', ...source.rows.map(r => [r.date, r.close, r.adjusted].join(','))].join('\n') + '\n')
    files.set(charts + id + 'AnnualReturns.json', json(annual))
    files.set(charts + id + 'ReturnMethods.json', json(returns))
    files.set('public/data/' + id + '-annual-returns.csv', csv)
    console.log(stock.ticker, source.rows.length, 'closes through', through, 'CPI through', returns.real.at(-1).date)
  }
  const sector = await download({ticker:'XLI',first:'1998-12-22'},through,sessions)
  files.set(sector.path,['Date,Close,Adj Close',...sector.rows.map(r=>[r.date,r.close,r.adjusted].join(','))].join('\n')+'\n')
  files.set('src/data/market/stock-sp500-tail.csv', await benchmarkTail(through, sessions))
  // Only write after all symbols pass the history and close checks.
  for (const [path, body] of files) {
    const target = resolve(root, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, body)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await refresh(process.argv[2], process.argv.slice(3))

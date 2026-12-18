// Refresh SOXL independently of the stock job. The issuer's trade date can
// be the morning after the last completed exchange session.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReturns, download, fetchText } from './refresh-stock-returns.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const holdingsURL = 'https://www.direxion.com/holdings/SOXL.csv'
const yieldURL = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=DGS3MO'
const yieldFile = 'src/data/market/soxl/treasury-3m.csv'
const charts = 'src/data/charts/'
const read = path => readFileSync(resolve(root, path), 'utf8')
const json = data => JSON.stringify(data, null, 2) + '\n'
const iso = date => new Date(date).toISOString().slice(0, 10)
const round = n => +n.toFixed(2)
const change = (first, last) => round((last / first - 1) * 100)

// Archive only published observations. Bond and equity market holidays differ.
export function treasuryHistory(text, through, prior = '', start = '2010-03-01') {
  const [header, ...lines] = text.trim().split(/\r?\n/)
  if (header !== 'observation_date,DGS3MO') throw Error('Expected FRED DGS3MO')
  const observations = new Map()
  for (const line of lines) {
    const [date, rate, ...rest] = line.split(',')
    if (date < start || date > through || rate === '' || rate === '.') continue
    if (rest.length || iso(date) !== date || observations.has(date) || !Number.isFinite(+rate) || +rate < -5 || +rate > 50)
      throw Error('Invalid DGS3MO observation on ' + date)
    observations.set(date, +rate)
  }
  const dates = [...observations.keys()]
  if (!dates.length || Date.parse(dates[0]) - Date.parse(start) > 10 * 86400000 || dates.some((d,i) => i && (d <= dates[i-1] || Date.parse(d)-Date.parse(dates[i-1]) > 7*86400000)))
    throw Error('Incomplete DGS3MO history')
  if (prior.trim().split(/\r?\n/).slice(1).some(row => !observations.has(row.slice(0,10))))
    throw Error('Missing previously published yields')
  return ['Date,DGS3MO', ...dates.map(date => date + ',' + observations.get(date))].join('\n') + '\n'
}

export function directStocks(text) {
  const lines = text.trim().split(/\r?\n/)
  const header = lines.findIndex(line => line.startsWith('"TradeDate","AccountTicker","StockTicker"'))
  if (header < 0) throw Error('Unexpected Direxion holdings file')
  const fields = line => [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m => m[1].replaceAll('""', '"'))
  const keys = fields(lines[header])
  const stocks = []
  let asOf
  for (const line of lines.slice(header + 1)) {
    if (!line.trim()) continue
    const values = fields(line)
    const row = Object.fromEntries(keys.map((key, i) => [key, values[i]]))
    const [month, day, year] = row.TradeDate.split(' ')[0].split('/')
    const date = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
    if (values.length !== keys.length || row.AccountTicker !== 'SOXL' || iso(date) !== date || (asOf && asOf !== date))
      throw Error('Invalid or mixed SOXL holdings dates')
    asOf = date
    // Direxion leaves StockTicker empty for swaps, treasury funds and cash.
    const ticker = row.StockTicker.trim()
    if (!ticker) continue
    const weight = Number(row.HoldingsPercent)
    if (!/^[A-Z][A-Z.-]*$/.test(ticker) || !(weight > 0 && weight <= 100) || !row.SecurityDescription)
      throw Error('Invalid SOXL equity position')
    stocks.push({ ticker, name: row.SecurityDescription, weight })
  }
  if (stocks.length < 10 || new Set(stocks.map(row => row.ticker)).size !== stocks.length)
    throw Error('Incomplete or duplicate SOXL stock holdings')
  return { asOf, stocks: stocks.sort((a, b) => b.weight - a.weight).slice(0, 10) }
}

export function holdingReturns(stock, rows) {
  const peak = rows.slice(1).reduce((best, row) => row.close > best.close ? row : best)
  const base = rows[0].close
  const end = rows.at(-1).close
  return { ...stock, base: round(base), date: peak.date, peak: round(peak.close), end: round(end),
    gain: change(base, peak.close), dd: change(peak.close, end), ytd: change(base, end) }
}

// Weights and prices have separate as-of dates. An unavailable issuer file
// must not stop the close job or relabel yesterday's weights as today's.
export async function latestWeights(prior, today, through, request = fetchText) {
  if (through < prior.through) throw Error('Refusing to move SOXL prices backwards')
  try {
    const next = directStocks(await request(new URL(holdingsURL)))
    if (next.asOf > today || next.asOf < prior.asOf || Date.parse(through) - Date.parse(next.asOf) > 7 * 86400000)
      throw Error('Unexpected Direxion trade date')
    return next
  } catch (error) {
    if (prior.holdings.length !== 10 || !prior.asOf || prior.asOf > today) throw error
    console.warn('::warning::Using verified SOXL weights from ' + prior.asOf + '. ' + error.message)
    return {asOf: prior.asOf, stocks: prior.holdings.map(({ticker, name, weight}) => ({ticker, name, weight}))}
  }
}

// Yahoo sometimes returns slightly different rounding on thousands of past
// adjusted closes. Keep the old series only if every matching value agrees
// within one part per million. Accept the full revision for splits or payouts.
export function stabilizeHistory(previous, funds) {
  const old = previous.trim().split(/\r?\n/).slice(1).map(line => line.split(','))
  if (!old.length || old.some(([date], i) => date !== funds[0].rows[i]?.date)) return
  funds.forEach(({rows}, index) => {
    const values = old.map(record => Number(record[2 + index]))
    if (values.every((v,i) => v > 0 && Math.abs(v / rows[i].adjusted - 1) <= 1e-6))
      values.forEach((v,i) => { rows[i].adjusted = v })
  })
}

export async function refreshSoxl(through, required = [], closeTime) {
  const today = iso(Date.now())
  if (iso(through) !== through || through > today || (through === today && !closeTime) ||
      (closeTime != null && (!Number.isFinite(closeTime) || closeTime * 1000 > Date.now() || iso(closeTime * 1000) !== through)))
    throw Error('Use a completed exchange session')
  const calendar = read('src/data/market/nasdaq/daily.csv').trim().split(/\r?\n/).slice(1).map(s => s.slice(0,10))
  const first = '2010-03-11'
  const options = {closeTime, volumeDays:50}
  const fund = await download({ticker: 'SOXL', name: 'Direxion Daily Semiconductor Bull 3X Shares', first}, through, [...calendar, ...required], options)
  const sessions = fund.rows.map(row => row.date)
  const smh = await download({ticker: 'SMH', name: 'SMH', first}, through, sessions, options)
  const usd = await download({ticker: 'USD', name: 'ProShares Ultra Semiconductors', first}, through, sessions, options)
  if (smh.rows.length !== sessions.length || usd.rows.length !== sessions.length)
    throw Error('SMH, SOXL and USD sessions disagree')
  const dates = sessions.slice(-options.volumeDays)
  if (required.length >= dates.length && required.slice(-dates.length).some((date,i) => date !== dates[i]))
    throw Error('ETF trading volume dates do not match the exchange calendar')
  stabilizeHistory(read(fund.path), [fund, smh, usd])
  const cpi = JSON.parse(read('src/data/market/stock-cpi.json'))
  const {annual, returns, csv} = buildReturns(fund, cpi)
  const benchmark = buildReturns(smh, cpi).annual
  const meta = { asset_type:'leveraged_etf', issuer:'Direxion', leverage:'3', direction:'long',
    benchmark:'NYSE Semiconductor Index', benchmark_ticker:'ICESEMIT', inception_date:first }
  const files = new Map([
    ['src/data/market/soxl/volume.csv', ['Date,SMH,SOXL,USD', ...dates.map((date,i) =>
      [date, smh.volumes[i], fund.volumes[i], usd.volumes[i]].join(','))].join('\n') + '\n'],
    [fund.path, ['Date,Close,Adj Close,SMH Adj Close,USD Adj Close', ...fund.rows.map((row,i) =>
      [row.date, row.close, row.adjusted, smh.rows[i].adjusted, usd.rows[i].adjusted].join(','))].join('\n') + '\n'],
    [charts + 'soxlAnnualReturns.json', json({...annual, ...meta})],
    [charts + 'soxlReturnMethods.json', json({...returns, ...meta})],
    [charts + 'smhAnnualReturns.json', json({...benchmark, asset_type:'etf'})],
    ['public/data/soxl-annual-returns.csv', csv],
  ])

  const holdingsFile = charts + 'soxlTopStocks.json'
  const prior = JSON.parse(read(holdingsFile))
  const {asOf, stocks} = await latestWeights(prior, today, through)
  const baseline = sessions.findLast(date => date.slice(0,4) < through.slice(0,4))
  const series = sessions.slice(sessions.indexOf(baseline))
  const holdings = []
  for (const stock of stocks) {
    const {rows} = await download({ticker: stock.ticker, first: baseline}, through, series, {checkArchive:false, closeTime})
    holdings.push(holdingReturns(stock, rows))
  }
  files.set(holdingsFile, json({asOf, through, baseline, holdings}))
  const priorRates = existsSync(resolve(root, yieldFile)) ? read(yieldFile) : ''
  try {
    files.set(yieldFile, treasuryHistory(await fetchText(new URL(yieldURL)), through, priorRates))
  } catch (error) {
    if (!priorRates) throw error
    console.warn('::warning::Retaining the last verified DGS3MO series. ' + error.message)
  }
  // Only publish complete snapshots. A failed download leaves the old dates visible.
  for (const [path, body] of files) {
    const target = resolve(root, path)
    mkdirSync(dirname(target), {recursive:true})
    writeFileSync(target, body)
  }
  console.log('SOXL holdings', asOf, 'close', through, 'sessions', sessions.length, 'CPI through', returns.real.at(-1).date)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const closeTime = process.env.SOXL_CLOSE_TIME
  await refreshSoxl(process.argv[2], process.argv.slice(3), closeTime ? Number(closeTime) : undefined)
  // Use the site's data registry without regenerating unrelated pages and assets.
  const {createServer} = await import('vite')
  const vite = await createServer({root, server:{middlewareMode:true}, appType:'custom', logLevel:'error'})
  try {
    const registry = await vite.ssrLoadModule('/src/research/annual-returns/leveragedEtfDataRegistry.ts')
    const data = registry.getLeveragedEtfResearchData('SOXL')
    if (data?.study?.risk?.through !== process.argv[2]) throw Error('Unexpected SOXL browser data date')
    writeFileSync(resolve(root, 'src/performance/generated/leveraged-SOXL.json'), JSON.stringify(data))
    console.log('SOXL close', data.study.risk.currentClose.toFixed(2), 'YTD', data.annualReturns.current_year.return_pct.toFixed(2) + '%')
  } finally {
    await vite.close()
  }
}

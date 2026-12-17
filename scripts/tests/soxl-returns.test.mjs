import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { directStocks, holdingReturns, latestWeights, stabilizeHistory } from '../refresh-soxl.mjs'
import { buildReturns, closes } from '../refresh-stock-returns.mjs'

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
const data = file => JSON.parse(read(file))
const chart = name => data('src/data/charts/' + name + '.json')
const snapshot = chart('soxlTopStocks')
const page = data('src/performance/generated/leveraged-SOXL.json')

test('SOXL rejects intraday or unconfirmed prices even when the feed includes today', () => {
  const date = '2026-12-16'
  const closeTime = Date.parse(date + 'T21:00:00Z') / 1000
  const feed = {meta:{symbol:'SOXL', currency:'USD', dataGranularity:'1d'},
    timestamp:[closeTime - 23400], indicators:{quote:[{close:[36]}], adjclose:[{adjclose:[36]}]}}
  const readPrice = () => closes(feed, 'SOXL', date, date, [date], closeTime)
  assert.throws(readPrice, /has not confirmed/)
  feed.meta.regularMarketTime = closeTime - 1
  assert.throws(readPrice, /has not confirmed/)
  feed.meta.regularMarketTime = closeTime
  assert.equal(readPrice()[0].close, 36)
})

test('a delayed issuer file preserves the last verified weights and their date, without recycling returns', async t => {
  const warning = t.mock.method(console, 'warn', () => {})
  const unavailable = async () => { throw Error('offline test') }
  const same = await latestWeights(snapshot, snapshot.asOf, snapshot.through, unavailable)
  assert.equal(warning.mock.callCount(), 1)
  assert.equal(same.asOf, snapshot.asOf)
  assert.deepEqual(same.stocks, snapshot.holdings.map(({ticker,name,weight}) => ({ticker,name,weight})))
  await assert.rejects(latestWeights(snapshot, snapshot.asOf, snapshot.baseline, unavailable), /backwards/)
})

test('repeat downloads keep rounding noise out of history while accepting dividends and new closes', () => {
  const previous = 'Date,Close,Adj Close,SMH Adj Close,USD Adj Close\n2026-12-15,10,10,20,30\n'
  const funds = [10.000001, 19.8, 30].map(adjusted => ({rows:[
    {date:'2026-12-15', adjusted}, {date:'2026-12-16', adjusted:42}
  ]}))
  stabilizeHistory(previous, funds)
  assert.deepEqual(funds.map(f => f.rows[0].adjusted), [10,19.8,30])
  assert.ok(funds.every(f => f.rows[1].adjusted === 42))
})

test('SOXL ranks only direct stock positions, retaining the original fund weights', () => {
  const names = 'ABCDEFGHIJK'.split('')
  const lines = ['SOXL', '"TradeDate","AccountTicker","StockTicker","SecurityDescription","HoldingsPercent"',
    '"12/17/2026 12:00:00 AM","SOXL","","INDEX SWAP","46.55"',
    '"12/17/2026 12:00:00 AM","SOXL","","DREYFUS CASH","12.04"',
    ...names.map((ticker,i) => '"12/17/2026 12:00:00 AM","SOXL","' + ticker + '","FIRM, INC.","' + (1+i/10) + '"')]
  const file = lines.join('\r\n')
  const result = directStocks(file)
  assert.equal(result.asOf, '2026-12-17')
  assert.equal(result.stocks.length, 10)
  assert.deepEqual(result.stocks[0], {ticker:'K', name:'FIRM, INC.', weight:2})
  assert.equal(result.stocks.at(-1).ticker, 'B')
  assert.throws(() => directStocks(file.replace('12/17','12/14')))
  assert.throws(() => directStocks(lines.slice(0,-2).join('\n')))
  assert.throws(() => directStocks(file.replace('"K"', '"J"')))
  assert.throws(() => directStocks('<!doctype html>'))
})

test('SOXL holding returns distinguish the calendar gain, loss from high and YTD', () => {
  const rows = ['2025-12-31','2026-01-02','2026-01-05','2026-01-06'].map((date,i) =>
    ({ date, close: [40,60,80,60][i] }))
  const r = holdingReturns({ticker:'T'}, rows)
  assert.equal(r.date, '2026-01-05')
  assert.deepEqual([r.gain, r.dd, r.ytd], [100,-25,50])
  // The previous December close cannot be the peak of the following year.
  const down = holdingReturns({}, [{close:100}, ...rows.slice(1)])
  assert.equal(down.gain, -20)
})

test('SOXL holdings, the daily archive and the browser data have consistent closing dates', () => {
  if (process.env.EXPECTED_CLOSE) assert.equal(page.study.risk.through, process.env.EXPECTED_CLOSE)
  assert.equal(snapshot.holdings.length, 10)
  assert.equal(new Set(snapshot.holdings.map(row => row.ticker)).size, 10)
  assert.equal(snapshot.through, page.study.risk.through)
  assert.equal(snapshot.through, page.benchmarkAnnualReturns.current_year.through_date)
  assert.equal(snapshot.baseline.slice(0,7), (Number(snapshot.through.slice(0,4))-1) + '-12')
  for (const [i, stock] of snapshot.holdings.entries()) {
    assert.ok(stock.weight > 0 && (!i || snapshot.holdings[i-1].weight >= stock.weight))
    assert.ok(stock.date > snapshot.baseline && stock.date <= snapshot.through && stock.peak >= stock.end)
    assert.ok(Math.abs((1 + stock.gain/100) * (1 + stock.dd/100) - (1 + stock.ytd/100)) < 0.001)
  }
  const rows = read('src/data/market/soxl/daily.csv').trim().split(/\r?\n/).slice(1).map(line => {
    const [date, close, adjusted] = line.split(',')
    return {date, close:+close, adjusted:+adjusted}
  })
  const {annual, returns, csv} = buildReturns({ticker:'SOXL', name:'SOXL', rows}, data('src/data/market/stock-cpi.json'))
  assert.deepEqual(annual.current_year, page.annualReturns.current_year)
  assert.deepEqual(annual.data, page.annualReturns.data)
  assert.deepEqual(returns.data, page.returnMethods)
  assert.deepEqual(returns.real, page.study.real)
  assert.equal(csv, read('public/data/soxl-annual-returns.csv').replaceAll('\r\n','\n'))
  assert.equal(page.study.risk.currentClose, rows.at(-1).close)
  assert.equal(page.study.risk.firstDate, '2010-03-11')
  assert.ok(page.study.risk.events.some(e => e.loss < -90))
  assert.ok(page.study.real.at(-1).date <= snapshot.through)
  const compare = chart('soxlThreeWayRecovery')
  assert.ok(compare.end <= snapshot.through)
  assert.deepEqual(compare.assets.map(a => a.name), ['SOXL','SMH','Nasdaq Composite'])
})

test('SMH, SOXL and USD use the same trading days and adjusted closes from the launch of VanEck SMH', () => {
  const rows = page.study.comparison
  assert.equal(rows[0].date, '2011-12-20')
  assert.equal(rows.at(-1).date, snapshot.through)
  const daily = read('src/data/market/soxl/daily.csv').trim().split(/\r?\n/).slice(1)
  const expected = daily.filter(line => line.slice(0,10) >= '2011-12-20').map(line => {
    const [date, , soxl, smh, usd] = line.split(',')
    return {date, smh:+smh, soxl:+soxl, usd:+usd}
  })
  assert.deepEqual(rows, expected)
  for (const [i, row] of rows.entries()) {
    assert.ok(!i || row.date > rows[i-1].date)
    assert.ok([row.smh, row.soxl, row.usd].every(n => Number.isFinite(n) && n > 0))
  }
  const base = rows.find(row => row.date === snapshot.baseline)
  const total = 100 * (rows.at(-1).soxl / base.soxl - 1)
  assert.ok(Math.abs(total - page.returnMethods.at(-1).total_return) < 0.0001)
  assert.equal(page.returnMethods.at(-1).price_return, page.annualReturns.current_year.return_pct)
})

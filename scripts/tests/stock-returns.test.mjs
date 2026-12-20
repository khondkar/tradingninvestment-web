import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { closes, buildReturns, inflationSeries } from '../refresh-stock-returns.mjs'
import { priceHistory } from '../../src/research/annual-returns/priceHistory.ts'
import { stockComparison } from '../stock-comparison.mjs'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const data = path => JSON.parse(read(path))
const cpi = data('src/data/market/stock-cpi.json')
const benchmark = read('src/data/market/sp500/daily.csv')
const tail = read('src/data/market/stock-sp500-tail.csv')

for (const [ticker, first, peak, trough, recovery] of [
  ['AAPL', '1980-12-12', '1991-04-02', '1997-12-23', '1999-09-03'],
  ['CAT', '1980-01-02', '2007-07-19', '2009-03-02', '2010-12-01'],
  ['NVDA', '1999-01-22', '2002-01-03', '2002-10-09', '2006-11-13'],
  ['GS', '1999-05-04', '2007-10-31', '2008-11-20', '2017-02-14'],
]) {
  const id = ticker.toLowerCase()
  const daily = read('src/data/market/' + id + '/daily.csv')
  const rows = daily.trim().split(/\r?\n/).slice(1).map(line => {
    const [date, close, adjusted] = line.split(',')
    return {date, close: +close, adjusted: +adjusted}
  })
  const annual = data('src/data/charts/' + id + 'AnnualReturns.json')
  const methods = data('src/data/charts/' + id + 'ReturnMethods.json')
  const generated = data('src/performance/generated/stock-' + ticker + '.json')
  const {risk} = priceHistory(daily)
  test(ticker + ' daily, interactive, prerendered and CSV returns agree', () => {
    assert.equal(rows[0].date, first)
    assert.ok(rows.every(r => r.close > 0 && r.adjusted > 0))
    if (process.env.EXPECTED_CLOSE) assert.equal(risk.through, process.env.EXPECTED_CLOSE)
    assert.equal(annual.current_year.through_date, risk.through)
    const computed = buildReturns({ticker, name: annual.symbol, rows}, cpi)
    assert.deepEqual(annual, computed.annual)
    assert.deepEqual(methods, computed.returns)
    assert.equal(read('public/data/' + id + '-annual-returns.csv').replaceAll('\r', ''), computed.csv)
    assert.deepEqual(generated.annualReturns, annual)
    assert.deepEqual(generated.returnMethods, methods.data)
    assert.deepEqual(generated.study.real, methods.real)
    assert.deepEqual(generated.study.risk, risk)
    assert.equal(annual.data.at(-1).year, annual.current_year.year - 1)
    assert.equal(methods.data.filter(row => row.is_ytd).length, 1)
    const prices = new Map(rows.map(row => [row.date, row]))
    const ends = new Map(rows.map(row => [+row.date.slice(0,4), row]))
    for (const m of methods.data) {
      const base = ends.get(m.year - 1)
      const last = ends.get(m.year)
      assert.ok(Math.abs(m.price_return - (last.close / base.close - 1) * 100) < 0.000051)
      assert.ok(Math.abs(m.total_return - (last.adjusted / base.adjusted - 1) * 100) < 0.000051)
    }
    for (const m of methods.real) {
      const base = ends.get(m.year - 1)
      const matched = prices.get(m.date)
      const ratio = cpi[m.date.slice(0, 7)] / cpi[base.date.slice(0, 7)]
      assert.ok(Math.abs(m.real - (matched.adjusted / base.adjusted / ratio - 1) * 100) < 0.000051)
      assert.equal(m.partial, !m.date.slice(5).startsWith('12-'))
    }
  })
  test(ticker + ' preserves daily peaks, lows and first recovery dates', () => {
    const event = risk.events.find(row => row.peak === peak)
    assert.equal(event.trough, trough)
    assert.equal(event.recovery, recovery)
    for (const e of risk.events) {
      const below = rows.filter(row => row.date > e.peak && (!e.recovery || row.date < e.recovery))
      assert.ok(below.every(row => row.close < e.peakClose))
      assert.equal(Math.min(...below.map(row => row.close)), e.troughClose)
      if (e.recovery) assert.ok(e.recoveryClose >= e.peakClose)
      assert.ok(risk.points.some(([date]) => date === e.trough))
    }
    const {history} = stockComparison(ticker, daily, benchmark, tail)
    assert.equal(history.range.last_date, risk.through)
    assert.equal(history.price_basis, 'close')
    assert.equal(history.asset_summary.max_drawdown_pct, +Math.min(...risk.events.map(e => e.loss)).toFixed(4))
  })
}

test('GS crisis study distinguishes year-end returns, price recovery and reinvested dividends', () => {
  const daily = read('src/data/market/gs/daily.csv').trim().split(/\r?\n/).slice(1).map(line => {
    const [date, price, adjusted] = line.split(',')
    return {date, price: +price, adjusted: +adjusted}
  })
  const prices = new Map(daily.map(row => [row.date, row]))
  const peak = prices.get('2007-10-31')
  const recovery = key => daily.find(row => row.date > peak.date && row[key] >= peak[key])
  const price = recovery('price')
  const total = recovery('adjusted')
  assert.equal(total.date, '2016-12-01')
  assert.equal(price.date, '2017-02-14')
  assert.equal((Date.parse(price.date) - Date.parse(total.date)) / 86400000, 75)
  assert.deepEqual([peak, prices.get('2008-11-20'), total, price].map(r => r.price.toFixed(2)),
    ['247.92', '52.00', '226.63', '249.46'])
  const [a,b,c] = ['2007','2008','2009'].map(y => prices.get(y + '-12-31').price)
  assert.deepEqual([a,b,c].map(p => p.toFixed(2)), ['215.05','84.39','168.84'])
  assert.equal(((a / b - 1) * 100).toFixed(2), '154.83')
  assert.deepEqual([b/a,c/b,c/a,52/peak.price].map(r => ((r-1)*100).toFixed(2)),
    ['-60.76','100.07','-21.49','-79.03'])
})

test('rejects missing sessions, duplicate dates, stale closes and bad adjusted prices', () => {
  const result = {meta: {symbol:'AAPL', currency:'USD', dataGranularity:'1d'},
    timestamp: [1735828200, 1735914600], indicators: {quote:[{close:[100,99]}], adjclose:[{adjclose:[98,99]}]}}
  const inspect = (end, required = []) => closes(result, 'AAPL', '2025-01-02', end, required)
  assert.equal(inspect('2025-01-03').length, 2)
  assert.throws(() => inspect('2025-01-06'), /expected history/)
  result.timestamp[1] += 3 * 86400
  assert.throws(() => inspect('2025-01-06', ['2025-01-03']), /missing trading/)
  result.timestamp[1] = result.timestamp[0]
  assert.throws(() => inspect('2025-01-02'), /Invalid/)
  result.timestamp[1] += 86400
  result.indicators.adjclose[0].adjclose[1] = null
  assert.throws(() => inspect('2025-01-03'), /Invalid/)
})

test('CPI is matched to completed months and never projected to a live trading day', () => {
  assert.deepEqual(inflationSeries('DATE,CPIAUCNS\n2024-12-01,300\n2025-01-01,303\n2025-02-01,306\n', '2025-02-05'),
    {'2024-12':300,'2025-01':303})
})

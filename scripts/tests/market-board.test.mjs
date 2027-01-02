import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { comparisonData } from '../market-comparison.ts'
import { completeYears, dividendPath, summarize, rolling, holdingPeriods } from '../../src/research/market-returns/math.ts'
import { riskSeries, riskMetrics } from '../../src/research/leveraged-etf/fundRisk.ts'
import { parseStudy } from '../../src/research/annual-returns/nasdaqStudy.ts'
import { priceHistory } from '../../src/research/annual-returns/priceHistory.ts'
import { tradingRanges } from '../../src/research/annual-returns/tradingLab.ts'

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
const json = file => JSON.parse(read(file))
const csv = file => read(file).trim().split(/\r?\n/).slice(1).map(line => line.split(','))
const market = 'src/data/market/'
const chart = key => json('src/data/charts/' + key + 'AnnualReturns.json')
const rows = json('src/data/sp500-historical-return-methods.json').data
const complete = completeYears(rows)
const dow = read(market + 'dow/daily.csv')
const study = read(market + 'nasdaq/study.csv')
const dates = json(market + 'nasdaq/holdings.json')
const { prices, rates } = parseStudy(study, dates.through, dates.totalThrough)
const comparison = comparisonData(dow, study, dates)
const spDaily = csv(market + 'sp500/daily.csv')
const sp = new Map(spDaily.map(row => [row[0], +row[4]]))
const lastDaily = spDaily.at(-1)[0]
for (const [day, level] of csv(market + 'stock-sp500-tail.csv')) {
  if (day > lastDaily) sp.set(day, +level)
}
const quote = chart('sp500').latest_close
// The daily CSV and its tail can lag the final sessions in the drawdown series.
const lastTail = [...sp.keys()].at(-1)
for (const row of json('public/data/research/sp500-drawdowns.json').series) {
  if (row.date > lastTail && row.date <= quote.date) sp.set(row.date, row.close)
}
close(quote.close, sp.get(quote.date), 0.005)
const indexes = [sp,
  new Map(csv(market + 'dow/daily.csv').map(r => [r[0], +r[1]])),
  new Map(csv(market + 'nasdaq/daily.csv').map(r => [r[0], +r[4]]))]
function close(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' vs ' + expected)
}

test('all annual price returns, inflation adjustments and public downloads agree with the article', () => {
  assert.deepEqual(json('public/data/sp500-historical-return-methods.json').data, rows)
  const annual = csv('public/data/sp500-historical-return-methods.csv')
  const yearEnds = new Map([...sp].map(([day, level]) => [+day.slice(0,4), level]))
  const cpi = json(market + 'stock-cpi.json')
  assert.equal(annual.length, rows.length)
  rows.forEach((r, i) => {
    assert.deepEqual(annual[i].slice(0,5).map(Number), [r.year, r.price_return, r.total_return, r.real_total_return, r.inflation])
    if (!r.is_ytd) close(r.real_total_return, (100 + r.total_return) / (1 + r.inflation / 100) - 100, .0002)
    if (r.year >= 1928) {
      const level = r.is_ytd ? sp.get(r.data_through) : yearEnds.get(r.year)
      close(r.price_return, 100 * (level / yearEnds.get(r.year - 1) - 1), .0001)
    }
    if (r.year >= 2023 && cpi[r.inflation_through.slice(0,7)]) {
      close(r.inflation, 100 * (cpi[r.inflation_through.slice(0,7)] / cpi[(r.year - 1) + '-12'] - 1), .0001)
    }
  })
  close(quote.previous_close, sp.get(quote.previous_date), .005)
  const prices = chart('sp500')
  const lastPrice = prices.current_year ?? prices.data.at(-1)
  // The return-methods table and price chart can have independent cutoffs.
  assert.equal(lastPrice.year, Number(quote.date.slice(0, 4)))
  close(prices.current_year?.return_pct ?? lastPrice.value, 100 * (sp.get(quote.date) / yearEnds.get(lastPrice.year - 1) - 1), .005)
})

test('reconstructed price, dividend, inflation and subsequent historical total returns reconcile with source tables', () => {
  const shiller = csv('public/data/source/shiller-us-stock-market-monthly.csv')
  const nyu = new Map(csv('public/data/source/damodaran-sp500-total-returns.csv').map(([y,...r]) => [+y, r.map(Number)]))
  for (const r of complete) {
    if (r.year < 1928) {
      const first = shiller.find(s => s[0] === (r.year - 1) + '.12')
      const months = shiller.filter(s => s[0].startsWith(r.year + '.'))
      assert.equal(months.length, 12)
      const reinvested = months.reduce((a, [,p,d], i) => a * (+p + d / 12) / (months[i-1] ?? first)[1], 1)
      close(r.price_return, 100 * (months[11][1] / first[1] - 1), .0001)
      close(r.total_return, 100 * (reinvested - 1), .0001)
      close(r.inflation, 100 * (months[11][3] / first[3] - 1), .0001)
    } else if (r.year <= 2022) {
      const [total, inflation] = nyu.get(r.year)
      assert.equal(r.total_return, total)
      assert.equal(r.inflation, inflation)
      // TNI recomputes from the published nominal return and CPI. The source
      // also has a separately rounded real column, which can differ by 1 bp / 100.
      assert.equal(r.real_total_return, +(100 * ((100 + total) / (100 + inflation) - 1)).toFixed(4))
    }
  }
})

test('dividend gains use unrounded balances and every rolling rate compounds over completed years', () => {
  for (const n of [1,2,3,5,10,15,20,30,50,100,150,complete.length]) {
    const period = complete.slice(-n)
    for (const amount of [1, 10000, 23456.78, 1e9]) {
      const path = dividendPath(period, amount).at(-1)
      const total = amount * summarize(period,'total_return').multiple
      const price = amount * summarize(period,'price_return').multiple
      close(path.gap / total, (total - price) / total)
    }
  }
  for (const n of holdingPeriods) for (const r of rolling(complete,n)) {
    const selected = complete.filter(row => row.year >= r.start && row.year <= r.end)
    assert.equal(selected.length, n)
    for (const k of ['price_return','total_return','real_total_return'])
      close(r[k], 100 * Math.expm1(selected.reduce((sum,row) => sum + Math.log1p(row[k] / 100), 0) / n))
  }
})

test('Compare and all four crisis periods use the same daily index levels in the correct order', () => {
  const monthly = new Map()
  for (const p of prices) {
    const row = [p.sp500, p.dow, p.nasdaq]
    // Supplemental S&P closes are published to four decimal places.
    indexes.forEach((series, i) => close(row[i], series.get(p.date), i === 0 && p.date > lastTail ? .00005 : .000001))
    if (p.date >= '1971-12-01') monthly.set(p.date.slice(0,7), [p.date, ...row])
  }
  assert.deepEqual(comparison.monthly, [...monthly.values()])
  for (const [start, end, expected] of [
    ['1999-12-31','2009-12-31',[7590,9070,5576]], ['1999-12-31','2002-12-31',[5988,7255,3282]],
    ['2007-12-31','2008-12-31',[6151,6616,5946]], ['1971-02-05','2009-12-31',[115042,118964,226915]],
  ]) {
    const first = prices.find(p => p.date === start)
    const last = prices.find(p => p.date === end)
    assert.deepEqual(['sp500','dow','nasdaq'].map(key => Math.round(10000 * last[key] / first[key])), expected)
  }
})

test('annual comparison uses the final session, including historic Saturday closes', () => {
  const values = key => chart(key).data.filter(r => !r.label.includes('YTD')).map(r => [r.year, r.value])
  const returns = [values('sp500'), comparison.dowReturns, values('nasdaq')]
  indexes.forEach((series, i) => {
    const yearEnds = new Map([...series].map(([d,v]) => [+d.slice(0,4), v]))
    if (i === 1) yearEnds.set(1927, 202.4) // same historical correction as the Dow 100-year chart
    for (const [year, value] of returns[i]) {
      close(value, 100 * (yearEnds.get(year) / yearEnds.get(year-1) - 1), .0001)
    }
  })
})

test('each published comparison drawdown matches the individual running high before matching calendars', () => {
  const published = json('public/data/sp500-dow-closing-drawdowns.json')
  for (const [i, series] of indexes.slice(0,2).entries()) {
    const declines = new Map()
    let peak = 0
    for (const [day, price] of series) if (day >= published[0][0]) {
      peak = Math.max(peak, price)
      declines.set(day, 100 * (price / peak - 1))
    }
    for (const row of published) close(row[i + 1], declines.get(row[0]), .00051)
  }
})

test('trading ranges, recovery dates and the full risk sample match the daily archive', () => {
  const days = spDaily.filter(r => r[0] >= '1990-01-01')
  const ranges = tradingRanges(days.map(r => [r[0], +r[4]]), 'Date,Open,High,Low,Close\n' + days.map(r => r.slice(0,5).join(',')).join('\n'))
  assert.equal(ranges.length, days.length)
  const { risk } = priceHistory('Date,Close\n' + [...sp].map(r => r.join(',')).join('\n'))
  for (const e of risk.events) {
    const period = [...sp].filter(([day]) => day > e.peak && (!e.recovery || day < e.recovery))
    assert.ok(period.every(([,v]) => v < e.peakClose && v >= e.troughClose))
    assert.equal(sp.get(e.trough), e.troughClose)
    if (e.recovery) assert.ok(sp.get(e.recovery) >= e.peakClose)
    close(e.loss, (e.troughClose / e.peakClose - 1) * 100)
  }
  const metrics = riskMetrics(riskSeries(prices,'sp500',rates))
  close(metrics.total, 100 * (prices.at(-1).sp500 / prices[0].sp500 - 1))
  let max = 0, worst = 0
  for (const p of prices) {
    max = Math.max(max, p.sp500)
    worst = Math.min(worst, 100 * (p.sp500 / max - 1))
  }
  close(metrics.drawdown, worst)
})

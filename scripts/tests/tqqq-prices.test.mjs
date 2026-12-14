import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { comparisonPeriods, nasdaqFunds } from '../../src/research/leveraged-etf/tqqqQldQqqComparison.ts'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const chart = name => JSON.parse(read('src/data/charts/tqqq' + name + '.json'))
const { data, through, daily_observations, next_session, latest_close } = chart('QldQqqComparison')
const methods = chart('ReturnMethods').data.at(-1)
const periods = chart('VsQqqPeriodReturns')

test('the annual page, benchmark, tables, charts and downloads use one completed close', () => {
  const annual = chart('AnnualReturns')
  const benchmark = chart('BenchmarkAnnualReturns')
  const dd = chart('VsQqqDrawdowns')
  assert.equal(data[0].date, '2010-02-11')
  assert.equal(daily_observations, data.length)
  assert.equal(data.at(-1).date, through)
  assert.ok(next_session > through)
  for (const { key } of nasdaqFunds) assert.ok(Number.isFinite(latest_close[key]) && latest_close[key] > 0)
  for (const row of [annual, benchmark]) assert.equal(row.current_year.through_date, through)
  assert.equal(annual.summary.end_year, annual.current_year.year - 1)
  assert.equal(benchmark.summary.start_year, 2000)
  assert.equal(annual.summary.start_year, 2011)
  assert.equal(methods.data_through, through)
  assert.ok(Math.abs(methods.price_return - annual.current_year.return_pct) <= 0.0051)
  assert.equal(dd.range.last_date, through)
  assert.equal(periods.range.last_date, through)
  assert.equal(dd.data.length, data.length)
  const csv = read('public/data/tqqq-qld-qqq-comparison.csv').trim().split(/\r?\n/)
  assert.equal(csv.length, data.length + 1)
  for (const [i, row] of data.entries()) {
    const fields = csv[i + 1].split(',')
    assert.equal(fields[0], row.date)
    assert.equal(dd.data[i].date, row.date)
    assert.equal(dd.data[i].asset_adjusted_close, row.tqqq)
    assert.equal(dd.data[i].benchmark_adjusted_close, row.qqq)
    for (const [j, { key }] of nasdaqFunds.entries()) assert.equal(Number(fields[1 + 3 * j]), row[key])
  }
  const annualCsv = read('public/data/tqqq-annual-returns.csv').trim().split(/\r?\n/)
  assert.equal(annualCsv.length, annual.data.length + 1)
  assert.equal(Number(annualCsv.at(-1).split(',')[0]), annual.summary.end_year)
})

test('yearly, monthly, weekly and daily total returns agree across the article', () => {
  for (const frequency of ['Yearly', 'Monthly', 'Weekly', 'Daily']) {
    const shown = comparisonPeriods(data, frequency, next_session)
    assert.equal(shown[0].date, through)
    if (frequency === 'Yearly') {
      assert.ok(Math.abs(shown[0].tqqq - methods.total_return) < 0.000051)
      continue
    }
    const saved = periods[frequency.toLowerCase()]
    assert.equal(shown.length, saved.length)
    for (const [i, row] of shown.entries()) {
      const other = saved.at(-i - 1)
      assert.equal(row.date, other.date)
      assert.equal(row.partial, other.status === 'partial')
      assert.ok(Math.abs(row.tqqq - other.asset_return) < 0.000051)
      assert.ok(Math.abs(row.qqq - other.benchmark_return) < 0.000051)
    }
  }
})

test('final sessions before a holiday or weekend complete the correct periods', () => {
  const sample = ['2025-12-31', '2026-03-27', '2026-04-02'].map((date, i) =>
    ({ date, qqq: 100, qld: 100, tqqq: [100, 50, 75][i] }))
  const first = frequency => comparisonPeriods(sample, frequency, '2026-04-06')[0]
  assert.equal(first('Weekly').partial, false)
  assert.equal(first('Weekly').tqqq, 50)
  assert.equal(first('Daily').partial, false)
  assert.equal(first('Monthly').partial, true)
  assert.equal(first('Yearly').tqqq, -25)
  sample.push({ date: '2026-05-29', qqq: 100, qld: 100, tqqq: 100 })
  assert.equal(comparisonPeriods(sample, 'Monthly', '2026-06-01')[0].partial, false)
})

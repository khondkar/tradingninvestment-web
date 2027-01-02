// Run with Node 24 alongside dow-history.test.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { annualThrough, calculateCompletedPeriodReturn, matchingBenchmarkReturns } from '../../src/research/annual-returns/calculations.ts'

import { calculateAnnualReturnsArticleStatistics, calculateRecentWindowArticleStatistics } from '../../src/research/annual-returns/articleCalculations.ts'

const data = {
  current_year: { year: 2026, return_pct: 75 },
  data: [
    { year: 2023, value: 80 },
    { year: 2024, value: 50 },
    { year: 2025, value: -50 },
    { year: 2026, value: 75 },
  ],
}

test('the arithmetic mean and compound rate use the same complete years and exclude YTD', () => {
  const pair = calculateCompletedPeriodReturn(data, 2)
  assert.equal(pair.startYear, 2024)
  assert.equal(pair.endYear, 2025)
  assert.equal(pair.arithmeticMeanPct, 0)
  assert.equal(pair.cumulativeReturnPct, -25)
  assert.equal(pair.annualizedReturnPct.toFixed(2), '-13.40')
})

test('missing or duplicate observations do not produce a misleading average', () => {
  const duplicate = { ...data, data: [data.data[1], data.data[1]] }
  assert.equal(calculateCompletedPeriodReturn(duplicate, 2), null)
  assert.equal(calculateCompletedPeriodReturn(data, 20), null)
})

test('a partial return only gets a benchmark for the same YTD cutoff', () => {
  const closed = { ...data, current_year: null }
  const current = { ...data, current_year: { ...data.current_year, through_date: '2026-12-23' } }
  const earlier = { ...data, current_year: { ...data.current_year, through_date: '2026-12-22' } }
  for (const [asset, peer] of [[current, closed], [closed, current], [current, earlier], [data, data]]) {
    const matches = matchingBenchmarkReturns(asset, peer)
    assert.equal(matches.has(2026), false)
    assert.equal(matches.get(2025), -50)
  }
  assert.equal(matchingBenchmarkReturns(closed, closed).get(2026), 75)
  assert.equal(matchingBenchmarkReturns(current, { ...current, current_year: { ...current.current_year, return_pct: 0 } }).get(2026), 0)
})

test('a closed year remains in the annual stats and moves into the completed return window exactly once', () => {
  const closed = { ...data, current_year: null, summary: { end_year: 2026 }, latest_close: { date: '2026-12-31' } }
  const next = {
    ...closed,
    current_year: { year: 2027, label: '2027 YTD', through_date: '2027-01-04', return_pct: 3 },
    data: [...closed.data, { year: 2027, value: 3 }],
  }
  assert.equal(annualThrough(closed), '2026-12-31')
  assert.equal(annualThrough(next), '2027-01-04')
  const period = calculateCompletedPeriodReturn(closed, 2)
  assert.deepEqual([period.startYear, period.endYear, period.cumulativeReturnPct], [2025, 2026, -12.5])
  assert.deepEqual(calculateCompletedPeriodReturn(next, 2), period)
  for (const dataset of [closed, next]) {
    assert.equal(calculateAnnualReturnsArticleStatistics(dataset).completedYearCount, 4)
    const recent = calculateRecentWindowArticleStatistics(dataset, 3)
    assert.equal(recent.isCompleteWindow, true)
    assert.equal(recent.completedYearCount, dataset === closed ? 3 : 2)
    assert.equal(recent.completedYears.at(-1).year, 2026)
  }
  const missing = { ...closed, data: closed.data.slice(0,-1) }
  assert.equal(calculateCompletedPeriodReturn(missing, 2), null)
  assert.equal(calculateRecentWindowArticleStatistics(missing, 3).isCompleteWindow, false)
})

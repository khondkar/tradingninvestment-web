// Run with Node 24 alongside dow-history.test.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateCompletedPeriodReturn } from '../../src/research/annual-returns/calculations.ts'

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

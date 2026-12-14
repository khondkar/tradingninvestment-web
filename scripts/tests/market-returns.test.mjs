import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { completeYears, median, rolling, summarize } from '../../src/research/market-returns/math.ts'

const data = JSON.parse(readFileSync(new URL('../../src/data/sp500-historical-return-methods.json', import.meta.url))).data
const make = (year, value, is_ytd = false) => ({ year, price_return: value, total_return: value, real_total_return: value, is_ytd })

test('annual mean, compounding and incomplete years remain distinct', () => {
  const periods = completeYears([make(2022, 50), make(2024, 90, true), make(2023, -50)])
  const stats = summarize(periods, 'total_return')
  assert.equal(stats.mean, 0)
  assert.equal(stats.multiple, 0.75)
  assert.equal(stats.cagr.toFixed(2), '-13.40')
  assert.equal(median([1, 5, 2, 4]), 3)
  assert.equal(median([7, 1, 5]), 5)
  assert.throws(() => rolling(periods, 3))
  assert.throws(() => completeYears([make(2022, 10), make(2024, 7)]))
  assert.throws(() => completeYears([make(2022, 10), make(2022, 7)]))
  assert.throws(() => completeYears([make(2022, null)]))
})

test('the published 1872–2025 benchmark is reproducible after future updates', () => {
  const years = completeYears(data.filter(r => r.year <= 2025))
  assert.equal(years.length,154)
  const total = summarize(years, 'total_return')
  assert.equal(total.mean.toFixed(2), '10.88')
  assert.equal(total.cagr.toFixed(2), '9.24')
  assert.equal(summarize(years, 'real_total_return').cagr.toFixed(2), '6.96')
  const ten = rolling(years, 10)
  assert.equal(ten.length,145)
  assert.equal(ten[0].start,1872)
  assert.equal(ten.at(-1).end,2025)
  assert.equal(ten.at(-1).total_return.toFixed(2),'14.73')
  assert.equal(ten.filter(r => r.total_return < 0).length,5)
  assert.equal(ten.filter(r => r.real_total_return < 0).length,15)
  assert.equal(rolling(years,20).filter(r => r.real_total_return < 0).length,0)
})

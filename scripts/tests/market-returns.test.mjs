import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { completeYears, dividendPath, fromInception, median, rolling, summarize } from '../../src/research/market-returns/math.ts'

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

test('dividend contribution is the compounded wealth gap for each year held', () => {
  const first = { ...make(2020, 10), price_return: 5 }
  const second = { ...make(2021, -50), price_return: -50 }
  const path = dividendPath([first, second])
  assert.equal(path[0].gap, 500)
  assert.equal(path[1].gap, 250)
  assert.equal(path[1].share.toFixed(2), '4.55')
  assert.equal(dividendPath([make(2022, -100)])[0].share, null)
})

test('price and total wealth reconcile for all rolling periods and the published decade', () => {
  const years = completeYears(data.filter(r => r.year <= 2025))
  for (const n of [1, 5, 10, 15, 20, 30]) {
    rolling(years, n).forEach((period, i) => {
      const path = dividendPath(years.slice(i, i+n))
      assert.equal(path.at(-1).year, period.end)
      const wealth = rate => 10000 * (1 + rate / 100) ** n
      assert.ok(Math.abs(wealth(period.total_return) - wealth(period.price_return) - path.at(-1).gap) < 1e-6)
    })
  }
  const end = dividendPath(years.slice(-10)).at(-1)
  assert.equal(end.gap.toFixed(2), '6014.67')
  assert.equal(end.share.toFixed(2), '15.22')
})

test('All years keeps the initial year fixed and compounds only through the chosen December', () => {
  const years = completeYears([...data.filter(r => r.year <= 2025), make(2026, 99, true)])
  const history = fromInception(years)
  assert.equal(history.length, 154)
  const path = dividendPath(years)
  history.forEach((period, i) => {
    assert.equal(period.start, 1872)
    assert.equal(period.end, 1872 + i)
    for (const key of ['price_return', 'total_return', 'real_total_return']) {
      const stats = summarize(years.slice(0, i+1), key)
      assert.ok(Math.abs(period[key] - stats.cagr) < 1e-10)
    }
    const wealth = rate => 10000 * (1 + rate / 100) ** (i + 1)
    assert.equal(wealth(period.total_return).toFixed(2), path[i].total.toFixed(2))
    assert.equal(wealth(period.price_return).toFixed(2), path[i].price.toFixed(2))
  })
  assert.equal(history.at(-1).total_return.toFixed(2), '9.24')
  assert.equal(path.at(-1).share.toFixed(2), '99.82')
})

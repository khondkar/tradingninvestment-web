import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nasdaqDistributionCard } from '../nasdaq-distribution-card.ts'
import { nasdaqHistory } from '../nasdaq-history.ts'
import { adjustedReturns, distribution, distributionColors } from '../../src/research/annual-returns/nasdaqMeasures.ts'
import prices from '../../src/data/charts/nasdaqAnnualReturns.json' with { type: 'json' }
import archive from '../../src/data/charts/nasdaqAdjustments.json' with { type: 'json' }

test('ranges include the lower boundary, exclude the upper and keep empty intervals', () => {
  const rows = [-20, -0.1, 0, 10, 30].map((value, year) => ({ year, value }))
  const bins = distribution(rows, 10)
  assert.deepEqual(bins.map(b => b.lo), [-20, -10, 0, 10, 20, 30])
  assert.deepEqual(bins.map(b => b.years.length), [1, 1, 1, 1, 0, 1])
  assert.deepEqual(distribution([], 10), [])
})

test('the price chart accounts for each completed year exactly once, including both tails', () => {
  const rows = prices.data.filter(row => row.year <= 2025)
  assert.equal(rows.length, 54)
  for (const width of [5, 10, 20]) {
    const bins = distribution(rows, width)
    assert.deepEqual(bins.flatMap(b => b.years.map(r => r.year)).sort(), rows.map(r => r.year).sort())
    assert.equal(bins[0].years[0].year, 2008)
    assert.equal(bins.at(-1).years[0].year, 1999)
  }
  const mode = distribution(rows, 10).sort((a,b) => b.years.length - a.years.length)[0]
  assert.deepEqual([mode.lo, mode.hi, mode.years.length], [10, 20, 11])
})

test('total returns start in the first full XCMP year and real returns use the CPI ratio', () => {
  const years = adjustedReturns(archive.years)
  const rows = years.filter(r => !r.partial && r.year <= 2025 && r.real != null)
  assert.equal(rows.length, 22)
  assert.equal(rows.at(-1).year, 2004)
  assert.equal(years.find(r => r.year === 2003).total, undefined)
  const r = rows.find(r => r.year === 2005)
  assert.deepEqual([r.price,r.total,r.real].map(n => n.toFixed(2)), ['1.37','2.17','-1.21'])
  assert.deepEqual([rows[0].total,rows[0].real].map(n => n.toFixed(2)), ['21.14','17.98'])
  const partial = adjustedReturns([{date:'2024-12-31', close:100, cpi:100}, {date:'2025-06-30', close:125, cpi:110}])
  assert.equal(partial[0].partial, true)
})

test('risk measures use daily closes even when the chart shows monthly history', () => {
  const csv = readFileSync(new URL('../../src/data/market/nasdaq/daily.csv', import.meta.url), 'utf8')
  const {risk,monthly} = nasdaqHistory(csv)
  const event = risk.events.find(e => e.peak === '2000-03-10')
  assert.deepEqual([event.trough, event.recovery, event.loss.toFixed(2)], ['2002-10-09','2015-04-23','-77.93'])
  const meta = JSON.parse(readFileSync(new URL('../../src/data/market/nasdaq/metadata.json', import.meta.url), 'utf8'))
  assert.equal(risk.through, prices.current_year?.through_date ?? meta.last_date)
  if (!prices.current_year) assert.equal(+risk.through.slice(0,4), prices.summary.end_year)
  assert.equal(monthly.at(-1).close, risk.currentClose)
})

test('the Nasdaq card uses the chart colors, full history and no partial year', () => {
  const rows = prices.data.filter(d => d.year <= 2025)
  const svg = nasdaqDistributionCard([...rows, {year:2026, value:88}], 2025)
  assert.match(svg, /NASDAQ COMPOSITE +\/ +1972–2025/)
  assert.match(svg, /Annual price return distribution/)
  assert.match(svg, /11 of 54 years \(20.4%\)/)
  assert.match(svg, /−40.54%/)
  assert.match(svg, /\+85.59%/)
  assert.doesNotMatch(svg, /2026/)
  for (const color of Object.values(distributionColors)) assert.ok(svg.includes('fill="' + color + '"'))
  for (const {year} of rows) assert.equal(svg.split('>' + year + '</text>').length, 2)
})

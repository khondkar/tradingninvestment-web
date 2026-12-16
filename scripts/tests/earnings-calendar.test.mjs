import assert from 'node:assert/strict'
import { test } from 'node:test'
import { amount, clock, combine, parseDay, priceMoves, surprise } from '../refresh-earnings.mjs'

const companies = new Map([['EX', { ticker: 'EX', company: 'Example', sector: 'Industrials' }]])
const date = '2026-12-16'
const payload = rows => ({ status: { rCode: 200 }, data: { asOf: 'Wed, Dec 16, 2026', rows } })
const item = { symbol: 'EX', epsForecast: '($0.50)', eps: '($0.40)', time: 'time-after-hours', noOfEsts: '3' }

test('preserves losses, missing estimates and zero EPS without false surprises', () => {
  assert.equal(amount(' ($0.02) '), -0.02)
  assert.equal(amount('$1,234.56'), 1234.56)
  assert.equal(amount('N/A'), null)
  assert.equal(amount(undefined), null)
  assert.equal(amount('0'), 0)
  assert.equal(surprise(-0.4, -0.5), 20)
  assert.equal(surprise(0, 0.50), -100)
  assert.equal(surprise(null, 0.50), null)
  assert.equal(surprise(1, 0), null)
  assert.equal(surprise(1, null), null)
})

test('uses Eastern calendar dates and waits for settled prices across daylight saving time', () => {
  assert.deepEqual(clock(new Date('2026-12-17T02:00Z')), { today: date, through: date })
  assert.equal(clock(new Date('2026-12-16T22:59Z')).through, '2026-12-15')
  assert.equal(clock(new Date('2026-07-01T22:00Z')).through, '2026-07-01')
})

test('requires the requested date, respects holidays and rejects duplicates', () => {
  assert.deepEqual(parseDay(payload(null), date, companies, date), [])
  assert.throws(() => parseDay(payload([item]), '2026-12-15', companies, date))
  assert.throws(() => parseDay({}, date, companies, date))
  assert.throws(() => parseDay(payload([item, item]), date, companies, date))
})

test('filters nonmembers, maps timings and withholds future actuals', () => {
  const rows = parseDay(payload([item, { symbol: 'OTHER' }]), date, companies, date)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].surprise, 20)
  assert.equal(rows[0].timing, 'post-market')
  assert.equal(rows[0].analysts, 3)
  const [future] = parseDay(payload([{ ...item, time: 'time-pre-market' }]), date, companies, '2026-12-15')
  assert.equal(future.actual_eps, null)
  assert.equal(future.surprise, null)
  assert.equal(future.timing, 'pre-market')
})

test('price returns count actual sessions, with no substitution for missing closes', () => {
  const days = ['2026-11-25','2026-11-27','2026-11-30','2026-12-01','2026-12-02','2026-12-03']
  const bars = new Map(days.map((d, i) => [d, [50, 48, 52, 51, 53, 54][i]]))
  assert.deepEqual(priceMoves(days[0], days, bars), {
    base: 50, day1: { date: days[1], close: 48, change: -4 }, day5: { date: days[5], close: 54, change: 8 },
  })
  bars.delete(days[1])
  assert.equal(priceMoves(days[0], days, bars).day1, null)
  assert.equal(priceMoves(days[0], days.slice(0, 4), bars).day5, null)
  assert.equal(priceMoves('2026-11-26', days, bars), null)
})

test('keeps published history, updates estimates and replaces rescheduled dates', () => {
  const [row] = parseDay(payload([item]), date, companies, date)
  const published = { ...row, report_date: '2026-12-01', prices: { base: 12 } }
  const scheduled = { ...row, actual_eps: null, surprise: null, report_date: '2026-12-18' }
  const moved = { ...scheduled, report_date: '2026-12-21', eps_estimate: 1.3 }
  const revised = { ...row, actual_eps: -0.3, surprise: 40, timing: 'unspecified' }
  const result = combine([published, row, scheduled], [moved, revised], '2026-12-06', date)
  assert.deepEqual(result, [published, { ...revised, timing: 'post-market' }, moved])
  assert.deepEqual(combine([published, row], [{ ...row, actual_eps: null }, moved], '2026-12-06', date), [published, row, moved])
  assert.throws(() => combine([row], [], '2026-12-06', date))
  assert.throws(() => combine([], [moved], '2026-12-06', date))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendCloses, savedCloses } from '../research/scanner-history.mjs'

const saved = new Map([['2026-12-16', 10], ['2026-12-17', 12]])
const recent = {'2026-12-17': 12, '2026-12-18': 11, '2026-12-21': 14}
const quote = {sessionDate: '2026-12-21', price: 14}

test('extends through the quoted session once, preserving all earlier history', () => {
  const merged = appendCloses(saved, recent, quote)
  assert.deepEqual([...merged.values()], [10, 12, 11, 14])
  assert.deepEqual(appendCloses(merged, recent, quote), merged)
  assert.equal(saved.size, 2)
})
test('does not combine a new price basis or disconnected history with old prices', () => {
  assert.equal(appendCloses(saved, {...recent, '2026-12-17': 6}, quote), null)
  assert.equal(appendCloses(saved, {'2026-12-21': 14}, quote), null)
  assert.equal(appendCloses(saved, {...recent, '2027-01-15': 13},
    {sessionDate: '2027-01-15', price: 13}), null)
})
test('invalid, inconsistent and regressing daily data cannot overwrite a chart', () => {
  assert.throws(() => appendCloses(saved, recent, {...quote, price: 17}))
  assert.throws(() => appendCloses(saved, recent, {...quote, sessionDate: '2026-12-22'}))
  assert.throws(() => appendCloses(saved, {...recent, '2026-12-18': 0}, quote))
  assert.throws(() => appendCloses(saved, {'2026-12-16': 10}, {sessionDate: '2026-12-16', price: 10}))
})
test('gaps stay empty and year-end prices keep their original precision', () => {
  const traces = {dates: ['2026-12-15','2026-12-16','2026-12-17','2026-12-18'],
    funds: {TEST: {offset: 1, closes: [15, null, 11.123457]}}}
  const performance = {funds: {TEST: {'2026-12-18': 11.12345678}}}
  assert.deepEqual([...savedCloses(traces, performance, 'TEST')],
    [['2026-12-16', 15], ['2026-12-18', 11.12345678]])
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { directory } from '../../src/components/trading/regularBrokers.ts'
import { commission, matchOptions, maxContracts, optionsFor } from '../../src/components/trading/optionBrokers.ts'

const brokers = optionsFor(directory)
const broker = id => brokers.find(b => b.id === id)

test('all listed options brokers have a unique site and a published pricing link', () => {
  assert.equal(brokers.length, 20)
  assert.equal(new Set(brokers.map(b => b.website)).size, brokers.length)
  for (const b of brokers) {
    assert.equal(new URL(b.website).protocol, 'https:')
    assert.equal(new URL(b.source).protocol, 'https:')
    assert.ok(b.plan && b.note)
  }
})

test('commission is in cents for a buy to open and a sale to close', () => {
  assert.deepEqual(commission(broker('schwab'), 10), {open:650, close:650, total:1300})
  assert.equal(commission(broker('schwab'), 25).total, 3250)
  assert.equal(commission(broker('firstrade'), 25).total, 0)
  assert.equal(commission(broker('tradestation'), 5).total, 800)
  assert.equal(commission(broker('vanguard'), 100).total, 20000)
})

test('order minimum applies per side and the opening cap stops at ten', () => {
  assert.deepEqual(commission(broker('ibkr'), 1), {open:100, close:100, total:200})
  assert.equal(commission(broker('ibkr'), 2).total, 260)
  assert.equal(commission(broker('lightspeed'), 1).total, 200)
  assert.equal(commission(broker('lightspeed'), 3).total, 300)
  for (const n of [1, 9, 10, 11, 25, maxContracts]) {
    const value = Math.min(100 * n, 1000)
    assert.deepEqual(commission(broker('tastytrade'), n), {open:value,close:0,total:value})
  }
})

test('no estimate for invalid counts and no stale ranking after resizing an order', () => {
  for (const n of [-1, 0, 1.5, maxContracts + 1, NaN, Infinity]) assert.equal(commission(broker('schwab'), n), null)
  assert.equal(matchOptions(brokers, 'etrade', '', 'name', 1)[0].id, 'etrade')
  assert.equal(matchOptions(brokers, 'ibkr', 'Order minimum', 'name', 1)[0].id, 'ibkr')
  assert.equal(matchOptions(brokers, '', 'Opening cap', 'name', 1)[0].id, 'tastytrade')
  const pair = [broker('tradier'), broker('tastytrade')]
  assert.equal(matchOptions(pair, '', '', 'low', 10)[0].id, 'tradier')
  assert.equal(matchOptions(pair, '', '', 'low', 25)[0].id, 'tastytrade')
})

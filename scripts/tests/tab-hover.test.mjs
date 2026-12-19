import test from 'node:test'
import assert from 'node:assert/strict'
import {createTabHover} from '../../src/components/research/tabHover.ts'

const tab = () => ({isConnected:true, matches: selector => selector === ':hover'})

test('crossing Compare slowly on the way to Holdings data leaves the panel alone', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const hover = createTabHover()
  const compare = tab()
  let visits = 0
  for (let y = 0; y < 52; y += 4) {
    hover.move(compare, 42, y, () => visits++)
    t.mock.timers.tick(40)
  }
  hover.cancel()
  t.mock.timers.tick(500)
  assert.equal(visits, 0)
})

test('a pause directly below the selected tab can resume into the panel or settle on Compare', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const hover = createTabHover()
  const compare = tab()
  let visits = 0
  hover.move(compare, 44, 80, () => visits++, true)
  t.mock.timers.tick(500)
  assert.equal(visits, 0)
  hover.cancel()
  t.mock.timers.tick(700)
  assert.equal(visits, 0)
  hover.move(compare, 44, 80, () => visits++, true)
  t.mock.timers.tick(650)
  assert.equal(visits, 1)
})

test('only the tab where the pointer rests activates, once, despite tiny movements', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const hover = createTabHover()
  const holdings = tab(), compare = tab()
  const visits = []
  hover.move(holdings, 40, 12, () => visits.push('holdings'))
  t.mock.timers.tick(120)
  hover.move(compare, 40, 60, () => visits.push('compare'))
  t.mock.timers.tick(120)
  assert.deepEqual(visits, [])
  hover.move(compare, 41, 61, () => visits.push('compare'))
  t.mock.timers.tick(60)
  assert.deepEqual(visits, ['compare'])
  hover.move(compare, 42, 66, () => visits.push('compare'))
  t.mock.timers.tick(500)
  assert.deepEqual(visits, ['compare'])
})

test('cancelling, leaving the target, or replacing a tab cannot fire stale switches', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const hover = createTabHover()
  for (const action of [() => hover.cancel(), el => el.isConnected = false, el => el.matches = () => false]) {
    const target = tab()
    hover.move(target, 8, 14, () => assert.fail('stale hover'))
    action(target)
    t.mock.timers.tick(500)
  }
})

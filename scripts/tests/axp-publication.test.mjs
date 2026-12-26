import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {annualReturns, inflationAdjusted, investorYears, initialInvestment, investmentOutcome} from '../../src/pages/sectors/investment.mjs'
import catalog from '../../src/pages/sectors/dow-catalog.json' with {type:'json'}

function snapshot(name) {
  const file = new URL('../data/dow/' + name + '.gz.b64', import.meta.url)
  return JSON.parse(gunzipSync(Buffer.from(readFileSync(file, 'utf8'), 'base64')))
}

const {profile, arr} = snapshot('AXP')
const article = catalog.find(item => item.symbol === 'AXP')

test('AXP calculator and article description agree with adjusted closes', () => {
  const {cpi, series} = snapshot('shared')
  for (const ticker of ['SPY', ...profile.peers]) {
    assert.equal(series[ticker].at(-1)[0], profile.through)
  }
  const annual = annualReturns(arr)
  const history = investorYears(annual, inflationAdjusted(annual, arr, cpi), arr)
  const {raw, start, end, basis} = initialInvestment(history)
  assert.equal(basis, 1)
  const result = investmentOutcome(history, Number(raw), start, end)[basis]
  const adjusted = date => arr.find(row => row[0] === date)[2]
  const expected = Number(raw) * adjusted(result.through) / adjusted(result.begin)
  assert.ok(Math.abs(result.balance - expected) < 0.01)
  assert.ok(article.seoDescription.includes('$' + Math.round(expected).toLocaleString('en-US')))
  assert.ok(article.seoDescription.includes(start + ' through ' + end))
})

test('AXP recovery dates are the first qualifying closes after the low', () => {
  const {peak, low, total, price, lag} = profile.study
  const high = arr.find(row => row[0] === peak)
  const recovery = column => arr.find(row => row[0] > low && row[column] >= high[column])[0]
  assert.equal(recovery(2), total)
  assert.equal(recovery(1), price)
  assert.equal((Date.parse(price) - Date.parse(total)) / 86400000, lag)
  assert.ok(article.imageAlt.includes(total) && article.imageAlt.includes(price))
})

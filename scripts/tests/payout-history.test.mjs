import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true }
})
after(() => server.close())
const { PayoutSummary, PayoutHistory, trendGeometry, shareBelow } =
  await server.ssrLoadModule('/src/components/trading/PayoutHistory.tsx')
const data = JSON.parse(readFileSync('src/components/trading/funded-payout-history.json', 'utf8'))
const rows = data.history_to_date
const chart = renderToStaticMarkup(createElement(PayoutHistory))
const guide = renderToStaticMarkup(createElement(PayoutSummary))
const pct = (part, total) => (100 * part / total).toFixed(1) + '%'

test('the market charts preserve values on both time scales and use zero-based bars', () => {
  const metrics = { count: r => r.count, usd: r => r.usd, median: r => r.median, mean: r => r.usd/r.count }
  for (const series of [rows.slice(-12), rows, [rows.at(-1), rows.at(-1)]]) {
    for (const [key, read] of Object.entries(metrics)) {
      const { min, max, ticks, values } = trendGeometry(series, key)
      assert.deepEqual(ticks, [max, (max + min)/2, min])
      assert(max > min && min >= 0)
      if (key === 'count' || key === 'usd') assert.equal(min, 0)
      assert.equal(values.length, series.length)
      values.forEach((v, i) => {
        assert(v >= 0 && v <= 1)
        assert(Math.abs(min + v * (max - min) - read(series[i])) < 0.0001)
      })
    }
  }
})

test('the ribbon counts each size band once and excludes its upper bound', () => {
  let count = 0, usd = 0, prev = 0
  const { size_buckets: buckets, month } = data
  for (const band of buckets) {
    assert.equal(band.lo, prev)
    count += band.count
    usd += band.usd
    if (band.hi !== null) {
      assert.deepEqual(shareBelow(band.hi), { count, usd })
      assert(chart.includes('value="' + band.hi + '"'))
    }
    prev = band.hi
  }
  assert.equal(prev, null)
  assert.equal(month.count, count)
  // Bucket amounts are rounded separately to the nearest cent.
  assert(Math.abs(month.usd - usd) <= (buckets.length + 1) * .005)
  const below = shareBelow(1000)
  assert(chart.includes(pct(below.count, count) + '</strong>of transfers'))
  assert(chart.includes(pct(below.usd, month.usd) + '</strong>of dollars'))
})

test('firm shares use all tracked dollars and an explicit remainder', () => {
  const { month, top5 } = data
  assert.equal(new Set(top5.map(f => f.firm)).size, 5)
  const sum = key => top5.reduce((n, f) => n + f[key], 0)
  assert(sum('count') <= month.count && sum('usd') <= month.usd)
  assert(chart.includes(pct(sum('usd'), month.usd) + ' of the dollars'))
  assert(chart.includes('Other firms'))
  assert(chart.includes(pct(month.usd - sum('usd'), month.usd)))
  for (const firm of top5) assert(chart.includes(pct(firm.usd, month.usd)))
})

test('the guide and charts expose dates, coverage and full monthly history before hydration', () => {
  assert.equal(rows.at(-1).month, data.period)
  for (const key of ['usd','count','median']) assert.equal(rows.at(-1)[key], data.month[key])
  for (const html of [guide, chart]) {
    const dates = [...html.matchAll(/<th scope="row"><time dateTime="(\d{4}-\d{2})"/gi)].map(m => m[1])
    assert.deepEqual(dates, rows.map(r => r.month).reverse())
    assert(html.includes(data.source))
    assert(html.includes(data.licence_url))
    assert.match(html, /business expenses/)
    assert.match(html, /bank and card payments/i)
    assert.doesNotMatch(html, /NaN|Infinity|undefined/)
  }
  assert(guide.includes('?view=payouts&amp;history=1#verified-payouts'))
})

test('the CSV includes all periods, exact cents, uncapped counts and attribution', () => {
  const href = chart.match(/href="data:text\/csv;charset=utf-8,([^"]+)"/)[1]
  const csv = decodeURIComponent(href).split('\r\n').slice(1)
  assert.equal(csv.length, rows.length)
  rows.forEach(({month, usd, count, median}, i) => {
    assert.deepEqual(csv[i].slice(1,-1).split('","'), [
      month, usd.toFixed(2), String(count), median.toFixed(2), (usd / count).toFixed(2),
      data.attribution.replaceAll('"','""'), data.source, data.licence_url
    ])
  })
})

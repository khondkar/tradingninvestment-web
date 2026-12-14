import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())

const load = name => vite.ssrLoadModule('/src/research/market-returns/' + name + '.ts')
const { embedView, embedInfo } = await load('rollingEmbed')
const { rollingChart, ytd, ytdYear } = await load('rollingChart')
const { holdingPeriods, rolling } = await load('math')
const { complete, date, fullSeries, decadeSeries, pageUrl, quote } = await load('report')
const { rollingSocial } = await load('rollingSocial')
const { rollingGraphic, defaultRollingGraphic } = await load('rollingGraphic')
const { tniMark, markOnRight } = await load('tniMark')

test('the chart watermark travels with social images and default and custom downloads', () => {
  const history = rollingChart(fullSeries, 'all', 'Latest', true)
  const custom = rollingChart(rolling(complete, 5), 'real_total_return', 'Worst')
  for (const svg of [rollingSocial(), defaultRollingGraphic(), rollingGraphic(custom), rollingGraphic(history)]) {
    const logo = svg.match(/<g aria-label="TNI"[^>]*opacity="0\.5">(.+?)<\/g>/)
    assert.ok(logo)
    assert.ok(svg.includes(date(quote.date)))
    for (const path of tniMark.paths) assert.ok(logo[1].includes(path.d))
    assert.doesNotMatch(svg, /<image\b/)
  }
  for (const pick of ['Latest', 'Worst', 'Best']) {
    assert.equal(markOnRight(rollingChart(decadeSeries, 'all', pick)), false)
    assert.equal(markOnRight(rollingChart(fullSeries, 'all', pick, true)), true)
  }
})

test('embed code opens the same years and return series for each holding period', () => {
  for (const period of [...holdingPeriods, 'all']) {
    const all = period === 'all'
    const series = all ? fullSeries : rolling(complete, period)
    for (const mode of ['price_return', 'total_return', 'real_total_return', 'all']) {
      for (const pick of [0, 32, 'Latest']) {
        const chart = rollingChart(series, mode, pick, all)
        const { href, code } = embedInfo(chart)
        const url = new URL(href)
        assert.equal(url.origin + url.pathname, pageUrl + 'embed/chart.html')
        assert.equal(code.match(/src="([^"]+)"/)[1].replaceAll('&amp;', '&'), href)
        assert.deepEqual({ ...embedView(url.search) }, { period, mode, pick })
      }
    }
  }
})

test('invalid embed settings fall back to the most recent complete decade', () => {
  for (const query of ['', '?years=0&start=9999', '?years=12&start=-10&view=bogus']) {
    assert.deepEqual({ ...embedView(query) }, { period: 10, pick: 'Latest', mode: 'all' })
  }
  const page = readFileSync(new URL('../../average-stock-market-return/embed/chart.html', import.meta.url), 'utf8')
  assert.match(page, /content="noindex"/)
  assert.doesNotMatch(page, /sitewide-email|googletagmanager|tni-email-dialog/)
})

test('the social image matches the chart balances and separate YTD reporting dates', () => {
  const svg = rollingSocial()
  assert.match(svg, /width="1200" height="630"/)
  const chart = rollingChart(decadeSeries, 'all', 'Latest')
  for (const value of [ytdYear + ' YTD', chart.label(chart.index),
    ...ytd.flatMap(m => [m.text, m.day]), ...chart.comparison.map(m => m.balance)]) {
    assert.ok(svg.includes(value), value)
  }
})

test('the article card and social preview share the opening chart and its description', async () => {
  const { publicationSettings, getPublicationImage, getPublicationImageAlt } =
    await vite.ssrLoadModule('/src/research/publication.ts')
  const path = new URL(pageUrl).pathname
  const { image, socialImage, socialImageAlt } = publicationSettings[path]
  const card = getPublicationImage(path, path.split('/')[1])
  assert.equal(card, '/images/social/average-stock-market-return-rolling.png')
  assert.equal(image, card)
  assert.equal(socialImage ?? image, card)
  assert.equal(getPublicationImageAlt(path, card), socialImageAlt)
  assert.match(socialImageAlt, /dividends.*inflation.*YTD/)
})

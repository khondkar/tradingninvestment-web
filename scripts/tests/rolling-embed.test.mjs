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
const { complete, start, end, date, fullSeries, decadeSeries, pageUrl, quote } = await load('report')
const { rollingSocial } = await load('rollingSocial')
const { rollingGraphic, defaultRollingGraphic, displayDollars } = await load('rollingGraphic')
const { tniMark, markOnRight } = await load('tniMark')

test('the description leads with nominal and real compound growth while the title uses the arithmetic mean', async () => {
  const { reportMetadata, nominal, real, pct, start, end } = await load('report')
  assert.ok(reportMetadata.title.includes(pct(nominal.mean)))
  assert.ok(reportMetadata.description.startsWith(pct(nominal.cagr) + ' a year, or ' + pct(real.cagr) + ' after inflation.'))
  const range = '(' + start + '–present)'
  assert.ok(reportMetadata.title.includes(range))
  assert.ok(reportMetadata.description.includes('reinvested over the last 150+ years ' + range))
  assert.ok(!reportMetadata.description.includes(String(end)))
  assert.ok(reportMetadata.description.endsWith('Why was the average ' + pct(nominal.mean) + '?'))
})

test('the holding table matches independently compounded full calendar years', async () => {
  const { holdingResults, returnQuestions, pct, nominal, real } = await load('report')
  assert.deepEqual(holdingResults.map(r => r.years), Array.from({length:30}, (_, i) => i + 1))
  for (const row of holdingResults) {
    const n = row.years
    const rates = complete.slice(n - 1).map((last, i) => {
      const annualized = key => Math.expm1(complete.slice(i, i + n).reduce((sum, r) => sum + Math.log1p(r[key] / 100), 0) / n) * 100
      return { start: complete[i].year, end: last.year, nominal: annualized('total_return'), real: annualized('real_total_return') }
    })
    assert.equal(row.count, complete.length - n + 1)
    assert.equal(row.nominalLosses, rates.filter(r => r.nominal < 0).length)
    assert.equal(row.realLosses, rates.filter(r => r.real < 0).length)
    const worst = rates.sort((a,b) => a.real - b.real)[0]
    assert.equal(row.worstReal.start, worst.start)
    assert.equal(row.worstReal.end, worst.end)
    assert.ok(Math.abs(row.worstReal.real_total_return - worst.real) < 1e-9)
    const sorted = rates.map(r => r.nominal).sort((a,b) => a - b)
    const midpoint = (sorted.length - 1) / 2
    assert.ok(Math.abs(row.medianTotal - (sorted[Math.floor(midpoint)] + sorted[Math.ceil(midpoint)]) / 2) < 1e-9)
  }
  assert.equal(new Set(returnQuestions.map(q => q.question)).size, returnQuestions.length)
  for (const value of [nominal.mean, nominal.cagr, real.cagr]) assert.ok(returnQuestions[0].answer.includes(pct(value)))
})

test('each social image and chart export includes a single vector logo and credit', () => {
  const history = rollingChart(fullSeries, 'all', 'Latest', true)
  const custom = rollingChart(rolling(complete, 5), 'real_total_return', 'Worst')
  for (const svg of [rollingSocial(), defaultRollingGraphic(), rollingGraphic(custom), rollingGraphic(history)]) {
    const logo = svg.match(/<g aria-label="TNI"[^>]*opacity="1">(.+?)<\/g>/)
    assert.ok(logo)
    assert.equal(svg.match(/aria-label="TNI"/g).length, 1)
    assert.equal(svg.match(/TradingNInvestment/g).length, 1)
    if (svg !== rollingSocial()) {
      assert.ok(svg.includes(date(quote.date)))
      for (const metric of ytd) assert.ok(svg.includes(metric.text))
    }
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

test('invalid embed settings fall back to the full history', () => {
  for (const query of ['', '?years=0&start=9999', '?years=12&start=-10&view=bogus']) {
    assert.deepEqual({ ...embedView(query) }, { period: 'all', pick: 'Latest', mode: 'all' })
  }
  const page = readFileSync(new URL('../../average-stock-market-return/embed/chart.html', import.meta.url), 'utf8')
  assert.match(page, /content="noindex"/)
  assert.doesNotMatch(page, /sitewide-email|googletagmanager|tni-email-dialog/)
})

test('the social chart plots one dot per complete year and all three ending balances', () => {
  const svg = rollingSocial()
  assert.match(svg, /width="1200" height="630"/)
  assert.deepEqual([...svg.matchAll(/data-year="(\d+)"/g)].map(m => Number(m[1])).sort(), complete.map(r => r.year))
  assert.ok(svg.includes(start + '–' + end))
  assert.ok(!svg.includes(ytdYear + ' YTD'))
  const chart = rollingChart(fullSeries, 'all', 'Latest', true)
  assert.equal(chart.comparison.length, 3)
  for (const metric of chart.comparison) {
    const { figure, unit } = displayDollars(metric.wealth)
    for (const value of [figure, unit, metric.title]) assert.ok(svg.includes(value), value)
  }
})

test('custom investment amounts survive a chart embed round trip', () => {
  const chart = rollingChart(fullSeries, 'all', 'Latest', true, false, 25000)
  const { href } = embedInfo(chart)
  assert.equal(embedView(new URL(href).search).amount, 25000)
  assert.ok(rollingGraphic(chart).includes('$25,000'))
})

test('the article card and social preview share the opening chart and its description', async () => {
  const { publicationSettings, getPublicationImage, getPublicationImageAlt } =
    await vite.ssrLoadModule('/src/research/publication.ts')
  const path = new URL(pageUrl).pathname
  const { image, socialImage, socialImageAlt } = publicationSettings[path]
  const card = getPublicationImage(path, path.split('/')[1])
  assert.equal(card, '/images/social/average-stock-market-return-donut.png')
  assert.equal(image, card)
  assert.equal(socialImage ?? image, card)
  assert.equal(getPublicationImageAlt(path, card), socialImageAlt)
  assert.match(socialImageAlt, /dot.*price returns.*dividends.*inflation/)
})

test('overview includes every original observation and shares the selected view', () => {
  for (const [series, full] of [[decadeSeries, false], [fullSeries, true]]) {
    for (const mode of ['all', 'price_return', 'total_return', 'real_total_return']) {
      const graph = rollingChart(series, mode, 57, full)
      const bars = rollingChart(series, mode, 57, full, true)
      assert.equal(graph.lines.length, mode === 'all' ? 3 : 1)
      assert.deepEqual(graph.comparison, bars.comparison)
      assert.deepEqual(graph.dividends, bars.dividends)
      for (const line of graph.lines) {
        const pairs = line.points.split(' ')
        assert.equal(pairs.length, series.length)
        pairs.forEach((pair, i) => {
          const [x, y] = pair.split(',').map(Number)
          assert.ok(Math.abs(x / 1000 - graph.x(i)) < 0.00001)
          assert.ok(Math.abs(y / 100 - graph.y(series[i][line.key])) < 0.00001)
        })
      }
      for (const view of [graph, bars]) {
        const { href, article } = embedInfo(view)
        assert.equal(new URL(article).hash, '#rolling-returns')
        assert.equal(new URL(article).search, new URL(href).search)
        const decoded = embedView(new URL(article).search)
        assert.equal(decoded.pick, 57)
        assert.equal(decoded.mode, mode)
        assert.equal(Boolean(decoded.barsView), view.barsView)
        assert.equal(rollingGraphic(view).includes('<polyline '), !view.barsView)
      }
    }
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('the S&P 500 article compares complete periods once, using the same dates as the cards', async () => {
  const server = await createServer({
    appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { default: Page } = await server.ssrLoadModule('/src/pages/SP500ReturnsPage.tsx')
    const { default: data } = await server.ssrLoadModule('/src/data/charts/sp500AnnualReturns.json')
    const html = renderToStaticMarkup(createElement(Page))
    const opening = html.match(/<div class="sp-opening">([\s\S]*?)<\/nav>/)?.[1]
    assert.ok(opening && html.indexOf(opening) < html.indexOf('Average Annual Return'))
    const { sp500AnnualReturnsConfig: { seo } } = await server.ssrLoadModule('/src/research/annual-returns/sp500.ts')
    const originalTitle = 'S&P 500 Returns & Drawdowns vs. the Dow and Nasdaq'
    assert.equal(seo.title, originalTitle)
    assert.equal(seo.socialTitle, originalTitle)
    assert.ok(opening.includes('<h1>' + originalTitle.replaceAll('&', '&amp;') + '</h1>'))
    assert.ok(opening.includes('dateTime="' + (data.current_year?.through_date ?? data.latest_close.date) + '"'))
    assert.doesNotMatch(opening, /total return|dividend return|dividend contribution| pp\b/i)
    assert.match(opening, /Price returns exclude dividends/)
    const prices = data.data.filter(r => r.year <= data.summary.end_year).slice(-5).reverse()
    if (data.current_year) prices.unshift({ year: data.current_year.year, value: data.current_year.return_pct })
    const visible = Array.from(opening.matchAll(/<tr[^>]*><th scope="row">([\s\S]*?)<\/tr>/g), m => m[1])
    assert.equal(visible.length, prices.length)
    for (const [i, row] of prices.entries()) {
      assert.ok(visible[i].startsWith(String(row.year)))
      assert.equal(visible[i].includes('YTD'), row.year === data.current_year?.year)
      const values = Array.from(visible[i].matchAll(/<td[^>]*>(.*?)<\/td>/g), m => m[1].replace(/<[^>]+>/g, ''))
      assert.deepEqual(values, [(row.value > 0 ? '+' : '') + row.value.toFixed(2) + '%'])
    }
    for (const id of ['sp500-annual-chart', 'sp500-annual-returns', 'index-cumulative-comparison', 'sp500-dow-drawdown']) {
      assert.ok(opening.includes('href="#' + id + '"') && html.includes('id="' + id + '"'))
    }
    assert.ok(opening.includes('href="/average-stock-market-return/"'))

    assert.ok(html.includes('<details class="sp-publish"><summary>Share, download or embed the chart</summary>'))
    assert.ok(opening.includes('<summary>More</summary>'))
    assert.equal(html.match(/Usage &amp; Licensing/g)?.length, 1)
    assert.ok(html.includes('href="#sp500-usage"'))
    const terms = html.slice(html.indexOf('<footer id="sp500-usage"'))
    assert.ok(html.indexOf(terms) > html.indexOf('Follow the research'))
    assert.ok(terms.includes('Usage &amp; Licensing') && terms.includes('href="/contact"'))
    const table = html.match(/<article class="[^"]*sp500-period-study"[^>]*>([\s\S]*?)<\/article>/)?.[1]
    assert.ok(table)
    assert.equal(html.match(/id="tni-search-ai-context"/g)?.length, 1)
    assert.doesNotMatch(html, /figure is the arithmetic average|requires a different calculation|YEAR VIEW|Historical Returns Research/)
    const rows = Array.from(table.matchAll(/<tr><th scope="row">(.*?)<\/tr>/g), m => m[1])
    assert.equal(rows.length, 4)
    const end = data.summary.end_year
    for (const [i, years] of [3, 5, 10, 20].entries()) {
      const start = end - years + 1
      const values = data.data.filter(r => r.year >= start && r.year <= end).map(r => r.value)
      assert.equal(values.length, years)
      const growth = values.reduce((v, r) => v * (1 + r / 100), 1)
      const mean = values.reduce((v, r) => v + r, 0) / years
      const annualized = (growth ** (1 / years) - 1) * 100
      assert.ok(rows[i].includes(start + '–' + end))
      assert.ok(html.includes(start + '–' + end + ' • Annualized'))
      assert.ok(rows[i].includes(mean.toFixed(2) + '%'))
      assert.ok(rows[i].includes(annualized.toFixed(2) + '%'))
      assert.ok(rows[i].includes('$' + Math.round(10_000 * growth).toLocaleString('en-US')))
    }
  } finally {
    await server.close()
  }
})

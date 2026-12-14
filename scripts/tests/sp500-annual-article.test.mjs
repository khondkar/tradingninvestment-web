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
    const table = html.match(/<article class="[^"]*sp500-period-study"[^>]*>([\s\S]*?)<\/article>/)?.[1]
    assert.ok(table)
    assert.equal(html.match(/id="tni-search-ai-context"/g)?.length, 1)
    assert.doesNotMatch(html, /figure is the arithmetic average|requires a different calculation|YEAR VIEW|Historical Returns Research/)
    const rows = Array.from(table.matchAll(/<tr><th scope="row">(.*?)<\/tr>/g), m => m[1])
    assert.equal(rows.length, 4)
    const end = data.current_year.year - 1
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

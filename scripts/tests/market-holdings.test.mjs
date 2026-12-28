import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('each S&P 500 row links only to the published research for that security, even before hydration', async () => {
  const vite = await createServer({
    appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  })
  try {
    const { researchItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
    const { default: Holdings } = await vite.ssrLoadModule('/src/research/market-returns/MarketHoldings.tsx')
    const { CompactTables } = await vite.ssrLoadModule('/src/components/research/TableDisclosure.tsx')
    const html = renderToStaticMarkup(React.createElement(CompactTables.Provider, { value: true },
      React.createElement(Holdings)))
    const { constituents } = JSON.parse(readFileSync(new URL('../../src/data/market-today/constituents.json', import.meta.url)))
    const rows = [...html.matchAll(/<tr><th scope="row">([\s\S]*?)<\/th>/g)].map(m => m[1])
    assert.equal(rows.length, constituents.length)
    let count = 0
    for (const { ticker, yahoo_symbol } of constituents) {
      const row = rows.find(cell => cell.replace(/<[^>]+>/g, ' ').trim().split(/\s/)[0] === ticker)
      assert.ok(row, ticker)
      const links = [...row.matchAll(/href="([^"]+)"/g)].map(m => m[1])
      const published = researchItems.filter(item => item.categories.includes('stock') &&
        [ticker, yahoo_symbol].includes(item.symbol) && (!item.publishedAt || Date.parse(item.publishedAt) <= Date.now()))
      const primary = published.find(item => item.kind === 'annual')
      if (primary) assert.equal(links[0], primary.path, ticker)
      assert.deepEqual(links.sort(), published.map(item => item.path).sort(), ticker)
      if (published.length) count++
    }
    assert.ok(count > 0)
    // The research tab includes ETFs and stocks outside the index. Count linked
    // constituent rows separately from the full research directory.
    assert.equal(rows.filter(row => row.includes('href=')).length, count)
    assert.ok(html.includes('Search all ' + constituents.length + ' securities · TNI research'))
    assert.match(html, /<button[^>]*>TNI research<\/button>/)
    const funds = researchItems.filter(item => item.categories.includes('etf') && item.symbol.startsWith('XL') &&
      (!item.publishedAt || Date.parse(item.publishedAt) <= Date.now()))
    assert.equal((html.match(/<a class="mh-fund"/g) ?? []).length, funds.length)
    for (const { symbol, path } of funds) {
      assert.equal(html.split('href="' + path + '"').length, 2, symbol)
      assert.ok(html.includes('aria-label="' + symbol + ' ETF research for '), symbol)
    }
    for (const [symbol, sector] of [['XLF','Financials'], ['XLE','Energy'], ['XLK','Information Technology']]) {
      assert.ok(html.includes('aria-label="' + symbol + ' ETF research for ' + sector + '"'))
    }
  } finally {
    await vite.close()
  }
})

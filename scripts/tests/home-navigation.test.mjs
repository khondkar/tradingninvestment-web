import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('homepage desktop and mobile menus link directly to the TNI app and its tools', async () => {
  const server = await createServer({
    appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { default: Home } = await server.ssrLoadModule('/src/components/home/PremiumResearchHome.tsx')
    const html = renderToStaticMarkup(createElement(Home))
    const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0]
    assert.ok(header)
    const menus = header.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/g)
    assert.equal(menus?.length, 2)
    for (const menu of menus) {
      const links = [...menu.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
        .map(([, href, label]) => [label.trim(), href])
      for (const [name, url] of [
        ['TNI APP', 'https://app.tradingninvestment.com/'],
        ['Prediction Lab', 'https://app.tradingninvestment.com/prediction-lab'],
        ['News Agent', 'https://app.tradingninvestment.com/live/news'],
      ]) {
        assert.deepEqual(links.filter(([label]) => label === name), [[name, url]])
      }
      assert.doesNotMatch(menu, /market tools|href="#tools"|href="#prediction-lab-intro"/i)
    }
    assert.match(header, /href="#start-trial"/)
    assert.match(html, /id="tools"/)
  } finally {
    await server.close()
  }
})

test('public search ranks tickers, tools and phrases consistently across pages', async t => {
  const server = await createServer({
    appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const { findMatches, popular } = await server.ssrLoadModule('/src/components/home/searchCatalog.ts')
  const { researchItems } = await server.ssrLoadModule('/src/research/discovery.ts')
  const { default: Home } = await server.ssrLoadModule('/src/components/home/PremiumResearchHome.tsx')
  const { default: Search } = await server.ssrLoadModule('/src/components/home/HomeSearch.tsx')
  const html = renderToStaticMarkup(createElement(Home))
  // The field must exist before the tap, even while the index is still loading.
  assert.match(html, /<dialog[^>]+id="tni-search-dialog"[^>]*>[\s\S]*?<input id="tni-site-query"/)
  assert.match(html, /aria-controls="tni-search-dialog"/)
  assert.match(renderToStaticMarkup(createElement(Search,{mode:'research'})),/id="tni-library-query"/)
  assert.equal(new Set(popular.map(x=>x.path)).size, popular.length)

  await t.test('every listed annual ticker opens its own study first', () => {
    for (const item of researchItems.filter(r=>r.kind === 'annual')) {
      const results = findMatches(' $'+item.symbol.toLowerCase()+' ')
      assert.equal(results[0]?.path,item.path,item.symbol)
      assert.equal(new Set(results.map(r=>r.path)).size,results.length)
    }
  })
  await t.test('search distinguishes symbols, indexes, timeframes and named tools', () => {
    for (const [query,expected] of [
      ['QQQ','/qqq-returns/'], ['QQQM','/qqqm-stock/'], ['MU','/mu-stock-price-returns-risk-backtests/'],
      ['TQQQ price','/tqqq-returns/'], ['Apple stock price','/aapl-stock-yearly-return/'],
      ['sp500','/sp-500-returns/'], ['S&P500','/sp-500-returns/'], ['S & P 500 returns by year','/sp-500-returns/'],
      ['S&P 500 monthly','/sp-500-monthly-returns/'], ['NASDAQ monthly return','/nasdaq-monthly-returns/'],
      ['Dow Jones','/stock-market-historical-returns/'], ['DJIA','/stock-market-historical-returns/'],
      ['1929 chart','/stock-market-crash-of-1929/'], ['earnings calendar','/stock-market-today/earnings-calendar/'],
      ['trading','/trading/'], ['etf scanner','/research/scanners/leveraged-etf/'],
      ['predictionlab','https://app.tradingninvestment.com/prediction-lab'],
      ['news agent','https://app.tradingninvestment.com/live/news'],
      ['TNI app','https://app.tradingninvestment.com/'],
    ]) assert.equal(findMatches(query)[0]?.path,expected,query)
    assert.deepEqual(findMatches('  '),[])
    assert.deepEqual(findMatches('zzz-no-such-study'),[])
  })
  await t.test('matching labs prefer the current stock and respect explicit tickers', () => {
    const micron='/mu-stock-price-returns-risk-backtests/'
    assert.equal(findMatches('trading lab',micron)[0]?.path,micron+'#mu-trading-lab')
    assert.equal(findMatches('TQQQ strategy lab',micron)[0]?.path,'/tqqq-returns/#tqqq-strategy-lab')
    assert.equal(findMatches('NVDA holdings')[0]?.path,'/nvda-returns/#nvda-holdings')
    assert.ok(!findMatches('CAT').some(item=>item.path.endsWith('#cat-trading-lab')))
  })
})

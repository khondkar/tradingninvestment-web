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
        ['TNI App', 'https://app.tradingninvestment.com/'],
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

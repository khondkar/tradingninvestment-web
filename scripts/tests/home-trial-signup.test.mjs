import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('homepage signup starts with email and offers a password inline', async () => {
  const server = await createServer({
    appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { StockOffer } = await server.ssrLoadModule('/src/components/home/HomeOffer.tsx')
    const { requestPage, trialUrl } = await server.ssrLoadModule('/src/components/home/homeLinks.ts')
    const html = renderToStaticMarkup(createElement(StockOffer))
    const target = html.indexOf('id="' + trialUrl.slice(1) + '"')
    assert.ok(target >= 0 && target < html.indexOf('id="stock-example"'))

    const form = html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0]
    assert.ok(form?.includes('action="' + requestPage + '"'))
    const inputs = form.match(/<input\b[^>]*>/g).filter(tag => !tag.includes('type="hidden"'))
    assert.equal(inputs.length, 1)
    assert.match(inputs[0], /type="email"/)
    assert.match(inputs[0], /autoComplete="email"/i)
    assert.match(inputs[0], /\brequired\b/)
    // Without JS the fallback GET must never include a visitor's address.
    assert.doesNotMatch(inputs[0], /\bname=/i)
    assert.match(form, /type="submit"/)
    assert.match(form, /15 days/)
    assert.match(form, /set your password/)
    assert.doesNotMatch(html, /setup link|check your inbox/i)
    assert.match(html, /class="trial-confirm"/)
  } finally {
    await server.close()
  }
})

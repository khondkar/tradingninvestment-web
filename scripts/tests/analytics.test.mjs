import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Run the actual inline code with a fake document. No hits leave the test.
function loadAnalytics(html, origin) {
  assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*googletagmanager\.com/i)
  const snippets = [...html.matchAll(/<script id="tni-analytics">([\s\S]*?)<\/script>/g)]
  assert.equal(snippets.length, 1)
  const window = {}
  const scripts = []
  const document = {
    createElement: name => ({ name }),
    head: { appendChild: el => scripts.push(el) }
  }
  runInNewContext(snippets[0][1], { window, document, location: new URL(origin) })
  return { window, scripts }
}

for (const page of ['index.html', 'sp-500-2027-bull-case/index.html']) {
  const html = readFileSync(new URL('../../' + page, import.meta.url), 'utf8')
  test(page + ' skips analytics on local builds and preview hosts', () => {
    for (const origin of [
      'http://127.0.0.1:43669', 'http://localhost:5173', 'http://[::1]:4173',
      'http://192.168.1.2:5173', 'https://tni-frontend.onrender.com',
      'https://preview.tradingninvestment.com', 'https://tradingninvestment.com.example.org',
      'https://tradingninvestment.com:4173', 'file:///tmp/index.html'
    ]) {
      const { window, scripts } = loadAnalytics(html, origin)
      assert.equal(scripts.length, 0, origin)
      assert.equal(window.gtag, undefined, origin)
      assert.equal(window.dataLayer, undefined, origin)
    }
  })

  test(page + ' configures GA4 exactly once on both live website origins', () => {
    for (const origin of ['https://tradingninvestment.com', 'https://www.tradingninvestment.com']) {
      const { window, scripts } = loadAnalytics(html, origin)
      assert.deepEqual(scripts, [{
        name: 'script', async: true, src: 'https://www.googletagmanager.com/gtag/js?id=G-C9VYW9XNZ2'
      }])
      assert.equal(window.dataLayer.length, 2)
      assert.equal(window.dataLayer[0][0], 'js')
      assert.deepEqual([...window.dataLayer[1]], ['config', 'G-C9VYW9XNZ2'])
      window.gtag('event', 'research_share', { ticker: 'CSCO' })
      assert.equal(window.dataLayer[2][1], 'research_share')
    }
  })
}

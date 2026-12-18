import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { qqqmRecoveryCard } from '../qqqm-recovery-card.ts'
import { applyArticleImage } from '../publication-html.mjs'

const route = '/qqqm-stock/'
const vite = await createServer({
  appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { publicationSettings, getPublicationImage, getPublicationImageAlt } = await vite.ssrLoadModule('/src/research/publication.ts')
const image = getPublicationImage(route, 'qqqm-stock')
const alt = getPublicationImageAlt(route, image)

test('QQQM preview uses daily prices and the three year-end balances in the article', () => {
  const csv = readFileSync(new URL('../../src/data/market/qqqm/daily.csv', import.meta.url), 'utf8')
  const svg = qqqmRecoveryCard(csv)
  assert.match(svg, /width="1200" height="630"/)
  for (const value of ['$10,000', '$6,697', '$10,305', '3.05%', 'excluding dividends']) {
    assert.ok(svg.includes(value), value)
    assert.ok(alt.includes(value), value)
  }
  assert.match(svg, /−33\.03%/)
  assert.match(svg, /\+53\.88%/)
  assert.throws(() => qqqmRecoveryCard(csv.replace(/^2022-12-30,.*\n/m, '')), /year-end/)
})

test('QQQM card, Open Graph, large X card and article schema use the same image', () => {
  assert.equal(image, publicationSettings[route].image)
  const url = 'https://tradingninvestment.com' + image
  const html = '<head><title>QQQM</title><meta property="og:image" content="old"><meta property="og:image:width" content="80"><meta name="twitter:card" content="summary"><script type="application/ld+json">{"@type":"Article"}</script></head>'
  const apply = page => applyArticleImage(page, url, alt, {width:1200, height:630, format:'png'})
  const final = apply(apply(html))
  for (const [name, value] of Object.entries({
    'og:image':url, 'og:image:width':'1200', 'og:image:height':'630', 'og:image:type':'image/png',
    'og:image:alt':alt, 'twitter:image':url, 'twitter:card':'summary_large_image', 'twitter:image:alt':alt,
  })) {
    assert.equal(final.split('"' + name + '"').length, 2, name)
    assert.ok(final.includes('"' + name + '" content="' + value + '"'), name)
  }
  assert.ok(final.includes('"image":"' + url + '"'))
})

test('Research and ETF pages link directly to the QQQM chart card before hydration', async () => {
  const { getHub, getRelatedItems, researchItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { default: ResearchExperience } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const { ResearchTrail } = await vite.ssrLoadModule('/src/components/research/ResearchDiscovery.tsx')
  for (const path of ['/research/', '/research/etfs/', '/research/etfs/leveraged/', '/research/etfs/qqqm/', '/research/etfs/qqq/']) {
    const html = renderToStaticMarkup(React.createElement(ResearchExperience, {hub: getHub(path)}))
    const card = html.match(/<a class="tni-r-study" href="\/qqqm-stock\/">([\s\S]*?)<\/a>/)
    assert.ok(card && card[1].includes('src="' + image + '"'), path)
    assert.ok(card[1].includes('alt="' + alt + '"'), path)
    if (path === '/research/etfs/leveraged/') {
      assert.match(card[1], /Unleveraged Nasdaq-100 comparison/)
      assert.ok(html.indexOf(card[0]) < html.indexOf('tni-r-company-list'))
      assert.equal(html.split('href="/qqqm-stock/"').length, 2)
      assert.equal(getHub(path).match(researchItems.find(item => item.path === route)), false)
      assert.equal(getHub('/research/etfs/qqqm/').parent, '/research/etfs/regular/')
    }
  }
  const trail = renderToStaticMarkup(React.createElement(ResearchTrail, {path:route}))
  assert.match(trail, /href="\/research\/etfs\/">ETFs/)
  const qqq = researchItems.find(item => item.path === '/qqq-returns/')
  assert.ok(getRelatedItems(qqq).some(item => item.path === route))
})

test('leveraged ETF search shows QQQM as an unleveraged comparison only when relevant', async () => {
  const { getHub, getHubItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { CompanyDirectory } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const context = '/research/etfs/leveraged/'
  const items = getHubItems(getHub(context))
  const search = query => renderToStaticMarkup(React.createElement(CompanyDirectory, {items, context, category:'etf', query}))
  for (const query of [' qqqm ', 'Invesco', 'Nasdaq-100']) {
    const html = search(query)
    assert.ok(html.includes('href="/qqqm-stock/"'))
    assert.doesNotMatch(html, /No matches|0 funds with research/)
  }
  const leveraged = search('TQQQ')
  assert.ok(leveraged.includes('href="/research/etfs/tqqq/'))
  assert.ok(!leveraged.includes('href="/qqqm-stock/"'))
  assert.match(search('nonexistent-fund'), /No matches/)
})

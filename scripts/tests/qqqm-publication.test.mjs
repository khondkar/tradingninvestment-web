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
  assert.throws(() => qqqmRecoveryCard(csv.replace(/^2022-12-30,.*\r?\n/m, '')), /year-end/)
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

test('Research leads with market history and keeps TQQQ beside the Dow before hydration', async () => {
  const { getHub } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { default: ResearchExperience } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const html = renderToStaticMarkup(React.createElement(ResearchExperience, {hub: getHub('/research/')}))
  const feature = html.split('<section class="tni-r-fund-feature">')[1].split('</section>')[0]
  assert.ok(feature.includes('<h2>Featured article</h2>'))
  const pair = html.split('<div class="tni-r-featured">')[1].split('</section>')[0]
  // Every study also has a permanent link in the all-studies directory.
  const directory = html.match(/<details [^>]*id="research-index"[^>]*>[\s\S]*?<\/details>/)?.[0]
  assert.ok(directory)
  const landing = html.replace(directory, '')
  assert.ok(feature.includes('1872–present'))
  assert.ok(feature.includes('Browse indexes'))
  assert.ok(pair.includes('Trading Lab'))
  // Each landing chart opens separately from its crawlable article link.
  assert.equal((feature + pair).match(/aria-haspopup="dialog"/g)?.length, 3)
  assert.equal((feature + pair).match(/<dialog class="tni-r-chart-view"/g)?.length, 3)
  assert.equal((feature + pair).match(/<a class="tni-r-study-body" href=/g)?.length, 3)
  assert.doesNotMatch(feature + pair, /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<button\b/)
  assert.ok(pair.indexOf('href="/100-years-dow') > pair.indexOf('href="/tqqq-returns/"'))
  for (const [section, slug] of [[feature, 'average-stock-market-return'], [pair, 'tqqq-returns']]) {
    const path = '/' + slug + '/'
    const chart = getPublicationImage(path, slug)
    assert.ok(section.includes('href="' + path + '"'))
    assert.ok(section.includes('src="' + chart + '"'))
    assert.ok(section.includes('alt="' + getPublicationImageAlt(path, chart) + '"'))
    assert.equal(landing.split('href="' + path + '"').length, 2)
    assert.equal(directory.split('href="' + path + '"').length, 2)
  }
  assert.ok(directory.includes('href="/qqqm-stock/"'))
  assert.ok(!landing.includes('href="/qqqm-stock/"'))
})

test('ETF pages still link directly to the QQQM chart card before hydration', async () => {
  const { getHub, getRelatedItems, researchItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { default: ResearchExperience } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const { ResearchTrail } = await vite.ssrLoadModule('/src/components/research/ResearchDiscovery.tsx')
  for (const path of ['/research/etfs/', '/research/etfs/qqqm/', '/research/etfs/qqq/']) {
    const html = renderToStaticMarkup(React.createElement(ResearchExperience, {hub: getHub(path)}))
    const card = html.match(/<a class="tni-r-study" href="\/qqqm-stock\/">([\s\S]*?)<\/a>/)
    assert.ok(card && card[1].includes('src="' + image + '"'), path)
    assert.ok(card[1].includes('alt="' + alt + '"'), path)
  }
  const trail = renderToStaticMarkup(React.createElement(ResearchTrail, {path:route}))
  assert.match(trail, /href="\/research\/etfs\/">ETFs/)
  const qqq = researchItems.find(item => item.path === '/qqq-returns/')
  assert.ok(getRelatedItems(qqq).some(item => item.path === route))
})

test('the leveraged ETF list includes one labeled QQQM row while the fund stays in regular ETFs', async () => {
  const { getHub, getHubItems, getResearchCompanies, researchItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { default: ResearchExperience } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const hub = getHub('/research/etfs/leveraged/')
  const html = renderToStaticMarkup(React.createElement(ResearchExperience, { hub }))
  const list = html.match(/<div class="tni-r-company-list">([\s\S]*?)<\/div>/)[1]
  const rows = [...list.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)]
  const funds = getResearchCompanies(getHubItems(hub), 'etf')
  assert.equal(rows.length, funds.length + 1)
  assert.ok(html.includes(rows.length + ' funds with research'))
  assert.equal(html.split('href="' + route + '"').length, 2)
  assert.doesNotMatch(html, /tni-r-fund-feature/)
  const row = rows.find(([, href]) => href === route)
  assert.ok(row)
  assert.match(row[2], /QQQM<\/span>.*Invesco NASDAQ 100 ETF.*1× — Unleveraged.*1 study/)
  assert.ok(rows.some(([, href]) => href.startsWith('/research/etfs/tqqq/')))
  assert.equal(hub.match(researchItems.find(item => item.path === route)), false)
  assert.equal(getHub('/research/etfs/qqqm/').parent, '/research/etfs/regular/')
  const regular = renderToStaticMarkup(React.createElement(ResearchExperience, {hub: getHub('/research/etfs/regular/')}))
  assert.ok(regular.includes('href="/research/etfs/qqqm/?from='))
})

test('leveraged ETF search shows QQQM as an unleveraged comparison only when relevant', async () => {
  const { getHub, getHubItems } = await vite.ssrLoadModule('/src/research/discovery.ts')
  const { CompanyDirectory } = await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const context = '/research/etfs/leveraged/'
  const items = getHubItems(getHub(context))
  const search = query => renderToStaticMarkup(React.createElement(CompanyDirectory, {items, context, category:'etf', query}))
  for (const query of [' qqqm ', 'Invesco', 'unleveraged']) {
    const html = search(query)
    assert.ok(html.includes('href="/qqqm-stock/"'))
    assert.match(html, /1× — Unleveraged/)
    assert.match(html, /1 fund with research/)
    assert.doesNotMatch(html, /No matches|0 funds with research/)
  }
  // Exposure searches include the leveraged funds that share QQQM's index.
  const nasdaq = search('Nasdaq-100')
  assert.ok(nasdaq.includes('href="/qqqm-stock/"'))
  assert.match(nasdaq, /1× — Unleveraged/)
  for(const ticker of ['SQQQ','TQQQ','QLD']) assert.ok(nasdaq.includes('>'+ticker+'</span>'),ticker)
  assert.ok(!nasdaq.includes('>SOXL</span>'))
  const leveraged = search('TQQQ')
  assert.ok(leveraged.includes('href="/research/etfs/tqqq/'))
  assert.ok(!leveraged.includes('href="/qqqm-stock/"'))
  assert.match(search('nonexistent-fund'), /No matches/)
})

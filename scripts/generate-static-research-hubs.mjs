import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const origin = 'https://tradingninvestment.com'
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
let graph
let getHubSearch
let App
let backtest
let payday
let paydaySocial
let paydayVideo
let marketCap
let marketHistory
let nasdaqOpen
let january
let januaryVideo
let januaryImageAlt
let searchTitle
let imageAlt
let video
let author
try {
  getHubSearch = (await vite.ssrLoadModule('/src/research/search-metadata.ts')).getHubSearch
  graph = await vite.ssrLoadModule('/src/research/discovery.ts')
  // Exercise the same search readers use, including results below the latest three.
  const { findMatches } = await vite.ssrLoadModule('/src/components/home/searchCatalog.ts')
  for (const item of graph.researchItems) {
    if (findMatches(item.title, '/research/')[0]?.path !== item.path)
      throw new Error('Research search did not resolve the article title ' + item.path)
    if (item.symbol && !findMatches(item.symbol, '/research/').some(hit => hit.path === item.path))
      throw new Error('Research search omitted ' + item.path + ' for ' + item.symbol)
  }
  console.log('Verified Research search for ' + graph.researchItems.length + ' articles.')
  const appModule = await vite.ssrLoadModule('/src/App.tsx')
  const publication = await vite.ssrLoadModule('/src/research/qqq-qld-tqqq/publication.ts')
  backtest = publication.backtestPublication
  searchTitle = publication.backtestSearchTitle
  imageAlt = publication.backtestImageAlt
  video = publication.backtestVideo
  author = (await vite.ssrLoadModule('/src/research/author.ts')).kamalResearchAuthor
  App = appModule.default
  await appModule.prepareApp('/research/archive/')
  marketCap = (await vite.ssrLoadModule('/src/research/market-cap-towers/publication.ts')).marketCapPublication
  marketHistory = await vite.ssrLoadModule('/src/research/market-cap-towers/history.ts')
  await appModule.prepareApp(marketCap.path)
  nasdaqOpen = await vite.ssrLoadModule('/src/research/nasdaq-dec7/publication.ts')
  await appModule.prepareApp(nasdaqOpen.nasdaqOpenPublication.path)
  const outlook = await vite.ssrLoadModule('/src/research/january-2027/publication.ts')
  january = outlook.januaryPublication
  januaryVideo = outlook.januaryVideo
  januaryImageAlt = outlook.januaryImageAlt
  await appModule.prepareApp(january.path)
  await appModule.prepareApp(backtest.path)
  const partTwo = await vite.ssrLoadModule('/src/research/tqqq-payday/publication.ts')
  payday = partTwo.paydayPublication
  paydaySocial = partTwo.paydaySocial
  paydayVideo = partTwo.paydayVideo
  await appModule.prepareApp(payday.path)
  await appModule.prepareApp('/qqq-vs-tqqq-dca-vs-buy-and-hold/')
} finally {
  await vite.close()
}

const { researchHubs, researchItems, getItemHubs, getRelatedItems } = graph
// Keep recommendation metadata on the same public graph as the library.
const researchDir = path.join(dist, 'data/research')
fs.mkdirSync(researchDir, { recursive: true })
fs.writeFileSync(path.join(researchDir, 'topics.json'), JSON.stringify(researchItems.map(item => ({
  url: origin + item.path, symbol: item.symbol || null, kind: item.kind,
  categories: item.categories, topics: graph.getResearchTopics(item),
  related: getRelatedItems(item).map(other => origin + other.path),
}))) + '\n')
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const link = (url, label) => `<a href="${escape(url)}">${escape(label)}</a>`
const etfStyles = fs.readFileSync(path.join(root, 'src/components/research/EtfSpotlight.css'), 'utf8')
const researchStyles = fs.readFileSync(path.join(root, 'src/components/research/ResearchExperience.css'), 'utf8')
const landingStyles = fs.readFileSync(path.join(root, 'src/components/research/ResearchLanding.css'), 'utf8')

for (const hub of researchHubs) {
  // Render the same React route used by the browser, including the site shell.
  const markup = renderToString(React.createElement(App, { pathname: hub.path }))
  const { title, description } = getHubSearch(hub)
  let html = template
    .replace('</head>', `<style id="tni-research-initial-styles">${researchStyles}${hub.view === 'landing' ? landingStyles : ''}${hub.path === '/research/etfs/leveraged/' ? etfStyles : ''}</style></head>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/, `$1${escape(description)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/>)/, `$1${escape(title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/>)/, `$1${escape(description)}$2`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*("\s*\/>)/, `$1${escape(title)}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*("\s*\/>)/, `$1${escape(description)}$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*("\s*\/>)/, `$1${origin + hub.path}$2`)
    .replace(/(<meta\s+property="og:type"\s+content=")[^"]*("\s*\/>)/, '$1website$2')
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/>)/, `$1${origin + hub.path}$2`)
    .replace('<div id="root"></div>', `<div id="root">${markup}</div>`)
  if (!html.includes(markup)) throw new Error(`Unable to inject hub content for ${hub.path}`)
  if (hub.path === '/research/') html = html.replace('</head>',
    '<link rel="alternate" type="application/json" title="TNI research catalog" href="/data/research/index.json"></head>')
  const target = path.join(dist, hub.path.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, html)
}

// Keep previously shared /topics/ shortcuts pointing at the fund cards.
for (const symbol of ['tsll', 'sqqq']) {
  const fund = `/research/etfs/${symbol}/`
  const topics = `${fund}topics/`
  if (graph.getHub(topics) || !graph.getHub(fund)) continue
  fs.mkdirSync(path.join(dist, topics.slice(1)), { recursive: true })
  const title = `${symbol.toUpperCase()} fund research`
  fs.writeFileSync(path.join(dist, topics.slice(1), 'index.html'), `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | TradingNInvestment</title>
  <link rel="canonical" href="${origin}${fund}">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0; url=${fund}">
</head><body><a href="${fund}">${title}</a></body></html>`)
}

// Render both backtests inside the site shell with their own social previews.
const canonical = origin + backtest.path
const image = origin + backtest.image
const schema = { '@context': 'https://schema.org', '@type': 'Article', headline: backtest.title,
  description: backtest.description, datePublished: backtest.publishedAt, image, mainEntityOfPage: canonical,
  author: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@id': origin + '/#organization' }, inLanguage: 'en-US',
  about: ['QQQ', 'QLD', 'TQQQ'].map(name => ({ '@type': 'Thing', name })),
  video: { '@type': 'VideoObject', ...video },
}
const backtestHead = `<title>${escape(searchTitle)}</title><link rel="canonical" href="${canonical}">
<meta name="description" content="${escape(backtest.description)}">
<meta name="author" content="${escape(author.name)}"><meta property="article:author" content="${origin + author.url}">
<meta property="article:published_time" content="${backtest.publishedAt}"><meta property="article:section" content="ETF Research">
<meta property="og:type" content="article"><meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="TNI"><meta property="og:title" content="${escape(searchTitle)}">
<meta property="og:description" content="${escape(backtest.description)}"><meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(imageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${escape(imageAlt)}">
<meta name="twitter:title" content="${escape(searchTitle)}"><meta name="twitter:description" content="${escape(backtest.description)}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>`
const paydayUrl = origin + payday.path
const paydayImage = origin + payday.image
const paydaySchema = {
  '@context': 'https://schema.org', '@type': 'Article', headline: payday.title,
  alternativeHeadline: paydaySocial.title, description: payday.description,
  datePublished: payday.publishedAt, mainEntityOfPage: paydayUrl,
  video: { '@type': 'VideoObject', ...paydayVideo },
  image: paydayImage, articleSection: 'ETF Research', inLanguage: 'en-US',
  author: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@id': origin + '/#organization' },
  about: ['QQQ', 'QLD', 'TQQQ', 'Monthly investing', 'Buying a 20% QQQ dip', '200-day simple moving average']
    .map(name => ({ '@type': 'Thing', name })),
}
const paydayHead = `<title>${escape(payday.title)}</title><link rel="canonical" href="${paydayUrl}">
<meta name="description" content="${escape(payday.description)}">
<meta name="author" content="${escape(author.name)}"><meta property="article:author" content="${origin + author.url}">
<meta property="article:published_time" content="${payday.publishedAt}"><meta property="article:section" content="ETF Research">
<meta property="og:type" content="article"><meta property="og:url" content="${paydayUrl}">
<meta property="og:site_name" content="TradingNInvestment"><meta property="og:title" content="${escape(paydaySocial.title)}">
<meta property="og:description" content="${escape(paydaySocial.description)}"><meta property="og:image" content="${paydayImage}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(paydaySocial.imageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${paydayImage}">
<meta name="twitter:image:alt" content="${escape(paydaySocial.imageAlt)}">
<meta name="twitter:title" content="${escape(paydaySocial.title)}"><meta name="twitter:description" content="${escape(paydaySocial.description)}">
<script type="application/ld+json">${JSON.stringify(paydaySchema)}</script>`
const januaryUrl = origin + january.path
const januaryImage = origin + january.image
const januarySchema = {
  '@context': 'https://schema.org', '@type': 'Article', mainEntityOfPage: januaryUrl,
  headline: january.title, description: january.description, datePublished: january.publishedAt, image: januaryImage,
  author: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@id': origin + '/#organization' }, inLanguage: 'en-US',
  subjectOf: { '@type': 'WebPage', name: januaryVideo.title, url: januaryVideo.watch },
  about: ['SPY', 'QQQ', 'Nasdaq-100', 'S&P 500', 'January seasonality'],

}
const januaryHead = `<title>${escape(january.title)}</title><link rel="canonical" href="${januaryUrl}">
<meta name="description" content="${escape(january.description)}"><meta name="author" content="${escape(author.name)}">
<meta property="og:type" content="article"><meta property="og:url" content="${januaryUrl}">
<meta property="og:site_name" content="TNI"><meta property="article:author" content="${origin + author.url}">
<meta property="og:title" content="${escape(january.title)}"><meta property="og:description" content="${escape(january.description)}">
<meta property="og:image" content="${januaryImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(januaryImageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(january.title)}">
<meta name="twitter:description" content="${escape(january.description)}"><meta name="twitter:image" content="${januaryImage}">
<script type="application/ld+json">${JSON.stringify(januarySchema)}</script>`
const nasdaqArticle = nasdaqOpen.nasdaqOpenPublication
const nasdaqUrl = origin + nasdaqArticle.path
const nasdaqImage = origin + nasdaqArticle.image
const nasdaqSchema = {
  '@context': 'https://schema.org', '@type': 'Article',
  mainEntityOfPage: nasdaqUrl, headline: nasdaqArticle.title, description: nasdaqArticle.description,
  datePublished: nasdaqArticle.publishedAt, image: nasdaqImage, inLanguage: 'en-US',
  author: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@type': 'Organization', name: 'TradingNInvestment', url: origin },
  video: { '@type': 'VideoObject', ...nasdaqOpen.nasdaqOpenVideo },
}
const nasdaqHead = `<title>${escape(nasdaqArticle.title)}</title><link rel="canonical" href="${nasdaqUrl}">
<meta name="description" content="${escape(nasdaqArticle.description)}">
<meta name="author" content="${escape(author.name)}"><meta property="article:published_time" content="${nasdaqArticle.publishedAt}">
<meta property="og:type" content="article"><meta property="og:title" content="${escape(nasdaqArticle.title)}">
<meta property="og:description" content="${escape(nasdaqArticle.description)}"><meta property="og:url" content="${nasdaqUrl}">
<meta property="og:image" content="${nasdaqImage}"><meta property="og:image:alt" content="${escape(nasdaqOpen.chartAlt)}">
<meta property="og:image:width" content="1440"><meta property="og:image:height" content="780">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${nasdaqImage}">
<meta name="twitter:title" content="${escape(nasdaqArticle.title)}"><meta name="twitter:description" content="${escape(nasdaqArticle.description)}">
<script type="application/ld+json">${JSON.stringify(nasdaqSchema)}</script>`
const marketCapUrl = origin + marketCap.path
const marketCapImage = origin + marketCap.socialImage
const marketData = {
  '@context': 'https://schema.org', '@type': 'Dataset', '@id': marketCapUrl + '#dataset',
  name: marketCap.title + ' — Five-year returns, drawdowns and recovery',
  description: 'Ten leading U.S. companies at each of 11 market cap rankings from 1929 to 2026. Includes market values, five-year returns before and after each ranking, maximum drawdowns and recovery dates where available. The Dow price index is reported separately.',
  url: marketCapUrl, dateModified: marketCap.modifiedAt, inLanguage: 'en-US',
  license: origin + '/research-license/',
  creator: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@type': 'Organization', name: 'TradingNInvestment', url: origin },
  temporalCoverage: marketHistory.market(marketHistory.years[0]).before.start + '/' + marketHistory.cutoff,
  spatialCoverage: 'United States',
  variableMeasured: ['Market capitalization (USD)', 'Five-year return (%)', 'Maximum drawdown (%)',
    'Peak date', 'Trough date', 'Recovery date', 'Days from trough to recovery', 'Days below peak'],
  conditionsOfAccess: 'The article and charts are public. CSV downloads require a free TNI newsletter signup.',
}
const marketCapSchema = {
  '@context': 'https://schema.org', '@type': 'BlogPosting',
  mainEntity: { '@id': marketData['@id'] },
  headline: marketCap.title, description: marketCap.description, mainEntityOfPage: marketCapUrl,
  datePublished: marketCap.publishedAt, dateModified: marketCap.modifiedAt, image: marketCapImage, inLanguage: 'en-US',
  author: { '@type': 'Person', name: author.name, url: origin + author.url },
  publisher: { '@type': 'Organization', name: 'TradingNInvestment', url: origin },
}
const marketCapHead = `<title>${escape(marketCap.title)}</title><link rel="canonical" href="${marketCapUrl}">
<meta name="description" content="${escape(marketCap.description)}"><meta name="author" content="${escape(author.name)}">
<meta property="og:type" content="article"><meta property="og:url" content="${marketCapUrl}">
<meta property="og:title" content="${escape(marketCap.title)}"><meta property="og:description" content="${escape(marketCap.description)}">
<meta property="article:published_time" content="${marketCap.publishedAt}"><meta property="article:modified_time" content="${marketCap.modifiedAt}"><meta property="og:image" content="${marketCapImage}">
<meta property="og:image:alt" content="${escape(marketCap.socialImageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${marketCapImage}">
<meta name="twitter:image:alt" content="${escape(marketCap.socialImageAlt)}">
<meta name="twitter:title" content="${escape(marketCap.title)}"><meta name="twitter:description" content="${escape(marketCap.description)}">
<script type="application/ld+json">${JSON.stringify(marketCapSchema)}</script>
<script type="application/ld+json">${JSON.stringify(marketData)}</script>`
for (const [route, head, marker] of [
  [marketCap.path, marketCapHead, 'The 1929 starting line'],
  [nasdaqArticle.path, nasdaqHead, 'Three Nasdaq levels to watch into the close'],
  [january.path, januaryHead, 'January downside risk'],
  ['/qqq-vs-tqqq-dca-vs-buy-and-hold/', fs.readFileSync(path.join(root, 'src/pages/QqqTqqqDcaHead.html'), 'utf8'), 'How $12,000 Became $285,705'],
  [payday.path, paydayHead, 'Why did Sam buy on Christmas Eve?'],
  [backtest.path, backtestHead, 'Who won when all eight accounts counted?'],
]) {
  const markup = renderToString(React.createElement(App, { pathname: route }))
  if (!markup.includes(marker)) throw new Error('Missing research article markup for ' + route)
  if (route === marketCap.path) {
    if ((markup.match(/<tbody>/g) ?? []).length !== marketHistory.years.length * 10 ||
        (markup.match(/class="mh-dates-list"/g) ?? []).length !== marketHistory.years.length ||
        /href="[^"]*\.csv"/.test(markup)) {
      throw new Error('Check market-cap ranking tables, recovery dates and CSV signup controls')
    }
  }
  const page = template.replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\b[^>]*\b(?:name|property)=["'](?:description|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace('</head>', () => head + '</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
  fs.mkdirSync(path.join(dist, route.slice(1)), { recursive: true })
  fs.writeFileSync(path.join(dist, route.slice(1), 'index.html'), page)
}

// Article pages already contain their published text at build time. Add the
// same paths to that HTML so discovery links exist before React starts.
for (const item of researchItems) {
  const target = path.join(dist, item.path.slice(1), 'index.html')
  if (!fs.existsSync(target)) throw new Error(`Missing published article page: ${item.path}`)
  const hubs = getItemHubs(item)
  const related = getRelatedItems(item)
  const markup = `<nav aria-label="Explore related research" style="padding:18px 20px;background:#eff7f2;font:13px Arial,sans-serif;line-height:2"><strong>Explore ${escape(item.name)} research:</strong> ${[link('/research/', 'All research'), ...hubs.map((hub) => link(hub.path, hub.title)), ...related.map((other) => link(other.path, other.title))].join(' · ')}</nav>`
  let html = fs.readFileSync(target, 'utf8')
  if (html.includes('<div id="root">')) {
    html = html.replace('<div id="root">', `<div id="root">${markup}`)
  } else if (html.includes('</body>')) {
    html = html.replace('</body>', `${markup}</body>`)
  } else {
    throw new Error(`Unable to insert research links in ${item.path}`)
  }
  fs.writeFileSync(target, html)
}

// Keep homepage research links and references visible in the initial HTML.
const homepage = renderToString(React.createElement(App))
const homeHtml = template.replace('<div id="root"></div>', `<div id="root">${homepage}</div>`)
if (!homeHtml.includes('id="featured-research"')) throw new Error('Unable to prerender homepage research')
fs.writeFileSync(path.join(dist, 'index.html'), homeHtml)

console.log(`TNI research hubs generated: ${researchHubs.length}; article connections: ${researchItems.length}`)

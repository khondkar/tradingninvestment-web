import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
)

const dist = path.join(root, 'dist')
const articlePath = '/research/scanners/leveraged-etf/'

const origin = 'https://tradingninvestment.com'
const title = 'Leveraged ETF List & Scanner | 2x, 3x & Inverse ETFs | TNI'

const description = 'Search the global leveraged ETF list by ticker, market or target. Compare 2x, 3x and inverse ETFs, explore European ETPs separately and download a filtered CSV.'

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const template = fs.readFileSync(
  path.join(dist, 'index.html'),
  'utf8'
)

const vite = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

let App

try {
  const appModule = await vite.ssrLoadModule('/src/App.tsx')
  App = appModule.default

  await appModule.prepareApp(articlePath)
} finally {
  await vite.close()
}

const markup = renderToString(
  React.createElement(App, { pathname: articlePath })
)

if (
  !markup.includes('id="etf-list"') ||
  !markup.includes('id="etp-list"') ||
  !markup.includes('id="hk-list"') ||
  !markup.includes('IE00B4QNJJ23') ||
  !markup.includes('5SPY') ||
  (markup.match(/<h1[ >]/g) ?? []).length !== 1 ||
  !markup.includes('href="#entry-test"') ||
  !markup.includes('href="/qqq-qld-tqqq-monthly-vs-dip-vs-200-day-sma/"') ||
  !markup.includes('tni-les-guide-toggle') ||
  !markup.includes('How to use the leveraged ETF scanner') ||
  !markup.includes('Try it: compare TQQQ and SOXL') ||
  !markup.includes('tni-les-featured-history') ||
  !markup.includes('href="/100-years-dow-jones-industrial-average-djia-events-history-chart/"') ||
  !markup.includes('href="/average-stock-market-return/"') ||
  !markup.includes('100 Years of Dow Jones History') ||
  !markup.includes('Average Stock Market Return')
) {
  throw new Error('Leveraged ETF scanner SSR content missing')
}

const canonical = origin + articlePath

const scannerSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': canonical + '#webpage',
      url: canonical,
      name: title,
      description,
      inLanguage: 'en-US',
      mainEntity: { '@id': canonical + '#application' }
    },
    {
      '@type': 'ItemList',
      '@id': canonical + '#directory',
      name: 'Leveraged ETF and ETP lists',
      isPartOf: { '@id': canonical + '#webpage' },
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Leveraged and inverse ETF list', url: canonical + '#etf-list' },
        { '@type': 'ListItem', position: 2, name: 'Other leveraged and inverse ETPs', url: canonical + '#etp-list' },
        { '@type': 'ListItem', position: 3, name: 'Hong Kong leveraged and inverse products', url: canonical + '#hk-list' }
      ]
    },
    {
      '@type': 'WebApplication',
      '@id': canonical + '#application',
      name: 'TNI Leveraged ETF List and Scanner',
      url: canonical,
      description,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      featureList: [
        'Browse the ETF list by market and other ETPs by issuer',
        'Search by ISIN and international ticker symbols',
        'Download the filtered list as CSV',
        'Search leveraged and inverse ETF candidates',
        'Filter by direction, leverage and asset class',
        'Sort ETF directory and research coverage',
        'Compare two to four selected ETFs',
        'View available saved market-data snapshots'
      ]
    },
    {
      '@type': 'BreadcrumbList',
      '@id': canonical + '#breadcrumbs',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: origin + '/'
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Research',
          item: origin + '/research/'
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Leveraged ETF Scanner',
          item: canonical
        }
      ]
    }
  ]
}


let html = template
  .replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(title)}</title>`
  )
  .replace(
    /(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/,
    `$1${escapeHtml(description)}$2`
  )
  .replace(
    /(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/>)/,
    `$1${escapeHtml(title)}$2`
  )
  .replace(
    /(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/>)/,
    `$1${escapeHtml(description)}$2`
  )
  .replace(
    /(<meta\s+name="twitter:title"\s+content=")[^"]*("\s*\/>)/,
    `$1${escapeHtml(title)}$2`
  )
  .replace(
    /(<meta\s+name="twitter:description"\s+content=")[^"]*("\s*\/>)/,
    `$1${escapeHtml(description)}$2`
  )
  .replace(
    /(<meta\s+property="og:url"\s+content=")[^"]*("\s*\/>)/,
    `$1${canonical}$2`
  )
  .replace(
    /(<meta\s+property="og:type"\s+content=")[^"]*("\s*\/>)/,
    '$1article$2'
  )
  .replace(
    /(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/>)/,
    `$1${canonical}$2`
  )
  .replace(
    '<div id="root"></div>',
    () => `<div id="root">${markup}</div>`
  )
  .replace(
    '</head>',
    `<script type="application/ld+json">${JSON.stringify(scannerSchema).replaceAll('<', '\\u003c')}</script>\n</head>`
  )

if (!html.includes(markup)) {
  throw new Error('Unable to inject Leveraged ETF scanner HTML')
}

const target = path.join(
  dist,
  articlePath.slice(1),
  'index.html'
)

fs.mkdirSync(path.dirname(target), { recursive: true })
fs.writeFileSync(target, html)

console.log(`TNI static Leveraged ETF scanner generated: ${articlePath}`)
console.log(`SSR article: PASS`)

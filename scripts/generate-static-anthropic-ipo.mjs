import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const stock = process.argv.includes('--stock')
const stockPath = '/ant-stock/'
const quote = JSON.parse(fs.readFileSync(path.join(root, 'src/data/article-prices/ANT.json'), 'utf8'))
const route = stock ? stockPath : '/research/anthropic-ipo-debut-performance/'
const origin = 'https://tradingninvestment.com'
const title = stock ? 'ANT Stock: Anthropic Price, Returns, Drawdowns & Risk | TNI' : 'Anthropic IPO: Who Gets the First-Day Gains? | TNI'
const description = stock ? 'Track Anthropic (ANT) stock and compare returns from the IPO offer, first trade and first close. Explore holdings, risk, drawdowns and a $10,000 calculator.' : 'Three of 15 IPOs gained from their offer price but fell from their opening trade. Compare debut returns, entry prices and Anthropic’s financial risks.'
const headline = stock ? 'Anthropic (ANT) Stock Price, Returns & Risk' : 'Anthropic IPO: Who Gets the First-Day Gains?'
const image = stock ? origin + '/images/social/research/ant-stock-tni-og.png' : `${origin}/images/social/research/mega-ipo-yearly-medians.png`
const imageAlt = stock ? 'ANT stock at the IPO offer, first trade and first close, with daily closes through December 18, 2026.' : 'Median first-day returns for 2022–2026 in two labeled panels: bought at IPO offer price and bought at market opening. Both returns end at the first-day close; three selected IPOs per year.'
const template = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
let markup
try {
  const { default: App, prepareApp } = await vite.ssrLoadModule('/src/App.tsx')
  await prepareApp(route)
  markup = renderToString(React.createElement(App, { pathname: route }))
} finally { await vite.close() }
if (stock) {
  for (const required of ['id="ant-holdings"', 'id="ant-risk"', 'id="ant-calculator"', quote.through, 'ANT stock questions']) {
    if (!markup.includes(required)) throw Error('Incomplete ANT page: ' + required)
  }
} else if (!markup.includes(headline) || !markup.includes('Corebridge Financial') || !markup.includes('INNIO')) throw new Error('IPO article SSR is incomplete')
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
for (const [attribute, name, content] of [
  ['name', 'description', description], ['property', 'og:title', title], ['property', 'og:description', description],
  ['property', 'og:url', origin + route], ['property', 'og:type', 'article'], ['property', 'og:image', image], ['property', 'og:image:alt', imageAlt],
  ['name', 'twitter:title', title], ['name', 'twitter:description', description], ['name', 'twitter:image', image],
]) {
  const pattern = new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*/?>`)
  if (!pattern.test(html)) throw new Error(`Missing metadata ${name}`)
  html = html.replace(pattern, `<meta ${attribute}="${name}" content="${escape(content)}" />`)
}
html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${origin + route}" />`)
html = html.replace('<div id="root"></div>', `<div id="root" data-tni-hydrate="article">${markup}</div>`)
const video = {
  "@type": "VideoObject",
  "@id": "https://tradingninvestment.com/research/anthropic-ipo-debut-performance/#ipo-video",
  "name": "Anthropic IPO: Who Really Gets the First-Day Gains?",
  "description": "A research walkthrough of 15 major US IPOs, comparing offer-price and opening-trade returns before examining Anthropic’s financial risks. Research snapshot: November 17, 2026.",
  "thumbnailUrl": [
    "https://tradingninvestment.com/images/social/research/mega-ipo-outcomes-youtube-thumbnail.png"
  ],
  "uploadDate": "2026-11-18",
  "duration": "PT6M55S",
  "embedUrl": "https://www.youtube-nocookie.com/embed/52f_PlXMaOk?rel=0",
  "url": "https://www.youtube.com/watch?v=52f_PlXMaOk",
  "creator": {
    "@id": "https://tradingninvestment.com/#organization"
  },
  "inLanguage": "en"
}
const schema = {
  '@context': 'https://schema.org', '@type': 'Article', headline, description, image,
  datePublished: '2026-11-17', dateModified: '2026-11-18', mainEntityOfPage: origin + route,
  author: { '@type': 'Person', name: 'Kamal Khondkar', url: origin + '/about/#kamal-khondkar' },
  publisher: { '@id': origin + '/#organization' },
  video,
  citation: ['https://ipo.anthropic.com/us/', 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074338/anthropicpbc-sx1ax3.htm', 'https://www.renaissancecapital.com/IPO-Center/Stats/Largest-US-IPOs'],
}
if (stock) {
  schema.datePublished = '2026-12-19'
  schema.dateModified = quote.through > schema.datePublished ? quote.through : schema.datePublished
  schema.citation = [
    'https://www.anthropic.com/news/anthropic-prices-initial-public-offering',
    'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm',
    'https://stockanalysis.com/news/anthropic-opens-34-percent-above-ipo-price/',
    'https://finance.yahoo.com/quote/ANT/history/',
  ]
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'dist/.vite/manifest.json'), 'utf8'))
const assets = new Set()
const seen = new Set()
function visit(key) {
  if (seen.has(key)) return
  seen.add(key)
  const chunk = manifest[key]
  if (!chunk) throw new Error(`Missing article chunk ${key}`)
  for (const css of chunk.css ?? []) assets.add(css)
  for (const dependency of chunk.imports ?? []) visit(dependency)
}
visit(stock ? 'src/pages/AntStockPage.tsx' : 'src/pages/AnthropicIpoResearch.tsx')
const cssLinks = [...assets].filter(asset => !html.includes(`href="/${asset}"`)).map(asset => `<link rel="stylesheet" href="/${asset}" />`).join('\n')
html = html.replace('</head>', `${cssLinks}\n<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script></head>`)
const destination = path.join(root, 'dist', route.slice(1), 'index.html')
fs.mkdirSync(path.dirname(destination), { recursive: true })
fs.writeFileSync(destination, html)
console.log(`Static IPO article generated with full HTML, data table, chart and Article schema: ${route}`)

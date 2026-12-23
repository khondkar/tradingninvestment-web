import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const read=file=>JSON.parse(fs.readFileSync(path.join(root,'src/pages/xlf',file),'utf8'))
const {title, description, path:route, image:cover, publishedAt}=read('publication.json')
const mc=read('mc-meta.json')
const origin='https://tradingninvestment.com'
const image=origin+cover
const imageAlt='XLF recovered 895 days earlier with dividends reinvested than on price alone after its June 2007 peak.'
const template = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
let markup
try {
  const { default: App, prepareApp } = await vite.ssrLoadModule('/src/App.tsx')
  await prepareApp(route)
  markup = renderToString(React.createElement(App, { pathname: route }))
} finally { await vite.close() }

for (const token of ['id="xlf-holdings"','id="xlf-chart-data"',mc.src,cover,'id="related-research"','href="/iwm-returns/"','href="/sp-500-returns/"']) {
  if(!markup.includes(token))throw Error('Missing XLF research content '+token)
}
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
html = html.replace('<div id="root"></div>', () => `<div id="root" data-tni-hydrate="article">${markup}</div>`)

const publisher={'@type':'Organization',name:'TradingNInvestment',url:origin+'/'}
const picture=(src,name,caption,width,height)=>({
  '@type':'ImageObject',url:origin+src,contentUrl:origin+src,name,caption,width,height,
  creditText:'TradingNInvestment Research',creator:publisher
})
const schema={
  '@context':'https://schema.org','@type':'Article','@id':origin+route+'#article',
  url:origin+route,headline:title,description,mainEntityOfPage:origin+route,
  author:{'@type':'Person',name:'Kamal Khondkar',url:origin+'/about/#kamal-khondkar'},
  publisher,datePublished:publishedAt,dateModified:publishedAt,inLanguage:'en-US',
  // Publication processing reserves image for the verified social card.
  image,hasPart:[picture(cover,'XLF recovery after the 2007 peak',imageAlt,1200,630),
         picture(mc.src,'XLF 10-year Monte Carlo simulation',mc.alt,2160,1398)],
  about:{'@type':'InvestmentFund',name:'State Street Financial Select Sector SPDR ETF',alternateName:'XLF'}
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
visit('src/pages/xlf/Page.jsx')
const cssLinks = [...assets].filter(asset => !html.includes(`href="/${asset}"`)).map(asset => `<link rel="stylesheet" href="/${asset}" />`).join('\n')
html = html.replace('</head>', `${cssLinks}\n<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script></head>`)
const destination = path.join(root, 'dist', route.slice(1), 'index.html')
fs.mkdirSync(path.dirname(destination), { recursive: true })
fs.writeFileSync(destination, html)
console.log('Static XLF article generated at '+route)

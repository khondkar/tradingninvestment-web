import {sectorEntries,dowStocks,indexFunds} from './sector-catalog.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'
import {chartSections} from '../src/pages/sectors/study/chartFacts.mjs'
import { researchChartImage } from './publication-html.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const read=file=>JSON.parse(fs.readFileSync(path.join(root,'src/pages/sectors',file),'utf8'))
const {funds, issuerDate, peObserved}=read('fundamentals.json')
const studyFunds=read('study/funds.json')
const origin='https://tradingninvestment.com'
const template = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
 const { default: App, prepareApp } = await vite.ssrLoadModule('/src/App.tsx')
 const spacex=read('../spcx/publication.json')
 const stockEntries=dowStocks.map(publication=>({
   publication,stock:true,charts:read('dow/'+publication.symbol.toLowerCase()+'.json').charts
 }))
 const indexEntries=indexFunds.map(publication=>({
   publication,indexFund:true,charts:read('indexdata/'+publication.symbol.toLowerCase()+'.json').charts
 }))
 for(const {publication,charts:{mc}={},stock,indexFund,debut} of [...sectorEntries,...stockEntries,...indexEntries,{publication:spacex,stock:true,debut:true}]){
  const {title,seoTitle=title,seoDescription:description=publication.description,path:route,image:cover,publishedAt,symbol,name,imageAlt}=publication
  const key=symbol.toLowerCase(),card=publication.card,image=origin+(card?.image??cover)
  await prepareApp(route)
  const markup = renderToString(React.createElement(App, { pathname: route }))
  const anchor=key+'-fundamentals'
  const fund=funds[symbol]
  if(debut){
    for (const id of ['spcx-ipo','spcx-fundamentals','spcx-data','spcx-sources','spcx-returns']){
      if(!markup.includes('id="'+id+'"')) throw Error('Missing SpaceX article section '+id)
    }
  }else{
    const table=markup.split('<section id="'+anchor+'"')[1]?.split('</section>')[0]??''
    for(const required of indexFund?['<table','Forward P/E','Trailing P/E','Expense ratio',publication.issuer]:stock?['<table','Forward P/E','Price / book','Trailing P/E','EPS growth forecast','https://stockanalysis.com/stocks/'+key+'/statistics/']:['<table','<th scope="row">Forward P/E','Price / book (P/B)','<th scope="row">P/E','Est. EPS growth',
        fund.forwardPE.toFixed(2)+'×',fund.pb.toFixed(2)+'×',fund.pe.toFixed(2)+'×',fund.growth.toFixed(2)+'%',
        issuerDate,peObserved,fund.source,'https://stockanalysis.com/etf/'+key+'/']) {
      if (!table.includes(required)) throw Error(symbol+' missing HTML fundamentals: '+required)
    }
    for (const token of ['href="#'+anchor+'"','id="'+key+'-holdings"','id="'+key+'-chart-data"',mc.src,cover,'id="related-research"','href="/iwm-returns/"','href="/sp-500-returns/"']) {
      if(!markup.includes(token))throw Error('Missing sector research content '+token)
    }
  }
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  let html = template.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(seoTitle)}</title>`)
  for (const [attribute, name, content] of [
    ['name', 'description', description], ['property', 'og:title', card?.title ?? publication.socialTitle ?? seoTitle], ['property', 'og:description', card?.description ?? description],
    ['property', 'og:url', origin + route], ['property', 'og:type', 'article'], ['property', 'og:image', image], ['property', 'og:image:alt', card?.imageAlt ?? imageAlt],
    ['name', 'twitter:title', card?.title ?? publication.socialTitle ?? seoTitle], ['name', 'twitter:description', card?.description ?? description], ['name', 'twitter:image', image],
  ]) {
    const pattern = new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*/?>`)
    if (!pattern.test(html)) throw new Error(`Missing metadata ${name}`)
    html = html.replace(pattern, () => `<meta ${attribute}="${name}" content="${escape(content)}" />`)
  }
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${origin + route}" />`)
  html = html.replace('<div id="root"></div>', () => `<div id="root" data-tni-hydrate="article">${markup}</div>`)

  const publisher={'@type':'Organization',name:'TradingNInvestment',url:origin+'/'}
  const schema={
    '@context':'https://schema.org','@type':'Article','@id':origin+route+'#article',
    url:origin+route,headline:title,description,mainEntityOfPage:origin+route,
    author:{'@type':'Person',name:'Kamal Khondkar',url:origin+'/about/#kamal-khondkar'},
    publisher,datePublished:publishedAt,dateModified:publishedAt,inLanguage:'en-US',
    // Publication processing reserves image for the verified social card.
    image,hasPart:debut?[
      researchChartImage(publisher,cover,'SpaceX returns by entry price',imageAlt,1200,630),
      {'@type':'WebPageElement','@id':origin+route+'#spcx-ipo',name:'SpaceX IPO price, first trade and first close',description},
      {'@type':'WebPageElement','@id':origin+route+'#spcx-fundamentals',name:'SpaceX quarterly results',citation:'https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm'}
    ]:[researchChartImage(publisher,cover,symbol+' price and total return recovery',imageAlt,1200,630),
           researchChartImage(publisher,mc.src,symbol+' 10-year Monte Carlo simulation',mc.alt,2160,1398),
           {'@type':'WebPageElement','@id':origin+route+'#'+anchor,name:symbol+' fundamentals',
            description:indexFund?'Benchmark, expense ratio, assets, portfolio size, trailing and forward P/E.':stock?'Forward and trailing P/E, price to book, EPS and three-year estimated EPS growth.':'Forward P/E, price to book, P/E and estimated 3–5 year EPS growth compared with SPY.',
            citation:indexFund?[publication.issuer,'https://stockanalysis.com/etf/'+key+'/']:stock?['https://stockanalysis.com/stocks/'+key+'/statistics/']:[fund.source,'https://stockanalysis.com/etf/'+key+'/']}],
    about:stock?{'@type':'Corporation',name,tickerSymbol:symbol}:{'@type':'InvestmentFund',name:indexFund?name:'State Street '+name,alternateName:symbol}
  }
  if(symbol==='MMM'){
    for (const id of ['mmm-spinoff','mmm-methodology']) if(!markup.includes('id="'+id+'"')) throw Error('Missing 3M research section '+id)
    schema.hasPart.push(researchChartImage(publisher,'/images/research/mmm-dividend-cut.png','3M dividends after the Solventum spinoff',card.imageAlt,1200,710))
  }
  if(Object.hasOwn(studyFunds,key)){
    for(const {id,title,description} of chartSections(symbol)){
      if(!markup.includes('id="'+id+'"'))throw Error('Missing chart explanation '+id)
      schema.hasPart.push({'@type':'WebPageElement','@id':origin+route+'#'+id,name:title,description})
    }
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
  visit(debut?'src/pages/spcx/Page.jsx':indexFund?'src/pages/sectors/IndexPage.jsx':stock?'src/pages/sectors/DowPage.jsx':'src/pages/sectors/Page.jsx')
  if(Object.hasOwn(studyFunds,key)) visit('src/pages/sectors/SectorDashboard.jsx')
  const cssLinks = [...assets].filter(asset => !html.includes(`href="/${asset}"`)).map(asset => `<link rel="stylesheet" href="/${asset}" />`).join('\n')
  html = html.replace('</head>', `${cssLinks}\n<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script></head>`)
  const destination = path.join(root, 'dist', route.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.writeFileSync(destination, html)
  console.log('Static research article generated at '+route)

 }
} finally {await vite.close()}

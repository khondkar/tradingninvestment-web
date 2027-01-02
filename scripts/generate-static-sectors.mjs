import {filesForSpy} from './spy-agent-files.mjs'
import {portfolioTopics,portfolioRevision} from '../src/pages/sectors/study/portfolioMeta.mjs'
import {dailyPath,periodsPath,simulationPath,guidePath} from '../src/pages/sectors/spy/agentData.mjs'
import {utilitiesStudy} from '../src/pages/sectors/study/utilities.mjs'
import * as communication from '../src/pages/sectors/study/communication.mjs'
import {annualCsv,annualPath,reportPath,researchData} from '../src/pages/sectors/spy/researchData.mjs'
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
const defaultSnapshot=read('fundamentals.json'),utilitiesSnapshot=read('study/xlu-fundamentals.json')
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
 const indexEntries=indexFunds.map(publication=>{
   const {charts,image,imageAlt}=read('indexdata/'+publication.symbol.toLowerCase()+'.json')
   return {publication,indexFund:true,charts,recovery:{image,imageAlt}}
 })
 for(const {publication,charts:{mc}={},stock,indexFund,debut,recovery} of [...sectorEntries,...stockEntries,...indexEntries,{publication:spacex,stock:true,debut:true}]){
  const {title,seoTitle=title,seoDescription:description=publication.description,path:route,image:cover,publishedAt,symbol,name,imageAlt}=publication
  const key=symbol.toLowerCase(),card=publication.card,image=origin+(card?.image??cover)
  await prepareApp(route)
  const markup = renderToString(React.createElement(App, { pathname: route }))
  const anchor=key+'-fundamentals'
  const {funds,issuerDate,peObserved}=['XLU','XLC','SPY'].includes(symbol)?utilitiesSnapshot:defaultSnapshot
  const fund=funds[symbol]
  if(debut){
    for (const id of ['spcx-ipo','spcx-fundamentals','spcx-data','spcx-sources','spcx-returns']){
      if(!markup.includes('id="'+id+'"')) throw Error('Missing SpaceX article section '+id)
    }
  }else{
    const table=markup.split('<section id="'+anchor+'"')[1]?.split('</section>')[0]??''
    if(symbol==='SPY'){
      const profile=markup.split('<section id="spy-fund-profile"')[1]?.split('</section>')[0]??''
      for(const required of ['<table','Forward P/E','Trailing P/E','Expense ratio',publication.issuer]){
        if(!profile.includes(required))throw Error('Missing SPY fund facts '+required)
      }
    }
    for(const required of indexFund&&symbol!=='SPY'?['<table','Forward P/E','Trailing P/E','Expense ratio',publication.issuer]:stock?['<table','Forward P/E','Price / book','Trailing P/E','EPS growth forecast','https://stockanalysis.com/stocks/'+key+'/statistics/']:['<table','<th scope="row">Forward P/E','Price / book (P/B)','<th scope="row">P/E','Est. EPS growth',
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
    ['name', 'description', description], ['property', 'og:title', card?.title ?? publication.socialTitle ?? seoTitle], ['property', 'og:description', card?.description ?? publication.socialDescription ?? description],
    ['property', 'og:url', origin + route], ['property', 'og:type', 'article'], ['property', 'og:image', image], ['property', 'og:image:alt', card?.imageAlt ?? imageAlt],
    ['name', 'twitter:title', card?.title ?? publication.socialTitle ?? seoTitle], ['name', 'twitter:description', card?.description ?? publication.socialDescription ?? description], ['name', 'twitter:image', image],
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
    publisher,datePublished:publishedAt,dateModified:publication.updatedAt??publishedAt,inLanguage:'en-US',
    // Publication processing reserves image for the verified social card.
    image,hasPart:debut?[
      researchChartImage(publisher,cover,'SpaceX returns by entry price',imageAlt,1200,630),
      {'@type':'WebPageElement','@id':origin+route+'#spcx-ipo',name:'SpaceX IPO price, first trade and first close',description},
      {'@type':'WebPageElement','@id':origin+route+'#spcx-fundamentals',name:'SpaceX quarterly results',citation:'https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm'}
    ]:[researchChartImage(publisher,recovery?.image??cover,symbol+' price and total return recovery',recovery?.imageAlt??imageAlt,1200,630),
           ...(['XLC','XLU'].includes(symbol)?[researchChartImage(publisher,card.image,card.title,card.imageAlt,1200,630)]:[]),
           ...(symbol==='SPY'?[researchChartImage(publisher,cover,'SPY top 10 holdings on a $10,000 investment',imageAlt,1200,630)]:[]),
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
  if(symbol==='SPY'||['XLC','XLU'].includes(symbol)){
    const sector=['XLC','XLU'].includes(symbol)
    const report=sector?communication.reportFor(read(key+'.json'),read('indexdata/years/'+key+'.json')):researchData(read('indexdata/spy.json'))
    if(symbol==='XLU'){
      const {answers,lead}=utilitiesStudy(read('xlu.json'))
      schema.abstract=lead
      schema.citation=[...new Set([...Object.values(report.sources),...report.costs.map(f=>f.source)])]
      schema.hasPart.push(...answers.map(([id,name,description])=>({'@type':'WebPageElement','@id':origin+route+'#'+id,name,description})))
    }
    let files
    if(!sector){
      files=filesForSpy(read('indexdata/spy.json'),report)
      const folder=path.join(root,'dist',guidePath)
      fs.mkdirSync(folder,{recursive:true})
      fs.writeFileSync(path.join(folder,'index.html'),files.guide)
      const legacy=['Year,Price Return (%)', ...report.annual.map(r=>r.year+','+r.price_return_pct.toFixed(4))]
      fs.writeFileSync(path.join(root,'dist/data/spy-annual-returns.csv'),legacy.join('\n')+'\n')
      schema.dateModified=[schema.dateModified??'',report.as_of.market].sort().at(-1)
    }
    const home=origin+route
    const stress=read('indexdata/'+key+'-portfolio-stress.json')
    const dataPath='/data/'+key+'-portfolio-stress.json'
    const topics=portfolioTopics(symbol)
    if(stress.answers){
      const external=links=>links.map(l=>l.url).filter(url=>url.startsWith('https://'))
      schema.citation=[...new Set(stress.answers.flatMap(a=>external(a.links)).concat(stress.sources))]
      schema.abstract=stress.answers.find(a=>a.topic==='overlap').description
      for(const {id,name,description,links} of stress.answers){
        if(!markup.includes('id="'+id+'"'))throw Error('Missing visible answer '+id)
        schema.hasPart.push({'@type':'WebPageElement','@id':home+'#'+id,name,description,citation:external(links)})
      }
    }
    if(!markup.includes('href="'+dataPath+'"')||!topics.every(t=>markup.includes('id="'+t.id+'"')))throw Error('Missing '+symbol+' portfolio study')
    fs.writeFileSync(path.join(root,'dist',dataPath),JSON.stringify(stress)+'\n')
    schema.dateModified=[schema.dateModified,portfolioRevision].sort().at(-1)
    schema.hasPart.push(...topics.map(({id,name})=>({'@type':'WebPageElement','@id':home+'#'+id,name})),{
      '@type':'Dataset','@id':home+'#'+key+'-portfolio-data',url:home+'#'+topics[0].id,
      name:symbol+' portfolio drawdowns and '+stress.crisis.fund+' historical stress test',
      description:'SPY allocations, annualized returns, volatility, peak-to-recovery dates and paired ten-year simulations with and without 2008.'+(symbol==='XLC'?' Historical crisis results use pre-2018 VOX telecom returns. XLC started in 2018.':''),
      creator:publisher,license:origin+'/research-license/',citation:stress.sources,
      distribution:[{'@type':'DataDownload',contentUrl:origin+dataPath,encodingFormat:'application/json'}],
    })
    const downloads=[[sector?communication.sectorPaths(key).reportPath:reportPath,'application/json',JSON.stringify(report,null,2)], [sector?communication.sectorPaths(key).annualPath:annualPath,'text/csv',annualCsv(report.annual)]]
    if(sector){
      for(const {path:href,...example} of communication.sectorExamples(read(key+'.json'),read('indexdata/years/'+key+'.json'),read('entries/'+key+'.json').charts)){
        downloads.push([href,'application/json',JSON.stringify(example,null,2)])
      }
    }
    if(!sector)downloads.push([dailyPath,'text/csv',files.prices],[periodsPath,'text/csv',files.periods],[simulationPath,'application/json',files.simulation])
    const distribution=downloads.map(([url,encodingFormat,contents])=>{
      const out=path.join(root,'dist',url)
      fs.mkdirSync(path.dirname(out),{recursive:true})
      fs.writeFileSync(out,contents)
      return {'@type':'DataDownload',contentUrl:origin+url,encodingFormat}
    })
    schema.hasPart.push({
      '@type':'Dataset','@id':home+'#'+key+'-annual-data',url:home+'#'+key+'-chart-data',
      name:symbol+' annual price, total and inflation-adjusted returns',creator:publisher,
      license:origin+'/research-license/',
      description:report.definitions.annual,temporalCoverage:(sector?report.annual[0].start_close:report.as_of.purchase_start)+'/'+report.as_of.daily_end,
      variableMeasured:['Price return (%)','Total return (%)','Real total return (%)'],
      citation:[report.sources.history,report.sources.inflation],distribution,
    })
    for(const [fragment,name] of sector?[[key+'-expense-data',report.costs.map(f=>f.ticker).join(', ')+' expenses']]:[['spy-correction-data','SPY recovery after a 10% drop'],['spy-expense-data','SPY, VOO, IVV and SPYM expenses']]){
      schema.hasPart.push({'@type':'WebPageElement','@id':home+'#'+fragment,name})
    }
    const crumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
      ['TradingNInvestment',origin+'/'],['Research',origin+'/research/'],[symbol,home]
    ].map(([name,item],i)=>({'@type':'ListItem',name,item,position:i+1}))}
    const links=[...distribution,{encodingFormat:'application/json',contentUrl:origin+dataPath}].map(d=>'<link rel="alternate" type="'+d.encodingFormat+'" href="'+d.contentUrl+'">').join('\n')
    html=html.replace('</head>',links+'\n<script type="application/ld+json">'+JSON.stringify(crumbs)+'</script>\n</head>')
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

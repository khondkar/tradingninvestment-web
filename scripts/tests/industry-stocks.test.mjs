import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {buildReturns} from '../refresh-stock-returns.mjs'
import {refreshIndustryStocks} from '../refresh-industry-stocks.mjs'

const server=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=path=>server.ssrLoadModule('/src/'+path)
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8').replaceAll('\r','')
const json=path=>JSON.parse(read(path))
const {industryConfig}=await load('research/annual-returns/industryStocks.ts')
const {annualDataLinks}=await load('research/annual-returns/annualDataLinks.ts')
const {industryCard}=await load('../scripts/industry-card.ts')
const {tradingRanges,crossovers,cupBreakouts}=await load('research/annual-returns/tradingLab.ts')
const {compareAssets}=await load('research/leveraged-etf/tqqqHub.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const {default:research}=await load('research/unhStudy.ts')
const {default:Page}=await load('pages/UNHReturnsPage.tsx')
const config=industryConfig('UNH')
const set=json('src/performance/generated/stock-UNH.json')
const {story,market,stock,comparison,benchmarks,profile}=research
const html=renderToStaticMarkup(React.createElement(Page,{config,dataset:set.annualReturns,returnMethodsData:set.returnMethods,study:set.study}))

test('UNH case uses matched dates, price extremes and reinvested distributions',()=>{
  const {first,pivot,last,path}=story
  assert.deepEqual([first.date,pivot.date,last.date],['2024-11-11','2025-08-01','2025-12-31'])
  assert.equal(first.price,Math.max(...stock.filter(r=>r.date.startsWith('2024-')).map(r=>r.price)))
  assert.equal(pivot.price,Math.min(...stock.filter(r=>r.date.startsWith('2025-')).map(r=>r.price)))
  for(const row of path) {
    assert.ok(Math.abs(row.totalValue-10000*row.adjusted/first.adjusted)<1e-6)
    assert.ok(Math.abs(row.marketValue-10000*row.spy/first.spy)<1e-6)
    assert.ok(Math.abs(row.sectorValue-10000*row.sector/first.sector)<1e-6)
  }
  assert.deepEqual([pivot.totalValue,pivot.sectorValue,pivot.marketValue,pivot.sectorValue-pivot.totalValue].map(Math.round),[3861,8899,10481,5038])
  assert.ok(last.totalValue<10000&&last.sectorValue>10000)
})
test('UNH image, social settings, research card and HTML report the same balances',()=>{
  const graphic=industryCard(research)
  const cover=json('src/research/publication-settings.json')[config.canonicalPath]
  assert.equal(cover.image,config.seo.socialImage)
  assert.equal(cover.socialImageAlt,profile.alt)
  for(const value of ['$3,861','$8,899','$10,481','$5,038']){
    assert.ok(graphic.includes(value),value)
    assert.ok(html.includes(value),value)
  }
  assert.ok(html.includes('id="unh-study-date"'))
  assert.ok(html.includes('All balances reinvest dividends.'))
})
test('UNH tabs, tools and sources are available in the initial page',()=>{
  assert.equal(config.canonicalPath,'/unh-stock-price-returns-risk-backtests/')
  assert.equal(html.match(/<h1\b/g)?.length,1)
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#unh-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','strategy-lab','trading-lab','video','compare','risk','drawdown','recovery'])
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'),id)
  for(const label of ['SPY, DIA, XLV, VHT, IHF, XHS','How much UnitedHealth Group do you own?', 'UNH Strategy Lab examples','TNI Mini Lab','Both labs exclude commissions','See the worst 21-day stretch since 2011','UNH annual returns since 1985','/sp-500-monthly-returns/','/stock-market-historical-returns/','/sp-500-returns/','/nasdaq-historical-annual-returns/'])assert.ok(html.includes(label),label)
  assert.equal(html.match(/prediction-lab\?ticker=UNH/g)?.length,2)
  assert.ok(config.categories.includes('djia')&&config.categories.includes('sp500'))
})
test('UNH quote, chart, annual statistics, CPI dates and CSVs agree',()=>{
  const rows=stock.map(p=>({date:p.date,adjusted:p.unh,close:p.price}))
  const {annual,returns,csv}=buildReturns({ticker:'UNH',name:profile.name,rows},json('src/data/market/stock-cpi.json'))
  assert.deepEqual(set.annualReturns,annual)
  assert.deepEqual(set.returnMethods,returns.data)
  assert.deepEqual(set.study.real,returns.real)
  assert.equal(csv,read('public/data/unh-annual-returns.csv'))
  assert.equal(read('public/data/unh-comparison.csv'),read('src/data/market/unh/peers.csv'))
  assert.equal(comparison.through,set.study.risk.through)
  if(process.env.STOCK_CLOSE)assert.equal(comparison.through,process.env.STOCK_CLOSE)
  const {article,dataset}=annualDataLinks(config,comparison.through)
  assert.equal(article.mainEntity['@id'],dataset['@id'])
  assert.equal(dataset.hasPart.temporalCoverage,comparison.first_date+'/'+comparison.through)
  assert.equal(dataset.hasPart.variableMeasured.length,7)
  for(const part of [dataset,dataset.hasPart])assert.ok(html.includes('href="'+new URL(part.distribution.contentUrl).pathname+'"'))
})
test('seven matching histories, backtest presets and trading signals are usable',()=>{
  const keys=benchmarks.map(f=>f.key)
  assert.deepEqual(keys,['unh','spy','dia','xlv','vht','ihf','xhs'])
  assert.equal(comparison.first_date,'2011-09-29')
  const report=compareAssets(comparison.data,keys,market.rows[0].date,comparison.through,10000)
  assert.equal(report.funds.length,7)
  for(const [i,symbol] of research.symbols.entries()){
    const result=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const fund=report.funds.find(f=>f.symbol===symbol)
    assert.ok(Math.abs(fund.value-result.balance)<.001)
    assert.ok(Math.abs(fund.loss-result.worst*100)<1e-8)
  }
  const ranges=tradingRanges(stock.map(r=>[r.date,r.price]),read('src/data/market/unh/ranges.csv'))
  assert.ok(ranges.at(-1).atr>0)
  assert.ok(crossovers(stock.map(p=>p.price),50,200,true).signals.length)
  assert.ok(cupBreakouts(stock.map(p=>p.price)).signals.length)
})
test('the refresh rejects stale, wrong and unconfirmed input before writing',async()=>{
  const {through,next}=research.session
  const cutoff=Date.parse(through+'T00:00:00Z')/1000
  const original=read('src/data/market/unh/daily.csv')
  const meta={symbol:'UNH',instrumentType:'EQUITY',currency:'USD',dataGranularity:'1d',regularMarketTime:cutoff}
  const attempt=overrides=>refreshIndustryStocks(through,next,cutoff,[through],async()=>({meta:{...meta,...overrides}}))
  await assert.rejects(attempt({symbol:'UN'}),/Incorrect daily series/)
  await assert.rejects(attempt({regularMarketTime:cutoff-1}),/has not confirmed/)
  await assert.rejects(refreshIndustryStocks('2020-12-21','2020-12-22',Date.parse('2020-12-21T21:00:00Z')/1000,['2020-12-21']),/stale/)
  assert.equal(read('src/data/market/unh/daily.csv'),original)
})

test('the UNH calculator lists ten dated ETF weights, separate from the Dow index',()=>{
  const table=html.split('id="unh-holdings"')[1].split('</section>')[0]
  assert.equal(Object.keys(profile.weights).length,10)
  assert.equal((table.match(/holdings-daily-us-en-/g)||[]).length,10)
  for(const [fund,weight] of Object.entries(profile.weights)) {
    assert.ok(weight>0 && weight<=100)
    const row=table.split('<tr>').find(r=>r.includes('holdings-daily-us-en-'+fund.toLowerCase()+'.xlsx'))
    assert.ok(row, fund)
    assert.ok(row.includes(weight.toFixed(2)+'%'),fund)
    assert.ok(row.includes((weight*100).toLocaleString('en-US',{style:'currency',currency:'USD'})),fund)
  }
  assert.match(profile.weightsAsOf,/^\d{4}-\d{2}-\d{2}$/)
  assert.ok(table.includes('Dow Jones'))
})
test('UNH opens the published article directly from stock, index and health care lists',async()=>{
  const {getHub,getHubItems}=await load('research/discovery.ts')
  const {CompanyDirectory}=await load('components/research/ResearchExperience.tsx')
  for(const path of ['/research/stocks/',...['dow','sp-500'].flatMap(index=>['companies/','sectors/health-care/'].map(sub=>'/research/indexes/'+index+'/'+sub))]){
    const items=getHubItems(getHub(path))
    for(const query of ['','UNH']){
      const list=renderToStaticMarkup(React.createElement(CompanyDirectory,{items,context:path,query}))
      assert.ok(list.includes('href="'+config.canonicalPath+'"'),path)
      assert.ok(!list.includes('/research/stocks/unh/'),path)
    }
  }
  assert.equal(getHub('/research/stocks/unh/').view,'studies')
  assert.ok(!getHub('/research/stocks/unh/topics/returns/'))
})

test('related research links to stock, ETF and index articles in one step',async()=>{
  const {researchItems}=await load('research/discovery.ts')
  const links=html.split('class="industry-links"')[1].split('</div>')[0]
  const urls=[...links.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(urls).size,18)
  for(const url of urls){
    assert.ok(researchItems.some(r=>r.path===url),url)
    assert.notEqual(url,config.canonicalPath)
  }
  assert.equal(urls[0],'/jnj-stock-returns/')
  for(const path of ['tqqq-returns','qqqm-stock','stock-market-historical-returns','100-years-dow-jones-industrial-average-djia-events-history-chart','sp-500-returns','sp-500-monthly-returns']){
    assert.ok(urls.includes('/'+path+'/'),path)
  }
})

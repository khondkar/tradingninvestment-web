import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {buildReturns} from '../refresh-stock-returns.mjs'
import {refreshBa} from '../refresh-ba.mjs'

const server=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=path=>server.ssrLoadModule('/src/'+path)
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8').replaceAll('\r','')
const json=path=>JSON.parse(read(path))
const {baAnnualReturnsConfig:config}=await load('research/annual-returns/ba.ts')
const {default:Page}=await load('pages/BAReturnsPage.tsx')
const {stock,market,comparison,benchmarks,rebound}=await load('research/baStudy.ts')
const {baCard}=await load('../scripts/ba-card.ts')
const {annualDataLinks}=await load('research/annual-returns/annualDataLinks.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const {compareAssets}=await load('research/leveraged-etf/tqqqHub.ts')
const {tradingRanges,crossovers,cupBreakouts}=await load('research/annual-returns/tradingLab.ts')
const set=json('src/performance/generated/stock-BA.json')
const html=renderToStaticMarkup(React.createElement(Page,{config,dataset:set.annualReturns,returnMethodsData:set.returnMethods,study:set.study}))
test('BA has the grouped TQQQ board and all fragment destinations before hydration',()=>{
  assert.equal(config.canonicalPath,'/ba-stock-price-returns-risk-backtests/')
  assert.equal(html.match(/<h1\b/g)?.length,1)
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#ba-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','strategy-lab','trading-lab','video','compare','risk','drawdown','recovery'])
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="'+id+'"'),id)
  assert.ok(html.includes('How much Boeing do you own?'))
  assert.ok(html.includes('BA Strategy Lab examples'))
  assert.ok(html.includes('(ITA, XAR and PPA). The data covers'))
  assert.ok(html.includes('SPY, DIA, XLI, ITA, XAR, PPA'))
  // Related reading links to NVIDIA. The Boeing research panels must only label the selected instruments.
  const board=html.split('class="tq-board"')[1].split('id="ba-rebound"')[0]
  assert.ok(!/TQQQ|Caterpillar|NVIDIA|3× daily/.test(board.replace(/<style[\s\S]*?<\/style>/g,'')), 'incorrect instrument label')
})
test('both BA toolbars open the SPY Mini Lab, BA Prediction Lab and News Agent',()=>{
  const tools=html.match(/<nav class="soxl-tools with-mini-lab"[^>]*>[\s\S]*?<\/nav>/g)
  assert.equal(tools?.length,2)
  for (const nav of tools) {
    assert.ok(nav.includes('TNI Mini Lab · SPY'))
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),[
      'https://tradingninvestment.com/?ticker=SPY#prediction-lab',
      'https://app.tradingninvestment.com/prediction-lab?ticker=BA',
      'https://app.tradingninvestment.com/live/news',
    ])
  }
})
test('Boeing rebound uses the first doubling close and a constant share count from the high',()=>{
  const {peak,low,twice,path,gain,sessions,remaining,balance,withDividends,lowBuyer}=rebound
  assert.deepEqual([peak.date,low.date,twice.date],['2019-03-01','2020-03-20','2020-06-05'])
  assert.equal(sessions,53)
  assert.ok(path.slice(path.indexOf(low)+1,-1).every(d=>d.price<2*low.price))
  assert.ok(twice.price>=low.price*2)
  assert.equal(Math.round(gain),116)
  assert.equal(Math.round(remaining),-53)
  assert.deepEqual([balance(low.price),balance(twice.price),lowBuyer,withDividends].map(Math.round),[2156,4662,21622,4774])
  assert.ok(config.seo.socialTitle.includes('$4,662'))
  const graphic=baCard()
  for(const label of ['116%','53%','$2,156','$4,662','53 sessions'])assert.ok(graphic.includes(label),label)
  const card=json('src/research/publication-settings.json')[config.canonicalPath]
  assert.equal(card.image,config.seo.socialImage)
})
test('BA exposes results, dates, index research and both datasets in the initial HTML',()=>{
  const {article,dataset}=annualDataLinks(config,comparison.through)
  assert.equal(article.mainEntity['@id'],dataset['@id'])
  assert.equal(dataset.hasPart.temporalCoverage,comparison.first_date+'/'+comparison.through)
  assert.equal(dataset.hasPart.variableMeasured.length,7)
  for(const file of [dataset.distribution,dataset.hasPart.distribution]){
    const href=new URL(file.contentUrl)
    assert.equal(href.origin,'https://tradingninvestment.com')
    assert.ok(html.includes('href="'+href.pathname+'"'))
    assert.ok(read('public'+href.pathname).trim().split('\n').at(-1).includes(comparison.through))
  }
  const indexes=html.split('aria-label="Index returns"')[1].split('</nav>')[0]
  for(const path of ['stock-market-historical-returns','sp-500-returns','sp-500-monthly-returns'])
    assert.ok(indexes.includes('href="/'+path+'/"'))
  const study=html.split('id="ba-rebound"')[1].split('</section>')[0]
  assert.ok(study.includes('Value of $10,000 invested at the 2019 closing high'))
  for(const label of ['2019-03-01','2020-03-20','2020-06-05','$440.62','$95.01','$205.43','$21,622','$4,662','$4,774','116.22%','114.5%'])
    assert.ok(study.includes(label),label)
  assert.ok(study.includes('id="ba-purchase"'))
  for(const d of [set.study.risk.through,set.study.real.at(-1).date])
    assert.ok(html.includes('<time dateTime="'+d+'"')||html.includes('<time datetime="'+d+'"'),d)
  assert.ok(html.includes('How the two backtests work'))
  assert.ok(html.includes('See the worst 21-day stretch since 2011'))
  assert.ok(html.includes('Both labs exclude commissions, bid-ask spreads'))
})
test('BA prices, ranges, downloads, dividends and completed inflation periods match',()=>{
  const {annual,returns,csv}=buildReturns({ticker:'BA',name:'Boeing',rows:stock.map(r=>({date:r.date,adjusted:r.ba,close:r.price}))},json('src/data/market/stock-cpi.json'))
  assert.deepEqual(set.annualReturns,annual)
  assert.deepEqual(set.returnMethods,returns.data)
  assert.deepEqual(set.study.real,returns.real)
  assert.equal(read('public/data/ba-annual-returns.csv'),csv)
  assert.equal(comparison.through,set.study.risk.through)
  if (process.env.BA_CLOSE) assert.equal(comparison.through,process.env.BA_CLOSE)
  const rows=stock.map(r=>[r.date,r.price])
  const ranges=tradingRanges(rows,read('src/data/market/ba/ranges.csv'))
  assert.ok(ranges.at(-1).atr>0)
  assert.ok(crossovers(stock.map(p=>p.price),50,200,true).signals.length)
  assert.ok(cupBreakouts(stock.map(p=>p.price)).signals.length)
})
test('the calculator uses identical sessions for every ticker and the lab agrees on the three presets',()=>{
  const keys=benchmarks.map(f=>f.key)
  assert.deepEqual(keys,['ba','spy','dia','xli','ita','xar','ppa'])
  const data=comparison.data
  assert.equal(data[0].date,'2011-09-29')
  const result=compareAssets(data,keys,market.rows[0].date,comparison.through,10000)
  assert.equal(result.funds.length,7)
  for (const [i,key] of ['ba','dia','spy'].entries()){
    const preset=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const calc=result.funds.find(f=>f.symbol===key.toUpperCase())
    assert.ok(Math.abs(preset.balance-calc.value)<.001)
    assert.ok(Math.abs(preset.worst*100-calc.loss)<1e-8)
  }
  for(const fund of result.funds)assert.ok(Number.isFinite(fund.value)&&fund.value>0&&fund.loss<0)
  assert.ok(!data.some((p,i)=>i>0&&data[i-1].date>=p.date))
  assert.equal(read('public/data/ba-comparison.csv'),read('src/data/market/ba/peers.csv'))
})
test('the updater rejects a backwards snapshot before any network requests or writes',async()=>{
  await assert.rejects(refreshBa('2020-12-21','2020-12-22',Date.parse('2020-12-21T21:00:00Z')/1000,['2020-12-21']),/stale/)
})

test('the daily refresh stops before publishing a mismatched symbol or an unconfirmed close',async()=>{
  const {through,next}=json('src/data/market/ba/session.json')
  const cutoff=Date.parse(through+'T00:00:00Z')/1000
  const original=read('src/data/market/ba/daily.csv')
  const meta={symbol:'BA',instrumentType:'EQUITY',currency:'USD',dataGranularity:'1d',regularMarketTime:cutoff}
  const attempt=overrides=>refreshBa(through,next,cutoff,[through],async()=>({meta:{...meta,...overrides}}))
  await assert.rejects(attempt({symbol:'BAC'}),/Incorrect daily series for BA/)
  await assert.rejects(attempt({instrumentType:'ETF'}),/Unexpected BA instrument/)
  await assert.rejects(attempt({regularMarketTime:cutoff-1}),/has not confirmed/)
  assert.equal(read('src/data/market/ba/daily.csv'),original)
})

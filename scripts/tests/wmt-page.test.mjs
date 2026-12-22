import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {buildReturns} from '../refresh-stock-returns.mjs'
import {refreshWmt} from '../refresh-wmt.mjs'

const server=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=path=>server.ssrLoadModule('/src/'+path)
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8').replaceAll('\r','')
const json=path=>JSON.parse(read(path))
const {wmtAnnualReturnsConfig:config}=await load('research/annual-returns/wmt.ts')
const {default:Page}=await load('pages/WMTReturnsPage.tsx')
const {stock,market,comparison,benchmarks,crisisAssets,retailRace}=await load('research/wmtStudy.ts')
const {wmtCard}=await load('../scripts/wmt-card.ts')
const {annualDataLinks}=await load('research/annual-returns/annualDataLinks.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const {compareAssets}=await load('research/leveraged-etf/tqqqHub.ts')
const {tradingRanges,crossovers,cupBreakouts}=await load('research/annual-returns/tradingLab.ts')
const set=json('src/performance/generated/stock-WMT.json')
const html=renderToStaticMarkup(React.createElement(Page,{config,dataset:set.annualReturns,returnMethodsData:set.returnMethods,study:set.study}))
test('WMT has the grouped TQQQ board and all fragment destinations before hydration',()=>{
  assert.equal(config.canonicalPath,'/wmt-stock-price-returns-risk-backtests/')
  assert.equal(html.match(/<h1\b/g)?.length,1)
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#wmt-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','strategy-lab','trading-lab','video','compare','risk','drawdown','recovery'])
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="'+id+'"'),id)
  assert.ok(html.includes('How much Walmart do you own?'))
  assert.ok(html.includes('WMT Strategy Lab examples'))
  assert.ok(html.includes('SPY, DIA, XRT, IWD, IWN, XLP'))
  // Related reading links to NVIDIA. The Walmart research panels must only label the selected instruments.
  const board=html.split('class="tq-board"')[1].split('id="wmt-2008"')[0]
  assert.ok(!/TQQQ|Caterpillar|NVIDIA|3× daily/.test(board.replace(/<style[\s\S]*?<\/style>/g,'')), 'incorrect instrument label')
})
test('both WMT toolbars open the SPY Mini Lab, WMT Prediction Lab and News Agent',()=>{
  const tools=html.match(/<nav class="soxl-tools with-mini-lab"[^>]*>[\s\S]*?<\/nav>/g)
  assert.equal(tools?.length,2)
  for (const nav of tools) {
    assert.ok(nav.includes('TNI Mini Lab · SPY'))
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),[
      'https://tradingninvestment.com/?ticker=SPY#prediction-lab',
      'https://app.tradingninvestment.com/prediction-lab?ticker=WMT',
      'https://app.tradingninvestment.com/live/news',
    ])
  }
})
test('Walmart research card and social preview match the two calendar years and the original stakes',()=>{
  const {wmt,xrt,firstPass}=retailRace
  const labels=[wmt.crashReturn,xrt.crashReturn,wmt.reboundReturn,xrt.reboundReturn].map(n=>+n.toFixed(1))
  assert.deepEqual(labels,[20,-38,-2.6,77.4])
  assert.equal(firstPass,'2009-10-12')
  assert.equal(Math.round(wmt.balance-xrt.balance),692)
  assert.ok(html.includes('$692'))
  assert.ok(config.seo.socialTitle.includes('20% in 2008'))
  const graphic=wmtCard()
  for(const label of ['+20%','−38%','−2.6%','+77.4%'])assert.ok(graphic.includes('>'+label+'<'))
  const card=json('src/research/publication-settings.json')[config.canonicalPath]
  assert.equal(card.image,config.seo.socialImage)
})
test('WMT exposes results, dates, index research and both datasets in the initial HTML',()=>{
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
  const study=html.split('id="wmt-2008"')[1].split('</section>')[0]
  assert.match(study,/<caption\b[^>]*>Annual total returns/)
  assert.deepEqual([...study.matchAll(/<th scope="row"[^>]*>(\d{4})<\/th>/g)].map(m=>m[1]),['2008','2009'])
  for(const label of ['77.39%','-2.58%'])
    assert.ok(study.includes(label),label)
  for(const d of [set.study.risk.through,set.study.real.at(-1).date])
    assert.ok(html.includes('<time dateTime="'+d+'"')||html.includes('<time datetime="'+d+'"'),d)
  assert.ok(html.includes('How the two backtests work'))
})
test('WMT prices, ranges, downloads, dividends and completed inflation periods match',()=>{
  const {annual,returns,csv}=buildReturns({ticker:'WMT',name:'Walmart',rows:stock.map(r=>({date:r.date,adjusted:r.wmt,close:r.price}))},json('src/data/market/stock-cpi.json'))
  assert.deepEqual(set.annualReturns,annual)
  assert.deepEqual(set.returnMethods,returns.data)
  assert.deepEqual(set.study.real,returns.real)
  assert.equal(read('public/data/wmt-annual-returns.csv'),csv)
  assert.equal(comparison.through,set.study.risk.through)
  if (process.env.WMT_CLOSE) assert.equal(comparison.through,process.env.WMT_CLOSE)
  const rows=stock.map(r=>[r.date,r.price])
  const ranges=tradingRanges(rows,read('src/data/market/wmt/ranges.csv'))
  assert.ok(ranges.at(-1).atr>0)
  assert.ok(crossovers(stock.map(p=>p.price),50,200,true).signals.length)
  assert.ok(cupBreakouts(stock.map(p=>p.price)).signals.length)
})
test('the calculator uses identical sessions for every ticker and the lab agrees on the three presets',()=>{
  const keys=benchmarks.map(f=>f.key)
  assert.deepEqual(keys,['wmt','spy','dia','xrt','iwd','iwn','xlp'])
  const data=comparison.data
  assert.equal(data[0].date,'2006-06-22')
  const result=compareAssets(data,keys,market.rows[0].date,comparison.through,10000)
  assert.equal(result.funds.length,7)
  for (const [i,key] of ['wmt','dia','spy'].entries()){
    const preset=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const calc=result.funds.find(f=>f.symbol===key.toUpperCase())
    assert.ok(Math.abs(preset.balance-calc.value)<.001)
    assert.ok(Math.abs(preset.worst*100-calc.loss)<1e-8)
  }
  for(const fund of result.funds)assert.ok(Number.isFinite(fund.value)&&fund.value>0&&fund.loss<0)
  assert.deepEqual(crisisAssets.map(f=>Math.round(f.ending/10)),[1200,632,620])
})
test('the updater rejects a backwards snapshot before any network requests or writes',async()=>{
  await assert.rejects(refreshWmt('2020-12-21','2020-12-22',Date.parse('2020-12-21T21:00:00Z')/1000,['2020-12-21']),/stale/)
})

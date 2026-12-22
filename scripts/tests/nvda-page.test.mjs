import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const load=path=>vite.ssrLoadModule('/src/'+path)
const {default:Page}=await load('pages/NVDAReturnsPage.tsx')
const {nvdaAnnualReturnsConfig:config}=await load('research/annual-returns/nvda.ts')
const {buildNvdaBoard}=await load('research/buildNvdaBoard.ts')
const {nvdaMarket:market}=await load('components/research/NvdaMarket.ts')
const {investment,stock}=await load('research/nvdaStudy.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const data=path=>JSON.parse(readFileSync(new URL('../../src/performance/generated/'+path+'.json',import.meta.url),'utf8'))
const nv=data('stock-NVDA')
const board=data('nvda-board')
const html=renderToStaticMarkup(React.createElement(Page,{config,study:nv.study,dataset:nv.annualReturns,returnMethodsData:nv.returnMethods}))

test('NVDA exposes its research date, two data cutoffs and strategy links in the first HTML response',()=>{
  const {researchUpdated,description,socialDescription,title}=config.seo
  const first=html.split('class="tq-board"')[0]
  assert.match(researchUpdated,/^\d{4}-\d{2}-\d{2}$/)
  assert.ok(first.includes('Research updated <time dateTime="'+researchUpdated+'"'))
  assert.ok(first.includes('Market data through <time dateTime="'+nv.study.risk.through+'"'))
  assert.ok(first.includes('Real returns through <time dateTime="'+nv.study.real.at(-1).date+'"'))
  assert.match(title,/NVIDIA.*NVDA.*3,131.*2007/)
  assert.equal(config.seo.h1,title)
  assert.match(description,/NVDA.*2000.*risk.*recovery.*six ETFs/)
  assert.match(socialDescription,/89.72%.*2002.*2007/)
  for(const name of [/backtest/i,/SMH and QQQ/,/Monte Carlo/,/optimize/])assert.match(first,name)
  assert.ok(first.includes('href="#nvda-trading-lab"'))
  assert.ok(first.includes('href="#nvda-strategy-lab"'))
  assert.ok(first.includes('href="#nvda-strategy-examples"'))
  assert.ok(first.includes('actual trading history'))
})

test('NVDA uses the shared board with one Return tab and working deep links',()=>{
  assert.equal(config.canonicalPath,'/nvda-returns/')
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#nvda-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','strategy-lab','trading-lab','video','compare','risk','drawdown','recovery'])
  assert.match(nav,/Price, Total, Real/)
  assert.equal(html.match(/data-tqqq-panel="/g).length,12)
  assert.match(nav,/Metrics, Calculator/)
  assert.match(nav,/SMH, SOXX, XLK, QQQ, SPY, DIA/)
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'),id)
  assert.equal(html.match(/class="tq-film"/g).length,4)
  const firstVideo=html.split('id="nvda-video"')[1].split('</article>')[0]
  assert.match(firstVideo,/NVIDIA vs. Enron and the SEC investigations/)
  assert.ok(firstVideo.includes('href="/10-sec-accounting-cases-enron-nvidia-stock-recovery/"'))
  const id=readFileSync('src/pages/SecCasesBody.html','utf8').match(/id="nvda-enron-video"[\s\S]*?embed\/([\w-]+)/)[1]
  assert.ok(firstVideo.includes('href="https://youtu.be/'+id+'"'))
  assert.ok(html.includes('QQQ, SMH and NVDA risk measures'))
  assert.doesNotMatch(html,/id="tqqq-|Before TQQQ launched|TQQQ worst start/)
})

test('The initial article includes all four NVDA examples, outside hidden panels',()=>{
  assert.deepEqual(buildNvdaBoard(),board)
  const {crash,backtest,monte,optimizer}=board.examples
  const section=html.split('id="nvda-strategy-examples"')[1].split('</section>')[0]
  assert.equal(section.match(/<h3>/g).length,4)
  for(const value of [crash.ending,backtest.ending,monte.median,optimizer.later]) assert.ok(section.includes(value),value)
  assert.doesNotMatch(section,/hidden|display:none|TQQQ|3× model/)
  assert.ok(html.indexOf('id="nvda-strategy-examples"')>html.lastIndexOf('data-tqqq-panel='))
})

test('Each single-asset backtest matches invested adjusted closes on the common calendar',()=>{
  assert.equal(market.through,board.examples.through)
  assert.ok(market.through<=stock.at(-1).date)
  for(const [i,key] of ['nvda','smh','qqq'].entries()){
    const report=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const actual=investment(market.rows,key,10000)
    assert.ok(Math.abs(report.balance-actual.ending)<.0001)
    assert.ok(Math.abs(report.worst-actual.worst)<1e-9)
    assert.deepEqual(market.history[key].map(r=>r.date),market.rows.map(r=>r.date))
  }
})
test('Pre-2010 history and calculator use actual split-adjusted NVDA data',()=>{
  assert.equal(stock[0].date,'1999-01-22')
  const dates=stock.filter(p=>p.date>=board.examples.crash.from&&p.date<=board.examples.crash.to)
  const historical=investment(dates,'nvda',10000)
  assert.equal(historical.low,board.examples.crash.low)
  assert.equal((-100*historical.worst).toFixed(2)+'%',board.examples.crash.drop)
  assert.equal(investment([{price:5,date:'2001-01-01'},{price:3,date:'2001-02-01'}],'price',100).ending,60)
})

test('NVDA story, share graphic and card agree with the first recovered closes',async()=>{
  const {declines,extraDays,graphicAlt}=await load('research/nvdaDrawdowns.ts')
  const {nvdaCard}=await load('../scripts/nvda-card.ts')
  const graphic=nvdaCard()
  const publication=JSON.parse(readFileSync('src/research/publication-settings.json','utf8'))[config.canonicalPath]
  assert.equal(publication.image,config.seo.socialImage)
  assert.equal(publication.socialImageAlt,graphicAlt)
  assert.ok(html.includes('src="'+publication.image+'"'))
  assert.equal(extraDays,1356)
  assert.deepEqual(declines.map(d=>[d.first.date,d.low.date,d.last.date,d.elapsed,d.drop]),[
    ['2002-01-03','2002-10-09','2006-11-13',1775,'89.72'],
    ['2007-10-17','2008-11-20','2016-05-13',3131,'85.08'],
    ['2021-11-29','2022-10-14','2023-05-25',542,'66.36'],
  ])
  for(const {first,last,low,elapsed,down,up,path,drop} of declines){
    assert.equal(elapsed,down+up)
    assert.equal(Math.round(first.value),10000)
    assert.equal(low.value,Math.min(...path.map(p=>p.value)))
    assert.equal(last.date,path.slice(1).find(p=>p.value>=10000).date)
    assert.ok(graphic.includes(elapsed.toLocaleString('en-US')+' days'))
    assert.ok(graphic.includes(drop+'%'))
    assert.ok(html.includes(elapsed.toLocaleString('en-US')+' days'))
  }
  assert.ok(html.includes('id="nvda-study-date"'))
})
test('ETF holdings, both CSV files, trading ranges and all comparisons share validated inputs',async()=>{
  const {comparison,benchmarks}=await load('research/nvdaPeers.ts')
  const {tradingRanges,crossovers,cupBreakouts}=await load('research/annual-returns/tradingLab.ts')
  const csv=f=>readFileSync(f,'utf8').replaceAll('\r','')
  const funds=board.holdings.filter(h=>!['Dow Jones','Nasdaq Composite'].includes(h.name))
  assert.equal(new Set(funds.map(h=>h.name)).size,10)
  for(const holding of funds){
    assert.ok(holding.weight>0 && holding.weight<=100)
    assert.ok(html.includes('href="'+holding.path+'"'))
  }
  assert.equal(comparison.first_date,'2010-03-11')
  assert.equal(comparison.through,nv.study.risk.through)
  assert.equal(comparison.data.length,market.rows.length)
  assert.deepEqual(benchmarks.map(f=>f.ticker),config.publicData.comparison.symbols)
  const rows=csv('src/data/market/nvda/peers.csv')
  assert.equal(csv('public/data/nvda-comparison.csv'),rows)
  for(const file of [config.csvPath,config.publicData.comparison.path])assert.ok(html.includes('href="'+file+'"'))
  const ranges=tradingRanges(stock.map(r=>[r.date,r.price]),csv('src/data/market/nvda/ranges.csv'))
  assert.equal(ranges.length,stock.length)
  assert.ok(ranges.at(-1).atr>0)
  assert.ok(crossovers(stock.map(p=>p.price),20,50,true).signals.length)
  assert.ok(cupBreakouts(stock.map(p=>p.price)).signals.length)
  for(const [i,p] of comparison.data.entries()){
    assert.equal(p.date,market.rows[i].date)
    for(const key of ['smh','qqq','nvda'])assert.equal(p[key],market.rows[i][key])
  }
  assert.ok(html.includes('Both labs exclude commissions'))
  assert.ok(html.includes('TNI Mini Lab'))
})
test('new NVDA updater rejects stale or unconfirmed stock data without writing',async()=>{
  const {refreshStockBoard}=await import('../refresh-stock-board.mjs')
  const {nvdaProfile}=await import('../refresh-nvda-board.mjs')
  const {comparison,benchmarks}=await load('research/nvdaPeers.ts')
  assert.deepEqual(nvdaProfile.peers,benchmarks.slice(1).map(f=>f.ticker))
  const cutoff=Date.parse(comparison.through+'T21:00:00Z')/1000
  const meta={symbol:'NVDA',instrumentType:'EQUITY',currency:'USD',dataGranularity:'1d',regularMarketTime:cutoff-1}
  await assert.rejects(refreshStockBoard(nvdaProfile,comparison.through,comparison.next_session,cutoff,[comparison.through],async()=>({meta})),/has not confirmed/)
  await assert.rejects(refreshStockBoard(nvdaProfile,'2020-12-21','2020-12-22',Date.parse('2020-12-21T21:00:00Z')/1000,['2020-12-21']),/stale/)
})

test('CVX, UNH and NVDA ticker links open cards before articles from Stocks, Dow and S&P 500',async()=>{
  const {getHub,getHubItems}=await load('research/discovery.ts')
  const {default:ResearchExperience}=await load('components/research/ResearchExperience.tsx')
  const render=path=>renderToStaticMarkup(React.createElement(ResearchExperience,{hub:getHub(path)}))
  const pages=['/research/stocks/','/research/indexes/dow/companies/','/research/indexes/sp-500/companies/']
  for (const [ticker,article] of [['cvx','/cvx-stock-price-returns-risk-backtests/'],['unh','/unh-stock-price-returns-risk-backtests/'],['nvda',config.canonicalPath]]) {
    const company='/research/stocks/'+ticker+'/'
    for(const directory of pages) {
      const directoryHtml=render(directory)
      assert.ok(directoryHtml.includes('href="'+company+'?from='+encodeURIComponent(directory)+'"'),directory+company)
      assert.ok(!directoryHtml.includes('href="'+article+'"'),directory+article)
    }
    assert.equal(getHub(company).view,'studies')
    assert.ok(render(company).includes('class="tni-r-study" href="'+article+'"'),ticker+' card')
  }
  const sec='/10-sec-accounting-cases-enron-nvidia-stock-recovery/'
  assert.ok(render('/research/stocks/nvda/').includes('href="'+sec+'"'))
  for (const [topic,path] of [['returns',config.canonicalPath],['history',sec]]) {
    assert.ok(getHubItems(getHub('/research/stocks/nvda/topics/'+topic+'/')).some(study=>study.path===path))
  }
})

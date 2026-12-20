import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const load=path=>vite.ssrLoadModule('/src/'+path)
const {default:Page}=await load('pages/CATReturnsPage.tsx')
const {catAnnualReturnsConfig:config}=await load('research/annual-returns/cat.ts')
const {buildCatBoard}=await load('research/buildCatBoard.ts')
const {catMarket:market}=await load('components/research/CatMarket.ts')
const {investment,stock}=await load('research/catStudy.ts')
const {replay}=await load('research/leveraged-etf/tqqqStrategies.ts')
const data=path=>JSON.parse(readFileSync(new URL('../../src/performance/generated/'+path+'.json',import.meta.url),'utf8'))
const dataSet=data('stock-CAT')
const board=data('cat-board')
const html=renderToStaticMarkup(React.createElement(Page,{config,study:dataSet.study,dataset:dataSet.annualReturns,returnMethodsData:dataSet.returnMethods}))

test('CAT exposes its research date, two data cutoffs and strategy links in the first HTML response',()=>{
  const {researchUpdated,description,socialDescription,title}=config.seo
  const first=html.split('class="tq-board"')[0]
  assert.match(researchUpdated,/^\d{4}-\d{2}-\d{2}$/)
  assert.ok(first.includes('Research updated <time dateTime="'+researchUpdated+'"'))
  assert.ok(first.includes('Market data through <time dateTime="'+dataSet.study.risk.through+'"'))
  assert.ok(first.includes('Real returns through <time dateTime="'+dataSet.study.real.at(-1).date+'"'))
  assert.match(title,/CAT.*Backtests/)
  for(const copy of [first,description,socialDescription]){
    assert.match(copy,/backtest/i)
    assert.match(copy,/XLI and DIA/)
    assert.match(copy,/Monte Carlo/)
    assert.match(copy,/optimize/)
  }
  assert.ok(first.includes('href="#cat-strategy-lab"'))
  assert.ok(first.includes('href="#cat-strategy-examples"'))
  assert.ok(first.includes('actual trading history'))
})

test('CAT uses the shared board with one Return tab and working deep links',()=>{
  assert.equal(config.canonicalPath,'/cat-stock-price-returns-risk-backtests/')
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#cat-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','calculator','strategy-lab','video','compare','risk','drawdown','recovery'])
  assert.match(nav,/Price, Total, Real/)
  assert.equal(html.match(/data-tqqq-panel="/g).length,11)
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'),id)
  assert.equal(html.match(/class="tq-film"/g).length,3)
  const firstVideo=html.split('id="cat-video"')[1].split('</article>')[0]
  assert.match(firstVideo,/This is Caterpillar/)
  assert.ok(firstVideo.includes('href="https://youtu.be/JwskYVJqEN8"'))
  assert.match(html,/Caterpillar Power &amp; Energy/)
  assert.doesNotMatch(html,/id="nvda-|id="tqqq-|Nasdaq‑100|NVDA risk|SMH and QQQ/)
  assert.ok(html.includes('DIA, XLI and CAT risk measures'))
  assert.doesNotMatch(html,/id="tqqq-|Before TQQQ launched|TQQQ worst start/)
})

test('The initial article includes all four CAT examples, outside hidden panels',()=>{
  assert.deepEqual(buildCatBoard(),board)
  const {crash,backtest,monte,optimizer}=board.examples
  const section=html.split('id="cat-strategy-examples"')[1].split('</section>')[0]
  assert.equal(section.match(/<h3>/g).length,4)
  for(const value of [crash.ending,backtest.ending,monte.median,optimizer.later]) assert.ok(section.includes(value),value)
  assert.doesNotMatch(section,/hidden|display:none|TQQQ|3× model/)
  assert.ok(html.indexOf('id="cat-strategy-examples"')>html.lastIndexOf('data-tqqq-panel='))
})

test('Each single-asset backtest matches invested adjusted closes on the common calendar',()=>{
  assert.equal(market.through,board.examples.through)
  assert.ok(market.through<=stock.at(-1).date)
  for(const [i,key] of ['cat','xli','dia'].entries()){
    const report=replay(market.sessions,{mix:[0,1,2,3].map(j=>i===j?100:0),start:10000,deposit:0,every:1},false)
    const actual=investment(market.rows,key,10000)
    assert.ok(Math.abs(report.balance-actual.ending)<.0001)
    assert.ok(Math.abs(report.worst-actual.worst)<1e-9)
    assert.deepEqual(market.history[key].map(r=>r.date),market.rows.map(r=>r.date))
  }
})
test('Pre-2010 history and calculator use actual split-adjusted CAT data',()=>{
  assert.equal(stock[0].date,'1980-01-02')
  const dates=stock.filter(p=>p.date>=board.examples.crash.from&&p.date<=board.examples.crash.to)
  const historical=investment(dates,'cat',10000)
  assert.equal(historical.low,board.examples.crash.low)
  assert.equal((-100*historical.worst).toFixed(2)+'%',board.examples.crash.drop)
  assert.equal(investment([{price:5,date:'2001-01-01'},{price:3,date:'2001-02-01'}],'price',100).ending,60)
})

test('CAT recovery counts calendar days and distinguishes dividends from price',async()=>{
  const {earlier,bottom,priceRecovery,totalRecovery,path}=await load('research/catCrisis.ts')
  assert.equal(path[0].date,'2007-07-19')
  assert.equal(bottom.date,'2009-03-02')
  assert.equal(priceRecovery.date,'2010-12-01')
  assert.equal(totalRecovery.date,'2010-09-24')
  assert.equal(earlier,68)
  assert.equal(Math.round(totalRecovery.price),9166)
  assert.ok(html.includes('68 calendar days'))
  assert.equal(board.peers[0].date,'2010-02-11')
  assert.deepEqual(board.holdings.map(h=>h.name),['XLI','DIA','SPY','Dow Jones'])
  assert.ok(board.holdings.every(h=>h.weight>0&&h.weight<100))
})

test('the CAT sector pages have distinct titles and descriptions in both indexes',async()=>{
  const {getHubSearch}=await load('research/search-metadata.ts')
  const pages=['sp-500','dow'].map(index=>getHubSearch({path:'/research/indexes/'+index+'/sectors/industrials/',title:'Industrials Research',description:'Industrials'}))
  assert.match(pages[0].title,/S&P 500/)
  assert.match(pages[1].title,/Dow Jones/)
  assert.notEqual(pages[0].description,pages[1].description)
})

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
  assert.match(title,/NVDA.*Backtests/)
  for(const copy of [first,description,socialDescription]){
    assert.match(copy,/backtest/i)
    assert.match(copy,/SMH and QQQ/)
    assert.match(copy,/Monte Carlo/)
    assert.match(copy,/optimize/)
  }
  assert.ok(first.includes('href="#nvda-strategy-lab"'))
  assert.ok(first.includes('href="#nvda-strategy-examples"'))
  assert.ok(first.includes('actual trading history'))
})

test('NVDA uses the shared board with one Return tab and working deep links',()=>{
  assert.equal(config.canonicalPath,'/nvda-returns/')
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.matchAll(/href="#nvda-([^"]+)"/g)].map(m=>m[1]),
    ['holdings','price-return','calculator','strategy-lab','video','compare','risk','drawdown','recovery'])
  assert.match(nav,/Price, Total, Real/)
  assert.equal(html.match(/data-tqqq-panel="/g).length,11)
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

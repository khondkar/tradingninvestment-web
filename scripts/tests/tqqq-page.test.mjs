import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'

const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const {default:Page}=await vite.ssrLoadModule('/src/templates/TqqqAnnualReturnsPage.tsx')
const {tqqqAnnualReturnsConfig:config}=await vite.ssrLoadModule('/src/research/annual-returns/tqqq.ts')
const json=path=>JSON.parse(readFileSync(new URL('../../src/'+path+'.json',import.meta.url),'utf8'))
const chart=name=>json('data/charts/tqqq'+name)
const {through,close,previous}=json('data/market/tqqq/session')
const portfolio=json('data/market/tqqq/portfolio')
const html=renderToStaticMarkup(React.createElement(Page,{
  config,dataset:chart('AnnualReturns'),benchmarkDataset:chart('BenchmarkAnnualReturns'),benchmarkName:'QQQ',
  returnMethodsData:chart('ReturnMethods').data,drawdownData:chart('VsQqqDrawdowns')
}))

test('the initial TQQQ HTML separates research revisions from trading dates and describes Strategy Lab',()=>{
  const {researchUpdated,description,socialDescription}=config.seo
  assert.match(researchUpdated,/^\d{4}-\d{2}-\d{2}$/)
  const first=html.split('class="tq-board"')[0]
  assert.ok(first.includes('Research updated <time dateTime="'+researchUpdated+'"'))
  assert.ok(first.includes('Market data through <time dateTime="'+chart('AnnualReturns').current_year.through_date+'"'))
  for(const copy of [first,description,socialDescription]){
    assert.match(copy,/backtest/i)
    assert.match(copy,/pre-2010/i)
    assert.match(copy,/Monte Carlo/)
    assert.match(copy,/optimize/)
  }
  assert.ok(first.includes('href="#tqqq-strategy-examples"'))
  assert.ok(first.includes('href="#tqqq-strategy-lab"'))
})

test('the TQQQ hub keeps its canonical URL, adds the strategy lab and preserves historic chart anchors',()=>{
  assert.equal(config.canonicalPath,'/tqqq-returns/')
  assert.equal(html.match(/<h1\b/g).length,1)
  assert.equal(html.match(/data-tqqq-panel="/g).length,12)
  assert.ok(html.includes('id="tqqq-trading-lab"'))
  assert.ok(html.includes('href="#tqqq-trading-lab"'))
  assert.ok(html.includes('href="#tqqq-strategy-lab"'))
  assert.ok(html.includes('id="tqqq-strategy-lab"'))
  const nav = html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.match(nav, /href="#tqqq-strategy-lab"[^>]*>[^<]*<b[^>]*>Strategy lab<small>Backtest, Optimizer, Monte\u00a0Carlo<\/small>/)
  assert.match(nav, /href="#tqqq-compare"[^>]*>[^<]*<b[^>]*>Compare<small>QQQ, QLD, TQQQ<\/small>/)
  for(const id of ['tqqq-qld-qqq','nasdaq-drawdown-recovery','nasdaq-period-returns','nasdaq-growth','tqqq-video-title','tqqq-price-return','tqqq-returns-historical-statistics']){
    assert.ok(html.includes('id="'+id+'"'),id)
  }
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'),id)
})
test('one Return tab lists the three methods and keeps direct links to each existing panel',()=>{
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.match(nav,/href="#tqqq-price-return"[^>]*><b[^>]*>Return<small>Price, Total, Real<\/small>/)
  assert.doesNotMatch(nav,/href="#tqqq-(dividend|inflation)-adjusted-return"/)
  const methods=html.split('class="tq-return-tabs"')[1].split('</div>')[0]
  assert.deepEqual([...methods.matchAll(/href="#tqqq-([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m=>m.slice(1)),[
    ['price-return','Price'],['dividend-adjusted-return','Total'],['inflation-adjusted-return','Real'],
  ])
})
test('Risk groups Metrics and Calculator and preserves both existing anchors',()=>{
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  assert.match(nav,/href="#tqqq-risk"[^>]*><b[^>]*>Risk<small>Metrics, Calculator<\/small>/)
  assert.doesNotMatch(nav,/href="#tqqq-calculator"/)
  const tools=html.split('aria-label="TQQQ risk tools"')[1].split('</div>')[0]
  assert.deepEqual([...tools.matchAll(/href="#tqqq-([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m=>m.slice(1)),[
    ['risk','Metrics'],['calculator','Calculator'],
  ])
  for(const key of ['risk','calculator'])assert.equal(html.split('id="tqqq-'+key+'"').length,2)
})
test('Strategy Lab examples are readable in the article before any click or client JavaScript',async()=>{
  const {buildStrategyExamples}=await vite.ssrLoadModule('/src/research/leveraged-etf/tqqqStrategyExamples.ts')
  const results=buildStrategyExamples()
  assert.deepEqual(json('performance/generated/tqqq-strategy-examples'),results)
  assert.equal(results.through,through)
  const section=html.split('id="tqqq-strategy-examples"')[1].split('</section>')[0]
  assert.doesNotMatch(section, /\bhidden\b|<script|<details|<noscript|display:none/)
  assert.ok(html.indexOf('id="tqqq-strategy-examples"')>html.lastIndexOf('data-tqqq-panel='))
  assert.deepEqual([...section.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m=>m[1]),
    ['Pre-2010 simulation','Portfolio backtest','Monte Carlo simulation','Portfolio optimizer'])
  for(const value of [results.crash.ending,results.crash.index,results.backtest.ending,results.backtest.paid,
    results.monte.below+' of '+results.monte.count.toLocaleString('en-US'),results.monte.median,
    results.optimizer.mix,results.optimizer.later,'href="#tqqq-strategy-lab"'])assert.ok(section.includes(value),value)
  assert.doesNotMatch(html,/class="tl-tabs"|date,indexChange,overnightCost/)
})
test('market prices, top stocks and all three study links are in the first render',()=>{
  for(const value of [close,previous,portfolio.facts.nav])assert.ok(html.includes('$'+value.toFixed(2)))
  assert.ok(html.includes(through))
  for(const {ticker} of portfolio.stocks.slice(0,10))assert.ok(html.includes(ticker))
  for(const id of ['B5wNB9FXMyw','LRVcsUDcwmQ','VyQn9NH37tw'])assert.ok(html.includes('youtube.com/watch?v='+id))
  assert.ok(!html.includes('<iframe class="tq-player"'))
  assert.ok(html.includes('14 of 82 wins'))
  assert.ok(html.includes('$57,567'))
  assert.ok(html.includes('119 of 120 months'))
})

test('Trading Lab follows Strategy Lab, with Videos and the Dow links before the dip test',()=>{
  const nav=html.split('class="tq-nav"')[1].split('</nav>')[0]
  const tabs=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(tabs,[
    '#tqqq-holdings','#tqqq-price-return','#tqqq-strategy-lab','#tqqq-trading-lab','#tqqq-video',
    '#tqqq-compare','#tqqq-risk','#tqqq-drawdown','#tqqq-recovery',
  ])
  const feature=html.indexOf('id="tqqq-featured-video"')
  const dip=html.indexOf('id="tqqq-dip-test"')
  assert.ok(feature>html.indexOf('id="tqqq-holdings"')&&dip>feature)
  const research=html.slice(feature,dip)
  assert.ok(research.includes('href="/stock-market-historical-returns/">Dow Jones returns by year</a>'))
  assert.ok(research.includes('href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year history chart</a>'))
})

test('the featured video is playable on demand and separate from the related $12,000 study',()=>{
  const block=html.split('id="tqqq-featured-video"')[1].split('aria-label="Related market research"')[0]
  assert.match(block,/tqqq-feature-title">\$10,000 in TQQQ vs\. QQQ/)
  assert.match(block,/href="https:\/\/www.youtube.com\/watch\?v=VyQn9NH37tw"[^>]*class="tq-poster"/)
  assert.match(block,/href="\/qqq-vs-tqqq-dca-vs-buy-and-hold\/"[^>]*>[^]*?\$12,000 in QQQ vs\. TQQQ/)
  assert.ok(!block.includes('<iframe'))
})

test('TQQQ overview has one short objective and only two app actions',()=>{
  const actions=html.split('class="tq-actions"')[1].split('</nav>')[0]
  assert.equal(actions.match(/<strong[^>]*>([^<]+)<\/strong>/)?.[1],'ProShares UltraPro QQQ seeks 3× the daily return')
  assert.deepEqual([...actions.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),[
    'https://app.tradingninvestment.com/prediction-lab?ticker=TQQQ',
    'https://app.tradingninvestment.com/live/news',
  ])
  assert.ok(!html.includes('class="tq-links"'))
})

test('price returns open with a single chart, aligned QQQ figures and completed-year statistics',()=>{
  const panel=html.split('id="tqqq-price-return"')[1].split('data-tqqq-panel="dividend-adjusted-return"')[0]
  const prices=chart('AnnualReturns')
  const benchmark=chart('BenchmarkAnnualReturns')
  const rows=panel.split('<tbody>')[1].split('</tbody>')[0].split('<tr').slice(1)
  const ytd=chart('ReturnMethods').data.at(-1).is_ytd
  assert.equal(rows.length,prices.data.length+Number(ytd))
  assert.equal(panel.match(/<table /g).length,1)
  assert.ok(panel.indexOf('class="tp-chart"')<panel.indexOf('Download CSV'))
  assert.ok(!panel.includes('Historical Return Statistics')&&!panel.includes('Publisher Embed Code'))
  const rate=100*(prices.data.reduce((v,r)=>v*(1+r.value/100),1)**(1/prices.data.length)-1)
  assert.ok(panel.includes(rate.toFixed(2)+'%'))
  const format=n=>new Intl.NumberFormat('en-US',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'exceptZero'}).format(n/100)
  if(ytd){
    assert.ok(rows[0].includes('YTD') && rows[0].includes(format(prices.current_year.return_pct)))
    assert.ok(rows[0].includes(format(benchmark.current_year.return_pct)))
  }
  for(const {year,value} of prices.data){
    const row=rows.find(text=>text.includes('scope="row">'+year))
    assert.ok(row.includes(format(value)),String(year))
    assert.ok(row.includes(format(benchmark.data.find(d=>d.year===year).value)),String(year))
  }
})

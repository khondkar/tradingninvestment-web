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

test('NVDA uses the SPY study navigation with its own panels and working deep links',()=>{
  assert.equal(config.canonicalPath,'/nvda-returns/')
  const nav=html.split('class="sr-nav sr-ui"')[1].split('</nav>')[0]
  assert.deepEqual([...nav.split('class="sr-actions"')[0].matchAll(/href="#nvda-([^"]+)"/g)].map(m=>m[1]),
    ['growth','compare','holdings','years','recovery-study','risk'])
  assert.equal(html.match(/data-tqqq-panel="/g).length,12)
  assert.equal(html.split('id="nvda-holdings"').length,2)
  assert.equal(html.split('<h1>').length,2)
  assert.ok(nav.includes('All tools')&&nav.includes('NVDA vs. QQQ'))
  assert.ok(nav.includes('SMH, SOXX, XLK, QQQ, SPY and DIA'))
  assert.ok(html.includes('NVDA historical investment calculator'))
  assert.ok(html.includes('Price, total and real returns by year'))
  assert.ok(html.includes('id="nvda-year-table"'))
  const ids=Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  assert.ok(ids.includes('nvda-etf-growth'))
  assert.equal(html.split('class="nx-slice"').length-1,13)
  assert.ok(html.includes('Filter NVDA holdings'))
  assert.ok(html.includes('NVDA-exposure-all.csv'))
  assert.ok(html.includes('NVIDIA weights by portfolio'))
  assert.ok(!html.includes('href="#spy-'))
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
  const funds=board.holdings.filter(h=>h.kind==='ETF')
  assert.equal(new Set(funds.map(h=>h.name)).size,10)
  const exposureCsv=decodeURIComponent(html.match(/href="data:text\/csv;charset=utf-8,([^"]+)" download="NVDA-exposure-all.csv"/)[1])
  const holdingsRows=exposureCsv.split("\r\n").slice(1).map(line=>line.slice(1,-1).split('","'))
  assert.equal(holdingsRows.length,13)
  for(const holding of board.holdings){
    assert.ok(holding.weight>0 && holding.weight<=100)
    const row=holdingsRows.find(r=>r[0]===holding.name)
    assert.equal(row[6],holding.path)
    assert.equal(new URL(row[7]).origin,'https://tradingninvestment.com')
    assert.ok(html.includes('href="'+row[7]+'"'))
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

test('NVDA study charts use stock returns and the selected recovery peaks', async()=>{
  const {nvdaYears}=await load('pages/sectors/spy/NvdaStudy.jsx')
  const {growth,readSelection,windows,studyUrl,episode}=await load('pages/sectors/spy/study.mjs')
  const years=nvdaYears(nv.returnMethods,nv.study.real)
  const qqq=data('etf-QQQ').returnMethods
  const completed=years.filter(y=>!y.partial)
  const last=completed.at(-1).year
  const selection={amount:2750,start:last-4,end:last,basis:2}
  const url=new URL(studyUrl(selection,'?hold=5','#nvda-growth',config.canonicalPath),'https://tradingninvestment.com')
  assert.equal(url.pathname,config.canonicalPath)
  assert.equal(url.hash,'#nvda-growth')
  assert.deepEqual(readSelection(years,url.search),selection)
  const results=growth(years,selection.amount,selection.start,selection.end)
  for(const [i,k] of ['price_return','total_return','real'].entries()){
    const input=(i===2?nv.study.real:nv.returnMethods).filter(r=>r.year>=selection.start&&r.year<=last)
    const expected=input.reduce((value,r)=>value*(1+r[k]/100),selection.amount)
    assert.ok(Math.abs(results.result[i].balance-expected)<.01)
  }
  const pairs=windows(years,10)
  assert.equal(pairs.length,completed.length-9)
  for(const pair of pairs){
    const peer=qqq.filter(r=>r.year>=pair.start&&r.year<=pair.end)
    assert.equal(peer.length,10)
    const expected=100*(peer.reduce((v,r)=>v*(1+r.total_return/100),1)**.1-1)
    assert.ok(Math.abs(pair.qqq-expected)<.0001)
  }
  const daily=stock.map(r=>[r.date,r.price,r.nvda])
  for(const [peak,days] of [['2002-01-03',1775],['2007-10-17',3131]]){
    const result=episode(daily,peak,1)
    assert.equal(result.end.day,days)
    assert.ok(html.includes(days.toLocaleString('en-US')+' <small>days</small>'))
  }
  assert.equal(episode(daily,'2007-10-17',2).end.day,3103)
  for(const file of ['all-years','recovery-1','versus-QQQ','returns-1y-total']){
    assert.ok(html.includes('download="NVDA-'+file+'.csv"'))
  }
})

test('NVDA Holdings opens on All with every slice and row on desktop and mobile',async()=>{
  const {default:Exposure}=await load('pages/sectors/spy/NvdaExposure.jsx')
  for(const compact of [false,true]){
    const panel=renderToStaticMarkup(React.createElement(Exposure,{selection:{amount:10000},set:()=>{},compact}))
    assert.match(panel,/<button aria-pressed="true">All<\/button>/)
    assert.equal(panel.split('class="nx-slice"').length-1,13)
    assert.equal(panel.split('class="nx-row"').length-1,13)
    assert.ok(panel.includes('13 portfolios'))
    assert.ok(panel.includes('Show top 5')===compact)
  }
})

test('NVDA holdings guide, dated tables and worked example are readable before JavaScript runs',async()=>{
  const {default:Exposure}=await load('pages/sectors/spy/NvdaExposure.jsx')
  const rows=board.holdings.slice().sort((a,b)=>b.weight-a.weight)
  const sum=items=>items.reduce((s,row)=>s+row.weight,0)
  const dollars=value=>value.toLocaleString('en-US',{style:'currency',currency:'USD'})
  const weight=ticker=>rows.find(row=>row.name===ticker).weight/100
  for(const amount of [10000,2750]){
    const markup=amount===10000?html:renderToStaticMarkup(React.createElement(Exposure,{selection:{amount},set:()=>{},compact:true}))
    const guide=markup.split('id="nvda-exposure-guide"')[1].split('</section>')[0]
    const source=markup.split('id="nvda-weights-table"')[1].split('</table>')[0]
    assert.ok(source.includes('<caption>NVIDIA weights by portfolio'))
    assert.equal(source.split('<tbody>')[1].split('</tbody>')[0].split('<th scope="row">').length-1,13)
    for(const [i,row] of rows.entries()){
      const tr=source.split('<tbody>')[1].split('</tr>')[i]
      assert.ok(tr.includes('dateTime="'+row.date+'"'),row.name)
      assert.ok(tr.includes(dollars(amount*row.weight/(100*rows.length))),row.name)
      assert.ok(tr.includes((row.weight*100/sum(rows)).toFixed(2)+'%'),row.name)
    }
    assert.ok(guide.includes((100*sum(rows.slice(0,3))/sum(rows)).toFixed(2)+'%'))
    assert.ok(guide.includes('id="nvda-weight-vs-share"'))
    const groups=guide.split('id="nvda-group-weights"')[1].split('</table>')[0]
    for(const kind of ['ETF','index','all']){
      const items=rows.filter(row=>kind==='all'||row.kind===kind)
      assert.ok(groups.includes(dollars(amount*sum(items)/items.length/100)),kind)
    }
    const worked=guide.split('id="nvda-direct-and-indirect"')[1]
    const total=amount*(.1+.6*weight('SPY')+.3*weight('XLK'))
    assert.ok(worked.includes(dollars(total)))
    assert.ok(worked.includes(dollars(total-amount*.1)))
    assert.ok(worked.includes('https://tradingninvestment.com/spy-return-drawdown-recovery/'))
    assert.ok(worked.includes('https://tradingninvestment.com/xlk-stock-price-return-holdings-and-backtests/'))
  }
})

test('NVDA index exposure covers Nasdaq, S&P 500 and the Dow independently from SPY',async()=>{
  const {allocation}=await load('pages/sectors/spy/NvdaExposure.jsx')
  const indexes=board.holdings.filter(row=>row.kind==='index')
  assert.deepEqual(indexes.map(r=>r.name).sort(),['Dow Jones','Nasdaq Composite','S&P 500'])
  const {slices,perFund,total}=allocation(indexes,10000)
  assert.equal(perFund,10000/3)
  assert.ok(Math.abs(slices.reduce((n,s)=>n+s.share,0)-100)<1e-10)
  assert.ok(Math.abs(total-indexes.reduce((n,r)=>n+perFund*r.weight/100,0))<1e-8)
  const sp=slices.find(s=>s.name==='S&P 500')
  assert.equal(sp.href,'https://tradingninvestment.com/sp-500-returns/')
  assert.equal(new URL(sp.path).hostname,'www.ssga.com')
  assert.equal(sp.date,'2026-12-29')
  assert.equal(sp.weight,5.30)
  assert.equal(sp.value.toFixed(2),'176.67')
  assert.equal(board.holdings.find(r=>r.name==='SPY').kind,'ETF')
  assert.ok(html.includes('title="S&amp;P 500 returns · TNI">S&amp;P 500 ↗'))
})

test('Each NVDA slice uses its own fund link, color and share of total exposure',async()=>{
  const {allocation}=await load('pages/sectors/spy/NvdaExposure.jsx')
  const funds=board.holdings.filter(r=>r.kind==='ETF')
  const {slices,total,perFund}=allocation(funds,10000)
  assert.equal(perFund,1000)
  assert.equal(new Set(slices.map(s=>s.color)).size,10)
  assert.equal(new Set(slices.map(s=>s.href)).size,10)
  assert.ok(Math.abs(100-slices.reduce((n,row)=>n+row.share,0))<1e-10)
  assert.ok(Math.abs(total-slices.reduce((n,row)=>n+row.value,0))<1e-10)
  for(const row of slices){
    assert.equal(row.path,funds.find(r=>r.name===row.name).path)
    assert.match(row.arc,/^M.*Z$/)
    assert.ok(row.color&&row.href&&html.includes('href="'+row.href+'"'))
    assert.ok(Math.abs(row.value-perFund*row.weight/100)<1e-8)
    assert.ok(Math.abs(row.share-100*row.value/total)<1e-8)
  }
  assert.equal(slices.find(r=>r.name==='XLK').href,'https://tradingninvestment.com/xlk-stock-price-return-holdings-and-backtests/')
  const all=allocation(board.holdings,25000)
  assert.equal(new Set(all.slices.map(s=>s.color)).size,13)
  assert.equal(new Set(all.slices.map(s=>s.href)).size,13)
  assert.ok(all.slices.every(s=>s.color&&s.href))
  for(const row of all.slices){
    assert.equal(new URL(row.href).origin,'https://tradingninvestment.com')
    assert.ok(html.includes('href="'+row.href+'"'),row.name)
  }
  const panel=html.split('id="nvda-holdings"')[1].split('</section>')[0]
  for(const [,href] of panel.matchAll(/<a [^>]*href="([^"]+)"/g)){
    if(!href.startsWith("data:"))assert.equal(new URL(href).origin,"https://tradingninvestment.com")
  }
  assert.match(panel,/Select a slice to read TNI research/)
  assert.ok(slices.find(r=>r.name==='SPYM').href.endsWith('#spy-expense-data'))
  assert.ok(slices.find(r=>r.name==='DIA').href.endsWith('#dow-holdings'))
})

test('NVDA nominal and real returns independently match the stock files at their respective cutoffs',()=>{
  const source=path=>readFileSync(new URL('../../src/data/market/'+path,import.meta.url),'utf8')
  const cpi=JSON.parse(source('stock-cpi.json'))
  const quotes=source('nvda/daily.csv').trim().split(/\r?\n/).slice(1).map(line=>{
    const [date,close,adjusted]=line.split(',')
    assert.ok(Number(close)>0 && Number(adjusted)>0,'missing input on '+date)
    return {date,close:Number(close),adjusted:Number(adjusted)}
  })
  const ends=new Map(),months=new Map()
  let prev=''
  for(const q of quotes){
    assert.ok(q.date>prev,'repeated or out-of-order trading day '+q.date)
    prev=q.date
    ends.set(Number(q.date.slice(0,4)),q)
    months.set(q.date.slice(0,7),q)
  }
  const matches=(actual,growth,day)=>{
    assert.ok(Number.isFinite(actual) && Math.abs(actual-100*(growth-1))<=0.00005001,
      day+' return differs from closing data')
  }
  const real=new Map(nv.study.real.map(row=>[row.year,row]))
  assert.equal(real.size,nv.study.real.length)
  assert.equal(nv.returnMethods.length,ends.size-1)
  for(const [i,r] of nv.returnMethods.entries()){
    assert.equal(r.year,config.startYear+i)
    const start=ends.get(r.year-1),end=ends.get(r.year)
    assert.equal(end.date,r.data_through)
    matches(r.price_return,end.close/start.close,end.date)
    matches(r.total_return,end.adjusted/start.adjusted,end.date)
    // Only the latest available CPI month with a matching month-end close is usable.
    const eligible=Object.keys(cpi).filter(m=>m.startsWith(r.year+'-') && months.has(m)).sort()
    const row=real.get(r.year)
    if(!eligible.length){
      assert.equal(row,undefined)
      continue
    }
    const month=eligible.at(-1),matched=months.get(month)
    assert.equal(row.date,matched.date)
    assert.ok(row.date<=end.date && cpi[month]>0 && cpi[r.year-1+'-12']>0)
    matches(row.real,matched.adjusted/start.adjusted*cpi[r.year-1+'-12']/cpi[month],row.date)
    real.delete(r.year)
  }
  assert.equal(real.size,0)
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {pairedYears} from '../../src/pages/sectors/pairedYears.mjs'
import {sectorHistory} from '../../src/pages/sectors/series.mjs'
import {optimize,portfolioDays} from '../../src/research/leveraged-etf/tqqqStrategies.ts'
import {companies,reportFor,sectorExamples,fundCosts} from '../../src/pages/sectors/study/communication.mjs'
import {balanceGap,holdingContrast,holdingTiles,utilitiesStudy} from '../../src/pages/sectors/study/utilities.mjs'
import {holdingGroups,dots} from '../../src/pages/sectors/spy/holdingDots.mjs'
const read=f=>JSON.parse(readFileSync('src/'+f+'.json','utf8'))
const data=read('pages/sectors/xlu')
const article=read('pages/sectors/entries/xlu').publication
const report=reportFor(data,pairedYears(data,read('data/market/stock-cpi')))
test('XLU and VPU compare reinvested balances on shared dates, excluding the opening tie from the count',()=>{
 const levels=new Map(data.VPU.map(([d,,p])=>[d,p]))
 const sample=data.XLU.filter(([d])=>d>='2021-12-31'&&levels.has(d)).map(([date,,XLU])=>({date,XLU,VPU:levels.get(date)}))
 const g=balanceGap(sample,'XLU','VPU',10000)
 assert.equal(g[0],0)
 assert.equal(g.length,1255)
 assert.equal(g.filter(x=>x>0).length,1188)
 assert.equal(g.at(-1).toFixed(2),'146.46')
 assert.equal(Math.min(...g).toFixed(2),'-44.00')
 assert.equal(Math.max(...g).toFixed(2),'164.17')
 assert.equal(sample[g.indexOf(Math.max(...g))].date,'2026-07-24')
 assert.equal(balanceGap(sample,'XLU','VPU',25000).at(-1).toFixed(2),'366.16')
})
test('XLU answers use the same dated prices, payments, weights and fees as the study',()=>{
 const {answers}=utilitiesStudy(data)
 const answer=Object.fromEntries(answers.map(([id,,text])=>[id,text]))
 assert.equal(Object.keys(answer).length,answers.length)
 const through=data.XLU.at(-1)
 assert.equal(through[0],'2026-12-31')
 const paid=data.distributions.filter(([,pay])=>pay.startsWith('2026-'))
 assert.equal(paid.length,4)
 const cash=paid.reduce((s,[,,v])=>s+v,0)
 assert.ok(answer['xlu-price'].includes('$'+through[1].toFixed(2)))
 assert.ok(answer['xlu-yield'].includes((100*cash/through[1]).toFixed(2)+'%'))
 assert.ok(answer['xlu-dividend'].includes(cash.toFixed(6)))
 const ten=[...data.stocks].sort((a,b)=>b.weight-a.weight).slice(0,10)
 assert.ok(answer['xlu-top-ten'].includes(ten.reduce((s,x)=>s+x.weight,0).toFixed(2)+'%'))
 for(const stock of ten)assert.ok(answer['xlu-top-ten'].includes(stock.ticker+' ('))
 for(const day of paid.at(-1).slice(0,2)){
  const label=new Date(day+'T12:00Z').toLocaleDateString('en-US',{dateStyle:'long',timeZone:'UTC'})
  assert.ok(answer['xlu-ex-dividend'].includes(label))
 }
 for(const c of report.costs.filter(c=>c.ticker==='XLU'||c.ticker==='VPU')){
  assert.ok(answer['xlu-vs-vpu'].includes(c.expense_ratio_pct+'%'))
 }
})
test('XLU stock map and OG use the same unscaled weights and the eight smallest positions',()=>{
 const map=holdingContrast(data.stocks)
 const tiles=holdingTiles(map)
 assert.equal(tiles.length,30)
 assert.equal(new Set(tiles.map(t=>t.stock.ticker)).size,30)
 assert.equal(map.largest.ticker,'NEE')
 assert.equal(map.largest.weight.toFixed(2),'12.86')
 assert.equal(map.combined.toFixed(2),'12.03')
 assert.deepEqual(map.small.map(s=>s.ticker),['EIX','FE','NRG','CMS','NI','EVRG','LNT','PNW'])
 assert.ok(map.largest.weight>map.combined)
 assert.ok(map.largest.weight<map.combined+map.ordered.at(-9).weight)
 for(const {stock,w,h} of tiles)assert.ok(Math.abs(w*h-470*4.68*stock.weight)<1e-8)
 const png=readFileSync('public'+article.card.image)
 assert.equal(png.readUInt32BE(16),1200)
 assert.equal(png.readUInt32BE(20),630)
 for(const value of ['12.86%','12.03%','$1,286','$1,203'])assert.ok(article.card.imageAlt.includes(value))
})
test('XLU retains State Street weights without rescaling equities',()=>{
 const rows=companies(data.stocks)
 assert.equal(rows.length,30)
 assert.equal(report.holdings.length,30)
 assert.equal(report.as_of.holdings,'2026-12-30')
 assert.deepEqual(rows.slice(0,2).map(r=>r.tickers),[['NEE'],['SO']])
 assert.equal(rows.reduce((v,r)=>v+r.weight,0).toFixed(6),'99.389059')
 const {total,groupAt}=holdingGroups(rows,2)
 assert.equal(total,20.87)
 assert.equal(dots.filter((_,i)=>groupAt(i)>=0).length,209)
 assert.equal(report.cash_study.days_after_reinvestment,260)
 assert.equal(report.cash_study.cash_recovery,'2013-03-01')
 assert.equal(report.income_2026.net_usd,117.4762)
 assert.ok(existsSync('public'+article.researchCard.image))
 for(const f of [article.image,article.card.image])assert.ok(existsSync('public'+f))
})
test('XLU fee estimates and matched daily periods agree with the report',()=>{
 assert.deepEqual(report.costs.map(r=>[r.ticker,r.annual_cost_usd]),[['XLU',8],['VPU',9],['FUTY',8.4],['SPY',9.45]])
 for(const r of report.costs){
  const prices=data[r.ticker].filter(([d])=>d>=r.start)
  assert.deepEqual(prices.map(a=>a[0]),data.XLU.filter(([d])=>d>='2013-10-24').map(a=>a[0]))
  assert.equal(r.total_return_pct,Number(((prices.at(-1)[2]/prices[0][2]-1)*100).toFixed(4)))
 }
 assert.equal(report.as_of.daily_start,'1998-12-22')
 assert.equal(report.annual[0].year,1999)
 assert.equal(report.annual.at(-1).period,'full year (CPI pending)')
 assert.equal(report.as_of.daily_end,'2026-12-31')
 assert.equal(report.as_of.real_returns,'2026-11-30')
 assert.equal(report.recovery.calendar_days_saved,862)
 assert.equal(report.recovery.drawdown_pct,-46.481)
 const raw=pairedYears(data,read('data/market/stock-cpi'))
 const dates=new Map(data.XLU.map(row=>[row[0],row[2]]))
 for(const row of report.annual){
  assert.equal(row.total_return_pct,Number((100*(dates.get(row.total_through)/dates.get(row.start_close)-1)).toFixed(4)))
 }
 const product=raw.reduce((x,r)=>x*(1+r.rates[1]/100),1)
 const base=data.XLU.findLast(r=>r[0].startsWith('1998-'))
 assert.ok(Math.abs(product-data.XLU.at(-1)[2]/base[2])<1e-12)
})

test('All seven XLU examples agree with unrounded prices, fund weights and strategy inputs',()=>{
 const charts=read('pages/sectors/entries/xlu').charts
 const files=sectorExamples(data,pairedYears(data,read('data/market/stock-cpi')),charts)
 assert.deepEqual(files.map(f=>f.as_of),['2026-12-30','2026-12-31','2026-12-31'])
 const cases=Object.assign({},...files.map(f=>f.examples))
 assert.equal(Object.keys(cases).length,7)
 const usd=value=>'$'+Math.round(value).toLocaleString('en-US')
 const weight=data.stocks.filter(r=>['NEE','SO'].includes(r.ticker)).reduce((s,r)=>s+r.weight,0)
 assert.equal(cases.exposure.result,usd(25000*weight/100))
 assert.equal(cases.fees.result,'$20.00')
 const factor=t=>data[t].find(r=>r[0]==='2025-12-31')[2]/data[t].find(r=>r[0]==='2019-12-31')[2]
 assert.equal(cases.investment.result,usd(25000*factor('XLU')))
 assert.equal(cases.backtest.result,usd(5000*(factor('XLU')+factor('SPY'))))
 const peak=data.XLU.findIndex(r=>r[0]===cases.recovery.inputs.purchase)
 assert.ok(peak>=0&&data.XLU[peak+1][2]<data.XLU[peak][2])
 assert.equal(cases.recovery.result,data.XLU.slice(peak+1).find(row=>row[2]>=data.XLU[peak][2])[0])
 const {shared,keys,labels}=sectorHistory(data)
 const days=portfolioDays(shared,keys,data.rates,data.profile.nextSession)
 const {fitThrough,maxDrop}=cases.optimizer.inputs
 const fit=optimize(days,fitThrough+'-12-31',Number(maxDrop))
 assert.equal(fit.count,286)
 assert.ok(-100*fit.winner.worst<=Number(maxDrop))
 assert.equal(cases.optimizer.result,fit.winner.mix.map((w,i)=>w?w+'% '+labels[i]:'').filter(Boolean).join(' · '))
 // Recreate the all-XLU paths from adjusted month-end prices without the portfolio engine.
 const ends=[...new Map(data.XLU.filter(r=>r[0]>='2013-10-24'&&r[0]<=files[2].as_of).map(r=>[r[0].slice(0,7),r[2]])).values()]
 const scenario=cases.simulation.inputs
 let state=Number(scenario.seed)
 const block=Number(scenario.block)
 const balances=Array.from({length:2000},()=>{
  let balance=Number(scenario.mcStart)
  for(let i=0;i<12*Number(scenario.years);i+=block){
   state=(state+0x6d2b79f5)>>>0
   let t=Math.imul(state^(state>>>15),1|state)
   t^=t+Math.imul(t^(t>>>7),61|t)
   const index=Math.floor(((t^(t>>>14))>>>0)/2**32*(ends.length-block))
   balance*=ends[index+block]/ends[index]
  }
  return balance
 }).sort((a,b)=>a-b)
 assert.equal(cases.simulation.result,usd(balances[1000]))
 assert.equal(charts.checkpoints.below,balances.filter(b=>b<Number(scenario.mcStart)).length)
})


test('XLU uses the first closing recovery for each basis and rejects missing peer closes',()=>{
 const {peak,price,total,low}=data.profile.study
 const series=data.XLU.filter(r=>r[0]>=peak)
 assert.equal(series.slice(1).find(r=>r[1]>=series[0][1])[0],price)
 assert.equal(series.slice(1).find(r=>r[2]>=series[0][2])[0],total)
 assert.equal(series.filter(r=>r[0]<=total).sort((a,b)=>a[2]-b[2])[0][0],low)
 assert.equal((Date.parse(price)-Date.parse(total))/86400000,862)
 assert.throws(()=>fundCosts({...data,FUTY:data.FUTY.slice(1)}),/FUTY.*2013-10-24/)
 assert.throws(()=>fundCosts({...data,VPU:data.VPU.slice(0,-1)}),/VPU.*2026-12-31/)
})

test('Saved cash uses payment dates and the original share count',()=>{
 const {peak,price}=data.profile.study
 const days=data.XLU.filter(([day])=>day>=peak && day<=price)
 const shares=10000/days[0][1]
 const balance=([day,p])=>shares*(p+data.distributions
   .filter(([ex,pay])=>ex>peak && pay<=day)
   .reduce((total,[,,v])=>total+v,0))
 assert.equal(days.slice(1).find(row=>balance(row)>=10000)[0],'2013-03-01')
 assert.equal(balance(days.find(r=>r[0]==='2013-02-28')).toFixed(2),'9993.38')
 for(const row of report.cash_study.balances){
  assert.equal(balance(days.find(r=>r[0]===row.day)).toFixed(2),row.cash.toFixed(2))
 }
 assert.deepEqual(data.distributions.filter(r=>r[0].startsWith('2026')).map(r=>r[2]),[.309942,.284415,.300376,.350029])
 assert.equal(report.income_2026.cash_dividends_usd,124.4762)
 assert.equal(report.income_2026.price_change_usd,-7)
})

test('XLU ring ranks 11 sectors and compares them with the dated SPY benchmark',()=>{
 const {issuerDate,peObserved,funds}=read('pages/sectors/study/xlu-fundamentals')
 assert.equal(issuerDate,'2026-12-31')
 assert.equal(peObserved,'2027-01-01')
 assert.deepEqual(Object.keys(funds).sort(),['SPY','XLB','XLC','XLE','XLF','XLI','XLK','XLP','XLRE','XLU','XLV','XLY'])
 for(const f of Object.values(funds)){
  assert.match(f.source,/^https:\/\/www\.ssga\.com\//)
  assert.ok(f.growth>6&&f.growth<34&&f.pb>0&&f.pb<10.5)
  assert.ok([f.pe,f.forwardPE].every(v=>v>6&&v<39))
 }
 const sectors=Object.keys(funds).filter(k=>k!=='SPY')
 for(const [key,rank] of Object.entries({forwardPE:5,pe:4,pb:1,growth:2})){
  const sorted=[...sectors].sort((a,b)=>funds[a][key]-funds[b][key])
  assert.equal(sorted.indexOf('XLU')+1,rank)
 }
 assert.equal((100*(funds.XLU.forwardPE/funds.SPY.forwardPE-1)).toFixed(1),'-4.4')
 assert.ok(funds.XLU.growth<funds.SPY.growth/2)
 assert.equal((funds.XLU.growth-funds.SPY.growth).toFixed(2),'-10.86')
})
test('XLU and SPY have 19 overlapping ten-year periods, through December 2026',()=>{
 const yearEnd=rows=>new Map(rows.map(([day,,v])=>[Number(day.slice(0,4)),v]))
 const rolling=rows=>{
  const byYear=yearEnd(rows)
  return Array.from({length:19},(_,i)=>(byYear.get(2008+i)/byYear.get(1998+i))**0.1-1)
 }
 const x=rolling(data.XLU),s=rolling(data.SPY)
 assert.equal(x.filter((v,i)=>v>s[i]).length,7)
 assert.ok(x.slice(7).every((v,i)=>v<s[i+7]))
 assert.equal((100*(x.at(-1)-s.at(-1))).toFixed(2),'-5.06')
})
test('Custom comparison research reproduces all peer year-end balances and calendar-year returns',()=>{
 const {answers,peer}=utilitiesStudy(data)
 assert.equal(answers.length,28)
 assert.equal(peer.wins,4)
 assert.equal(peer.annual.length,5)
 assert.deepEqual([peer.from,peer.last],['2021-12-31','2026-12-31'])
 for(const [ticker,value] of Object.entries({XLU:'13843.76',VPU:'13697.30',FUTY:'13533.16',SPY:'16280.43'})){
  const levels=new Map(data[ticker].map(([day,,v])=>[day,v]))
  const total=peer.annual.reduce((amount,row)=>{
   const growth=levels.get(row.day)/levels.get(row.from)
   assert.ok(Math.abs(row.rates[ticker]-100*(growth-1))<1e-9)
   return amount*growth
  },10000)
  assert.equal(total.toFixed(2),value)
  assert.equal(peer.funds[ticker].value.toFixed(2),value)
  assert.ok(Math.abs(10000*(1+peer.funds[ticker].annualized/100)**5-total)<1e-8)
 }
})

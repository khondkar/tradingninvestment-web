import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {pairedYears} from '../../src/pages/sectors/pairedYears.mjs'
import {sectorHistory} from '../../src/pages/sectors/series.mjs'
import {optimize,portfolioDays} from '../../src/research/leveraged-etf/tqqqStrategies.ts'
import {annualReturns,inflationAdjusted,investmentOutcome} from '../../src/pages/sectors/investment.mjs'
import {companies,reportFor,xlcExamples,fundCosts} from '../../src/pages/sectors/study/communication.mjs'
import {holdingGroups,dots} from '../../src/pages/sectors/spy/holdingDots.mjs'
const read=f=>JSON.parse(readFileSync('src/'+f+'.json','utf8'))
const data=read('pages/sectors/xlc')
const article=read('pages/sectors/entries/xlc').publication
const report=reportFor(data,pairedYears(data,read('data/market/stock-cpi')))
test('XLC combines issuer weights without losing share classes or rescaling the fund',()=>{
 const rows=companies(data.stocks)
 assert.equal(rows.length,19)
 assert.equal(report.holdings.length,22)
 assert.equal(report.as_of.holdings,'2026-12-28')
 assert.deepEqual(rows.slice(0,2).map(r=>r.tickers),[['META'],['GOOGL','GOOG']])
 assert.equal(rows.reduce((v,r)=>v+r.weight,0).toFixed(6),'99.844105')
 const {total,groupAt}=holdingGroups(rows,2)
 assert.equal(total,46.74)
 assert.equal(dots.filter((_,i)=>groupAt(i)>=0).length,467)
 assert.ok(article.card.imageAlt.includes(total+'%'))
 for(const f of [article.image,article.card.image])assert.ok(existsSync('public'+f))
})
test('XLC fee estimates and matched daily periods agree with the report',()=>{
 assert.deepEqual(report.costs.map(r=>[r.ticker,r.annual_cost_usd]),[['XLC',8],['VOX',9],['FCOM',8.4],['SPY',9.45]])
 for(const r of report.costs){
  const prices=data[r.ticker]
  assert.deepEqual(prices.map(a=>a[0]),data.XLC.map(a=>a[0]))
  assert.equal(r.total_return_pct,Number(((prices.at(-1)[2]/prices[0][2]-1)*100).toFixed(4)))
 }
 assert.equal(report.as_of.daily_start,'2018-06-19')
 assert.equal(report.annual[0].year,2019)
 assert.equal(report.annual.at(-1).period,'YTD')
 assert.equal(report.as_of.daily_end,'2026-12-29')
 assert.equal(report.as_of.real_returns,'2026-11-30')
 assert.equal(report.recovery.calendar_days_saved,23)
 assert.equal(report.recovery.drawdown_pct,-46.6536)
 const product=report.annual.reduce((x,r)=>x*(1+r.total_return_pct/100),1)
 const base=data.XLC.findLast(r=>r[0].startsWith('2018-'))
 assert.ok(Math.abs(product-data.XLC.at(-1)[2]/base[2])<0.00001)
})

test('All seven XLC examples agree with unrounded prices, fund weights and strategy inputs',()=>{
 const charts=read('pages/sectors/entries/xlc').charts
 const files=xlcExamples(data,pairedYears(data,read('data/market/stock-cpi')),charts)
 assert.deepEqual(files.map(f=>f.as_of),['2026-12-28','2026-12-29','2026-11-30'])
 const cases=Object.assign({},...files.map(f=>f.examples))
 assert.equal(Object.keys(cases).length,7)
 const usd=value=>'$'+Math.round(value).toLocaleString('en-US')
 const weight=data.stocks.filter(r=>['META','GOOG','GOOGL'].includes(r.ticker)).reduce((s,r)=>s+r.weight,0)
 assert.equal(cases.exposure.result,usd(25000*weight/100))
 assert.equal(cases.fees.result,'$20.00')
 const factor=t=>data[t].find(r=>r[0]==='2025-12-31')[2]/data[t].find(r=>r[0]==='2019-12-31')[2]
 assert.equal(cases.investment.result,usd(25000*factor('XLC')))
 assert.equal(cases.backtest.result,usd(5000*(factor('XLC')+factor('SPY'))))
 const peak=data.XLC.findIndex(r=>r[0]===cases.recovery.inputs.purchase)
 assert.ok(peak>=0&&data.XLC[peak+1][2]<data.XLC[peak][2])
 assert.equal(cases.recovery.result,data.XLC.slice(peak+1).find(row=>row[2]>=data.XLC[peak][2])[0])
 const {shared,keys,labels}=sectorHistory(data)
 const days=portfolioDays(shared,keys,data.rates,data.profile.nextSession)
 const {fitThrough,maxDrop}=cases.optimizer.inputs
 const fit=optimize(days,fitThrough+'-12-31',Number(maxDrop))
 assert.equal(fit.count,286)
 assert.ok(-100*fit.winner.worst<=Number(maxDrop))
 assert.equal(cases.optimizer.result,fit.winner.mix.map((w,i)=>w?w+'% '+labels[i]:'').filter(Boolean).join(' · '))
 // Recreate the all-XLC paths from adjusted month-end prices without the portfolio engine.
 const ends=[...new Map(data.XLC.filter(r=>r[0]<=files[2].as_of).map(r=>[r[0].slice(0,7),r[2]])).values()]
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

test('Incomplete annual results cannot silently compound as flat returns',()=>{
 const history=pairedYears(data,read('data/market/stock-cpi'))
 const charts=read('pages/sectors/entries/xlc').charts
 for(const value of [null,undefined,NaN,Infinity,'',false,'0']){
  for(const index of [0,1,2]){
   const rows=structuredClone(history)
   rows.find(r=>r.year===2022).rates[index]=value
   assert.equal(investmentOutcome(rows,10000,2020,2025),null)
   assert.throws(()=>reportFor(data,rows),/XLC.*2022/)
   assert.throws(()=>xlcExamples(data,rows,charts),/XLC.*2022/)
   assert.ok(investmentOutcome(rows,10000,2023,2025))
  }
 }
 const flat=[{...history[0],rates:[0,0,0]}]
 assert.deepEqual(investmentOutcome(flat,10000,2019,2019).map(r=>r.balance),[10000,10000,10000])
 const broken=structuredClone(history)
 broken[0].spyRates[1]=null
 assert.throws(()=>reportFor(data,broken),/SPY.*2019/)
 const duplicate=structuredClone(history)
 duplicate[2]=duplicate[1]
 assert.equal(investmentOutcome(duplicate,10000,2019,2023),null)
})

test('An absent starting or ending close cannot create a negative 100% annual return',()=>{
 const end=['2025-12-31',100,102],base=['2024-12-31',90,95]
 for(const bad of [null,0,-1,'',NaN,Infinity]){
  const badRow=['2025-12-31',bad,bad]
  const {price_return,total_return}=annualReturns([base,badRow])[0]
  assert.equal(price_return,null)
  assert.equal(total_return,null)
  const rows=[base,badRow]
  const adjusted=inflationAdjusted(annualReturns(rows),rows,{'2024-12':110,'2025-12':120})[0]
  assert.equal(adjusted.real,null)
  assert.equal(adjusted.realPrice,null)
  assert.equal(annualReturns([['2024-12-31',bad,bad],end])[0].total_return,null)
 }
})

test('XLC publication stops on absent, invalid or misaligned peer quotes',()=>{
 for(const symbol of ['XLC','VOX','FCOM','SPY']){
  for(const ix of [0,501,data[symbol].length-1]){
   for(const value of [null,0,undefined,-1,NaN,Infinity,'100']){
    const series=data[symbol].slice()
    const [date,price]=series[ix]
    series[ix]=[date,price,value]
    assert.throws(()=>fundCosts({...data,[symbol]:series}),new RegExp(symbol+'.*'+date))
   }
  }
 }
 const missing={...data,VOX:data.VOX.slice(0,-1)}
 assert.throws(()=>fundCosts(missing),/VOX.*2026-12-29/)
 assert.throws(()=>reportFor(missing,pairedYears(data,read('data/market/stock-cpi'))),/VOX.*2026-12-29/)
 const shifted=data.FCOM.slice()
 shifted.splice(500,1)
 assert.throws(()=>fundCosts({...data,FCOM:shifted}),/FCOM/)
 assert.throws(()=>fundCosts({...data,SPY:[]}),/SPY/)
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pairedYears} from '../../src/pages/sectors/pairedYears.mjs'
import {initialInvestment,investmentOutcome} from '../../src/pages/sectors/investment.mjs'
import {chartSections,recoveryValues} from '../../src/pages/sectors/study/chartFacts.mjs'
import {overview} from '../../src/pages/sectors/study/overview.mjs'

const read=p=>JSON.parse(readFileSync(new URL('../../src/'+p,import.meta.url),'utf8'))
const data=read('pages/sectors/xlv.json')
const entry=read('pages/sectors/entries/xlv.json')
const cpi=read('data/market/stock-cpi.json')
const history=pairedYears(data,cpi)

test('XLV uses the full requested headline in the article and search title',()=>{
 const headline='XLV Returns by Year Since 1999, Holdings, Risk & Recovery'
 assert.equal(entry.publication.title,headline)
 assert.equal(entry.publication.seoTitle,headline+' | TNI')
})

test('SPY-style sector articles use the registered fund for the calculator and both recoveries',()=>{
 const studies=read('pages/sectors/study/funds.json')
 for(const [key,settings] of Object.entries(studies)){
  const fund=read('pages/sectors/'+key+'.json')
  const {symbol,sector}=fund.profile
  assert.equal(symbol.toLowerCase(),key)
  assert.equal(settings.sector,sector)
  const years=pairedYears(fund,cpi)
  const result=overview(fund,years,settings.peaks)
  assert.equal(result.end,years.findLast(r=>!r.partial).year)
  assert.equal(result.total.begin,result.spy.begin)
  assert.equal(result.total.through,result.spy.through)
  const daily=fund[symbol]
  for(const event of result.episodes){
   const high=daily.find(r=>r[0]===event.start)[2]
   assert.equal(high,Math.max(...daily.filter(r=>r[0]<=event.start).map(r=>r[2])))
   assert.equal(event.end,daily.find(r=>r[0]>event.start&&r[2]>=high)[0])
  }
  const volume=read('pages/sectors/study/'+key+'-volume.json')
  assert.equal(volume.values.length,daily.length)
  assert.equal(volume.through,daily.at(-1)[0])
 }
})

test('XLV and SPY use the same dates for all three investment bases',()=>{
 const start=initialInvestment(history)
 assert.deepEqual(start,{raw:'10000',start:2016,end:2025,basis:1})
 for(const [ticker,column] of [['XLV','rates'],['SPY','spyRates']]){
  const result=investmentOutcome(history.map(r=>({...r,rates:r[column]})),10000,start.start,start.end)
  const begin=data[ticker].findLast(r=>r[0].startsWith('2015-'))
  const end=data[ticker].findLast(r=>r[0].startsWith('2025-'))
  const nominal=10000*end[2]/begin[2]
  const real=nominal*cpi['2015-12']/cpi['2025-12']
  assert(entry.publication.description.includes('$'+Math.round(nominal).toLocaleString('en-US')))
  for(const [i,expected] of [10000*end[1]/begin[1],nominal,real].entries()){
   assert.equal(result[i].begin,begin[0])
   assert.equal(result[i].through,end[0])
   assert(Math.abs(result[i].balance-expected)<0.0001)
  }
 }
 assert.equal(history[0].year,1999)
 assert.deepEqual(history.at(-1).through,['2026-12-22','2026-12-22','2026-11-30'])
})
test('XLV recovery panel uses the actual first total-return recovery for each peak',()=>{
 for(const [start,end,days] of [['2020-01-22','2020-07-15',175],['2022-04-08','2024-01-02',634]]){
  const peak=data.XLV.find(r=>r[0]===start)
  assert.equal(peak[2],Math.max(...data.XLV.filter(r=>r[0]<=start).map(r=>r[2])))
  assert.equal(data.XLV.find(([d,,v])=>d>start&&v>=peak[2])[0],end)
  assert.equal((Date.parse(end)-Date.parse(start))/86400000,days)
 }
})
test('Trading Lab volume and comparison prices align with every XLV close',()=>{
 const {start,through,values}=read('pages/sectors/study/xlv-volume.json')
 assert.equal(start,data.XLV[0][0])
 assert.equal(through,data.XLV.at(-1)[0])
 assert.equal(values.length,data.ohlc.length)
 assert.equal(values.at(-1),data.profile.volume)
 assert(values.every(v=>Number.isSafeInteger(v)&&v>0))
 const spy=new Set(data.SPY.map(r=>r[0]))
 assert(data.XLV.every(r=>spy.has(r[0])))
})


test('The chart guide shows both actual recovery dates and the intervening shortfall',()=>{
 const {study}=data.profile
 const points=recoveryValues(data.XLV,study)
 assert.deepEqual(points.map(r=>[r.day,Math.round(r.price),Math.round(r.total)]),[
  ['2007-12-10',10000,10000],['2009-03-09',5942,6083],
  ['2011-04-26',9422,10082],['2012-03-13',10046,10922]
 ])
 const after=data.XLV.filter(r=>r[0]>study.low)
 const peak=data.XLV.find(r=>r[0]===study.peak)
 assert.equal(after.find(r=>r[1]>=peak[1])[0],study.price)
 assert.equal(after.find(r=>r[2]>=peak[2])[0],study.total)
 assert.equal((Date.parse(study.price)-Date.parse(study.total))/86400000,study.lag)
 assert.throws(()=>recoveryValues(data.XLV.filter(r=>r[0]!==study.low),study),/Missing recovery close/)
})
test('Chart guide uses the same dates and units as all three calculator views',()=>{
 const {xlv}=read('pages/sectors/study/funds.json')
 const {results,benchmark}=overview(data,history,xlv.peaks)
 assert.deepEqual(results.map(r=>Math.round(r.balance)),[21491,25384,18528])
 assert.deepEqual(benchmark.map(r=>Math.round(r.balance)),[33449,39466,28806])
 for(const r of [...results,...benchmark]){
  assert.equal(r.begin,'2015-12-31')
  assert.equal(r.through,'2025-12-31')
  assert(Math.abs(10000*(1+r.annual/100)**10-r.balance)<1e-6)
 }
 const sections=chartSections('XLV')
 assert.equal(new Set(sections.map(s=>s.id)).size,5)
 assert(sections.every(s=>s.id.startsWith('xlv-')&&s.title&&s.description.includes('XLV')))
})

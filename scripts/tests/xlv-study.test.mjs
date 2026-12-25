import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pairedYears} from '../../src/pages/sectors/pairedYears.mjs'
import {initialInvestment,investmentOutcome} from '../../src/pages/sectors/investment.mjs'

const read=p=>JSON.parse(readFileSync(new URL('../../src/'+p,import.meta.url),'utf8'))
const data=read('pages/sectors/xlv.json')
const entry=read('pages/sectors/entries/xlv.json')
const cpi=read('data/market/stock-cpi.json')
const history=pairedYears(data,cpi)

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


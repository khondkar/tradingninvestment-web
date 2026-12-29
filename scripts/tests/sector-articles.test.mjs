import {sectorEntries} from '../sector-catalog.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sectorHistory} from '../../src/pages/sectors/series.mjs'
import {monthFactors,portfolioDays,simulate} from '../../src/research/leveraged-etf/tqqqStrategies.ts'
import {altText,drawFan} from '../../src/pages/xlf/fan.mjs'

const read=path=>JSON.parse(readFileSync(new URL('../../src/'+path,import.meta.url),'utf8'))
const tickers=sectorEntries.map(e=>e.publication.symbol)
test('Published sectors are distinct and exclude XLF',()=>{
 assert(tickers.length>0)
 assert.equal(new Set(tickers).size,tickers.length)
 assert(!tickers.includes('XLF'))
})
for(const {publication:{symbol,slug,image},charts:chart} of sectorEntries){
 test(symbol+' recovery, holdings, simulation and embeds',()=>{
  const key=symbol.toLowerCase()
  const data=read('pages/sectors/'+key+'.json')
  const {sector,study,industries}=data.profile
  const history=data[symbol]
  assert.equal(history.at(-1)[0],data.profile.through??'2026-12-22')
  assert.equal(history.length,data.ohlc.length)
  assert(history.every(([d,c,a],i)=>c>0&&a>0&&(!i||d>history[i-1][0])))
  assert(Math.abs(industries.reduce((x,[,w])=>x+w,0)-100)<0.1)
  assert(Math.abs(data.stocks.reduce((x,r)=>x+r.weight,0)-100)<1)
  assert.equal(new Set(data.stocks.map(s=>s.ticker)).size,data.stocks.length)
  assert(data.stocks.slice(0,10).every(s=>s.quotes.length===21&&s.quotes.every(q=>q>0)))
  const sample=history.filter(([d])=>d>=study.peak)
  for(const [column,label] of [[1,'price'],[2,'total']]){
   assert.equal(sample.find((r,i)=>i>0&&r[column]>=sample[0][column])[0],study[label])
  }
  assert.equal((Date.parse(study.price)-Date.parse(study.total))/86400000,study.lag)
  const trough=sample.filter(r=>r[0]<study.total).reduce((a,b)=>a[2]<b[2]?a:b)
  assert.equal(trough[0],study.low)
  assert(Math.abs(study.balance-10000*trough[2]/sample[0][2])<1e-6)
  const {shared,labels,keys}=sectorHistory(data)
  const months=monthFactors(portfolioDays(shared,keys,data.rates,data.profile.nextSession??'2026-12-23'))
  const plan={mix:[100,0,0,0],start:10000,deposit:0,every:1}
  const result=simulate(months,plan,10,6,43210)
  const opts={plan,labels,years:10,seed:43210,block:6,sector,result,sample:chart.sample}
  assert.equal(chart.mc.alt,altText(opts))
  assert.equal(chart.checkpoints.count,2000)
  assert.equal(result.below,chart.checkpoints.below)
  for(const [year,...values] of chart.checkpoints.steps){
   const v=result.points[12*year].values
   assert.deepEqual(values,[v[1],v[0],v[2]])
  }
  const svg=drawFan(opts,'')
  assert(svg.includes(sector.toUpperCase()+' SELECT SECTOR SPDR ETF'))
  assert(!svg.includes('XLF'))
  assert.equal(slug,key+'-stock-price-return-holdings-and-backtests')
  assert.equal(image,'/images/social/'+key+'-'+study.lag+'-days.png')
  assert.equal(chart.mc.src,'/images/research/'+key+'-monte-carlo-simulation-10-year.png')
 })
}

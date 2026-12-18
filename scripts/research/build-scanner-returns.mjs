// Supplement the research articles with verified period endpoints. Yahoo Close
// is split-adjusted, excluding dividends. Never substitute the adjusted close.
import fs from 'node:fs'
import { archive,finalizeCharts,saveCharts } from './scanner-charts.mjs'
import {setTimeout as pause} from 'node:timers/promises'
const root = new URL('../../src/pages/',import.meta.url)
const read = path => JSON.parse(fs.readFileSync(new URL(path,root),'utf8'))
const file = new URL('leveraged-etf-performance.json',root)
const tickers = read('leveraged-etf-candidates.json').map(f=>f.ticker)
const asOf=Object.values(read('leveraged-etf-daily-metrics.json').funds).map(v=>v.sessionDate).filter(Boolean).sort().at(-1)
const year=Number(asOf.slice(0,4))
const start=Date.UTC(year-12,11,1)/1000
const end=Date.parse(asOf)/1000+86400
const ymd=t=>new Date(t*1000).toISOString().slice(0,10)
async function prices(symbol){
  if(!/^[A-Z]{1,6}$/.test(symbol))throw Error('invalid symbol')
  const uri='https://query1.finance.yahoo.com/v8/finance/chart/'+symbol+'?period1='+start+'&period2='+end+'&interval=1d'
  const res=await fetch(uri,{headers:{'User-Agent':'TNI-ETF-Research/1.0'},signal:AbortSignal.timeout(16000)})
  if(!res.ok) throw Error('HTTP '+res.status)
  const d=(await res.json()).chart.result[0]
  if(d.meta.symbol!==symbol||d.meta.currency!=='USD'||d.meta.exchangeTimezoneName!=='America/New_York'||d.meta.instrumentType!=='ETF')throw Error('not a US-listed USD ETF')
  const closes=d.indicators.quote[0].close
  if(!d.timestamp?.length||d.timestamp.length!==closes?.length)throw Error('invalid series')
  const rows=d.timestamp.map((t,i)=>[ymd(t),closes[i]]).filter(([date,c])=>date<=asOf&&Number.isFinite(c)&&c>0)
  return new Map(rows)
}
const reference=await prices('TQQQ')
const dates=[...reference.keys()].sort()
const latest=dates.at(-1)
if(!latest||latest<year+'-01-01')throw Error('Missing reference year')
const endDates=Array.from({length:12},(_,i)=>dates.findLast(d=>d.startsWith(String(year-12+i))))
if(endDates.some(d=>!d||d.slice(5,10)<'12-28'))throw Error('Missing year-end dates')
function monthsAgo(n){
  const d=new Date(latest+'T12:00:00Z')
  const lastDay=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-n+1,0)).getUTCDate()
  d.setUTCMonth(d.getUTCMonth()-n,Math.min(lastDay,d.getUTCDate()))
  return dates.findLast(date=>date<=d.toISOString().slice(0,10))
}
const periods={'1M':monthsAgo(1),'3M':monthsAgo(3),'6M':monthsAgo(6),'YTD':endDates.at(-1),'1Y':monthsAgo(12)}
const required=[...new Set([...endDates,...Object.values(periods),latest])].sort()
const result={latest,periods,endDates,funds:{}}
const traces={dates,funds:{}}
const invalid=[]
function collect(t,series){
  if(!series.has(latest))throw Error('no close for '+latest)
  const last=[...series.keys()].sort()
  // Do not join separate listings that reused a ticker after an extended gap.
  let cutoff=last[0]
  for(let i=1;i<last.length;i++)if(Date.parse(last[i])-Date.parse(last[i-1])>14*86400000)cutoff=last[i]
  result.funds[t]=Object.fromEntries(required.filter(d=>d>=cutoff && series.has(d)).map(d=>[d,series.get(d)]))
  const offset=dates.findIndex(d=>d>=cutoff && series.has(d))
  if(offset<0)throw Error('No matching trading dates')
  // One shared session calendar, with explicit gaps for unavailable sessions.
  traces.funds[t]={offset,closes:dates.slice(offset).map(d=>{
    const value=series.get(d)
    return value==null?null:Number(value.toPrecision(8))
  })}
}
collect('TQQQ',reference)
console.log('Dates',latest,periods,endDates)
let halted=false
for(const [index,t] of tickers.entries()){
  if(t==='TQQQ'||Object.hasOwn(archive,t)) continue
  await pause(260)
  try{collect(t,await prices(t))}
  catch(err){
    invalid.push([t,err.message])
    if(['HTTP 429','HTTP 403'].includes(err.message)){halted=true;break}
  }
  if(index%30===0)console.log(index+1,t,Object.keys(result.funds).length)
}
console.log('excluded',invalid)
if(halted||Object.keys(result.funds).length<tickers.length*.55)throw Error('Insufficient coverage. Preserving prior data.')
const outputs=finalizeCharts(traces,result)
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null
if(previous && (previous.latest>latest || Object.keys(previous.funds).length>Object.keys(result.funds).length+5))throw Error('Regressing coverage. Preserving prior data.')
if(previous && previous.latest===latest){
  for(const t of Object.keys(previous.funds)){
    if(!result.funds[t])throw Error('Lost '+t+'. Preserving prior data.')
  }
}
saveCharts(outputs)
console.log('Saved',Object.keys(result.funds).length,'listings')

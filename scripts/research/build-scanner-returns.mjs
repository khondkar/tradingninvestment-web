// Supplement the research articles with verified period endpoints. Yahoo Close
// is split-adjusted, excluding dividends. Never substitute the adjusted close.
import fs from 'node:fs'
import { archive,finalizeCharts,saveCharts } from './scanner-charts.mjs'
import { agrees,appendCloses,savedCloses } from './scanner-history.mjs'
import {setTimeout as pause} from 'node:timers/promises'
const root = new URL('../../src/pages/',import.meta.url)
const read = path => JSON.parse(fs.readFileSync(new URL(path,root),'utf8'))
const file = new URL('leveraged-etf-performance.json',root)
const tickers = read('leveraged-etf-candidates.json').map(f=>f.ticker)
const quotes=read('leveraged-etf-daily-metrics.json').funds
const asOf=tickers.filter(t=>!Object.hasOwn(archive,t)).map(t=>quotes[t]?.sessionDate).filter(Boolean).sort().at(-1)
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null
const recent=process.argv[2]==='--recent'?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):null
const prior=recent?read('leveraged-etf-traces.json'):null
const year=Number(asOf.slice(0,4))
const start=prior?Date.parse(prior.dates[0])/1000:Date.UTC(year-12,11,1)/1000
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
async function history(t){
  if(!recent) return prices(t)
  if(!recent[t]) throw Error('no new daily data')
  const saved=savedCloses(prior,previous,t)
  const merged=appendCloses(saved,recent[t],quotes[t])
  if(merged) return merged
  console.log('Rechecking full history after a gap or adjustment:',t)
  await pause(260)
  const full=await prices(t)
  if(!agrees(full.get(quotes[t].sessionDate),quotes[t].price)) throw Error('full history disagrees with quote')
  return full
}
// A single missing download should not block every other US chart.
let calendar='TQQQ',reference
if(recent){
  for(const t of ['TQQQ','SOXL','SQQQ']){
    if(quotes[t]?.sessionDate!==asOf || !recent[t])continue
    try{
      const series=await history(t)
      if(series.has(asOf)){calendar=t;reference=series;break}
    }catch(err){console.warn('Calendar unavailable:',t,err.message)}
  }
  if(!reference)throw Error('Missing current US calendar. Preserving prior data.')
}else reference=await prices(calendar)
const dates=prior?[...prior.dates,...[...reference.keys()].filter(d=>d>prior.dates.at(-1)).sort()]:[...reference.keys()].sort()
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
function collect(t,series,retained=false){
  if(!retained && !series.has(latest))throw Error('no close for '+latest)
  const last=[...series.keys()].sort()
  // Do not join separate listings that reused a ticker after an extended gap.
  let cutoff=last[0]
  for(let i=1;i<last.length;i++)if(Date.parse(last[i])-Date.parse(last[i-1])>14*86400000)cutoff=last[i]
  result.funds[t]=Object.fromEntries(required.filter(d=>d>=cutoff && series.has(d)).map(d=>[d,series.get(d)]))
  const offset=dates.findIndex(d=>d>=cutoff && series.has(d))
  if(offset<0)throw Error('No matching trading dates')
  // One shared session calendar, with explicit gaps for unavailable sessions.
  const end=retained?dates.indexOf(last.at(-1)):dates.length-1
  if(end<=offset)throw Error('No usable price range for '+t)
  traces.funds[t]={offset,closes:dates.slice(offset,end+1).map(d=>{
    const value=series.get(d)
    return value==null?null:Number(value.toPrecision(8))
  })}
}
collect(calendar,reference)
console.log('Dates',latest,periods,endDates)
let halted=false
for(const [index,t] of tickers.entries()){
  if(t===calendar||Object.hasOwn(archive,t)) continue
  if(!recent)await pause(260)
  try{collect(t,await history(t))}
  catch(err){
    invalid.push([t,err.message])
    if(recent && prior.funds[t]){
      // Keep its actual end date and omit rolling returns for missing dates.
      collect(t,savedCloses(prior,previous,t),true)
      console.warn('::warning::Retained prior chart for '+t+' — '+err.message)
      continue
    }
    if(['HTTP 429','HTTP 403'].includes(err.message)){halted=true;break}
  }
  if(index%30===0)console.log(index+1,t,Object.keys(result.funds).length)
}
console.log('excluded',invalid)
if(halted||Object.keys(result.funds).length<tickers.length*.55)throw Error('Insufficient coverage. Preserving prior data.')
const outputs=finalizeCharts(traces,result)
if(previous && (previous.latest>latest || Object.keys(previous.funds).length>Object.keys(result.funds).length+5))throw Error('Regressing coverage. Preserving prior data.')
if(previous && previous.latest===latest){
  for(const t of Object.keys(previous.funds)){
    if(!result.funds[t])throw Error('Lost '+t+'. Preserving prior data.')
  }
}
saveCharts(outputs)
console.log('Saved',Object.keys(result.funds).length,'listings')

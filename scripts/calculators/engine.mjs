import fs from 'node:fs'
import path from 'node:path'
import {base,origin,read} from './data.mjs'
import {purchasePath} from '../../src/pages/sectors/spy/episodes.mjs'
import {verifySeries,runCustom,matchCloses,inputIssue} from '../../src/research/customPortfolio.ts'
import {onlySpy,spyFactors,observedWindows} from '../../src/pages/sectors/spy/simulation.ts'
import {simulate} from '../../src/research/leveraged-etf/tqqqStrategies.ts'

const round=(n,digits=2)=>Number(n.toFixed(digits))
export class InputError extends Error {}
const requireInput=(ok,hint)=>{if(!ok)throw new InputError(hint)}
function number(s,min=0,max=1000000,integer=false){
 const value=Number(s)
 requireInput(/^\d+(\.\d{1,2})?$/.test(s)&&value>=min&&value<=max&&(!integer||Number.isInteger(value)),
  'Expected '+(integer?'an integer':'a decimal with up to two places')+' from '+min+' to '+max)
 return value
}
function day(s){
 requireInput(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'Use a valid YYYY-MM-DD date')
 return s
}
function choice(value,allowed){
 requireInput(allowed.includes(value),'Choose one of '+allowed.join(', '))
 return value
}

export const tools={
 growth:{
  description:'Compound complete calendar years. Optionally compare one other series with the same dates, amount and measure.',
  required:['id','start','end','amount','measure'],optional:['compare'],
  example:'id=spy&compare=qqq&start=2016&end=2025&amount=10000&measure=total'
 },
 purchase:{
  description:'Measure the lowest SPY balance and subsequent break-even after a purchase. Use the next session for a non-trading date.',
  required:['buy','amount'],optional:[],example:'buy=2008-09-15&amount=10000'
 },
 portfolio:{
  description:'Replay up to ten positions. Weights are percentages summing to 100. Deposits are made at month end. Rebalance every 0 (never), 1, 3 or 12 months. The optional benchmark uses the same cash flows.',
  required:['tickers','weights','from','to','amount'],optional:['deposit','every','benchmark'],
  example:'tickers=SPY,QQQ&weights=60,40&from=2016-01-04&to=2025-12-31&amount=10000&deposit=250&every=3&benchmark=SPY'
 },
 simulation:{
  description:'SPY defaults to the full history. Choose sample=shared for the shorter period. Mixed portfolios always use shared history. Mix is SPY,IWM,QQQ percentages with residual cash. Month-end deposits. Years 1,3,5,10,20. Block length in months 1,3,6,12. Rebalance every 0,1,3,12 months.',
  required:['amount'],optional:['deposit','mix','years','block','every','seed','sample'],
  example:'amount=10000&years=10&block=6&seed=43210&deposit=0&mix=100,0,0&every=1&sample=full'
 }
}

export function calculator(dist){
 const file=name=>path.join(dist,'data',name)
 const catalog=read(file('calculators/index.json')).series
 const assets=read(file('portfolio-lab/index.json'))
 const publicSeries=Object.keys(assets.library)
 const lookup=new Map(catalog.map(c=>[c.id,c]))
 const series=ticker=>{
  requireInput(publicSeries.includes(ticker)&&/^[A-Z0-9][A-Z0-9.-]*$/.test(ticker),'Unknown portfolio ticker')
  const data=verifySeries(read(file('portfolio-lab/'+ticker+'.json')))
  const d=assets.library[ticker]
  if(data.symbol!==ticker||d.count!==data.levels.length||d.from!==data.levels[0][0]||d.to!==data.levels.at(-1)[0])throw Error('Archive mismatch')
  return data
 }
 function run(name,q){
  requireInput(Object.hasOwn(tools,name),'Unknown calculator')
  const spec=tools[name]
  for(const k of q.keys())requireInput([...spec.required,...spec.optional].includes(k)&&q.getAll(k).length===1&&q.get(k)!=='','Unknown, blank or repeated input')
  for(const k of spec.required)requireInput(q.has(k),'Required input is '+k)
  const amount=number(q.get('amount'),1,1e8)
  const deposit=number(q.get('deposit')??'0')
  const every=choice(number(q.get('every')??'1'),[0,1,3,12])
  if(name==='growth'){
   const start=number(q.get('start'),1,9999,true),end=number(q.get('end'),start,9999,true)
   const measure=choice(q.get('measure'),['price','total','real'])
   const ids=[q.get('id'),q.get('compare')].filter(Boolean).map(x=>x.toLowerCase())
   const results=ids.map(id=>{
    const c=lookup.get(id)
    requireInput(c,'Unknown series. See /v1 for supported ids.')
    requireInput(c.measures.includes(measure),id+' supports '+c.measures.join(', '))
    requireInput(start>=c.first_year&&end<=c.last_year,id+' covers '+c.first_year+'–'+c.last_year+' complete years')
    const rows=read(file('calculators/'+id+'/annual.json')).rows.filter(r=>r.year>=start&&r.year<=end)
    if(rows.length!==end-start+1)throw Error('Missing annual observations')
    const factor=rows.reduce((v,r)=>v*(1+r[measure]/100),1)
    return {id,ending_usd:round(amount*factor),gain_usd:round(amount*(factor-1)),factor,
     cagr_pct:round(100*(factor**(1/rows.length)-1),6),source:c.article,data:c.observations,method:c.source}
   })
   return {amount_usd:amount,start_year:start,end_year:end,measure,results,assumptions:'Full calendar years. Price excludes dividends, total reinvests dividends, real adjusts total for inflation. No added cash.'}
  }
  if(name==='purchase'){
   const buy=day(q.get('buy'))
   const rows=fs.readFileSync(file('spy-daily.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>{
    const [date,p,v]=s.split(',')
    return [date,Number(p),Number(v)]
   })
   const result=purchasePath(rows,buy,amount)
   requireInput(result,'Choose a buy date from '+rows[0][0]+' through '+rows.at(-2)[0])
   return {requested:buy,entry:result.path[0].date,through:rows.at(-1)[0],amount_usd:amount,source:lookup.get('spy').article,data:origin+'/data/spy-daily.csv',
    results:result.results.map((r,i)=>({measure:i?'price':'total',low_date:r.low.date,low_usd:round(r.balance),change_pct:round(100*r.rate,4),
     status:r.rate>=0?'never below initial':r.back?'recovered':'below initial at last observation',recovered_after_low:r.back?.date??null,days_from_entry:r.days}))}
  }
  if(name==='portfolio'){
   const tickers=q.get('tickers').toUpperCase().split(','), weights=q.get('weights').split(',')
   const benchmark=q.get('benchmark')?.toUpperCase()??''
   requireInput(tickers.length===weights.length&&tickers.length<=10,'Use up to 10 matching tickers and weights')
   const positions=tickers.map((ticker,i)=>({ticker,weight:String(number(weights[i],.01,100))}))
   const plan={positions,benchmark,start:String(amount),deposit:String(deposit),every}
   const error=inputIssue(plan)
   requireInput(!error,error)
   const list=[...new Set([...tickers,...(benchmark?[benchmark]:[])])]
   const range={from:day(q.get('from')),to:day(q.get('to'))}
   const history=list.map(series)
   const start=history.map(d=>d.levels[0][0]).sort().at(-1),end=history.map(d=>d.levels.at(-1)[0]).sort()[0]
   requireInput(range.from>=start&&range.to<=end&&range.from<range.to,'Choose dates inside the common history '+start+' to '+end)
   let replay
   try{replay=runCustom(matchCloses(history,assets),plan,range)}catch(e){throw new InputError(e.message)}
   return {positions,benchmark:benchmark||null,amount_usd:amount,monthly_usd:deposit,rebalance_months:every,requested:range,
    first_close:replay.first,last_close:replay.last,source:origin+'/data/portfolio-lab/index.json',
    inputs:list.map(t=>origin+'/data/portfolio-lab/'+t+'.json'),
    results:replay.results.map((r,i)=>({series:i?benchmark:'portfolio',ending_usd:round(r.balance),contributions_usd:round(r.paid),
     time_weighted_cagr_pct:r.cagr==null?null:round(100*r.cagr,6),max_drawdown_pct:round(100*r.worst,4),low_date:r.low}))}
  }
  const mix=(q.get('mix')??'100,0,0').split(',').map(x=>number(x,0,100))
  const remainder=round(100-mix.reduce((a,b)=>a+b,0))
  requireInput(mix.length===3&&remainder>=0,'Use three weights totaling at most 100')
  mix.push(remainder)
  const years=choice(number(q.get('years')??'10'),[1,3,5,10,20])
  const block=choice(number(q.get('block')??'6'),[1,3,6,12])
  const seed=number(q.get('seed')??'43210',1,4294967295,true)
  const sample=read(file('spy-simulation.json'))
  const full=choice(q.get('sample')??'full',['full','shared'])==='full'&&onlySpy(mix)
  const months=full?spyFactors(sample.full_spy,mix):sample.monthly_growth_factors.map(r=>r.factors)
  const {count,paid,below,final}=simulate(months,{start:amount,deposit,mix,every},years,block,seed,sample.paths)
  return {hypothetical:true,source:lookup.get('spy').article,data:origin+'/data/spy-simulation.json',sample:full?sample.sample:sample.shared_sample,limitation:full?sample.limitation:sample.shared_limitation,
   sample_key:full?'full':'shared',complete_months:months.length,
   ...(full?{observed_spy_windows:observedWindows(sample.full_spy,amount,deposit,years)}:{}),
   assets:sample.asset_order,weights_pct:mix,years,block_months:block,seed,paths:count,rebalance_months:every,
   amount_usd:amount,monthly_usd:deposit,paid_usd:paid,paths_below_contributions:below,p10_usd:round(final[1]),median_usd:round(final[0]),p90_usd:round(final[2])}
 }
 return {run,discovery:{version:1,methods:tools,series:catalog,portfolio_universe:assets.library,annual_data:origin+base,
  limits:'Historical or simulated calculations in USD. No investor taxes, transaction charges or live quotes.'}}
}

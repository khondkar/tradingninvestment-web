import { riskMetrics, rollingVolatility, type RiskPoint } from './fundRisk.ts'

export const tickers = ['qqq','qld','tqqq'] as const
export type SymbolKey = typeof tickers[number]
export type HoldingsHistory = Record<SymbolKey,RiskPoint[]>
type WindowReturn = {end:number, change:number}
const days = (from:string,to:string) => (Date.parse(to)-Date.parse(from))/86_400_000

// Changes are decimal returns. Weight the boundary observation so the empirical
// tail always covers exactly the requested fraction of the sample.
export function lowerTail(sorted:WindowReturn[], percent:number) {
  if (!(percent>0 && percent<=100)) throw Error('Invalid tail percentage')
  const mass=sorted.length*percent/100
  if (mass<1) return null
  const count=Math.ceil(mass)
  let total=0
  for(let i=0;i<count;i++) total+=sorted[i].change*Math.min(1,mass-i)
  return {cutoff:sorted[count-1].change, mean:total/mass}
}

function windowReturns(rows:RiskPoint[], horizon:number) {
  return rows.slice(horizon).map(({close},i)=>({end:i+horizon, change:close/rows[i].close-1}))
    .sort((a,b)=>a.change-b.change || a.end-b.end)
}

function sameWindow(rows:RiskPoint[], start:number,end:number) {
  const entry=rows[start].close
  const finish=rows[end]
  const change=finish.close/entry-1
  const regained=change>=0?finish:rows.find((p,i)=>i>end && p.close>=entry)
  return {
    change, rebound:change<0?entry/finish.close-1:0,
    recovered:regained?.date??null, wait:regained?days(finish.date,regained.date):null,
  }
}

// Select the worst interval using the subject, then replay those dates for all peers.
export function createRiskComparison<T extends string>(tickers:readonly T[],primary:T){
  if (!tickers.includes(primary)) throw Error('Missing primary risk series')
  function tailComparison(history:Record<T,RiskPoint[]>,horizon:number,percent:number) {
    if(!Number.isInteger(horizon)||horizon<1) throw Error('Expected a positive number of sessions')
    const anchor=history[primary]
    for (const key of tickers) {
      if (history[key].length!==anchor.length||history[key].some((p,i)=>p.date!==anchor[i].date))
        throw Error('Expected matching trading dates')
    }
    if(anchor.length<=horizon) return null
    const sorted=tickers.map(key=>windowReturns(history[key],horizon))
    const {end}=sorted[tickers.indexOf(primary)][0]
    const start=end-horizon
    const funds=tickers.map((key,i)=>({
      key,tail:lowerTail(sorted[i],percent),
      worst:sorted[i][0].change, worstDate:history[key][sorted[i][0].end].date,
      matched:sameWindow(history[key],start,end),
    }))
    return {n:sorted[0].length, funds, from:anchor[start].date, to:anchor[end].date}
  }


  function recoveryTrail(history:Record<T,RiskPoint[]>, event:NonNullable<ReturnType<typeof tailComparison>>) {
    const start=history[primary].findIndex(p=>p.date===event.from)
    const through=event.funds.reduce((latest,f)=>{
      const recovered=f.matched.recovered??history[primary].at(-1)!.date
      return recovered>latest?recovered:latest
    },event.to)
    const last=history[primary].findIndex(p=>p.date===through)
    const rows=history[primary].slice(start,last+1)
    const lines=tickers.map(key=>{
      const base=history[key][start].close
      return {key,values:history[key].slice(start,last+1).map(p=>(p.close/base-1)*100)}
    })
    return {rows,lines,through}
  }
  return {tailComparison,recoveryTrail}
}
export const {tailComparison,recoveryTrail}=createRiskComparison(tickers,'tqqq')

// Index and fund figures use the same adjusted closes and the same cash series.
// All percent fields here use percentage points, matching riskMetrics.
export function riskProfile(rows:RiskPoint[],benchmark:RiskPoint[],fullPeriod:boolean) {
  if(!rows.length||rows.length!==benchmark.length||rows.some((p,i)=>p.date!==benchmark[i].date))
    throw Error('Expected matching trading dates')
  const metrics=riskMetrics(rows,fullPeriod)
  const first=rows[0], last=rows.at(-1)!
  const n=rows.length-1
  let peak=first.close, squared=0, under=0, gains=0, losses=0, cashGrowth=1
  let available=true, avgMarket=0,avgFund=0,marketSS=0,co=0
  for(let i=1;i<=n;i++){
    const {close,daily,cash}=rows[i]
    peak=Math.max(peak,close)
    if(close<peak) under++
    squared+=(close/peak-1)**2
    if(cash===null) available=false
    else {
      gains+=Math.max(0,daily-cash)
      losses+=Math.max(0,cash-daily)
      cashGrowth*=1+cash
    }
    const market=benchmark[i].daily
    const delta=market-avgMarket
    avgMarket+=delta/i
    avgFund+=(daily-avgFund)/i
    marketSS+=delta*(market-avgMarket)
    co+=delta*(daily-avgFund)
  }
  const years=days(first.date,last.date)/365.25
  const ulcer=Math.sqrt(squared/rows.length)
  const cagr=fullPeriod && n>=2 && years>0 ? (last.close/first.close)**(1/years)-1 : null
  return {
    ...metrics,
    beta:marketSS>1e-14?co/marketSS:null,
    ulcer:100*ulcer,
    underwater:n?under/n*100:null,
    rebound:metrics.drawdown<0 ? -metrics.drawdown/(1+metrics.drawdown/100):0,
    omega:available && losses>1e-12 ? gains/losses:null,
    martin:cagr!=null && available && ulcer>0 ? (cagr-(cashGrowth**(1/years)-1))/ulcer:null,
  }
}

export function volatilityContext(points:RiskPoint[],lookback:number) {
  const windows=rollingVolatility(points,lookback,points[0].date)
  if(windows.length<2) return null
  const current=windows.at(-1)!.volatility
  const earlier=windows.slice(0,-1)
  const below=earlier.filter(p=>p.volatility<current).length
  return {current,below,count:earlier.length,first:windows[0].date}
}

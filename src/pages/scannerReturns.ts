import prices from './leveraged-etf-performance.json'

export type Annual = Record<string,{year:number;value:number}[]>
export type PeriodRow = {label:string; from:string; to:string; values:(number|null)[]}
const closes:Record<string,Record<string,number>>=prices.funds
export const performanceDate=prices.latest

// Only compare identical dates. No partial years, stale prices or forward filling.
export function priceReturn(ticker:string,from:string,to:string) {
  const a=closes[ticker]?.[from], b=closes[ticker]?.[to]
  return a>0 && b>0 && to>from ? (b/a-1)*100 : null
}
export function performancePeriods(tickers:string[],articles:Annual={}) {
  const annual:PeriodRow[]=[]
  const rolling=Object.entries(prices.periods).map(([label,from])=>({
    label,from,to:performanceDate,values:tickers.map(t=>priceReturn(t,from,performanceDate)),
  }))
  const dates=new Map(prices.endDates.map(d=>[Number(d.slice(0,4)),d]))
  const years=new Set([...dates.keys(),...tickers.flatMap(t=>(articles[t]??[]).map(x=>x.year))])
  for(const y of [...years].sort((a,b)=>b-a)){
    if(y>=Number(prices.latest.slice(0,4))) continue
    const from=dates.get(y-1)??'',to=dates.get(y)??''
    const values=tickers.map(t=>{
      const article=articles[t]?.find(row=>row.year===y)?.value
      return (from && to ? priceReturn(t,from,to) : null) ?? (Number.isFinite(article)?article!:null)
    })
    if(values.some(v=>v!==null))annual.push({label:String(y),from,to,values})
  }
  const choices=[...annual,...rolling.slice().reverse()].filter(row=>row.values.some(v=>v!==null))
  const preferred=choices.find(row=>row.values.every(v=>v!==null))??choices[0]
  return {annual,rolling,preferred}
}

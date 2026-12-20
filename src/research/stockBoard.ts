import rates from '../data/market/sqqq/rates.csv?raw'
import { parseTreasury, riskSeries } from './leveraged-etf/fundRisk'
import { portfolioDays } from './leveraged-etf/tqqqStrategies'

export function investment<K extends string>(rows:({date:string}&Record<K,number>)[],key:K,amount:number) {
  const first=rows[0][key]
  let peak:number=first,worst=0,low=rows[0].date
  const values=rows.map(row=>{
    const close=row[key]
    peak=Math.max(peak,close)
    if(close/peak-1<worst){worst=close/peak-1;low=row.date}
    return amount*close/first
  })
  return {values,ending:values.at(-1)!,worst,low,change:values.at(-1)!/amount-1}
}
export function stockHistory<K extends string>(daily:string,key:K){
  return daily.trim().split(/\r?\n/).slice(1).map(line=>{
    const [date,price,adjusted]=line.split(',')
    if (!(+price>0 && +adjusted>0)) throw Error('Missing '+key+' close on '+date)
    return {date,price:+price,[key]:+adjusted} as {date:string,price:number}&Record<K,number>
  })
}

export function stockScenario<K extends string>(stock:({date:string}&Record<K,number>)[],key:K,period:{from:string,to:string},amount:number){
  const rows=stock.filter(p=>p.date>=period.from&&p.date<=period.to)
  const report=investment(rows,key,amount)
  return {...report,points:rows.map(({date},i)=>({label:date,values:[report.values[i],amount]}))}
}

// Only exact matches are eligible for risk estimates or portfolio tests.
export function matchStockPeers<K extends string,S extends string,B extends string>(
  stock:({date:string}&Record<K,number>)[],keys:readonly [K,S,B],peers:({date:string}&Record<S|B,number>)[],nextSession:string,
) {
  const [asset,sector,benchmark]=keys
  const index=new Map(stock.map(p=>[p.date,p[asset]]))
  const rows=peers.map(p=>{
    const value=index.get(p.date)
    if (!value) throw Error('Missing '+asset+' session on '+p.date)
    return {...p,[asset]:value} as {date:string}&Record<K|S|B,number>
  })
  const sessions=portfolioDays(rows,keys,rates,nextSession)
  const through=rows.at(-1)!.date
  const treasury=parseTreasury(rates).filter(([day])=>day<=through)
  const history={
    [asset]:riskSeries(rows,asset,treasury),
    [sector]:riskSeries(rows,sector,treasury),
    [benchmark]:riskSeries(rows,benchmark,treasury),
  } as Record<K|S|B,ReturnType<typeof riskSeries>>
  return {rows,sessions,through,history,treasuryThrough:treasury.at(-1)![0]}
}

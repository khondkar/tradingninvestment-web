import daily from '../data/market/nvda/daily.csv?raw'
import rates from '../data/market/sqqq/rates.csv?raw'
import { parseTreasury, riskSeries } from './leveraged-etf/fundRisk'
import { portfolioDays } from './leveraged-etf/tqqqStrategies'

export const symbols=['NVDA','SMH','QQQ'] as const
export const riskOrder=['qqq','smh','nvda'] as const
export const stock=daily.trim().split(/\r?\n/).slice(1).map(line=>{
  const [date,price,adjusted]=line.split(',')
  if (!(+price>0 && +adjusted>0)) throw Error('Missing NVDA close on '+date)
  return {date,price:+price,nvda:+adjusted}
})
export const periods=[
  {label:'Dot-com crash',from:'1999-12-31',to:'2002-12-31'},
  {label:'2008 crisis',from:'2007-12-31',to:'2008-12-31'},
  {label:'Full period',from:stock[0].date,to:'2009-12-31'},
]

// Keep the stock’s full history for the calculator. Restrict cross-asset
// comparisons to real, matching closes, including on staggered update days.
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
export function earlyInvestment(period:typeof periods[number],amount:number){
  const rows=stock.filter(p=>p.date>=period.from&&p.date<=period.to)
  const report=investment(rows,'nvda',amount)
  return {...report,points:rows.map(({date},i)=>({label:date,values:[report.values[i],amount]}))}
}

type Peer={date:string,smh:number,qqq:number}
export function matchedMarket(peers:Peer[],nextSession:string) {
  const index=new Map(stock.map(p=>[p.date,p.nvda]))
  const rows=peers.map(p=>{
    const nvda=index.get(p.date)
    if (!nvda) throw Error('Missing NVDA session on '+p.date)
    return {...p,nvda}
  })
  const sessions=portfolioDays(rows,['nvda','smh','qqq'],rates,nextSession)
  const through=rows.at(-1)!.date
  const treasury=parseTreasury(rates).filter(([day])=>day<=through)
  const history={
    nvda:riskSeries(rows,'nvda',treasury),
    smh:riskSeries(rows,'smh',treasury),
    qqq:riskSeries(rows,'qqq',treasury),
  }
  return {rows,sessions,through,history,treasuryThrough:treasury.at(-1)![0]}
}

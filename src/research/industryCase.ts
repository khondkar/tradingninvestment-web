import type {IndustryTicker} from './annual-returns/industryStocks'

type Observation={date:string,price:number,adjusted:number,spy:number,sector:number}
export const cash=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
export const day=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export const change=(v:number)=>((v/10000-1)*100).toFixed(2)+'%'

// Compare all three investments on the same days, using UNH closing-price extremes.
export function industryCase(ticker:IndustryTicker,history:Observation[]){
  function extreme(year:number,high:boolean){
    return history.filter(p=>p.date.startsWith(year+'-')).reduce((a,b)=>
      (high?b.price>a.price:b.price<a.price)?b:a)
  }
  const start=extreme(2024,true)
  const middle=extreme(2025,false)
  const finish=history.filter(p=>p.date.startsWith('2025-')).at(-1)!
  if(!(start.date<middle.date&&middle.date<finish.date))throw Error('Invalid study window for '+ticker)
  const path=history.filter(p=>p.date>=start.date&&p.date<=finish.date).map(p=>({
    ...p,priceValue:10000*p.price/start.price,totalValue:10000*p.adjusted/start.adjusted,
    marketValue:10000*p.spy/start.spy,sectorValue:10000*p.sector/start.sector,
  }))
  const first=path[0],pivot=path.find(p=>p.date===middle.date)!,last=path.at(-1)!
  const delay=(Date.parse(last.date)-Date.parse(pivot.date))/86400000
  const summary='Between UnitedHealth’s '+day(first.date)+' closing high and its '+day(pivot.date)+' low, $10,000 shrank to '+cash(pivot.totalValue)+' in UNH and '+cash(pivot.sectorValue)+' in the health care ETF XLV. The same amount in SPY grew to '+cash(pivot.marketValue)+'. All three investments reinvest dividends.'
  const insight='At the August low, the gap between XLV and UNH was '+cash(pivot.sectorValue-pivot.totalValue)+'. By year-end, XLV was back above $10,000 while UNH was still at '+cash(last.totalValue)+'. The dates follow UNH. Neither ETF necessarily reached a high or a low on those days.'
  return {first,pivot,last,path,delay,summary,insight}
}
export type IndustryCase=ReturnType<typeof industryCase>

import type {IndustryTicker} from './annual-returns/industryStocks'

type Observation={date:string,price:number,adjusted:number,spy:number,sector:number}
export const cash=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
export const day=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export const change=(v:number)=>((v/10000-1)*100).toFixed(2)+'%'

// Select dates from the observed closes. Every series in a comparison
// uses one common start, including when reinvestment changes the recovery date.
export function industryCase(ticker:Exclude<IndustryTicker,'KO'>,history:Observation[]){
  function extreme(year:number,high:boolean){
    return history.filter(p=>p.date.startsWith(year+'-')).reduce((a,b)=>
      (high?b.price>a.price:b.price<a.price)?b:a)
  }
  const start=ticker==='DIS'?extreme(2021,true):ticker==='CVX'?extreme(2014,true):extreme(2024,true)
  const firstAfter=(base:Observation,test:(p:Observation)=>boolean)=>{
    const row=history.find(p=>p.date>base.date&&test(p))
    if(!row)throw Error('Incomplete case study for '+ticker)
    return row
  }
  const middle=ticker==='DIS'?extreme(2023,false):ticker==='CVX'?firstAfter(start,p=>p.adjusted>=start.adjusted):
    extreme(2025,false)
  // Use the next trading day when the fifth anniversary falls on a weekend.
  const finish=ticker==='DIS'?firstAfter(start,p=>p.date>='2026-03-08'):ticker==='CVX'?firstAfter(start,p=>p.price>=start.price):
    history.filter(p=>p.date.startsWith('2025-')).at(-1)!
  if(!(start.date<middle.date&&middle.date<finish.date))throw Error('Invalid study window for '+ticker)
  const path=history.filter(p=>p.date>=start.date&&p.date<=finish.date).map(p=>({
    ...p,priceValue:10000*p.price/start.price,totalValue:10000*p.adjusted/start.adjusted,
    marketValue:10000*p.spy/start.spy,sectorValue:10000*p.sector/start.sector,
  }))
  const first=path[0],pivot=path.find(p=>p.date===middle.date)!,last=path.at(-1)!
  const delay=(Date.parse(last.date)-Date.parse(pivot.date))/86400000
  const summary=ticker==='DIS'
    ? 'On '+day(first.date)+', The Walt Disney Company closed at $'+first.price.toFixed(2)+', its highest close of 2021. We tracked three separate $10,000 investments from that day through '+day(last.date)+', the first trading day after the fifth anniversary. With dividends reinvested, Disney ended at '+cash(last.totalValue)+', the communication services ETF XLC at '+cash(last.sectorValue)+' and the S&P 500 ETF SPY at '+cash(last.marketValue)+'.'
    : ticker==='CVX'
    ? 'At Chevron’s '+day(first.date)+' closing high, $10,000 bought shares at $'+first.price.toFixed(2)+'. With dividends reinvested, that stake first crossed $10,000 again on '+day(pivot.date)+'. The share price took another '+delay.toLocaleString('en-US')+' calendar days to recover, on '+day(last.date)+'.'
    : 'Between UnitedHealth’s '+day(first.date)+' closing high and its '+day(pivot.date)+' low, $10,000 shrank to '+cash(pivot.totalValue)+' in UNH and '+cash(pivot.sectorValue)+' in the health care ETF XLV. The same amount in SPY grew to '+cash(pivot.marketValue)+'. All three investments reinvest dividends.'
  const insight=ticker==='DIS'
    ? 'At the '+day(pivot.date)+' low, the Disney investment was worth '+cash(pivot.totalValue)+'. It would have needed a '+((10000/pivot.totalValue-1)*100).toFixed(1)+'% gain to break even. It gained '+((last.totalValue/pivot.totalValue-1)*100).toFixed(1)+'% from that low through '+day(last.date)+'. A purchase on a different date would change the comparison.'
    : ticker==='CVX'
    ? 'On the first break-even date, the original shares alone were worth '+cash(pivot.priceValue)+'. The additional shares bought with dividends closed the gap. By the time the stock price recovered, the reinvested balance was '+cash(last.totalValue)+'.'
    : 'At the August low, the gap between XLV and UNH was '+cash(pivot.sectorValue-pivot.totalValue)+'. By year-end, XLV was back above $10,000 while UNH was still at '+cash(last.totalValue)+'. The dates follow UNH. Neither ETF necessarily reached a high or a low on those days.'
  return {first,pivot,last,path,delay,summary,insight}
}
export type IndustryCase=ReturnType<typeof industryCase>

// KO's 1998 peak predates all-six ETF coverage. This study uses only
// the two observed KO series, independently of the ETF comparison.
export function cocaColaCase(rows:{date:string,price:number,adjusted:number}[]){
  const start=rows.filter(row=>row.date.startsWith('1998-')).reduce((a,b)=>a.price>=b.price?a:b)
  const anniversary=String(Number(start.date.slice(0,4))+20)+start.date.slice(4)
  const finish=rows.find(row=>row.date>=anniversary)
  if(!finish)throw Error('Missing KO 20-year anniversary')
  const path=rows.filter(p=>p.date>=start.date&&p.date<=finish.date).map(p=>({
    ...p,priceValue:10000*p.price/start.price,totalValue:10000*p.adjusted/start.adjusted,
  }))
  const first=path[0],last=path.at(-1)!
  const pivot=path.find(p=>p.date>first.date&&p.adjusted>=first.adjusted)
  const recovered=path.find(p=>p.date>first.date&&p.price>=first.price)
  if(!pivot||!recovered)throw Error('Missing KO recovery dates')
  const summary='At Coca-Cola’s '+day(first.date)+' closing high, $10,000 bought shares at a split-adjusted $'+first.price.toFixed(2)+'. On '+day(last.date)+', the first trading day after the 20th anniversary, those shares were worth '+cash(last.priceValue)+'. An investor who reinvested each dividend had '+cash(last.totalValue)+'.'
  const insight='With dividends reinvested, the balance first recovered on '+day(pivot.date)+'. The original shares were then worth only '+cash(pivot.priceValue)+'. The share price first recovered on '+day(recovered.date)+'. The price-only column excludes dividends entirely. Someone who kept the dividends in cash would also have received those payments.'
  return {first,pivot,recovered,last,path,summary,insight}
}

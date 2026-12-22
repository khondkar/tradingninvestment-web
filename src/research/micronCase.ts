import {cash,day,change} from './industryCase'

// Use full split-adjusted stock history. The ETF comparison starts much later.
export function micronCase(rows:{date:string,price:number,adjusted:number}[]){
  const peak=rows.filter(p=>p.date.startsWith('2000-')).reduce((a,b)=>a.price>=b.price?a:b)
  const closes=rows.slice(rows.indexOf(peak))
  const firstCross=closes.findIndex((p,i)=>i>0&&p.price>=peak.price)
  if(firstCross<1||!closes[firstCross+1]||closes[firstCross+1].price>=peak.price)
    throw Error('Check the duration of Micron’s first price recovery')
  const secondCross=closes.findIndex((p,i)=>i>firstCross+1&&p.price>=peak.price)
  if(secondCross<0)throw Error('Missing Micron’s second price recovery')
  const path=closes.slice(0,secondCross+1).map(p=>({
    ...p,priceValue:10000*p.price/peak.price,totalValue:10000*p.adjusted/peak.adjusted,
  }))
  const first=path[0],price=path[firstCross],next=path[firstCross+1],last=path[secondCross]
  const low=(a:typeof first,b:typeof first)=>a.price<=b.price?a:b
  const pivot=path.slice(0,firstCross).reduce(low)
  const secondLow=path.slice(firstCross+1,secondCross).reduce(low)
  const total=path.find(p=>p.date>pivot.date&&p.adjusted>=peak.adjusted)
  if(!total)throw Error('Missing Micron’s dividend-adjusted recovery')
  const milestones=[first,pivot,total,price,next,secondLow,last]
  const summary='One trading session. A $10,000 purchase at Micron’s '+day(first.date)+' closing high of $'+first.price.toFixed(2)+' fell to '+cash(pivot.priceValue)+' on '+day(pivot.date)+' ('+change(pivot.priceValue)+'). It took 21½ years for the shares to close above $10,000 again. They reached '+cash(price.priceValue)+' on '+day(price.date)+', then slipped to '+cash(next.priceValue)+' at the next close.'
  const insight='The shares fell as low as '+cash(secondLow.priceValue)+' on '+day(secondLow.date)+' before clearing $10,000 again on '+day(last.date)+'. Of the '+(secondCross-1).toLocaleString('en-US')+' sessions between the 2000 peak and that second recovery, only one ended above the original purchase price.'
  return {first,pivot,total,price,next,secondLow,last,path,milestones,summary,insight}
}

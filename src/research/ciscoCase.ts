import cpiData from '../data/market/csco/study-cpi.json'
import {cash,day} from './industryCase'

// The study predates the six-ETF series. Use the stock's own daily closes.
// CPIAUCNS from FRED is a fixed monthly snapshot for this historical study.
export function ciscoCase(rows:{date:string,price:number,adjusted:number}[]){
  const cpi:Record<string,number|null>=cpiData
  const start=rows.filter(p=>p.date.startsWith('2000-')).reduce((a,b)=>a.price>=b.price?a:b)
  const base=cpi[start.date.slice(0,7)]
  if(!base)throw Error('Missing peak-month CPI')
  const path=rows.filter(p=>p.date>=start.date&&p.date<='2026-11-30').map(p=>{
    const month=p.date.slice(0,7),index=cpi[month]
    if(!(index&&index>0)&&!(index===null&&month==='2025-10'))throw Error('Missing CPI for '+month)
    const totalValue=10000*p.adjusted/start.adjusted
    return {...p,priceValue:10000*p.price/start.price,totalValue,realValue:index?totalValue*base/index:null}
  })
  const first=path[0],last=path.at(-1)!
  const pivot=path.reduce((a,b)=>a.priceValue<=b.priceValue?a:b)
  const firstRecovery=(key:'totalValue'|'priceValue'|'realValue')=>{
    const p=path.find(row=>row.date>pivot.date&&(row[key]??0)>=10000)
    if(!p)throw Error('Missing Cisco recovery for '+key)
    return p
  }
  const total=firstRecovery('totalValue'),price=firstRecovery('priceValue'),real=firstRecovery('realValue')
  const milestones=[first,pivot,total,price,real,last]
  if(!last.realValue||!total.realValue||!price.realValue||last.date!=='2026-11-30')throw Error('Incomplete Cisco study')
  const summary='A $10,000 purchase at Cisco’s '+day(first.date)+' closing high of $'+first.price.toFixed(2)+' fell to '+cash(pivot.priceValue)+' on '+day(pivot.date)+'. With dividends reinvested, the account first crossed $10,000 again on '+day(total.date)+'. The original shares alone were worth '+cash(total.priceValue)+' that day.'
  const insight='Cisco’s share price finally recovered on '+day(price.date)+'. With dividends reinvested, the balance had reached '+cash(price.totalValue)+', but it bought only '+cash(price.realValue)+' worth of goods in March 2000 dollars. Using each month’s CPI, the first observed recovery in purchasing power came on '+day(real.date)+'. By '+day(last.date)+', purchasing power had fallen back to '+cash(last.realValue)+'.'
  return {first,pivot,total,price,real,last,path,milestones,summary,insight}
}

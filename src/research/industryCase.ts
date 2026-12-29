import type {IndustryTicker} from './annual-returns/industryStocks'

type Observation={date:string,price:number,adjusted:number,spy:number,sector:number}
export const cash=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
export const day=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export const change=(v:number)=>((v/10000-1)*100).toFixed(2)+'%'

// Select dates from the observed closes. Every series in a comparison
// uses one common start, including when reinvestment changes the recovery date.
export function industryCase(ticker:Exclude<IndustryTicker,'KO'|'CSCO'|'MU'>,history:Observation[]){
  function extreme(year:number,high:boolean){
    return history.filter(p=>p.date.startsWith(year+'-')).reduce((a,b)=>
      (high?b.price>a.price:b.price<a.price)?b:a)
  }
  const firstAfter=(base:Observation,test:(p:Observation)=>boolean)=>{
    const row=history.find(p=>p.date>base.date&&test(p))
    if(!row)throw Error('Incomplete case study for '+ticker)
    return row
  }
  // Use the S&P 500's pre-crisis close and trough for every asset.
  // These are not necessarily the dates of each security's own extremes.
  const fixed=(date:string)=>{
    const p=history.find(row=>row.date===date)
    if(!p)throw Error('Missing '+ticker+' study close on '+date)
    return p
  }
  function windowForStudy(){
    if(ticker==='META'){
      const peak=extreme(2021,true), low=extreme(2022,false)
      return [peak,low,firstAfter(low,p=>p.price>=peak.price)]
    }
    if(ticker==='AVGO'){
      const merger=fixed('2016-02-01')
      return [merger,fixed('2021-02-01'),firstAfter(merger,p=>p.date>='2026-02-01')]
    }
    if(ticker==='V')return [history[0],fixed('2009-03-19'),fixed('2018-03-19')]
    if(ticker==='HD')return [fixed('2007-10-09'),fixed('2009-03-09'),fixed('2012-10-09')]
    if(ticker==='DIS'){
      const peak=extreme(2021,true)
      return [peak,extreme(2023,false),firstAfter(peak,p=>p.date>='2026-03-08')]
    }
    if(ticker==='CVX'){
      const peak=extreme(2014,true)
      return [peak,firstAfter(peak,p=>p.adjusted>=peak.adjusted),firstAfter(peak,p=>p.price>=peak.price)]
    }
    return [extreme(2024,true),extreme(2025,false),history.filter(p=>p.date.startsWith('2025-')).at(-1)!]
  }
  const [start,middle,finish]=windowForStudy()
  if(!(start.date<middle.date&&middle.date<finish.date))throw Error('Invalid study window for '+ticker)
  const path=history.filter(p=>p.date>=start.date&&p.date<=finish.date).map(p=>({
    ...p,priceValue:10000*p.price/start.price,totalValue:10000*p.adjusted/start.adjusted,
    marketValue:10000*p.spy/start.spy,sectorValue:10000*p.sector/start.sector,
  }))
  const first=path[0],pivot=path.find(p=>p.date===middle.date)!,last=path.at(-1)!
  const delay=(Date.parse(last.date)-Date.parse(pivot.date))/86400000
  if(ticker==='META'){
    const yearEnd=(year:string)=>path.filter(p=>p.date.startsWith(year+'-')).at(-1)!
    const dec22=yearEnd('2022'),dec23=yearEnd('2023')
    const rally=(dec23.price/dec22.price-1)*100
    const days=(Date.parse(last.date)-Date.parse(first.date))/86400000
    const required=(first.price/pivot.price-1)*100
    const summary='At the '+day(first.date)+' close, $10,000 bought Meta shares at $'+first.price.toFixed(2)+' each. At the '+day(pivot.date)+' low, those shares were worth '+cash(pivot.totalValue)+'. A '+(100*(1-pivot.price/first.price)).toFixed(2)+'% loss meant the stock needed a '+required.toFixed(2)+'% gain to break even.'
    const insight='The starting balance explains the difference. Meta began 2023 with only '+cash(dec22.totalValue)+' of the original $10,000. A '+rally.toFixed(2)+'% gain brought that balance to '+cash(dec23.totalValue)+' by year-end, still '+cash(10000-dec23.totalValue)+' short. On '+day(last.date)+', Meta closed at $'+last.price.toFixed(2)+' and the investment reached '+cash(last.totalValue)+', its first full recovery in '+days+' calendar days. Over those same dates, $10,000 grew to '+cash(last.marketValue)+' in SPY and ended at '+cash(last.sectorValue)+' in XLC.'
    return {first,pivot,last,path,delay,summary,insight,milestones:[first,pivot,dec22,dec23,last]}
  }
  if(ticker==='AVGO'){
    // Track the deepest peak-to-trough decline on the same reinvested path.
    let currentHigh=first,peak=first,trough=first
    for(const row of path){
      if(row.totalValue>currentHigh.totalValue)currentHigh=row
      if(row.totalValue/currentHigh.totalValue<trough.totalValue/peak.totalValue){
        peak=currentHigh
        trough=row
      }
    }
    const recovery=path.find(row=>row.date>trough.date&&row.totalValue>=peak.totalValue)
    if(!recovery||recovery.date>=pivot.date)throw Error('Missing Broadcom recovery before year five')
    const decline=100*(1-trough.totalValue/peak.totalValue)
    const milestones=[first,peak,trough,recovery,pivot,last]
    const summary='Avago and Broadcom completed their merger on '+day(first.date)+'. A $10,000 investment in AVGO at that close grew to '+cash(pivot.totalValue)+' in five years. The same investment in the VanEck Semiconductor ETF (SMH) reached '+cash(pivot.sectorValue)+'. By '+day(last.date)+', the first trading day after the tenth anniversary, AVGO had grown to '+cash(last.totalValue)+' and SMH to '+cash(last.sectorValue)+'.'
    const insight='The largest drawdown in those ten years came in 2020. The Broadcom investment fell '+decline.toFixed(2)+'%, from '+cash(peak.totalValue)+' on '+day(peak.date)+' to '+cash(trough.totalValue)+' on '+day(trough.date)+'. It first recovered that high on '+day(recovery.date)+'. A sale at the low would have left the investor with less than half the five-year balance.'
    return {first,pivot,last,path,delay,summary,insight,milestones}
  }
  if(ticker==='V'){
    const fifth=path.find(p=>p.date==='2013-03-19')
    if(!fifth||first.date!=='2008-03-19')throw Error('Missing Visa anniversary closes')
    const summary='Visa started trading on '+day(first.date)+'. We used its first closing price ($'+first.price.toFixed(3)+' after the stock split). A year later, $10,000 had fallen to '+cash(pivot.totalValue)+' in Visa, '+cash(pivot.marketValue)+' in the S&P 500 ETF (SPY) and '+cash(pivot.sectorValue)+' in the financial sector ETF (XLF).'
    const insight='By the fifth anniversary, Visa had grown to '+cash(fifth.totalValue)+' while XLF was still below the original $10,000. At the ten-year mark, Visa was worth '+cash(last.totalValue)+', compared with '+cash(last.marketValue)+' in SPY and '+cash(last.sectorValue)+' in XLF. Each investment reinvested its dividends.'
    return {first,pivot,fifth,last,path,delay,summary,insight}
  }
  if(ticker==='HD'){
    const recoveries=([['HD','totalValue'],['XHB','sectorValue'],['SPY','marketValue']] as const).map(([asset,key])=>{
      const point=path.find(row=>row.date>pivot.date&&row[key]>=10000)
      if(!point)throw Error('Missing post-crisis recovery for '+asset)
      return {asset,point}
    })
    const summary='Suppose you invested $10,000 each in Home Depot, the homebuilders ETF XHB and the S&P 500 ETF SPY at the index peak on '+day(first.date)+'. By the S&P 500 low on '+day(pivot.date)+', you had '+cash(pivot.totalValue)+' in HD, '+cash(pivot.sectorValue)+' in XHB and '+cash(pivot.marketValue)+' in SPY.'
    const insight='After the index low, Home Depot first climbed back to $10,000 on '+day(recoveries[0].point.date)+'. On that day, XHB was still at '+cash(recoveries[0].point.sectorValue)+' and SPY at '+cash(recoveries[0].point.marketValue)+'. By '+day(last.date)+', five years after the purchase, HD had grown to '+cash(last.totalValue)+' compared with '+cash(last.sectorValue)+' in XHB and '+cash(last.marketValue)+' in SPY. All three balances include reinvested dividends.'
    return {first,pivot,last,path,delay,summary,insight,recoveries}
  }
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

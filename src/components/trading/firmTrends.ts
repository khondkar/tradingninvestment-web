import dataset from './funded-firm-months.json'
import directory from './funded-payouts.json'

export type Pair={firm:string;peer:string}
export type TrendView=boolean|Pair
export type FirmPoint={usd:number;count:number;mean:number;share:number;rank:number}
export type Measure=Exclude<keyof FirmPoint,'rank'>
type Report={month:string;usd:number;count:number;values:Partial<Record<string,number[]>>}
export const reports:Report[]=dataset.months
export const reportLink=(month:string)=>dataset.baseUrl+month
export const coverageDate=dataset.checkedAt
export const historyFirms=directory.records.filter(r=>reports.some(m=>m.values[r.id]))
export const alphabetic=[...historyFirms].sort((a,b)=>a.brand.localeCompare(b.brand,'en'))
export function pairFor(id:string,peer?:string|null):Pair{
  const first=historyFirms.find(f=>f.id===id)??historyFirms[0]
  const second=historyFirms.find(f=>f.id===peer&&f!==first)??historyFirms.find(f=>f!==first)!
  return {firm:first.id,peer:second.id}
}
export function trendView(params:URLSearchParams):TrendView{
  if(params.get('view')!=='payouts')return false
  const id=params.get('trend')
  if(id&&historyFirms.some(r=>r.id===id))return pairFor(id,params.get('peer'))
  return params.get('history')==='1'
}
export function firmPoint(i:number,id:string):FirmPoint|null{
  const m=reports[i]
  const row=m?.values[id]
  if(!row)return null
  const [usd,count,rank]=row
  return {usd,count,rank,mean:usd/count,share:100*usd/m.usd}
}
export function difference(a:FirmPoint|null,b:FirmPoint|null,k:Measure){
  if(!a||!b||!b[k])return null
  return k==='share'?a.share-b.share:100*(a[k]/b[k]-1)
}
// Only compare two adjacent, fully observed windows. Missing observations
// must not be interpreted as zero transfers or as a decline in payments.
export function quarterChange(i:number,id:string,k:Measure){
  const window=(end:number)=>{
    let usd=0,count=0,market=0
    for(let j=end-2;j<=end;j++){
      const point=firmPoint(j,id)
      if(!point)return null
      usd+=point.usd
      count+=point.count
      market+=reports[j].usd
    }
    return {usd,count,mean:usd/count,share:100*usd/market,rank:0}
  }
  return difference(window(i),window(i-3),k)
}
export function firmReports(ids:Set<string>){
  return {
    publisher:dataset.publisher,checkedAt:dataset.checkedAt,
    scope:'Complete calendar months from individual Payout Junction reports, across all tracked wallets for the listing. No entry means no observation. The separately frozen market series can differ. USD amounts are rounded by the source. Mean and market share are calculated by TradingNInvestment.',
    fields:dataset.fields,
    months:reports.map(m=>({
      month:m.month,source:reportLink(m.month),trackedUSD:m.usd,trackedTransfers:m.count,listingCount:Object.keys(m.values).length,
      values:Object.fromEntries(Object.entries(m.values).filter(([id])=>ids.has(id)))
    }))
  }
}

import snapshot from './funded-payouts.json'
import periods from './funded-payout-periods.json'
import programs from './funded-programs.json'
import type { Program } from './fundedDirectory'
import monthly from './funded-payout-history.json'
import {firmReports} from './firmTrends'

export const {asOf,source,methodology,records}=snapshot
export type Evidence=typeof records[number]
export const periodNames={'7d':'7 days','30d':'30 days',all:'All time'} as const
export type WindowKey=keyof typeof periodNames
export const payoutWindow=(key:WindowKey)=>key==='all'?snapshot:periods[key]
export const payoutPeriod=(r:Evidence,key:WindowKey)=>{
  if(key==='all')return r
  const totals:Record<string,{totalUSD:number;transactions:number}>=periods[key].records
  return totals[r.brand]?{...r,...totals[r.brand]}:null
}
export const rankedListings=(key:WindowKey)=>records.flatMap(r=>{
  const entry=payoutPeriod(r,key)
  return entry?[entry]:[]
}).sort((a,b)=>b.totalUSD-a.totalUSD)
const cleanName=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const byBrand=new Map(records.map(r=>[cleanName(r.brand),r]))
export const listingByName=(query:string)=>byBrand.get(cleanName(query))
export const payoutNote='Payout Junction matches transfers from wallets it attributes to a brand with public blockchain records. Bank and card payments are outside this data. Wallets can also pay operating expenses. These numbers cannot establish a plan’s payout rate, solvency or the likelihood of a future payment.'
export const payoutFor=(id:string)=>records.find(record=>record.programIds.includes(id))
export function payoutData(rows:Program[]){
  const ids=new Set(rows.map(p=>p.id))
  const directory=programs.every(p=>ids.has(p.id))
  const matched=records.filter(r=>directory||r.programIds.some(id=>ids.has(id)))
  return {
    provider:'Payout Junction',period:'all time tracked',asOf,source,methodology,currency:'USD',
    ...(matched.length?{firmHistory:firmReports(new Set(matched.map(r=>r.id)))}:{}),
    ...(directory?{monthlyHistory:{
      ...monthly,
      scope:'All firms tracked in one frozen Payout Junction release. Months are UTC. Counts are transfers, not traders. Size bands and leading firms cover only the release month. Coverage changes over time. Independent of the firm filters and rolling totals.',
      reconciliation:'The archive index and the frozen release can disagree. TradingNInvestment uses the release history consistently. Amounts and medians are in USD.'
    }}:{}),
    recentWindows:Object.entries(periods).map(([period,{asOf,source,records:totals}])=>({
      period,asOf,source,records:records.filter(r=>directory||r.programIds.some(id=>ids.has(id))).map(r=>({
        id:r.id,brand:r.brand,totals:(totals as Record<string,unknown>)[r.brand]??null
      }))
    })),
    scope:'Brand or business line. Never sum a record across plans. An empty programIds array means a source listing without a linked scanner plan. A null payoutRecordId means no matched evidence. '+payoutNote,
    records:matched.map(r=>({...r,programIds:r.programIds.filter(id=>ids.has(id))}))
  }
}

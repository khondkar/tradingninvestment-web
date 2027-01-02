import snapshot from './funded-deals.json'
import { type Program, root } from './fundedDirectory'
import programs from './funded-programs.json'

export const dealNote='Offers are brand-level leads. Verified means the firm published the offer. Checkout, renewals, availability and eligibility can differ. Not verified means the exact offer lacks firm confirmation. No discounts are included in scanner costs.'
export const dealLink=(p:Program)=>root+'?view=deals&brand='+encodeURIComponent(p.companyId)
export const sourcePage=snapshot.directory
export const checked=snapshot.checkedAt
type Offer=typeof snapshot.offers[number] & {checkedAt?:string;confirmation?:string}
export function dealStatus(o:Offer,today:string):'Expired'|'Verified'|'Not verified'|'Recheck'{
  if(o.confirmation==='ended'||(o.endsOn&&o.endsOn<today))return 'Expired'
  if(!o.official)return 'Not verified'
  if(o.confirmation==='review'||Date.parse(today)-Date.parse(o.checkedAt??checked)>=7*86400000)return 'Recheck'
  return 'Verified'
}
export function dealData(rows:Program[]=programs,today=new Date().toISOString().slice(0,10)){
  const firms=new Set(rows.map(p=>p.companyId))
  const offers=snapshot.offers.filter(o=>o.firmId?firms.has(o.firmId):firms.size===new Set(programs.map(p=>p.companyId)).size)
    .map((o:Offer)=>({...o,checkedAt:o.checkedAt??checked,status:dealStatus(o,today),listing:o.propScorer?sourcePage:null,
      officialSourceName:o.official?o.brand:null,listingSourceName:o.propScorer?'PropScorer':null}))
  return {checkedAt:checked,statusAsOf:today,scope:dealNote+' Dates are inclusive by calendar day. Recheck undated offers after seven days. A missing offer is unknown.',offers,
    firms:Array.from(firms,firmId=>({firmId,offers:offers.filter(o=>o.firmId===firmId).length}))}
}

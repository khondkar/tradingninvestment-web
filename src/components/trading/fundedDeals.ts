import snapshot from './funded-deals.json'
import { type Program, root, dateLabel } from './fundedDirectory'
import programs from './funded-programs.json'

export const dealNote='Verified means we matched the exact terms to a firm announcement. Previously verified means the latest check failed or seven days have passed. Checkout, renewals, availability and eligibility can differ. Not verified means the exact offer lacks firm confirmation. No discounts are included in scanner costs.'
export const dealLink=(p:Program)=>root+'?view=deals&brand='+encodeURIComponent(p.companyId)
export const sourcePage=snapshot.directory
export const checked=snapshot.checkedAt
type Offer=typeof snapshot.offers[number] & {checkedAt?:string;confirmation?:string;lastAttemptAt?:string;checkIssue?:string}
export function dealStatus(o:Offer,today:string):'Expired'|'Verified'|'Not verified'|'Previously verified'{
  if(o.confirmation==='ended'||(o.endsOn&&o.endsOn<today))return 'Expired'
  if(!o.official)return 'Not verified'
  if((o.checkedAt??checked)>today)return 'Not verified'
  if((o.confirmation==='review'&&(!o.lastAttemptAt||o.lastAttemptAt<=today))||Date.parse(today)-Date.parse(o.checkedAt??checked)>=7*86400000)return 'Previously verified'
  return 'Verified'
}
export function offerDate(o:{checkedAt:string;lastConfirmedAt:string|null}){
  return o.lastConfirmedAt?'Last confirmed '+dateLabel(o.lastConfirmedAt):'Listed '+dateLabel(o.checkedAt)
}
export function offerCaveat(o:{status:string;lastAttemptAt?:string;checkIssue?:string}){
  if(o.status!=='Previously verified')return ''
  if(!o.lastAttemptAt)return 'Check current terms before paying.'
  return (o.checkIssue==='unavailable'?'We couldn’t read the firm’s page on ':'We couldn’t confirm these exact terms on ')+dateLabel(o.lastAttemptAt)+'. Check with the firm before paying.'
}
export function dealData(rows:Program[]=programs,today=new Date().toISOString().slice(0,10)){
  const firms=new Set(rows.map(p=>p.companyId))
  const offers=snapshot.offers.filter(o=>o.firmId?firms.has(o.firmId):firms.size===new Set(programs.map(p=>p.companyId)).size)
    .map((o:Offer)=>{
      const status=dealStatus(o,today),checkedAt=o.checkedAt??checked
      const lastConfirmedAt=o.official&&checkedAt<=today&&o.confirmation!=='ended'?checkedAt:null
      return {...o,checkedAt,lastConfirmedAt,status,listing:o.propScorer?sourcePage:null,
        officialSourceName:o.official?o.brand:null,listingSourceName:o.propScorer?'PropScorer':null}
    })
  return {checkedAt:checked,statusAsOf:today,scope:dealNote+' Dates are inclusive by calendar day. Last confirmation and unsuccessful check dates are separate. A missing offer is unknown.',offers,
    firms:Array.from(firms,firmId=>({firmId,offers:offers.filter(o=>o.firmId===firmId).length}))}
}

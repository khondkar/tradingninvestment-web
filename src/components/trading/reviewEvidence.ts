import raw from './funded-reviews.json'
import programs from './funded-programs.json'
import type {Program} from './fundedDirectory'

type Entry={url:string;score?:number;count?:number;status?:'withheld'|'closed';below?:number;snapshot?:string}
const profiles=raw as {checkedAt:string;trustpilot:Record<string,Entry>;match:Record<string,Entry>;myfxbook:Record<string,Entry>}
export const reviewDate=profiles.checkedAt
export const fullWeightReviews=10
export const reviewMethod='Weighted mean of published five-point scores from Trustpilot, Prop Firm Match and Myfxbook. Each platform weight is min(review count, 10) / 10. Divide the sum of score × weight by the sum of weights, then round to two decimals. A single source keeps its original score. Missing, closed and withheld scores receive no weight. Counts may overlap. Firm feedback cannot establish payout reliability for a plan.'
const primary=new Map<string,Program>()
for(const p of programs){
  const key=p.companyId+'|'+p.market
  if(!primary.has(key)||p.id===p.companyId||profiles.match[p.id]||profiles.trustpilot[p.id]||profiles.myfxbook[p.id])primary.set(key,p)
}
export function reviewKey(p:Program){
  const key=p.companyId+'|'+p.market
  return primary.get(key)?.id??p.id
}
function source(platform:string,listing:string,term:Entry|undefined){
  const snapshot=term?term.snapshot??reviewDate:null
  return {platform,listing,source:term?.url??null,checkedAt:snapshot,snapshot,
    score:term?.score??null,count:term?.count??null,below:term?.below??null,
    status:term?.score?'published':term?.status??(term?.below?'limited':'unmatched')}
}
export function summarizeScores<T extends {score:number|null;count:number|null}>(entries:T[]){
  const sources=entries.map(s=>({...s,weight:s.score===null?0:Math.min(s.count??0,fullWeightReviews)/fullWeightReviews}))
  const rated=sources.filter(x=>x.weight>0)
  // Integer units avoid rounding a half-cent down due to floating point noise.
  const units=(n:number)=>Math.round(n*fullWeightReviews)
  const denominator=rated.reduce((n,x)=>n+units(x.weight),0)
  const sum=rated.reduce((n,x)=>n+Math.round(x.score!*100)*units(x.weight),0)
  const score=denominator?Math.round(sum/denominator)/100:null
  return {score,sourceCount:rated.length,weighted:rated.length>1&&rated.some(s=>s.weight<1),kind:rated.length>=2?'average':rated.length?'single':'unrated',
    smallSample:sources.some(x=>x.score!==null&&x.count!==null&&x.count<20),sources}
}
export function reviewFor(p:Program){
  const key=reviewKey(p)
  const brand=programs.find(row=>row.id===p.companyId)!
  const market=programs.find(row=>row.id===key)!
  // A separate site supersedes the parent. Never transfer a renamed firm's score.
  const separate=!!profiles.trustpilot[key]||key==='fxify-futures'
  const tp=separate?key:p.companyId
  const sources=[
    source('Trustpilot',separate?market.name:brand.name,profiles.trustpilot[tp]),
    source('Prop Firm Match',market.name,profiles.match[key]),
    source('Myfxbook',market.name,profiles.myfxbook[key])
  ]
  return {id:key,brand:brand.name,market:market.market,scale:5,...summarizeScores(sources),withheld:sources.some(x=>x.status==='withheld')}
}
export function reviewData(rows:Program[]){
  const records=Array.from(new Map(rows.map(p=>[reviewKey(p),p])).values()).map(reviewFor)
  return {checkedAt:reviewDate,method:reviewMethod,records}
}
export function reviewSearch(q:string){
  if(!/\b(?:reviews?|ratings?|trustpilot|prop firm match|myfxbook)\b/i.test(q))return null
  return q.replace(/\b(?:customer|user|trader|online|reviews?|ratings?|trustpilot|prop firm match|myfxbook|what|how|is|the|are|for|of|on|do|people|say|about|show|me|and|average|scores?)\b/gi,' ').replace(/[?.,!]/g,' ').replace(/\s+/g,' ').trim()
}

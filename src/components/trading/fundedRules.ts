import raw from './funded-outcomes.json'
import { getMetric, research } from './fundedMetrics'

export const kinds = {
  hard: 'Hard breach',
  pause: 'Trading pause',
  soft: 'Soft breach',
  gate: 'Pass or payout condition',
  review: 'Other consequence',
} as const
export type Kind=keyof typeof kinds
export type Outcome={kind:Kind; stage:string; trigger:string; result:string; source:string; checkedAt:string}
const outcomes=raw as Record<string,Outcome[]>
export const rulesFor=(id:string):Outcome[]=>outcomes[id]??[]
export const topics=[
  ['loss','What counts as a loss?',['dailyLoss','maxLoss','drawdown']],
  ['trade','How can I trade?',['instruments','capacity','copying','contracts','leverage','news','holding','restrictions','platforms']],
  ['pass','What must I do to qualify?',['evaluation','target','days','consistency']],
  ['pay','When can I get paid?',['payout','payoutLimits','split','account','simStage','liveStage']],
  ['cost','What will I pay?',['sizes','fee','billing','activation','activationOption','reset','refund','data']],
  ['access','Where can I participate?',['us','countries','established']],
] as const
export const alertLabels = {
  hard:'Account failure',pause:'Trading pause',soft:'Warnings & strikes',gate:'Pass or payout conditions',review:'Other consequences',
  payout:'Payout terms',consistency:'Consistency',news:'News trading',holding:'Overnight holds',unknown:'Breach policy to confirm'
}
export function matchesRule(id:string,rule:string){
  if(!rule)return true
  const terms=rulesFor(id)
  if(rule==='unknown')return !terms.some(r=>r.kind==='hard'||r.kind==='soft')
  if(Object.hasOwn(kinds,rule))return terms.some(t=>t.kind===rule)
  return !!getMetric(id,rule)
}
// Ten guides by US search interest, plus two by tracked transfer volume.
export const featured=['ftmo','topstep','lucid-trading','tradeify','blue-guardian','apex-trader-funding','fundednext','alpha-futures','the5ers','fxify','my-funded-futures','fundingpips']
// Use the same size table for the profile and the scanner.
export const topstepOptions=[['$50K','$49','$95'],['$100K','$99','$149'],['$150K','$199','$229']]
// Only treat lists of explicit price/size pairs as tier schedules.
// A semicolon may also separate a discount from its list price.
export const tierList=(v:string)=>{
  const rows=v.split('; ')
  return rows.length>1&&rows.every(s=>/^[$€£]\d[\d,.]*(?: one-time|\/month)? · \$[\d.]+[KM]\b/.test(s))?rows:[]
}
export function activationFor(id:string,size:string){
  const other=research[id].additionalPrices?.[size]
  if(other&&research[id].costTerms?.deferred)return getMetric(id,'activation')?.value??''
  if(other)return '$'+other.activation+' one-time · '+size
  const price=getMetric(id,'activation')?.value??''
  const tiers=tierList(price)
  if(!tiers.length)return price
  return tiers.find(s=>s.split(' · ')[1]===size)??''
}
export function quoteFor(id:string,size:string){
  const v=getMetric(id,'fee')?.value??''
  if(!v||!size)return v
  const other=research[id].additionalPrices?.[size]
  if(other)return '$'+other.entry+(other.billing==='monthly'?'/month':' one-time')+' · '+size
  if(id==='topstep'){
    const row=topstepOptions.find(t=>t[0]===size)
    return row?row[1]+'/month · '+size+' Standard':''
  }
  const tiers=tierList(v)
  if(tiers.length)return tiers.find(s=>s.split(' · ')[1].split(' ')[0]===size)??''
  // Never infer a quote from a starting price, a deposit, or a size range.
  if(!/^[$€£]\d/.test(v)||/varies|confirm|across/i.test(v))return ''
  const sizes=(v.match(/\$[\d.]+[KM]\b/g)??research[id].plan.match(/\$[\d.]+[KM]\b/g)??[])
  return sizes.length===1&&sizes[0]===size?v:''
}
export function baseUSD(quote:string){
  return Number(quote.match(/^(?:From |Approx\. )?\$([\d,.]+)/i)?.[1]?.replaceAll(',','')??NaN)
}
export function priceSummary(id:string){
  const price=quoteFor(id,'')
  const tiers=tierList(price)
  return tiers.length?'From '+tiers[0]:price
}
export function dailyOutcome(atTrigger:number){
  return atTrigger<50000?'hard':'pause'
}

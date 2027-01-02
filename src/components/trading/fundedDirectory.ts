import firmAliases from './funded-aliases.json'
import {findFirmName} from './firmSearch'
import programs from './funded-programs.json'
import { baseSplit, getMetric, matchesSize, research } from './fundedMetrics'

import { baseUSD, featured, matchesRule, quoteFor, rulesFor } from './fundedRules'
export const root='/trading/brokerage/funded-accounts/'
export type Program = typeof programs[number]
// Keep separate business lines (e.g. Tradeify FX) and omit product suffixes.
const brandNames=new Map(programs.filter(p=>p.id===p.companyId).map(p=>[p.id,p.name]))
const programPublishers:Record<string,string>={'blueberry-accelerated':'Blueberry Futures','fxify-direct':'FXIFY Futures','atmos-instant':'AtmosFunded','orion-zero':'Orion Funded','orion-select':'Orion Funded'}
export function firmSourceName(p:Program){
  if(p.id===p.companyId)return p.name
  return p.name.includes(' · ')?brandNames.get(p.companyId)??p.name:programPublishers[p.id]??p.name
}
const sourceNames=new Map(programs.map(p=>[p.id,firmSourceName(p)]))
export const sourceNameFor=(programId:string)=>sourceNames.get(programId)
export const hrefFor = (p:Program)=>root+p.companyId+'/'+(p.companyId===p.id&&!research[p.id].legacy?'':'#program-'+p.id)
export const firmCount = (list:Program[])=>new Set(list.map(p=>p.companyId)).size
export const value = (id:string,k:string)=>getMetric(id,k)?.value || ''
export const differentSize=(plan:string,size:string)=>!!size&&!!plan.match(/\$[\d.]+[KM]\b/)&&!plan.includes(size)
export function hasEod(id:string,size=''){
  const method=value(id,'drawdown')
  const evaluation=method.split(/\s*·\s*(?=[^·]*once funded)/i)[0]
  return !differentSize(research[id].plan,size)&&/\b(?:eod|end.of.day)\b/i.test(evaluation)&&!/advertised/i.test(method)
}
export const normalizeEod=(s:string)=>s.replace(/\b(?:end[ -]+of[ -]+day|e\.o\.d)\b\.?/gi,'EOD')
export const reviewed = (id:string,k:string)=>getMetric(id,k)?.checkedAt ?? research[id].checkedAt
export const dates = (id:string)=>[...new Set([...Object.keys(research[id].metrics).map(k=>reviewed(id,k)),...rulesFor(id).map(r=>r.checkedAt)])].sort()
export const latest = programs.flatMap(p=>dates(p.id)).sort().at(-1)!
export const dateLabel = (date:string)=>new Date(date+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
export const sections = [
  ['1','One step','#00816e'],['2','Two steps','#2563a9'],['3','Three steps','#6852ad'],
  ['4','Four steps','#42607a'],['Instant','Instant','#bb4976'],['Other','Other paths','#b05c28'],['Unknown','Unconfirmed','#768a99'],
] as const

export function routeType(id:string) {
  const e=value(id,'evaluation')
  return e.match(/^(1|2|3|4|Instant)\b/)?.[1] ?? (e ? 'Other' : 'Unknown')
}
export const emptyFilters={market:'All',query:'',evaluation:'',size:'',drawdown:'',split:'',fee:'',currency:'',billing:'',rule:'',fresh:false,core:false}
export type Filters=typeof emptyFilters
export const markets=['All',...new Set(programs.map(p=>p.market))]
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'')
const index=programs.map(p=>({
  p, query:normalize([p.name,p.market,p.companyId,research[p.id].plan,value(p.id,'platforms'),...rulesFor(p.id).flatMap(r=>[r.stage,r.trigger,r.result])].join(' ')),
  drawdown:value(p.id,'drawdown').toLowerCase().replace(/\beod\b/g,'end-of-day'),

}))
export const sizes=[...new Set(programs.flatMap(p=>value(p.id,'sizes').match(/\$[\d.]+[KM]/g)??[]))]
  .sort((a,b)=>parseFloat(a.slice(1))*(a.endsWith('M')?1000:1)-parseFloat(b.slice(1))*(b.endsWith('M')?1000:1))
// Shared by the scanner, firm pages and JSON. A published starting price
// is useful in the directory, but never counts as a quote for a specific tier.
export function coreGaps(id:string,size=''){
  const missing=['target','maxLoss','drawdown','split','payout'].filter(k=>!getMetric(id,k))
  if(!/^(?:from |approx\. )?[$€£]\d/i.test(quoteFor(id,size)))missing.unshift('fee')
  if(!rulesFor(id).some(r=>r.kind==='hard'))missing.push('failure')
  return missing
}
export function filterPrograms(f:Filters){
  const words=normalizeEod(f.query).trim().split(/\s+/).map(normalize)
  const eod=f.drawdown==='end-of-day'||words.includes('eod')
  const terms=words.filter(term=>term!=='eod')
  const key=normalize(f.query)
  const namedId=findFirmName(key)
  const exact=key?programs.find(p=>p.id===namedId||normalize(p.name)===key||normalize((firmAliases as Record<string,string>)[p.companyId]||'')===key):undefined
  return index.filter(({p,query,drawdown})=>{
    const fee=quoteFor(p.id,f.size).toLowerCase()
    const hasCoreTerms=!f.core||!coreGaps(p.id,f.size).length
    return hasCoreTerms && matchesRule(p.id,f.rule) &&
    (f.market==='All'||f.market===p.market) &&
    (!eod||hasEod(p.id,f.size)) &&
    (exact?(exact.companyId===exact.id?p.companyId===exact.companyId:p.id===exact.id):terms.every(term=>term==='futures'?p.market==='Futures':query.includes(term))) &&
    (!f.fresh || !!p.addedAt) &&
    (!f.evaluation || routeType(p.id)===f.evaluation) &&
    matchesSize(p.id,f.size) &&
    (!f.split || baseSplit(p.id)>=Number(f.split)) &&
    (!f.fee || (f.fee==='priced' ? /^(?:from |approx\. )?[$€£]\d/.test(fee) : baseUSD(fee)<=Number(f.fee))) &&
    (!f.currency || /^(?:from |approx\. )?([$€£])/.exec(fee)?.[1]===f.currency) &&
    (!f.billing || (!fee.includes('no monthly') && fee.includes(f.billing))) &&
    (!f.drawdown || f.drawdown==='end-of-day' || drawdown.includes(f.drawdown))
  }).map(row=>row.p)
}
export function orderPrograms(list:Program[],sort:string,size=''){
  if(sort==='name') return [...list].sort((a,b)=>a.name.localeCompare(b.name,'en'))
  if(sort==='fee'){
    const amount=(id:string)=>{const x=baseUSD(quoteFor(id,size));return Number.isFinite(x)?x:Infinity}
    return [...list].sort((a,b)=>amount(a.id)-amount(b.id))
  }
  if(sort==='share') return [...list].sort((a,b)=>(baseSplit(b.id)||0)-(baseSplit(a.id)||0))
  if(sort==='recent') return [...list].sort((a,b)=>dates(b.id).at(-1)!.localeCompare(dates(a.id).at(-1)!))
  const rank=(id:string)=>featured.includes(id)?featured.indexOf(id):featured.length
  return [...list].sort((a,b)=>rank(a.id)-rank(b.id))
}

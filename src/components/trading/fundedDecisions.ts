import { sizes, hasEod, reviewed, routeType, value, type Program } from './fundedDirectory'
import { research, matchesSize } from './fundedMetrics'
import { activationFor, quoteFor, tierList, topstepOptions } from './fundedRules'

export const keyFields=['fee','activation','drawdown','maxLoss','payout'] as const
const reviewInterval=30*86400000
export function termReview(id:string,now=Date.now()){
  const missing=keyFields.filter(k=>!value(id,k))
  const overdue=keyFields.filter(k=>value(id,k)&&now>=Date.parse(reviewed(id,k))+reviewInterval)
  return {missing,overdue}
}
export const modelNote='One fresh purchase or one subscription payment per attempt, then one upfront activation after the final pass. Fees withheld at payout are separate. List prices only. Excludes resets, renewals within an attempt, discounts, taxes, trading fees, data and add-ons.'
export const usd=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2})
const amount=(text:string)=>/^\$([\d,]+(?:\.\d{1,2})?)(?=\s|$|\/month\b)/.exec(text)?.[1]?.replaceAll(',','')
export function attemptCost(id:string,size='',alternate=false){
  if(research[id].legacy||!/^[1-4]$/.test(routeType(id)))return null
  const option=alternate&&id==='topstep'?topstepOptions.find(t=>t[0]===(size||'$50K')):undefined
  if(alternate&&!option)return null
  const entry=option?option[2]+'/month':quoteFor(id,size)
  if(!size&&tierList(entry).length)return null
  const terms=research[id].costTerms
  const once=size&&terms?.activationOnce
  const pass=option?'$0':once?'$'+once:activationFor(id,size)
  // Suppress ranges, non-USD quotes, unclear billing and recurring activation charges.
  if(!/\/month\b|one-time\b/i.test(entry)||/confirm|approx|at launch/i.test(entry)||/\/month|\bmonthly\b|–| to \$| or /i.test(pass))return null
  const fee=Number(amount(entry)), activation=Number(amount(pass))
  if(!Number.isFinite(fee)||!Number.isFinite(activation))return null
  const totals=[1,2,3].map(n=>(Math.round(fee*100)*n+Math.round(activation*100))/100)
  const monthly=entry.includes('/month')
  const tier=size||entry.match(/· (\$[\d.]+[KM])\b/)?.[1]||research[id].plan.match(/\$[\d.]+[KM]\b/)?.[0]||''
  const schedule=terms?.reset
  const rate=typeof schedule==='object'?schedule[tier]:null
  const resetFee=typeof rate==='number'?rate:schedule==='entry'?fee:schedule==='paidMinusFive'?fee-5:null
  const resetAvailable=resetFee!==null?true:rate===false||schedule==='unavailable'?false:null
  return {fee,activation,totals,monthly,alternate,unit:'USD',size:tier,
    resetFee,resetAvailable,resetTracksPurchase:schedule==='paidMinusFive',
    renewal:monthly&&!terms?.renewalUnknown?fee:null,
    deferred:terms?.deferred??null,activationChoice:once?'one-time':null}
}
export function costNote(cost:OptionCost){
  if(cost.deferred)return usd(cost.deferred)+' is deducted from the first non-professional LiveSim withdrawal. Live and professional accounts have separate data fees.'
  if(cost.activationChoice)return 'Uses the '+usd(cost.activation)+' one-time activation option. Monthly activation is a separate choice.'
  if(cost.monthly&&cost.renewal===null)return 'First month only. Renewal price unconfirmed.'
  return ''
}
export type OptionCost=NonNullable<ReturnType<typeof attemptCost>>
export function costOptions(p:Program,size=''){
  return [attemptCost(p.id,size),attemptCost(p.id,size,true)].flatMap(cost=>cost?[{p,cost}]:[])
}
export function allCostOptions(p:Program){
  return sizes.flatMap(size=>matchesSize(p.id,size)?costOptions(p,size):[])
}
// Keep the reason for an exclusion identical in comparisons and the public feed.
export function priceGap(id:string,size:string){
  if(research[id].legacy)return 'Legacy plan'
  if(routeType(id)==='Instant')return 'Instant plan · no evaluation'
  if(!/^[1-4]$/.test(routeType(id)))return 'Different funding path'
  if(!size)return 'Select a size with a published price'
  if(!matchesSize(id,size))return 'No '+size+' quote · size unconfirmed'
  if(attemptCost(id,size))return ''
  const fee=quoteFor(id,size)
  if(!fee)return 'No '+size+' quote'
  if(!/^\$\d/.test(fee))return 'No comparable USD price'
  if(!/\/month\b|one-time\b/i.test(fee))return 'Billing cycle unconfirmed'
  if(!activationFor(id,size))return 'Activation unconfirmed'
  return 'Price or activation needs confirmation'
}
export const noActivation=(cost:OptionCost)=>cost.activation===0&&!cost.deferred
export const defaultFit={budget:'200',size:'$50K',market:'Futures',eod:false,zero:false,nasdaq:false,attempts:1}
export type Fit=typeof defaultFit
export function fitQuestion(input:string):Fit|null {
  const q=input.replace(/(\d),(?=\d{3}\b)/g,'$1')
  const cleaned=q.replace(/\$0(?:\.00)?[ -]+activation/gi,' ')
  const explicit=cleaned.match(/\b(?:under|budget(?: of| is)?|up to|at most|have|spend|afford)\s*:?\s*\$?(\d{1,5}(?:\.\d{1,2})?)\b(?!\s*k\b)|\$(\d{1,5}(?:\.\d{1,2})?)\s+budget\b/i)
  const rest=explicit?cleaned.replace(explicit[0],' '):cleaned
  const size=rest.match(/\b(\d+(?:\.\d+)?)\s*k\b/i)?.[1]||rest.match(/\b([2-9]|\d{2,3})000\b/)?.[1]
  const budget=explicit?.[1]||explicit?.[2]||rest.replace(/\$?\d+(?:\.\d+)?\s*k\b|\$?\b(?:[2-9]|\d{2,3})000\b/gi,' ').match(/\$\s*(\d{1,5}(?:\.\d{1,2})?)\b/)?.[1]
  const nasdaq=/\b(?:m?nq|nasdaq(?:[- ]?100)?)\b/i.test(q)
  const eod=/\b(?:eod|end[ -]of[ -]day)\b/i.test(q)
  const zero=/(?:no|zero|\$0(?:\.00)?|without(?: an?)?)[ -]+activation/i.test(q)
  if(!budget&&!nasdaq||!nasdaq&&!/\b(?:futures|evaluations?|accounts?|plans?|prop firms?|budget)\b/i.test(q))return null
  if(!budget&&!size&&!eod&&!zero||/instant|no eval|without an eval|skip .*challenge/i.test(q))return null
  return {budget:budget||'',size:size?'$'+size+'K':'',market:nasdaq||/futures/i.test(q)?'Futures':/forex|cfd/i.test(q)?'Forex/CFD':/crypto/i.test(q)?'Crypto':'',nasdaq,eod,zero,attempts:Number(q.match(/\b([123]) (?:attempts?|tries)\b/i)?.[1]||1)}
}
export function shortlist(rows:Program[],f:Fit){
  const scope=rows.filter(p=>!research[p.id].legacy&&(!f.market||p.market===f.market)&&/^[1-4]$/.test(routeType(p.id))&&matchesSize(p.id,f.size)&&
    (!f.nasdaq||/\bM?NQ\b/i.test(value(p.id,'instruments')))&&(!f.eod||hasEod(p.id,f.size)))
  const unpriced:Program[]=[]
  const options=scope.flatMap(p=>{
    const costs=f.size?costOptions(p,f.size):allCostOptions(p).filter(x=>!f.eod||hasEod(p.id,x.cost.size))
    if(!costs.length&&(!f.zero||!value(p.id,'activation')||value(p.id,'activation')==='$0'))unpriced.push(p)
    return costs.filter(({cost})=>!f.zero||noActivation(cost))
  }).map(row=>({...row,total:row.cost.totals[f.attempts-1]})).sort((a,b)=>a.total-b.total)
  const eligible=options.filter(x=>!f.budget||x.total<=Number(f.budget))
  return {eligible,unpriced,over:options.length-eligible.length}
}

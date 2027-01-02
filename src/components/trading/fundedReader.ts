import type { Offer } from './AccountCatalog'
import {research} from './fundedMetrics'
import {reviewed, type Program} from './fundedDirectory'
import {lookupNames} from './firmSearch'

type Reference={url:string;date:string;label:string}
export type Reading={question:string;answer:string;limit:string;sources:Reference[];plan?:string;id?:string}
const reference=(label:string,url:string):Reference=>({label,url,date:'2027-01-02'})
export const intro:Reading={
  question:'How do funded trading accounts work?',
  answer:'A prop firm sets a loss limit and rules for earning a payout. Passing an evaluation can lead to a simulated account. A live account may require a separate decision.',
  limit:'Compare the total fees, how far the balance can fall and what qualifies for a first withdrawal. The advertised account size is not cash you can withdraw.',
  sources:[reference('Topstep · Express accounts','https://help.topstep.com/en/articles/8284215-express-funded-account-parameters'),
    reference('Topstep · Live accounts','https://help.topstep.com/en/articles/10657969-live-funded-account-parameters')]
}
export const crypto:Reading={
  question:'Does a crypto prop firm give you real coins to trade?',
  answer:'At Breakout, passing the one-step evaluation leads to another demo account that can qualify for payouts. The simulated balance stays on the platform.',
  limit:'This example covers Breakout only. Check the permitted instruments, equity limits, identity checks and restrictions in your country before paying.',
  sources:[reference('Breakout · Program rules','https://www.breakoutprop.com/program-rules/')]
}
export function profileReading(p:Program):Reading {
  const {plan,metrics,legacy}=research[p.id]
  const sources:Reference[]=[]
  const field=(key:string,label:string)=>{
    const metric=metrics[key]
    if(!metric)return ''
    sources.push({label,date:reviewed(p.id,key),url:metric.source})
    return metric.value.trim().replace(/[.;]+$/,'')
  }
  const loss=field('maxLoss','Maximum loss')
  const rule=field('drawdown','Drawdown')
  const daily=(!rule||!loss)?field('dailyLoss','Daily loss'):''
  const name=p.name
  const risk=loss||rule||daily
  const max=loss.replace(/ · \$50K$/,'')
  const fixed=/^static\b/i.test(rule)
  const simple=loss.match(/^(\d+(?:\.\d+)?)%(?: of (?:initial|starting) balance)?$/)
  const money=loss.match(/^\$([\d,]+)(?: · \$50K)?$/)
  const fifty=money&&(/\$50K\b/.test(plan)||loss.endsWith(' · $50K'))
  const limitValue=money?Number(money[1].replaceAll(',','')):0
  const dayPercent=fixed&&simple&&/^[\d.]+%$/.test(metrics.dailyLoss?.value||'')?field('dailyLoss','Daily loss'):''
  const lines=risk?[
    max?fixed&&simple?'The overall loss limit is fixed at '+simple[1]+'%'+(dayPercent?', with a separate daily limit of '+dayPercent:''):
      money?'The starting loss allowance is $'+number(limitValue):'Maximum loss · '+max:'',
    fixed&&simple&&rule==='Static'?'':rule==='End-of-day trailing'?'The loss floor trails at the end of each day':
      rule==='End-of-day trailing · locks at the starting balance'?'The loss floor moves up at day end and stops at the starting balance':
      rule==='Intraday trailing · includes unrealized gains'?'Open gains can raise the loss floor during the trading day':
      rule?'Drawdown · '+rule:'',
    daily?'Daily limit · '+daily:''
  ]:[field('evaluation','Qualification'),field('days','Trading days')].map((v,i)=>v?(i?'Trading days · ':'Qualification · ')+v:'')
  const example=fifty&&limitValue>0&&limitValue<50000?
    'If the starting balance is $50,000, the initial floor is $'+number(50000-limitValue)+' before any adjustments.':
    fixed&&simple?'For every $10,000 of starting balance, '+simple[1]+'% equals $'+number(Number(simple[1])*100)+'.'+(dayPercent?' The daily limit can be reached first.':''):''
  if(!sources.length)throw Error('No evidence for '+p.id)
  return {id:p.id,plan,question:risk?'Which loss rules apply at '+name+'?':'How do I qualify at '+name+'?',
    answer:lines.filter(Boolean).join('. ')+'.',
    limit:legacy?'Existing accounts only. Check current availability before comparing plans.':example||
      (!loss?'TNI has no confirmed overall loss limit for this plan. Check with the firm before paying.':
      !rule?'Check when the firm recalculates this limit and whether open losses count.':
      /intra.?day|trailing|trail\b/i.test(rule)?'Check when the loss floor moves and whether open gains can raise it.':
      'Check the daily limit separately. Other plans can have different limits.'),
    sources}
}
const number=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:4})
const price=(o:Offer)=> (o.currency==='USD'?'$':o.currency==='EUR'?'€':'')+number(o.price)+(o.currency==='USDT'?' USDT':'')
export const optionLabel=(r:Offer)=>r.plan+(r.variant?' · '+r.variant:'')
export const optionOrder=(a:Offer,b:Offer)=>a.size-b.size||a.price-b.price||optionLabel(a).localeCompare(optionLabel(b))
export function defaultOption(rows:Offer[]){
  const sizes=[...new Set(rows.map(r=>r.size))].sort((a,b)=>Math.abs(a-50000)-Math.abs(b-50000))
  const focus:Record<string,string>={'alpha-funded':'Instant Flex','next-level-funded':'Instant Crown','clarity-traders':'One Step',fundedhero:'1 Step Hero','the-edge-funder':'Standard V2','nys-markets':'Flex (Futures)'}
  return rows.find(o=>o.size===sizes[0]&&o.plan===focus[o.firmId]&&o.status!=='conflict')??rows.find(o=>o.size===sizes[0]&&o.status!=='conflict')??rows.find(o=>o.size===sizes[0])!
}
export function catalogReading(rows:Offer[],active?:Offer):Reading{
  const all=[...rows].sort(optionOrder)
  const r=active??defaultOption(all)
  const peers=all.filter(o=>o.size===r.size&&o.currency===r.currency&&o.billing===r.billing&&o.status!=='conflict'&&!o.promotional&&o.date===r.date)
  const sample=peers.length>1&&peers[0].price!==peers.at(-1)!.price&&r.status!=='conflict'&&!r.promotional&&r.billing
  const interval=r.billing==='monthly'?'monthly':r.billing==='one-time'?'one-time':'listed'
  const compared=sample?[peers[0],peers.at(-1)!]:[r]
  const [low,high]=compared
  const answer=r.status==='conflict'?'Providers disagree on the entry price. Check both quotes before budgeting.':
    sample?'The '+interval+' entry fees range from '+price(low)+' for '+optionLabel(low)+' to '+price(high)+' for '+optionLabel(high)+'.':
    'The '+interval+' entry fee for '+optionLabel(r)+' is listed at '+price(r)+'.'
  const payLater=compared.some(o=>/pay later|pay after|deferred/i.test(optionLabel(o)))
  const sources=compared.map(o=>({url:o.source,date:o.date,label:optionLabel(o)}))
  if(r.status==='conflict')for(const check of r.checks)sources.push({url:check.source,date:check.date,label:'Additional quote'})
  return {question:'What entry fees are listed for '+r.firm+'?',answer,
    id:r.id,plan:number(r.size)+' nominal size'+(sample?' · '+peers.length+' comparable options':''),
    limit:payLater?'A deferred payment may be due after passing. Compare the full activation cost before choosing.':'Catalog prices only. Activation, renewals and resets can change the total. Confirm the current price with the firm.',
    sources}
}
export function searchHint(id:string,name:string){
  const terms=lookupNames[id]
  if(!terms)return
  if(id==='topstep')return 'Searching for “Top Step” or “Topstep X”? Topstep is the firm. TopstepX is its platform. Check the platform rules for the stage you trade.'
  if(id==='apex-trader-funding')return '“Apex Funding” and “Apex Trading” can refer to other businesses. This guide covers Apex Trader Funding. Confirm the provider before comparing fees.'
  if(id==='rzr-funded')return 'Looking for “RZR Funding”? This page covers RZR Funded. Verify the name and provider link before paying.'
  if(id==='the5ers')return 'The scanner groups “The 5ers” and “5ers” under The5ers. Compare the plan name and stage before applying a loss limit.'
  return 'Searching for “'+terms[0]+'”? The scanner lists this firm as '+name+'. Match the plan name and size to the source before comparing terms.'
}

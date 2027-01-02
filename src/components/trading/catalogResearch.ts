import catalogRoutes from './funded-catalog-routes.json'
import names from './funded-aliases.json'
import index from './funded-option-index.json'
import paid from './funded-payouts.json'
import type { Offer } from './AccountCatalog'

export const origin='https://tradingninvestment.com'
export const aliases:Record<string,string>=names
export const byline={'@type':'Person',name:'Kamal Khondkar',url:origin+'/about/#kamal-khondkar'}
export const catalogRoute=(path:string)=>catalogRoutes.find(r=>r.path===path)
export type Brand=typeof catalogRoutes[number]
type Note={question:string;answer:string;label:string;source:string}
const notes:Record<string,Note>={
  'vest-markets':{
    question:'What does instant access change?',
    answer:'Vest lets you skip the evaluation. Identity checks and withdrawal conditions still apply. Each size has its own loss limit, so check the dollar amount you can lose before comparing fees.',
    label:'Vest Markets · Instant access and risk limits',source:'https://www.vestmarkets.com/'},
  'nys-markets':{
    question:'Can a single good day delay a payout?',
    answer:'On Flex Futures, payout method A limits your best day to 40% of cycle profit. For example, a $600 best day requires at least $1,500 of cycle profit to satisfy this rule alone. CFD accounts have separate terms.',
    label:'NYS Markets · Flex Futures objectives',source:'https://nysmarkets.com/help/futures/flex'},
  'alpha-funded':{
    question:'How much profit can you withdraw?',
    answer:'Instant Flex requires a profit buffer after a withdrawal. The maximum loss threshold can rise as the balance grows and stays in place after a payout. Check the remaining room before requesting a transfer.',
    label:'Alpha Funded · Futures Instant Flex',source:'https://faq.alphafunded.com/en/articles/17755959-futures-instant-flex'},
  'clarity-traders':{
    question:'What changes between One Step and Two Step?',
    answer:'One Step has a 10% target and a 6% evaluation drawdown limit. Two Step allows 8% drawdown in evaluation and sets successive targets of 8% and 5%. The daily limits are 4% and 5% respectively.',
    label:'Clarity Traders · Evaluation terms',source:'https://www.claritytraders.com/'},
  'the-edge-funder':{
    question:'When can you request a Standard V2 payout?',
    answer:'The Edge Funder requires $1,000 in profit above the payout threshold on Standard V2. Reaching the threshold alone leaves a further $1,000 to earn. Other eligibility checks still apply.',
    label:'The Edge Funder · Payout requirements',source:'https://theedgefunder.crunch.help/en/4-payouts/how-will-the-payout-process-work'},
  'fundedhero':{
    question:'Do open losses count?',
    answer:'FundedHero includes open losses when testing its forex limits. The maximum loss limit on 1 Step Hero stays tied to the starting balance. On Instant Villain the limit trails, so gains can move the loss floor up.',
    label:'FundedHero · Forex drawdown policy',source:'https://fundedhero.com/rules/what-s-the-drawdown-policy-forex/'},
  'next-level-funded':{
    question:'Why can a profitable trade reduce your room for losses?',
    answer:'Instant Crown tracks the highest equity reached during the day for its 2% daily drawdown rule. Even an unrealized gain can raise that threshold. Check the rules for your exact model before carrying a position.',
    label:'Next Level Funded · Instant Crown FAQ',source:'https://www.nextlevelfunded.com/faqs'}
}
export const noteFor=(id:string)=>notes[id]?{...notes[id],checkedAt:'2027-01-01'}:null
export const transfersFor=(id:string)=>{
  const record=paid.records.find(r=>r.id===(id==='vest-markets'?'vest':id))
  return record?{...record,asOf:paid.asOf,source:'Payout Junction',methodology:paid.methodology}:null
}
export const method='Each option is a plan, size and fee configuration from a dated provider snapshot. Entry fees exclude unlisted costs. The firm’s schedule takes precedence for an exact tier. Conflicting directory quotes stay separate. A blank field means unknown. Prices can change and a listing does not establish current availability.'
export const payoutScope='These are transfers associated with the brand across tracked wallets. Bank payments are outside this dataset. Transfers can include operating expenses and do not establish a plan’s payout rate or future payouts.'
export const unique=<T,>(a:T[])=>[...new Set(a)]
export function sources(rows:Offer[]){
  return unique(rows.flatMap(r=>[r.provider,...r.checks.map(c=>c.provider)])).map(key=>index.providers[key])
}
export const routesWithData=catalogRoutes.map(r=>({firmId:r.id,name:r.title,url:origin+r.path,data:origin+r.path+'programs.json'}))

// Both server renderers register one snapshot. Only the selected firm's rows go to the browser.
const groups=new Map<string,Offer[]>()
export function registerCatalog(data:{options:Offer[]}){
  groups.clear()
  for(const o of data.options){
    if(o.profile)continue
    if(!groups.has(o.firmId))groups.set(o.firmId,[])
    groups.get(o.firmId)!.push(o)
  }
  for(const r of catalogRoutes){
    const rows=groups.get(r.id)
    const summary=index.firms.find(f=>f.id===r.id&&!f.profile)
    if(!rows?.length||rows.length!==summary?.count||rows.some(o=>o.firm!==r.title||!Number.isFinite(o.price)||!Number.isFinite(o.size)||!o.source.startsWith('https://')))throw Error('Review account evidence for '+r.id)
  }
}
export function initialRows(id:string):Offer[]{
  if(typeof document==='undefined')return groups.get(id)??[]
  const raw=document.getElementById('tni-firm-options')?.textContent
  return raw?JSON.parse(raw).filter((r:Offer)=>r.firmId===id):[]
}
export function catalogFeed(firm:Brand){
  const options=groups.get(firm.id)
  if(!options?.length)throw Error('No catalog for '+firm.id)
  const url=origin+firm.path
  const dates=options.map(o=>o.date).sort()
  return {kind:'catalog',firmId:firm.id,firm:firm.title,url,author:byline,methodologyUrl:url+'#fa-methodology',
    optionCount:options.length,programCount:unique(options.map(r=>r.plan)).length,from:dates[0],through:dates.at(-1),
    sources:sources(options),method,
    residency:firm.id==='nys-markets'?{excluded:['US'],scope:'Selected restrictions only',source:'https://nysmarkets.com/about',checkedAt:'2027-01-01'}:null,
    ruleNote:noteFor(firm.id),transfers:transfersFor(firm.id),payoutScope,options}
}

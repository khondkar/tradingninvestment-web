import { simulationNote } from './fundedCostModel'
import { scannerVerification } from './verificationData'
import { kamalResearchAuthor } from '../../research/author'
import { allFields, research } from './fundedMetrics'
import { coreGaps, dates, firmCount, firmSourceName, hrefFor, normalizeEod, reviewed, root, routeType, sizes, type Program } from './fundedDirectory'
import { featured, quoteFor, rulesFor, kinds, topstepOptions } from './fundedRules'
import programs from './funded-programs.json'
import { listingByName, payoutData, payoutFor } from './payoutEvidence'
import { allCostOptions, modelNote, termReview, priceGap } from './fundedDecisions'
import { reviewData, reviewKey } from './reviewEvidence'

export const features = [
  ['usFutures','U.S. futures','Which futures firms can U.S. traders consider?','Start with the residency and access rules below. Citizenship, travel, identity checks and live account approval can change eligibility.'],
  ['instant','Instant funding','Which accounts skip the evaluation?','These plans skip the challenge. You still have to meet the payout rules, and trading may be simulated.'],
  ['zero','No activation fee','Where can I pay $0 after passing?','Check the exact purchase option. Some plans include activation. Others charge a higher entry price for this choice. Subscriptions and resets can still cost money.'],
  ['capacity','Account limits','How many accounts can I hold?','Check the stage and who shares the limit. A household cap includes other traders. A dollar allocation limits combined account size.'],
  ['copying','Copy trading','Can I copy trades between my accounts?','Check the owner, account type, size and platform. Holding multiple accounts alone does not authorize copying trades.'],
] as const
export type Feature=typeof features[number][0]
export const featureFor=(v:string)=>features.find(s=>s[0]===v)
export function featureField(p:Program,feature:Feature){
  if(research[p.id].legacy)return null
  const m=research[p.id].metrics
  if(feature==='usFutures')return p.market==='Futures'&&m.us?'us':null
  if(feature==='instant')return m.evaluation?.value.startsWith('Instant')?'evaluation':null
  if(feature==='zero')return m.activation?.value==='$0'?'activation':m.activationOption?'activationOption':null
  return m[feature]?feature:null
}
export function featureAnswers(p:Program){
  return Object.fromEntries(features.map(([key])=>[key,featureField(p,key)]))
}
export const subjects = [
  ['cost','What will I pay?', ['fee','billing','activation','reset','data']],
  ['payout','When can I withdraw?', ['payout','payoutLimits','split']],
  ['share','Which plans have the highest profit split?', ['split']],
  ['loss','What can fail me?', ['maxLoss','dailyLoss','drawdown']],
  ['pass','Can one big day hurt?', ['consistency','target','days']],
  ['hold','Can I hold overnight?', ['holding','news','restrictions']],
] as const
export type Topic=typeof subjects[number][0]|Feature
export const findTopic=(v:string)=>subjects.find(s=>s[0]===v)
export const topicFor=(s:string):Topic|''=>featureFor(s)?.[0]??findTopic(s)?.[0]??''
const triggers:[Topic,RegExp][]=[
  ['copying',/\b(copy(?:ing)?(?:[ -]trad(?:ing|es?))?|trade copiers?|mirror trades?)\b/i],
  ['capacity',/\b(how many (?:funded |active )*accounts?|(?:max(?:imum)?|multiple|multi)[ -](?:funded )?accounts?|account limits?|account caps?|allocation limits?)\b/i],
  ['zero',/(?:\b(?:no|zero|without(?: an?)?)|\$?0)[ -]activation(?:[ -]fees?)?\b/i],
  ['instant',/\b(?:instant(?: funding| accounts?)?|(?:skip(?: the)?|no|without(?: an?)?)[ -](?:eval(?:uation)?|challenge))\b/i],
  ['usFutures',/\b(?:u\.?s\.?a?|united states|american)\b\.?\s*(?:futures|traders?|residents?)?/i],
  ['hold',/\b(hold|holding|overnight|weekends?|swing)\b/i],
  ['share',/\b(?:(?:highest|higest|hig[h]?st|best|largest)\s+(?:profit(?:s| (?:split|share)s?)?(?! target)|(?:trader |payout )?(?:split|share)s?)|profit (?:split|share)s?|trader share)\b/i],
  ['payout',/\b(payouts?|pay out|withdraw(?:al|als)?|paid|cash out)\b/i],
  ['pass',/\b(big day|best day|consistency|profit target|pass|qualify)\b/i],
  ['loss',/\b(drawdowns?|loss(?:es)?|fail(?:ure)?|breach|lose|risk)\b/i],
  ['cost',/\b(price|costs?|monthly|fees?|pay|activation|resets?|pricing)\b/i],
]
const simplify=(s:string)=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
const names=[...programs].sort((a,b)=>b.name.length-a.name.length)
export function parseRequest(input:string):{query:string;topic:Topic|'';size:string}{
  const amount=input.match(/(?:^|\s)\$?(\d+(?:\.\d+)?)\s*([km])\b|(?:^|\s)\$?(\d{1,3}),?000\b/i)
  const size=amount?'$'+(amount[3]?amount[3]+'K':amount[1]+amount[2].toUpperCase()):''
  const ask=normalizeEod(amount?input.replace(amount[0],' '):input).trim()
  const named=features.find(([,label,q])=>[label,q].some(x=>simplify(x)===simplify(ask)))??subjects.find(([,q])=>simplify(ask)===simplify(q))
  if(named)return {query:'',topic:named[0],size}
  const topic=triggers.find(([,re])=>re.test(ask))?.[0]
  if(!topic)return {query:ask,topic:'',size}
  const text=simplify(ask)
  if(text.includes(' futureify '))return {query:'Futureify'+(text.includes(' direct ')?' Direct':text.includes(' flex ')?' Flex':''),topic,size}
  const firm=names.find(p=>text.includes(simplify(p.name)))
  if(firm){
    if(topic==='instant'&&firm.companyId===firm.id)return {query:programs.find(p=>p.companyId===firm.companyId&&featureField(p,'instant'))?.name??firm.name,topic,size}
    const qualifiers=ask.match(/\b(?:[1-4][ -]?step|futures|forex|eod|intraday|static|direct|instant|flex)\b/gi)??[]
    const extra=qualifiers.filter(s=>!simplify(firm.name).includes(simplify(s)))
    return {query:[firm.name,...extra].join(' '),topic,size}
  }
  const rest=ask.replace(/\b(what|are|is|the|a|an|how|at|do|much|does|it|can|me|i|when|will|my|does|on|to|with|for|in|if|one|and|from|accounts?|plans?|prop|firms?|trading|rules?|get|what's)\b/gi,' ')
  const query=triggers.reduce((s,[,re])=>s.replace(new RegExp(re.source,'ig'),' '),rest).replace(/[?!.,]/g,' ').replace(/\s+/g,' ').trim()
  if(featureFor(topic)||topic==='share'){
    const cleaned=query.replace(/\b(which|where|who|has|gives?|support|allowed|allow|skip|can|without|across|use|limits?|charges?|charge|between|offer|offers|own|require|have|open|funded|traders?|residents?|trades?|accept|pay)\b/gi,' ').replace(/\s+/g,' ').trim()
    return {query:cleaned,topic,size}
  }
  return {query,topic,size}
}
export function proofRequest(input:string){
  const expression=/\b(?:(?:(?:highest|higest|largest|biggest|most|top) )?(?:verified |tracked |on[- ]chain )payouts?|(?:highest|higest|largest|biggest|most|top) payouts?(?! (?:split|share|limit))|payout (?:proof|history|evidence)|proof of payouts?|payout junction|has .*?paid traders|does .*?actually pay)\b/i
  if(!expression.test(input))return
  const listing=listingByName(input.replace(expression,''))
  if(listing)return listing.brand
  const text=simplify(input)
  return names.find(p=>text.includes(simplify(p.name)))?.name??input.replace(expression,' ').replace(/\b(which|what|who|firms?|with|have|show|me|has|for|the|a|of|accounts?|prop)\b|[?!.]/gi,' ').replace(/\s+/g,' ').trim()
}
import { dealData } from './fundedDeals'
export const feedPath=root+'programs.json'
export const dataScope='Each record describes the named plan example. A missing term is unconfirmed. It cannot establish a zero fee or permission to trade. Check the stage, purchase date, size and add-ons with the firm.'
const domain='https://tradingninvestment.com'
export function fundedData(rows:Program[]=programs){
  return {
    version:1, language:'en-US', directory:domain+root, latestTermReview:rows.length?rows.flatMap(p=>dates(p.id)).sort().at(-1):null,
    firmCount:firmCount(rows), programCount:rows.length,
    scope:dataScope, coverage:'coreTerms requires a numeric price (including starting prices), target, drawdown method, maximum loss, profit split, payout terms and at least one documented account failure condition. coreGaps lists missing evidence for this check. A direct account may have no evaluation target. newPurchases is false for discontinued products and null when availability has not been established.',
    fields:Object.fromEntries(allFields),consequenceTypes:kinds,trackedPayouts:payoutData(rows),
    quoteScope:'tierQuotes lists only entry prices explicitly tied to a size. Do not extrapolate to another size, use promotions as recurring prices or include a missing activation fee as zero. Only attemptCosts includes a verified activation amount.',
    customerReviews:reviewData(rows),deals:dealData(rows),
    scenarioMethod:simulationNote+' resetFee is the evaluation reset price at list. resetAvailable and renewal can be unknown (null). deferred is the conditional non-professional LiveSim amount withheld at first withdrawal. A null deferred value means no deduction was modeled. resetTracksPurchase means reset costs $5 less than the price paid. activationChoice identifies the modeled one-time option.',
    attemptCostMethod:modelNote+' Totals correspond to one, two and three attempts respectively. An empty list means no comparable USD scenario. The review flags describe the export date. Recheck terms after 30 days.',
    reviewAsOf:new Date().toISOString().slice(0,10),
    questions:Object.fromEntries(features.map(([key,label,question,note])=>[key,{label,question,note}])),
    answerKey:'Each answerFields entry points to a term with the evidence for this category. Null means no documented match. An activationOption describes a separate purchase path. Check its price independently.',
    programs:rows.map(p=>{
      const {plan,metrics}=research[p.id]
      const gaps=coreGaps(p.id)
      const fee=metrics.fee
      const route=routeType(p.id)
      const tierQuotes=fee?sizes.flatMap(size=>{
        const quote=quoteFor(p.id,size)
        return quote?[{size,quote,source:fee.source,checkedAt:reviewed(p.id,'fee'),exclusion:priceGap(p.id,size)||null}]:[]
      }):[]
      return {programId:p.id,firmId:p.companyId,featuredFirm:featured.includes(p.companyId),name:p.name,market:p.market,plan,
        payoutRecordId:payoutFor(p.id)?.id??null,
        customerReviewId:reviewKey(p),
        review:termReview(p.id),attemptCosts:allCostOptions(p).map(x=>x.cost),
        answerFields:featureAnswers(p),unconfirmedFields:allFields.map(([field])=>field).filter(field=>!metrics[field]),
        url:domain+hrefFor(p),coreTerms:!gaps.length,coreGaps:gaps,newPurchases:research[p.id].legacy?false:null,
        evaluationRequired:route==='Instant'?false:/^[1-4]$/.test(route)?true:null,
        tierQuotes,
        terms:Object.fromEntries(allFields.map(([field])=>[field,metrics[field]?{...metrics[field],sourceName:firmSourceName(p),checkedAt:reviewed(p.id,field)}:null])),
        consequences:rulesFor(p.id).map(r=>({...r,sourceName:firmSourceName(p)})),
        ...(p.id==='topstep'?{pricing:{currency:'USD',unit:'monthly subscription',stage:'Trading Combine',source:metrics.fee.source,checkedAt:reviewed(p.id,'fee'),
          options:topstepOptions.map(([size,a,b])=>({size,standard:Number(a.slice(1)),noActivation:Number(b.slice(1))})),
          activationPerExpressAccount:{standard:Number(metrics.activation.value.match(/\d+/)?.[0]),noActivation:0},excludes:['resets','promotions','taxes','optional data']}}:{}),
      }
    }),
  }
}
export function scannerMetadata(){
  return {'@context':'https://schema.org','@type':'Dataset','@id':domain+root+'#dataset',url:domain+root,
    name:'Funded account fees, evaluation rules and payout conditions',description:firmCount(programs)+' firms and '+programs.length+' programs. '+dataScope,
    creator:{'@type':'Organization',name:'TradingNInvestment',url:domain+'/'},
    author:{'@type':'Person',name:kamalResearchAuthor.name,url:domain+kamalResearchAuthor.url},
    dateModified:scannerVerification.latestObservation,
    subjectOf:{'@type':'WebPageElement',name:'Data verification, sources and methodology',url:scannerVerification.methodologyUrl},
    citation:[...new Set(scannerVerification.sections.flatMap(section=>section.sources.map(s=>s.url)))],
    measurementTechnique:['Review of published program terms by field and stage','Same-tier fee comparisons','Listing-level wallet transfer aggregation','Weighted mean of platform ratings'],
    variableMeasured:[...allFields.map(([,name])=>name),'Tracked wallet transfers in USD','Platform review score'],
    distribution:[{name:'Plan terms and sources',contentUrl:domain+feedPath},{name:'Account options by size and billing cycle',contentUrl:scannerVerification.catalogData}]
      .map(item=>({'@type':'DataDownload',...item,encodingFormat:'application/json'}))}
}

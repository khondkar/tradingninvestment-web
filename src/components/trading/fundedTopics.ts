import { byline,catalogRoute,catalogFeed,routesWithData } from './catalogResearch'
import {intro,crypto,profileReading,catalogReading,searchHint} from './fundedReader'
import guides from './funded-topics.json'
import { analysisFor, reviewIds } from './firmAnalysis'
import { scannerVerification } from './verificationData'
import { firmVerification } from './firmVerification'
import programs from './funded-programs.json'
import { content } from './fundedTopicContent'
import { featureField, fundedData } from './fundedAnswers'
import accountIndex from './funded-option-index.json'
import { differentSize, firmCount, hasEod, hrefFor, orderPrograms, reviewed, root, routeType, value, type Program } from './fundedDirectory'
import { getMetric, research } from './fundedMetrics'
import { baseUSD, quoteFor } from './fundedRules'
import { asOf, methodology, payoutData, payoutFor, payoutWindow, source } from './payoutEvidence'

export { guides }
export type Guide=typeof guides[number]
export const guideFor=(path:string)=>guides.find(x=>x.path===path)
export const guideByKey=(key:string)=>guides.find(g=>g.key===key)!
const domain='https://tradingninvestment.com'

// Explicit exemptions only. Preserve the cited stage and plan in the displayed rule.
const exceptions=new Set(['my-funded-futures','earn2trade','blusky-trading','phidias-propfirm','maven-trading','city-traders-imperium','instant-funding','ment-funding','lark-funding','fundedhive','ftmo-futures','brightfunded-futures','aquafunded-futures','atlas-funded-futures','top-one-trader','atmosfunded','wsfunded','leeloo-trading','futureselite','onefunded','fundednext-instant','fxify','blue-guardian'])
export function guideRows(guide:Guide){
  const rows=programs.filter(p=>{
    if(research[p.id].legacy&&guide.key!=='payouts')return false
    switch(guide.key){
      case 'tier':return ['1','2','3','4'].includes(routeType(p.id))&&Number.isFinite(baseUSD(quoteFor(p.id,'$50K')))
      case 'once':return /\bone-time\b/i.test(value(p.id,'fee'))
      case 'fast':return /\b(?:daily|weekly|on[- ]demand|7 days)\b/i.test(value(p.id,'payout'))&&!/\b(?:weekly|7 days) with (?:an? )?add-on|verify the weekly|bi-weekly|no daily|not daily/i.test(value(p.id,'payout'))
      case 'eod':return hasEod(p.id)
      case 'futures':return p.market==='Futures'
      case 'forex':return p.market==='Forex/CFD'
      case 'instant':case 'zero':case 'copying':return !!featureField(p,guide.key)
      case 'payouts':return !!payoutFor(p.id)
      case 'versus':return p.companyId==='topstep'||p.companyId==='apex-trader-funding'
      case 'daily':return /\bdaily\b/i.test(value(p.id,'payout'))&&!/\b(?:not|no) daily\b/i.test(value(p.id,'payout'))
      case 'cost':return Number.isFinite(baseUSD(quoteFor(p.id,'')))&&!/at launch/i.test(value(p.id,'fee'))
      case 'consistency':return exceptions.has(p.id)&&!!getMetric(p.id,'consistency')
      default:throw new Error('Unknown funded account guide '+guide.key)
    }
  })
  return orderPrograms(rows,['cost','tier'].includes(guide.key)?'fee':'directory',guide.key==='tier'?'$50K':'')
}
export function references(guide:Guide){
  if(guide.key==='payouts')return [source,methodology,payoutWindow('7d').source,payoutWindow('30d').source].map((url,i)=>({url,name:['Payout Junction','Tracking methodology','Last 7 days','Last 30 days'][i],date:asOf.slice(0,10)}))
  const sources=content[guide.key].sources.map(code=>{
    const [id,k]=code.split(':')
    const t=getMetric(id,k)
    if(!t)throw new Error('Missing source '+code)
    return {url:t.source,name:programs.find(x=>x.id===id)!.name,date:reviewed(id,k)}
  })
  const extra=guide.key==='futures'?[
    ['Topstep instruments','https://help.topstep.com/en/articles/8284206-when-and-what-products-can-i-trade'],
    ['Apex Tradovate instruments','https://apextraderfunding.com/help-center/tradovate/tradovate-commission-instruments/'],
    ['CME · NQ','https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.contractSpecs.html'],
    ['CME · MNQ','https://www.cmegroup.com/markets/equities/nasdaq/micro-e-mini-nasdaq-100/specs']
  ]:guide.key==='forex'?[
    ['FundedNext symbols','https://help.fundednext.com/en/articles/8224087-fundednext-tradable-assets-what-can-i-trade-on-fundednext-cfd-accounts'],
    ['FundedNext contract examples','https://help.fundednext.com/en/articles/8607163-what-is-the-pip-or-point-value-in-fundednext']
  ]:[]
  return [...sources.filter((item,i)=>sources.findIndex(x=>x.url===item.url)===i),...extra.map(([name,url])=>({name,url,date:'2026-12-30'})),
    ...(guide.key==='futures'?intro.sources.map(({label:name,url,date})=>({name,url,date})):[])]
}
export function firmPageData(id:string){
  const data=fundedData(programs.filter(p=>p.companyId===id))
  return {...data,verification:firmVerification(data)}
}
export function pageData(path:string){
  const catalog=catalogRoute(path)
  if(catalog){
    const feed=catalogFeed(catalog)
    return {...feed,quickAnswer:catalogReading(feed.options),searchNote:searchHint(catalog.id,catalog.title)}
  }
  const g=guideFor(path)
  if(g){
    const d=fundedData(guideRows(g))
    if(g.key==='payouts')d.trackedPayouts=payoutData(programs)
    const scoped=g.key==='tier'?{programs:d.programs.map(p=>({...p,selectedQuote:{
      size:'$50K',fee:quoteFor(p.programId,'$50K'),source:p.terms.fee?.source,checkedAt:p.terms.fee?.checkedAt,
      scope:differentSize(p.plan,'$50K')?'Entry fee only. Other terms describe the profiled plan.':'Profiled size'
    }}))}:{}
    const copy=content[g.key]
    return {...d,...scoped,url:domain+path,quickAnswer:{question:copy.question,answer:copy.answer,limit:copy.method,
      sources:references(g).map(({name:label,url,date})=>({label,url,date}))},guide:{title:g.title,...copy,sources:references(g),
      next:content[g.key].next.map(k=>domain+guideByKey(k).path)}}
  }
  if(path===root)return {...fundedData(),quickAnswer:intro,cryptoAnswer:crypto,researchIndex:domain+root+'research-index.json',verification:scannerVerification,catalogProfiles:routesWithData,firmReviews:reviewIds.map(id=>({firmId:id,url:domain+root+id+'/',data:domain+root+id+'/programs.json'})),accountCatalog:{
    data:domain+accountIndex.url,asOf:accountIndex.asOf,firmCount:accountIndex.firmCount,optionCount:accountIndex.optionCount,
    firmsWithGuides:accountIndex.profiled,matchingFees:accountIndex.matched,disputed:accountIndex.disputed,
    quotePolicy:'Read the option and its checks together. Prefer provider tni for an exact firm tier. Other providers are dated directories. Never mix fees across records. A conflict excludes the option from catalog totals. Null fees are unknown.',
    scope:'Distinct plan, size and fee configurations. Overlaps with the profiled programs. Do not add these counts or assume a listing is verified.'
  },guides:guides.map(g=>({title:g.title,question:content[g.key].question,url:domain+g.path,data:domain+g.path+'programs.json'}))}
  const firm=programs.find(p=>root+p.companyId+'/'===path)
  if(!firm)return fundedData([])
  const review=analysisFor(firm.companyId)
  const primary=programs.find(p=>p.id===(review?.plan??firm.companyId))!
  return {...firmPageData(firm.companyId),quickAnswer:profileReading(primary),searchNote:searchHint(firm.companyId,firm.name),
    planAnswers:programs.filter(p=>p.companyId===firm.companyId).map(profileReading),...(review?{editorialReview:{...review,url:domain+path,unit:'USD',defaultCase:1,
    cases:review.cases.map((item,index)=>({...item,url:domain+path+'?example='+(index+1)+'#review'}))}}:{})}
}
export function topicSchema(g:Guide,rows:Program[]){
  const url=domain+g.path
  const copy=content[g.key]
  return {'@context':'https://schema.org','@graph':[
    {'@type':'CollectionPage','@id':url,url,author:byline,name:g.title,description:g.description,
      isPartOf:{'@type':'WebSite',name:'TradingNInvestment',url:domain+'/'},
      citation:references(g).map(r=>r.url),mainEntity:{'@id':url+'#programs'}},
    {'@type':'ItemList','@id':url+'#programs',numberOfItems:rows.length,itemListElement:rows.map((p,i)=>({
      '@type':'ListItem',position:i+1,url:domain+hrefFor(p),name:p.name}))},
    {'@type':'Dataset','@id':url+'#data',url,name:g.title,description:firmCount(rows)+' firms and '+rows.length+' plans. '+copy.method,
      creator:{'@type':'Organization',name:'TradingNInvestment',url:domain+'/'},
      distribution:{'@type':'DataDownload',contentUrl:url+'programs.json',encodingFormat:'application/json'}},
    {'@type':'BreadcrumbList',itemListElement:[{name:'Trading',item:domain+'/trading/'},{name:'Funded accounts',item:domain+root},{name:g.label,item:url}]
      .map((item,i)=>({'@type':'ListItem',position:i+1,...item}))}
  ]}
}

export function questionGuide(input:string){
  const q=input.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  if(!q)return
  const exact=guides.find(g=>[g.title,g.label,content[g.key].question].some(s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()===q))
  if(exact)return exact
  const match=[
    ['versus',/\btopstep\b.*\bapex\b|\bapex\b.*\btopstep\b/],
    ['eod',/\beod\b|end of day|intraday (?:trailing|drawdown)|trailing drawdown calculator/],
    ['once',/one time|no monthly|single payment|non recurring/],
    ['fast',/on demand|fast(est)? (?:prop firm )?(payout|withdraw)|weekly (payout|withdraw)|(?:payouts?|withdraw) weekly/],
    ['futures',/\b(m?nq|nasdaq 100|nasdaq futures)\b/],
    ['forex',/\b(gold|xau ?usd|eur ?usd)\b/],
    ['consistency',/(no|without|skip) (?:a |the )?(consistency|best day)/],
    ['daily',/daily (payout|withdraw|reward)|(?:paid|withdraw|payouts?) (daily|every day)/],
    ['copying',/copy trad|trade copier|mirror trad/],
    ['zero',/\b(?:0|no|without|zero) (?:an? )?activation|activation fees? (?:waived|free)/],
    ['instant',/instant (?:fund|account)|no (evaluation|challenge|eval\b)|skip (the )?(challenge|evaluation)/],
    ['payouts',/verified payout|on chain payout|payout (history|proof)|who paid|most payouts/],
    ['tier',/\b50 ?(k|000)\b/],
    ['cost',/cheapest|lowest (entry|price|cost|fee)|cheap funded/],
    ['futures',/futures prop firms?|funded futures accounts?|best (?:prop firms? for )?futures/],
    ['forex',/forex prop firms?|best (?:prop firms? for )?forex/],
  ] as const
  const key=match.find(([,test])=>test.test(q))?.[0]
  return key?guideByKey(key):undefined
}

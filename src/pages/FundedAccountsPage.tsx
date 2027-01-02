import {guideExample} from '../components/trading/fundedScenarios'
import {StartHere} from '../components/trading/StartHere'
import {budgetExample,BudgetLens,readBudget,syncBudget} from '../components/trading/BudgetLens'
import {FeaturedLens,featureDefaults,readSpot,syncSpot,featuredSelection} from '../components/trading/FeaturedLens'
import {ReviewLens,reviewDefaults,readReviews,syncReviews} from '../components/trading/ReviewLens'
import {Payments} from '../components/trading/Payments'
import {Prices} from '../components/trading/Prices'
import {readDirectory,syncDirectory} from '../components/trading/SavedPlans'
import {directoryMatch} from '../components/trading/PlanMatch'
import {ScannerTabs,ScannerWorkspace,RuleAnswers,RuleLink,PlanLinks,readRules,syncRules} from '../components/trading/Discovery'
import {CatalogGuide,BrowseFirms,exactCatalog} from '../components/trading/CatalogGuide'
import {ReadingNote,ScannerIntro} from '../components/trading/FundedReading'
import {profileReading} from '../components/trading/fundedReader'
import {catalogRoute} from '../components/trading/catalogResearch'
import { GuideNavigation, PlanChoices, readScanner, restorePosition, saveScanner, usePlan } from '../components/trading/FundedNavigation'
import { MarketTools, ScannerBar } from '../components/trading/ScannerBar'
import { AccountPaths, AccountQuestions } from '../components/trading/AccountPaths'
import tradingRoutes from '../components/trading/routes.json'
import { Questions, ShortAnswer, FeatureLibrary, FeatureRule } from '../components/trading/FundedAnswers.tsx'
import { featureFor, featureField, parseRequest, proofRequest, scannerMetadata, topicFor, type Topic } from '../components/trading/fundedAnswers'
import { useEffect, useRef, useState, useCallback, useMemo, type MouseEvent } from 'react'
import programs from '../components/trading/funded-programs.json'
import routes from '../components/trading/funded-routes.json'
import { allFields, getMetric, research } from '../components/trading/fundedMetrics'
import { coreGaps, dateLabel, dates, emptyFilters, filterPrograms, firmCount, hrefFor, latest, markets, orderPrograms, reviewed, root, sections, sizes, value, type Filters, type Program } from '../components/trading/fundedDirectory'
import { ProgramComparison, sections as compareTabs, type CompareSection, type ComparisonStart, type SelectedRate } from '../components/trading/ProgramComparison'
import { ComparisonPrompt } from '../components/trading/ComparisonPrompt'
import { AskRules, Rulebook, RuleSummary } from '../components/trading/FundedRulebook'
import { priceSummary, quoteFor, alertLabels, activationFor, tierList, topics as ruleTopics } from '../components/trading/fundedRules'
import { Pricing } from '../components/trading/FundedPricing'
import {Deals,dealDefaults,readDeals,syncDeals} from '../components/trading/DealsLens'

import { priceDefaults, readPriceFilters, updatePriceUrl } from '../components/trading/quickPrices'
import { FundedChart } from '../components/trading/FundedChart'
import { GuideMetadata, OfficialSources, OtherFirms, WorkedExample } from '../components/trading/FundedGuide'
import { kamalResearchAuthor } from '../research/author'
import '../components/trading/FundedGuideLinks.css'
import { AnalysisPanel, ReviewLinks } from '../components/trading/FirmReviewPanel'
import { GuideTransfers } from '../components/trading/FirmTransfers'
import { FirmVerificationNote, ScannerMethodology, ScannerVerificationNote } from '../components/trading/ScannerVerification'
import type { FirmVerification } from '../components/trading/firmVerification'
import { analysisFor } from '../components/trading/firmAnalysis'
import { FundedTests, TestLinks, topstepOptions, initialScenario, validScenario, type ScenarioState } from '../components/trading/FundedTests'
import TradingLinks from '../components/trading/TradingLinks'
import './etf-directory/directory.css'
import './FundedAccountsPage.css'
import {Link as PayoutLink} from '../components/trading/Discovery'
import { PayoutAnswer } from '../components/trading/FundedPayouts'
import { listingByName, type WindowKey } from '../components/trading/payoutEvidence'
import { trendView, type TrendView } from '../components/trading/firmTrends'
import { FundedTopic, GuideLink, GuideMenu } from '../components/trading/FundedTopic'
import { firmPageData, guideByKey, guideFor, questionGuide } from '../components/trading/fundedTopics'
import { featured } from '../components/trading/fundedRules'
import { Stages, ReviewFlag } from '../components/trading/FundedDecisions.tsx'
import { Reviews, ReviewButton, ReviewMethod } from '../components/trading/FundedReviews'
import { reviewSearch } from '../components/trading/reviewEvidence'
import { defaultFit, attemptCost, costNote, allCostOptions, usd, type Fit } from '../components/trading/fundedDecisions'
import guides from '../components/trading/funded-guides.json'
import '../components/trading/ScannerViews.css'
import { ActivationNote, OverviewFigure, OverviewTerms } from '../components/trading/OverviewFigures'
import '../components/trading/ScannerOverview.css'
import '../components/trading/ProgramList.css'
import '../components/trading/FeaturedGuide.css'
import '../components/trading/StartHere.css'
import '../components/trading/Payments.css'
import '../components/trading/Prices.css'
import '../components/trading/ReviewLens.css'
import '../components/trading/FeaturedLens.css'
import '../components/trading/BudgetLens.css'
import '../components/trading/DealsLens.css'
import '../components/trading/ResearchTools.css'
import '../components/trading/Discovery.css'
import { AccountCatalog, CatalogLink, offerDefaults, readOffers, syncOffers, type OfferFilters } from '../components/trading/AccountCatalog'

const sectionsNav=[['all','All programs'],['payouts','Payout analytics'],['match','Find a plan'],['prices','Costs'],['rules','Rules'],['featured','Featured'],['deals','Deals'],['reviews','Firm reviews']] as const
const getSection=(key?:string|null)=>sectionsNav.find(([k])=>key===k)?.[0]??'all'
const notes:Record<string,{question:string}>=guides
function ScannerLinks(){
  return <><a href={root+'?view=match'}>Which plans fit my budget?</a><a href={root+'?view=featured'}>Featured firms</a><a href={guideByKey('payouts').path}>Which firms have verified payouts?</a>
    {['tier','eod','fast','once'].map(k=><a href={guideByKey(k).path} key={k}>{guideByKey(k).label}</a>)}</>
}

const countAdded=programs.filter(p=>p.addedAt).length
const oldest=programs.flatMap(p=>dates(p.id)).sort()[0]
const views={
  Overview:[['fee','Entry fee'],['target','Profit target'],['maxLoss','Max loss'],['split','Trader share']],
  Rules:[],
  Risk:[['drawdown','Drawdown'],['dailyLoss','Daily limit'],['days','Trading days'],['consistency','Consistency']],
  Payouts:[['split','Trader share'],['activation','Activation'],['payout','Eligibility'],['payoutLimits','Payout limits']],
} as const
type View=keyof typeof views
type PickProps={selected:string[];picks:Record<string,SelectedRate>;toggle:(id:string,rate?:SelectedRate)=>void}
const priced=programs.map(p=>allCostOptions(p).length).filter(Boolean)
const evaluated=programs.filter(p=>!research[p.id].legacy&&/^[1-4]\b/.test(value(p.id,'evaluation'))).length
const firmName=(id:string)=>programs.find(p=>p.id===id)!.name
const pretty=(s:string)=>s==='Forex/CFD'?'Forex & CFDs':s
function Pick({p,selected,toggle,full=false}:Omit<PickProps,'picks'>&{p:Program;full?:boolean}){
  const added=selected.includes(p.id)
  return <button type="button" className={full?'fa-pick-full':'pin'} aria-pressed={added} aria-label={(added?'Remove from':'Add to')+' comparison – '+p.name} title={added?'Remove from comparison':'Add to comparison'} onClick={()=>toggle(p.id)}>
    {full?(added?'✓ Selected':'+ Compare'):<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={added?'M4 10l4 4 8-9':'M4 10h12M10 4v12'}/></svg>}
  </button>
}
function programTier(id:string,size:string){
  return size||(research[id].costTerms?.activationOnce?research[id].plan.match(/\$[\d.]+[KM]\b/)?.[0]:'')||(tierList(value(id,'fee')).length&&quoteFor(id,'$50K')?'$50K':'')
}
function OverviewCell({id,field,size,grid,showMissing=false}:{id:string;field:string;size:string;grid:boolean;showMissing?:boolean}){
  const tier=programTier(id,size)
  const raw=field==='fee'?(tier?quoteFor(id,tier):priceSummary(id)):field==='activation'&&tier?activationFor(id,tier):value(id,field)
  const total=!grid&&field==='fee'&&attemptCost(id,tier)
  if(field==='fee'&&size&&!raw)return <span className="fa-muted">No {size} quote</span>
  if(!raw)return <span className="fa-muted" aria-label="Unconfirmed">{showMissing||grid?'Unconfirmed':'—'}</span>
  const fee=field==='fee'
  const main=fee ? raw.split(/ · |; /)[0] : field==='split'&&id==='topstep'?raw.split('.')[0]+' · prior terms may apply':raw
  const extra=fee&&raw.length>main.length?raw.slice(main.length).replace(/^\s*[·;]\s*/,''):''
  if(grid)return <OverviewFigure id={id} field={field} raw={raw} main={main} extra={extra}/>
  return <span title={raw+' · '+dateLabel(reviewed(id,field))}>
    {main}{extra&&<small>{extra}</small>}
      {total&&<small>First pass {usd(total.totals[0])}{total.monthly?' · 1 month':''}{costNote(total)&&' · '+costNote(total)}</small>}
  </span>
}
function FiltersPanel({f,change,reset}:{f:Filters;change:(v:Partial<Filters>)=>void;reset:()=>void}){
  const controls:[Exclude<keyof Filters,'market'|'fresh'|'query'|'core'>,string,readonly (readonly [string,string,...string[]])[]][]=[
    ['rule','Rule or outcome',Object.entries(alertLabels)],
    ['size','Available size',sizes.map(v=>[v,v])],
    ['evaluation','Evaluation',sections],
    ['drawdown','Drawdown',[['static','Static'],['end-of-day','End of day'],['intraday','Intraday'],['trailing','Trailing']]],
    ['split','Initial trader share',[['80','80% or more'],['90','90% or more'],['100','100%']]],
    ['fee','Entry fee',[['priced','Price listed'],['100','Up to $100 USD'],['200','Up to $200 USD'],['500','Up to $500 USD']]],
    ['billing','Billing',[['month','Monthly'],['one-time','One-time']]],
    ['currency','Fee currency',[['$','USD'],['€','EUR'],['£','GBP']]],
  ]
  return <div className="moreFilters" id="fa-filters">
    {controls.map(([key,title,options])=><label key={key}>{title}<select value={f[key]} onChange={e=>change({[key]:e.target.value})}>
      <option value="">Any</option>{options.map(([v,label])=><option value={v} key={v}>{label}</option>)}
    </select></label>)}<button onClick={reset}>Reset all</button>
    <p>With a size selected, price filters require a quote for that size. Other terms describe the named plan example. Missing evidence is never proof of permission.</p>
  </div>
}
function Directory({selected,toggle,open,onFit,picks,onView}:{onView:(name:string)=>void;onFit:(v:ComparisonStart)=>void;open:(e:MouseEvent<HTMLButtonElement>,ids?:string[],alternate?:boolean)=>void}&PickProps){
  const [initial]=useState(()=>{
    const saved=typeof window==="undefined"?undefined:readScanner()
    const params=new URLSearchParams(typeof location==="undefined"?"":location.search)
    const isCatalog=params.get('view')==='prices'&&params.get('catalog')==='1'
    const view=getSection(isCatalog?'prices':saved?.section??params.get('view'))
    const cached=saved&&'scannerSearch' in saved&&typeof saved.scannerSearch==='string'?saved.scannerSearch:
      saved&&'featuredSearch' in saved&&typeof saved.featuredSearch==='string'?saved.featuredSearch:
      saved&&'dealSearch' in saved&&typeof saved.dealSearch==='string'?saved.dealSearch:undefined
    const route=cached&&!isCatalog?new URLSearchParams(cached):params
    const query=view==='prices'?route.get('firms'):view==='deals'?route.get('brand'):
      view==='featured'?route.get('lookup')?.slice(0,120):view==='payouts'?route.get('listing')?.slice(0,100):
      view==='reviews'?route.get('find')?.slice(0,150):''
    const filters:Filters=saved&&!isCatalog?saved.filters:view==='all'?{...readDirectory(route),core:route.get('coverage')==='core'||route.get('dir_core')==='1'}:{...emptyFilters,query:query||'',core:route.get('coverage')==='core'}
    const anchor=typeof location!=="undefined"&&!saved&&['#featured-guides','#daily-example','#eod-example','#verified-payouts'].includes(location.hash)?location.hash.slice(1):''
    const period=view==='payouts'?route.get('period'):null
    return {saved,view,filters,anchor,period,route,isCatalog}
  })
  const {saved:bookmark,route}=initial
  const [f,set]=useState<Filters>(initial.filters)
  const [sort,setSort]=useState(bookmark?.sort??'directory')
  const [view,setView]=useState<View>((bookmark?.view??'Overview') as View)
  const [more,setMore]=useState(!!bookmark?.more),[info,setInfo]=useState(!!bookmark?.info)
  const [detail,setDetail]=useState(bookmark?.detail??'')
  const [scenario,setScenario]=useState(()=>bookmark?validScenario(bookmark.scenario):initialScenario)
  const [topic,setTopic]=useState<Topic|''>(()=>bookmark?topicFor(bookmark.topic):featureFor(route.get('feature')??'')?.[0]??(
    initial.view==='all'||initial.view==='featured'?topicFor(route.get('question')??'')||parseRequest(initial.filters.query).topic:''))
  const [section,setSection]=useState<ReturnType<typeof getSection>>(initial.view)
  const [explore,setExplore]=useState(!!bookmark?.explore||!!initial.anchor&&initial.anchor!=='verified-payouts')
  const update=useCallback((v:Partial<ScenarioState>)=>setScenario(prev=>({...prev,...v})),[])
  const [budgetFit,changeFit]=useState<Fit|undefined>(()=>bookmark?bookmark.budgetFit:initial.view==='match'?readBudget(route):undefined)
  const [prices,setPrices]=useState(()=>initial.view==='prices'?(initial.isCatalog?readPriceFilters(route):bookmark?.prices??readPriceFilters(route)):priceDefaults)
  const [priceKeys,setPriceKeys]=useState<string[]>(()=>initial.view==='prices'?(route.get('plans')||'').split(',').filter(k=>/^[a-z0-9-]{1,90}$/.test(k)).slice(0,4):[])
  const [catalog,setCatalog]=useState<OfferFilters|undefined>(()=>initial.isCatalog?readOffers(route):undefined)
  const [byCount,countBy]=useState(initial.view==='payouts'&&route.get('rank')==='count')
  const [payoutPeriod,setPayoutPeriod]=useState<WindowKey>(initial.period==='7d'||initial.period==='30d'?initial.period:'all')
  const [trends,setTrends]=useState<TrendView>(()=>trendView(route))
  const [expandedBudget,expandBudget]=useState(!!bookmark?.expandedBudget)
  const [reviewId,showReviews]=useState('')
  const [ratings,setRatings]=useState(()=>initial.view==='reviews'?readReviews(route):reviewDefaults)
  const [spot,setSpot]=useState(()=>initial.view==='featured'?readSpot(route):featureDefaults)
  const [ruleSearch,setRuleSearch]=useState(()=>readRules(route))
  const [dealView,setDealView]=useState(()=>initial.view==='deals'?readDeals(route):dealDefaults)
  const [allTerms,expandTerms]=useState(!!bookmark&&'allTerms' in bookmark&&bookmark.allTerms===true)
  useEffect(()=>{
    if(!initial.anchor)return
    const frame=requestAnimationFrame(()=>document.getElementById(initial.anchor)?.scrollIntoView())
    return ()=>cancelAnimationFrame(frame)
  },[initial])
  useEffect(()=>{
    if(bookmark)return restorePosition(bookmark)
  },[bookmark])
  useEffect(()=>{
    const remember=(event:globalThis.MouseEvent)=>{
      const link=event.target instanceof Element?event.target.closest('a'):null
      if(!link||!link.closest('.fa-main')||link.target==='_blank'||link.origin!==location.origin)return
      if(link.hasAttribute('data-scanner-home')||link.getAttribute('href')?.startsWith('#')||link.hasAttribute('download'))return
      if(!link.pathname.startsWith(root)&&!(location.protocol==='file:'&&link.pathname.includes(root))&&!new URL(link.href).searchParams.has('firm'))return
      const row=link.closest<HTMLElement>('.fa-record')
      const payoutLink=link.dataset.scannerRoute==='payouts'&&!link.hasAttribute('aria-current')
      const inCharts=!!link.closest('.np-tabs')
      if(!payoutLink&&(link.closest('.ds-navigation')||link.hasAttribute('data-scanner-route')))return
      if((payoutLink||inCharts)&&(event.button||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||link.hasAttribute('aria-current')))return
      const savedSpot={scannerSearch:location.search,allTerms}
        saveScanner({filters:f,view,sort,more,info,detail,scenario,topic,explore,section,budgetFit,expandedBudget,prices,...savedSpot},row??link,payoutLink||inCharts)
    }
    document.addEventListener('click',remember,true)
    return ()=>document.removeEventListener('click',remember,true)
  },[f,view,sort,more,info,detail,scenario,topic,explore,section,budgetFit,expandedBudget,prices,spot,allTerms])
  const change=(v:Partial<Filters>)=>{
    if(v.query!==undefined){if(section==="deals")setDealView(prev=>({...prev,offer:"",expanded:false}));changeFit(undefined);expandBudget(false);showReviews('')}
    if(v.core!==undefined){
      const url=new URL(location.href)
      if(v.core)url.searchParams.set('coverage','core')
      else url.searchParams.delete('coverage')
      try{history.replaceState(history.state,'',url)}catch{/* Local file previews can restrict URL updates. */}
    }
    set(old=>({...old,...v}));setDetail('')
  }
  const clearSelection=()=>{setDealView(dealDefaults);setRatings(reviewDefaults);setSpot(featureDefaults);expandTerms(false);change(emptyFilters);setSort('directory');setView('Overview');setTopic('');setMore(false);setTrends(false)}
  const reset=()=>{clearSelection();setScenario(initialScenario);setExplore(false);setSection('all')}
  const showPayouts=()=>{clearSelection();setSection('payouts')}
  const proof=proofRequest(f.query)
  const preferences=useMemo(()=>directoryMatch(f.query),[f.query])
  const reviewsQuery=reviewSearch(f.query)
  const deals=section==='deals'
  const comparingPrices=section==='prices'
  const inCatalog=comparingPrices&&!!catalog
  const openCatalog=(query='')=>{
    clearSelection()
    setSection('prices')
    setCatalog(offerDefaults)
    change({query})
  }
  const reviewing=!comparingPrices&&!deals&&(section==='reviews'||(reviewsQuery!==null&&section!=='payouts'))
  const finder=!comparingPrices&&!deals&&!reviewing&&(section==='match'||(!!preferences&&section!=='payouts'))
  const fit=finder?(budgetFit??preferences??defaultFit):undefined
  const exactListing=section==='payouts'?listingByName(proof??f.query):undefined
  const request=exactListing?{query:exactListing.brand,size:'',topic:'' as const}:parseRequest(proof??f.query)
  const matching={...f,query:exactListing?'':request.query,size:request.size||f.size}
  const feature=featureFor(topic)
  useEffect(()=>{
    const url=new URL(location.href)
    if(url.searchParams.get('view')==='match'&&!fit)syncBudget(url.searchParams)
    if(url.searchParams.get('view')==='prices'||comparingPrices)updatePriceUrl(url.searchParams,comparingPrices?prices:undefined,f.query)
    syncOffers(url.searchParams,comparingPrices?catalog:undefined)
    if(comparingPrices&&priceKeys.length)url.searchParams.set('plans',priceKeys.join(','))
    else url.searchParams.delete('plans')
    syncReviews(url.searchParams,reviewing?ratings:undefined,f.query)
    if(fit)syncBudget(url.searchParams,fit)
    syncSpot(url.searchParams,section==='featured'&&!reviewing?spot:undefined,f.query)
    if(feature&&!finder&&!reviewing)url.searchParams.set('feature',feature[0])
    else url.searchParams.delete('feature')
    syncDirectory(url.searchParams,section==='all'?f:undefined)
    if(section==='all')url.searchParams.delete('view')
    else url.searchParams.set('view',section)
    if(section==='payouts'&&payoutPeriod!=='all')url.searchParams.set('period',payoutPeriod)
    else url.searchParams.delete('period')
    if(section==='payouts'&&byCount)url.searchParams.set('rank','count')
    else url.searchParams.delete('rank')
    if(section==='payouts'&&f.query)url.searchParams.set('listing',f.query)
    else url.searchParams.delete('listing')
    if(section==='payouts'&&trends===true)url.searchParams.set('history','1')
    else url.searchParams.delete('history')
    if(section==='payouts'&&typeof trends==='object'){
      url.searchParams.set('trend',trends.firm)
      url.searchParams.set('peer',trends.peer)
    }else{
      url.searchParams.delete('trend')
      url.searchParams.delete('peer')
    }
    if(section==='deals'&&f.query)url.searchParams.set('brand',f.query)
    else url.searchParams.delete('brand')
    syncDeals(url.searchParams,deals?dealView:undefined)
    syncRules(url.searchParams,section==='rules'?ruleSearch:undefined)
    if((section==='all'||section==='featured')&&!finder&&!reviewing&&topic&&!feature)url.searchParams.set('question',topic)
    else url.searchParams.delete('question')
    if(location.href!==url.href)try{history.replaceState(history.state,'',url)}catch{/* File preview. */}
  },[feature,section,finder,reviewing,f.query,comparingPrices,prices,trends,catalog,payoutPeriod,byCount,priceKeys,ratings,spot,budgetFit,dealView,f,ruleSearch,topic])
  const scope=(rows:Program[])=>exactListing?rows.filter(p=>exactListing.programIds.includes(p.id)):section==='featured'?rows.filter(p=>featured.includes(p.companyId)):rows
  const restrict=(rows:Program[])=>feature?rows.filter(p=>featureField(p,feature[0])):rows
  const base=restrict(scope(filterPrograms({...matching,evaluation:''})))
  const candidates=scope(filterPrograms(matching))
  const list=orderPrograms(restrict(candidates),sort,matching.size)
  const pickQuestion=(subject:Topic|'')=>{
    setTrends(false)
    if(section==='payouts'&&subject&&!featureFor(subject))setSection('all')
    setTopic(subject)
    setView(subject==='payout'||subject==='share'?'Payouts':subject==='pass'||subject==='loss'?'Risk':'Overview')
    if(subject==='share')setSort('share')
    change({rule:'',query:[request.query,request.size].filter(Boolean).join(' ')})
  }
  const showPlans=()=>{
    const results=document.getElementById('program-results')
    results?.focus({preventScroll:true})
    results?.scrollIntoView({block:'start'})
  }
  const zone=f.market==='All'||f.market==='Futures'
  const count=Object.entries(f).filter(([k,v])=>!['market','query','fresh','core'].includes(k)&&v).length
  const active=!!(topic||f.query||f.market!=='All'||count||f.fresh||f.core||sort!=='directory')
  const suggested=questionGuide(f.query)??(feature&&feature[0]!=='capacity'?guideByKey(feature[0]==='usFutures'?'futures':feature[0]):undefined)
  const guideOnly=!deals&&section!=='payouts'&&!!suggested&&!list.length
  const planFilters=!!(feature||matching.size||f.market!=='All'||count||f.fresh||f.core)
  const currentView=reviewing?'reviews':finder?'match':section
  useEffect(()=>{onView(currentView)},[currentView,onView])
  useEffect(()=>{
    const page=({rules:'Rules',prices:'Costs',reviews:'Reviews',match:'Budget',deals:'Deals',payouts:'Payouts',featured:'Overview',all:view} as const)[currentView]
    onFit({section:page,size:fit?.size??(comparingPrices?prices.size:matching.size),attempts:fit?.attempts??(comparingPrices?prices.attempts:1),budget:fit?.budget,alternate:fit?.zero??(comparingPrices&&prices.zero),period:currentView==='payouts'?payoutPeriod:undefined})
  },[currentView,view,matching.size,prices,fit,comparingPrices,payoutPeriod,onFit])
  const questions=<>
    {!guideOnly&&(section!=='payouts'||!f.query||candidates.length>0)&&<Questions topic={topic} rows={candidates} select={pickQuestion}/>}
  </>
  const guidesAndTools=<>
    {!active&&section==='all'&&<nav className="fg-quick" aria-label="Cost and risk tools">
      <a href={guideByKey('tier').path}>$50K evaluation costs →</a>
      <a href={guideByKey('eod').path}>EOD vs. intraday calculator →</a>
    </nav>}
    <GuideMenu/>
  </>
  const shortcuts=<>{questions}{guidesAndTools}</>
  const overview=currentView==='all'&&view==='Overview'
  const directory=currentView==='all'
  const onFeatured=currentView==='featured'&&!topic&&!planFilters&&list.some(p=>featured.includes(p.id))
  const toolsOpen=explore||(directory&&zone&&!!scenario.active)
  const tests=zone&&<FundedTests state={scenario} update={update}/>
  const recentFilter=<button className="additions" aria-pressed={f.fresh} onClick={()=>change({fresh:!f.fresh})}>New <b>{countAdded}</b></button>
  const sorter=<div className="sorter"><select aria-label="Sort programs" value={sort} onChange={e=>setSort(e.target.value)}>
    <option value="directory">{directory?'Sort by':'Default'}</option><option value="name">Firm A–Z</option><option value="recent">Updated</option><option value="fee">USD fee ↑</option><option value="share">Share ↓</option>
  </select></div>
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(scannerMetadata()).replace(/</g,'\\u003c')}}/>
    <h1>{deals?'Prop firm deals':directory?'Funded Account Scanner':(currentView==='payouts'||comparingPrices||reviewing||finder||currentView==='rules'||currentView==='featured')?'Funded Account Scanner':'Prop Firm Comparison & Funded Account Scanner'}</h1>
    <div className="directory-meta">
      <div className="asof">{(currentView==='payouts'||comparingPrices||reviewing||finder||deals||currentView==='rules'||currentView==='featured')?<span>Prop firm research</span>:<><b>{firmCount(programs)} {directory?'in-depth profiles':'firm guides'}</b> · {programs.length} {directory?'programs':'reviewed programs'}
        {!inCatalog&&!directory&&<><br/><CatalogLink enter={()=>openCatalog()}/></>}</>}</div>
      <div className="pc-actions">
        <button className="minor" aria-expanded={info} onClick={()=>setInfo(!info)} aria-label="Coverage">ⓘ<span> Coverage</span></button>
        {!inCatalog&&<button className="pc-launch" type="button" onClick={open}>
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="2" y="4" width="6" height="13" rx="1.4"/><rect x="12" y="4" width="6" height="13" rx="1.4"/></svg>
          Compare{selected.length?' ('+selected.length+')':''}
        </button>}
      </div>
    </div>
    {info&&<div className="coverage"><b>What the directory covers</b><p><b>{priced.length} of {evaluated} active evaluation programs</b> have comparable USD pricing across {priced.reduce((a,b)=>a+b,0)} size and fee options. Incomplete prices stay out of rankings. Instant programs and other paths are counted separately.</p><p>Firm profiles can include multiple plans. We count each profiled plan once, regardless of how many sizes it offers. “New” means added to this edition. Reviews span {dateLabel(oldest)} to {dateLabel(latest)}. Check the date beside each source.</p><p>Evaluation paths describe the steps to qualify. Other paths include broker allocation programs. Unconfirmed means the firm’s evaluation structure needs a source. <a href="#fa-methodology">Read the methodology ↓</a></p></div>}
    <ScannerVerificationNote view={currentView} catalog={inCatalog} period={payoutPeriod} trends={trends}/>
    <div className="fa-ask" data-lens={currentView==='all'?undefined:currentView}>
      <ScannerTabs active={currentView} filters={f} fit={fit} plan={onFeatured?featuredSelection(list,spot).current?.p:directory&&list.length===1?list[0]:undefined}/>
      {comparingPrices&&<button type="button" className="pr-browse" onClick={()=>setCatalog(inCatalog?undefined:offerDefaults)}>{inCatalog?'← Cost chart':'All accounts →'}</button>}
      {section!=='match'&&section!=='rules'&&<form role="search" onSubmit={e=>{e.preventDefault()
        if(finder&&fit){clearSelection();setSection('match');changeFit(fit);requestAnimationFrame(()=>document.getElementById('fa-response')?.focus({preventScroll:true}));return}
        if(guideOnly&&!finder&&!reviewing)document.querySelector<HTMLAnchorElement>('#fa-response .fg-answer-link')?.click();else document.getElementById('fa-response')?.focus()}}>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
          <input type="search" placeholder={inCatalog?'Find accounts':comparingPrices?'Search firms':deals?'Find a firm or coupon code':reviewing?'Try Topstep vs Apex':section==='payouts'?'Search payouts by firm':directory?'Find a firm or ask about fees':section==='featured'?'Search featured firms or rules':'Ask about a firm, fee or trading rule'} aria-label={reviewing?'Find reviews by firm':section==='payouts'?'Search payouts by firm':comparingPrices?'Compare prices by firm':deals?'Find a firm or coupon code':directory?'Search firms, fees or rules':'Search firm, plan or platform'} value={f.query} onChange={e=>{
          const query=e.target.value
          if(section==='featured'){setSpot(featureDefaults);expandTerms(false)}
          if(section==='reviews'){setRatings({...reviewDefaults,minReviews:ratings.minReviews});change({query});return}
          if(section==='payouts'){
            setTrends(false);setTopic('');change({query,rule:''});return
          }
            if(deals||comparingPrices){if(comparingPrices&&!inCatalog)setPriceKeys([]);change({query});return}
            if(/^(quick |compare )?(prices|price comparison)$/i.test(query.trim())){
              clearSelection();setSection('prices');return
            }
            if(/\b(deals?|coupons?|promo codes?|discounts?)\b/i.test(query)){
              clearSelection();setSection('deals');change({query});return
            }
          setTrends(false)
          const subject=parseRequest(query).topic
          const lookingForProof=proofRequest(query)!==undefined
          if(lookingForProof)showPayouts()
          change({query,rule:''});setTopic(lookingForProof?'':subject)
          setView(!lookingForProof&&subject==='share'?'Payouts':'Overview')
          if(!lookingForProof&&subject==='share')setSort('share')
        }}/>
        {f.query&&<button type="button" aria-label="Clear search" onClick={()=>{change({query:''});setTopic('');setView('Overview')}}>×</button>}
        <button type="submit" aria-label="Show answers">→</button>
      </form>}
      {currentView==='all'&&<BrowseFirms query={f.query}/>}
      {currentView==='all'&&f.query.trim()&&!exactCatalog(f.query)&&<CatalogLink query={f.query} enter={()=>openCatalog(f.query)}/>}
      {currentView==='all'?<>
        {topic||f.query?null:<div className="fo-shortcuts"><StartHere/>
          <details className="fo-find"><summary>Questions</summary>{questions}</details>
          <button type="button" onClick={showPlans}>See {list.length} {list.length===1?'plan':'plans'} ↓</button>
        </div>}
      </>:null}
    </div>
    {currentView==='all'&&!topic&&<ScannerIntro query={f.query}/>}
    {currentView==='featured'&&<ReviewLinks compact/>}
    {currentView==='all'&&exactCatalog(f.query)?<div id="fa-response" tabIndex={-1}>
      <CatalogLink firm={exactCatalog(f.query)!.id}/>
    </div>:<>
    {section==='rules'?<div tabIndex={-1} id="fa-response"><RuleAnswers current={ruleSearch} update={setRuleSearch} selected={selected} toggle={toggle}/></div>:
    comparingPrices?<div tabIndex={-1} id="fa-response">

      {catalog?<AccountCatalog query={f.query} f={catalog} change={setCatalog} clear={()=>openCatalog()}/>:
        <Prices keys={priceKeys} setKeys={setPriceKeys} programs={programs} filters={prices} compare={open} change={setPrices} query={f.query} clear={clearSelection}/>}
    </div>:
    deals?<div tabIndex={-1} id="fa-response"><Deals query={f.query} filters={dealView} update={setDealView} clear={clearSelection} compare={open} selected={selected} toggle={toggle}/></div>:reviewing?<div tabIndex={-1} id="fa-response"><ReviewLens rows={programs} query={reviewsQuery??f.query} filters={ratings} update={setRatings} clear={()=>{setSection("reviews");clearSelection()}} selected={selected} toggle={toggle}/><ReviewLinks compact/></div>:
    fit?<div tabIndex={-1} id="fa-response"><BudgetLens ownSearch={section==="match"} picks={picks} fit={fit} setFit={changeFit} more={expandedBudget} show={expandBudget} rows={programs} selected={selected} toggle={toggle} exit={reset}/></div>:<>
    <div tabIndex={-1} id="fa-response">
      {section!=='payouts'&&suggested&&<GuideLink guide={suggested} input={f.query}/>}
      {!onFeatured&&!guideOnly&&section!=='payouts'&&(f.query||topic)&&<div className="fa-matches"><span role="status">{feature?'Matching programs':list.length+(list.length===1?' program':' programs')}{request.query?' for “'+request.query+'”':''}{matching.size?' · '+matching.size:''}</span>
        {list.length>0?<button onClick={showPlans}>See results ↓</button>:<button onClick={reset}>Reset filters</button>}
      </div>}
      {guideOnly?null:section==='payouts'?<Payments byCount={byCount} countBy={countBy} rows={list} selected={selected} toggle={toggle} periodChoice={payoutPeriod} onPeriod={setPayoutPeriod} query={request.query} planFilters={planFilters} clear={showPayouts}
        trends={trends} onTrends={next=>{setTrends(next)}} compareShare={request.topic==='share'?()=>pickQuestion('share'):undefined}/>:onFeatured?<FeaturedLens rows={list} spot={spot} update={setSpot} selected={selected} toggle={toggle}/>: (f.query||topic)&&<ShortAnswer rows={list} topic={topic} size={matching.size} onSize={size=>change(request.size?{size,query:request.query}:{size})} months={scenario.months} update={months=>update({months})} choose={id=>change({query:[firmName(id),request.size].filter(Boolean).join(' ')})}/>}
    </div>
    {directory&&!guideOnly&&(topic||f.query)&&<>
      {list.length===1&&!matching.size&&<PlanLinks p={list[0]} includeRules/>}
      <details key={topic+'-'+f.query} className="ds-follow"><summary>More questions about {list.length===1?list[0].name:'these plans'}</summary>{questions}</details>
    </>}
    {currentView==='featured'&&<details className="ds-follow"><summary>Questions &amp; guides</summary>{shortcuts}</details>}
    {onFeatured&&<button className="ft-browse" aria-expanded={allTerms} onClick={()=>expandTerms(!allTerms)}>{allTerms?'Hide program details −':'Explore '+list.length+' '+(list.length===1?'program':'programs')+' across markets +'}</button>}
    {!guideOnly&&section!=='payouts'&&(!onFeatured||allTerms)&&<>
    {section==='all'&&!topic&&!f.query&&<FundedChart rows={base} active={f.evaluation} market={f.market} choose={evaluation=>change({evaluation})}/>}
    <div className="fa-narrow">
      <div className="region" role="group" aria-label="Markets">{markets.map(m=><button key={m} aria-pressed={f.market===m} onClick={()=>change({market:m})}>{m==='Forex/CFD'?'FX/CFD':m} <span>{m==='All'?programs.length:programs.filter(p=>p.market===m).length}</span></button>)}</div>
      {directory&&recentFilter}
      <button className="filters" onClick={()=>setMore(!more)} aria-controls={more?'fa-filters':undefined} aria-expanded={more} aria-label="Filters">Filters{count?' ('+count+')':''} {more?'−':'+'}</button>
      {directory&&sorter}
    </div>
    {more&&<FiltersPanel f={matching} change={v=>{change(v.size!==undefined&&request.size?{...v,query:request.query}:v);if(v.rule){setTopic('');setView('Rules')}}} reset={reset}/>}
    <div className={directory?'fo-options':undefined}>
    <div className="fa-core-filter">
      <button type="button" aria-pressed={f.core} onClick={()=>change({core:!f.core})}>
        <span aria-hidden="true">{f.core?'✓':''}</span> {directory?'Show plans with fees, loss limits and payout rules':'Fees, loss limits & payouts on file'} ({restrict(scope(filterPrograms({...matching,core:true}))).length})
      </button>
      {f.core&&<p className="fa-note">These plans also list a profit target, drawdown method, trader share and at least one account failure rule. Confirm missing terms before paying.</p>}
    </div>
    {!directory&&tests}
    <div className="fa-deeper">
      <button aria-expanded={toolsOpen} aria-controls="fa-explore" onClick={()=>{
        if(directory&&scenario.active)update({active:''})
        setExplore(!toolsOpen)
      }}>{directory?'Guides & calculators':'Firm guides & rule examples'} <span>{toolsOpen?'−':'+'}</span></button>
      <div id="fa-explore" hidden={!toolsOpen}>
        {directory&&<>
          <ReviewLinks/>
          <div className="fo-guides"><CatalogLink enter={()=>openCatalog()}/>{guidesAndTools}</div>
          {tests}
        </>}
        <AskRules active={f.rule} choose={rule=>{change({rule});setTopic('');setView(rule?'Rules':'Overview')}}/>
        {(section!=='all'||topic||f.query)&&<FundedChart rows={base} active={f.evaluation} market={f.market} choose={evaluation=>change({evaluation})}/>}
      </div>
    </div>
    </div>
    <div id="program-results" className="slices" tabIndex={-1}>
      <div className="types" role="group" aria-label="Program metrics">
        {(Object.keys(views) as View[]).map(t=><button key={t} aria-pressed={view===t} onClick={()=>setView(t)}>{t}</button>)}
      </div>
      {!directory&&recentFilter}
    </div>
    <div className="bar">
      <h3 role="status">{list.length} {list.length===1?'program':'programs'}</h3>
      {!directory&&sorter}
      <button className="fa-action" onClick={open}>Compare{selected.length?' ('+selected.length+')':' →'}</button>
    </div>
    {active&&<div className="crumbs">
      {f.core&&<button onClick={()=>change({core:false})}>Fees, loss limits &amp; payouts ×</button>}
      {f.rule&&<button onClick={()=>{change({rule:''});setView('Overview')}}>{alertLabels[f.rule as keyof typeof alertLabels]} ×</button>}
      {f.evaluation&&<button onClick={()=>change({evaluation:''})}>{sections.find(([key])=>key===f.evaluation)?.[1]} ×</button>}
      {count>Number(!!f.evaluation)+Number(!!f.rule)&&<button onClick={()=>setMore(true)}>Edit filters ({count-Number(!!f.evaluation)-Number(!!f.rule)})</button>}
      <button onClick={reset}>Clear all ×</button>
    </div>}
    <p className="fa-note fo-key">{directory?'Choose up to four plans to compare.':'Select + to compare up to four plans. A dash means unconfirmed.'} {view==='Rules'?'Open the guide for all recorded terms. A missing penalty is unconfirmed.':matching.size?'Only the entry fee reflects your '+matching.size+' selection. Other figures use the plan shown.':sort==='fee'?'Monthly and one-time prices are sorted together. Unknown and non-USD fees appear last.':sort==='share'?'Initial shares may be temporary. Check payout conditions.':''}</p>
    <div className={'fa-list'+(directory?' fo-grid':'')+(view==='Rules'?' rules-view':'')}>
      {!directory&&<div className="fa-row fa-labels"><span>Firm / plan</span>{view==='Rules'&&<span>Rule and consequence</span>}{views[view].map(([key,label])=><span key={key}>{label}</span>)}</div>}
      {list.map(p=>{
        const expanded=detail===p.id
        const reviews=<ReviewButton p={p} compact={directory} active={reviewId===p.id} toggle={()=>showReviews(reviewId===p.id?'':p.id)}/>
        const identity=<div className="fa-id"><a href={hrefFor(p)}>{p.name}</a>
          <small><b>{pretty(p.market)}</b> · {research[p.id].plan}</small>
          {!directory&&reviews}<ReviewFlag id={p.id} plain={directory}/>
        </div>
        const expand=<button type="button" className={directory?'fo-details':'fa-expand'} aria-label={directory?(expanded?'Hide details for ':'Details for ')+p.name:'Quick look at '+p.name}
          aria-expanded={expanded} aria-controls={expanded?'terms-'+p.id:undefined} onClick={()=>setDetail(expanded?'':p.id)}>
          {directory?(expanded?'Hide details':'Details'):'⌄'}
        </button>
        return <article className="fa-record" key={p.id} id={'row-'+p.id} tabIndex={-1}>
        {feature&&<div className="fa-match-note"><strong>{p.name} · {feature[1]}</strong><FeatureRule plan={p} feature={feature[0]} size={matching.size}/></div>}
        {directory?<div className="fo-program">
          {identity}
          {view==='Rules'?<RuleSummary p={p} active={f.rule}/>:<dl className={overview?'fo-terms':'fo-terms fo-descriptions'}>
            {views[view].map(([key,label])=><div key={key} className={'fa-cell fa-val-'+key}>
              <dt>{key==='split'?'Your profit share':key==='maxLoss'?'Maximum loss':label}</dt>
              <dd><OverviewCell id={p.id} field={key} size={matching.size} grid={overview} showMissing/></dd>
            </div>)}
          </dl>}
          {overview&&<ActivationNote cost={attemptCost(p.id,programTier(p.id,matching.size))}/>}
          {reviews}
          <Pick p={p} selected={selected} toggle={toggle} full/>
          {expand}
        </div>:<div className="fa-row">
          <Pick p={p} selected={selected} toggle={toggle}/>
          {identity}
          {view==='Rules'&&<RuleSummary p={p} active={f.rule}/>}
          {views[view].map(([key,label])=><div key={key} className={'fa-cell fa-val-'+key}><small>{label}</small><OverviewCell id={p.id} field={key} size={matching.size} grid={overview}/></div>)}
          {expand}
        </div>}
        {reviewId===p.id&&<Reviews p={p} full/>}
        {view==='Payouts'&&<PayoutAnswer id={p.id} compact/>}
        {expanded&&<div className="fa-inline" id={'terms-'+p.id}><RuleLink p={p}/>{overview&&<OverviewTerms id={p.id}/>}<RuleSummary p={p} active={view==='Rules'?'payout':f.rule} quick/></div>}
      </article>})}
    </div>
    {!list.length&&<div className="noresults"><strong>{exactListing&&!exactListing.programIds.length?'This source listing has no scanner plan yet.':'No plans match these filters.'}</strong><button onClick={reset}>Show all programs</button></div>}
    {<nav className="ds-links" aria-label="More payout research"><PayoutLink to={{view:'payouts',query:'view=payouts'}}>Explore payout analytics →</PayoutLink></nav>}
    </>}
    </>}
    </>}
  </>
}

function TopstepPricing(){
  return <details className="fa-prices"><summary>Compare Topstep monthly prices</summary>
    <table><thead><tr><th>Size</th><th>Standard</th><th>No activation fee</th></tr></thead>
    <tbody>{topstepOptions.map(r=><tr key={r[0]}>{r.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table>
    <p>Standard adds $149 per Express account after passing. Prices exclude promotions and optional data. <a href={getMetric('topstep','fee').source}>Pricing source ↗</a></p>
  </details>
}

// Emphasize a leading figure without changing the source text or dropping conditions.
function GuideFigure({text}:{text:string}){
  const lead=text.match(/^(?:From )?(?:[$€£][\d,.]+(?:\/month)?|\d+(?:\.\d+)?%(?: (?:or|then) \d+(?:\.\d+)?%)?)(?= |$)/)?.[0]
  if(!lead)return <b>{text}</b>
  const detail=text.slice(lead.length)
  return <div className="fa-figure">
    <strong>{lead}</strong>
    {detail.startsWith(' · ')?<><span className="fa-separator"> · </span>{detail.slice(3)}</>:detail}
  </div>
}

function Profile({firm,verification,selected,toggle,openPlan,featuredGuide}:{firm:Program;verification:FirmVerification;openPlan:(e:MouseEvent<HTMLButtonElement>,id:string)=>void;featuredGuide:boolean}&PickProps){
  const active=usePlan(firm.id)
  const review=analysisFor(firm.id)
  const primary=review?.plan??firm.id
  const family=programs.filter(p=>p.companyId===firm.id).sort((a,b)=>Number(b.id===primary)-Number(a.id===primary))
  const total=family.reduce((n,p)=>n+Object.keys(research[p.id].metrics).length,0)
  const newest=family.flatMap(p=>dates(p.id)).sort().at(-1)!
  const current=family.find(p=>p.id===active)??family[0]
  const transfers=<GuideTransfers family={family} active={active}/>
  const byline=<span>By <a rel="author" href={kamalResearchAuthor.url}>{kamalResearchAuthor.name}</a></span>
  const reviewedOn=review?<span>Review dated <time dateTime={review.date}>{dateLabel(review.date)}</time></span>:<span>{total} documented terms</span>
  const checked=<span>Latest term check <time dateTime={newest}>{dateLabel(newest)}</time></span>
  const sources=<a href="#fa-references">Official sources ↓</a>
  const verificationNote=<FirmVerificationNote verification={verification}/>
  const heading=<>
    <h1 id="firm-overview">{firm.name} {review?'review':'account rules'}</h1>
    {featuredGuide?<div className="fa-byline">
      {byline}{checked}
      <details className="fa-guide-checks">
        <summary>Sources</summary>
        <div>{reviewedOn}{sources}</div>
        {verificationNote}
      </details>
    </div>:<>
      <div className="fa-intro">{byline} · {reviewedOn} · {checked} · {sources}</div>
      {verificationNote}
    </>}
  </>
  const planLinks=<nav className="fa-guide-links" aria-label="Explore this plan">
    <a href={'#'+current.id+'-example'}>{notes[current.id].question} ↓</a>
    <a href={'#rules-'+current.id}>Trading rules ↓</a>
    {featuredGuide?<CatalogLink firm={firm.id}/>:<a href={'#rules-'+current.id+'-pay'}>Payout terms ↓</a>}
  </nav>
  return <><GuideNavigation firm={firm} plan={current.id}/><article>
    <GuideMetadata family={family} verification={verification}/>
    {featuredGuide?<header className="fa-guide-heading">{heading}</header>:heading}
    <ReadingNote data={profileReading(current)} brand={{id:firm.id,name:firm.name}}/>
    {!featuredGuide&&<><CatalogLink firm={firm.id}/><PlanChoices family={family} active={active}/>{planLinks}{transfers}</>}
    {family.map(p=>{
      const id=p.id

      const headline=['fee','target','maxLoss','split','dailyLoss','drawdown','evaluation'].filter(k=>value(id,k)).slice(0,4)
      const stamps=dates(id)
      const src=getMetric(id,'evaluation')?.source??getMetric(id,'target')?.source??getMetric(id,'fee')?.source??Object.values(research[id].metrics)[0].source
      const gaps=coreGaps(id)
      return <section key={id} id={'program-'+id} hidden={!!active&&active!==id} className="fa-profile">
        <div className="fa-profiletop">
          <div className="kicker">{pretty(p.market)} · {p.name}</div>
          {featuredGuide&&current.id===id&&<PlanChoices family={family} active={active} compact/>}
          <h2>{research[id].plan}</h2>
          <div className="fa-summary">{headline.map(k=>{
            const text=k==='fee'?priceSummary(id):value(id,k)
            const label=allFields.find(([field])=>field===k)?.[1]
            const topic=featuredGuide&&ruleTopics.find(([, ,keys])=>keys.some(field=>field===k))
            return <div key={k}>
              <small>{topic?<a href={'#rules-'+id+'-'+topic[0]}>{label}<span aria-hidden="true"> ↘</span></a>:label}</small>
              {featuredGuide?<GuideFigure text={text}/>:<b>{text}</b>}
            </div>
          })}</div>
          {!research[id].legacy&&gaps.includes('fee')&&<p className="fa-note">Entry price unconfirmed for this plan. Check the fee with the firm before comparing costs.</p>}
          <div className="fa-actions">
            {featuredGuide?<button type="button" className="fa-pick-full" aria-pressed={selected.includes(id)} onClick={()=>toggle(id)}>
              {selected.includes(id)?'✓ Shortlisted':'+ Shortlist'}
            </button>:<Pick p={p} selected={selected} toggle={toggle} full/>}
            <button className="fa-action" onClick={e=>openPlan(e,id)}>{featuredGuide?'Compare plan':'Compare programs'} →</button>
            <a href={src} target="_blank" rel="noopener noreferrer">Official terms ↗</a>
          </div>
        </div>
        {stamps[0]<latest&&<p className="fa-note">Some terms were checked {dateLabel(stamps[0])}. Check the date beside each rule before relying on it.</p>}
        {featuredGuide&&current.id===id&&planLinks}
        {review&&id===review.plan&&<AnalysisPanel id={firm.id}/>}
        {featuredGuide&&current.id===id&&transfers}
        <Pricing p={p}/>
        <ReviewFlag id={p.id}/>
        {featuredGuide?<section className="fa-stages">
          <h3 className="fa-stage-title">Account stages</h3>
          <Stages p={p}/>
        </section>:<Stages p={p}/>}
        <Reviews p={p} full/>
        <Rulebook p={p}/>
        <WorkedExample id={id}/>
        <TestLinks id={id}/>

        {id==='topstep'&&<TopstepPricing/>}

      </section>
    })}
    <details id="fa-references" className="fa-guide-sources"><summary>All official sources for {firm.name}</summary><OfficialSources family={family}/></details>
    {featured.includes(firm.id)&&<a className="fa-guide-return" href={root+'?view=featured&spotlight='+firm.id}>See {firm.name} in the scanner →</a>}
    <OtherFirms firm={firm}/>
  </article></>
}
export default function FundedAccountsPage({path=root}:{path?:string}){
  const [barView,setBarView]=useState('all')
  const [homeVisit,setHomeVisit]=useState(0)
  const guide=guideFor(path)
  const example=guideExample(path)
  const catalogPage=catalogRoute(path)
  const firm=programs.find(p=>p.id===p.companyId&&path===root+p.id+'/')
  const firmInfo=useMemo(()=>firm&&firmPageData(firm.id),[firm])
  const [selected,setSelected]=useState<string[]>([]),[ready,setReady]=useState(false)
  const [comparisonFit,setComparisonFit]=useState<ComparisonStart>({section:'Overview'})
  const [picks,savePicks]=useState<Record<string,SelectedRate>>({})
  const [directTab,setDirectTab]=useState<CompareSection>()
  const [compare,setCompare]=useState(false),[warn,setWarn]=useState(false)
  const lastButton=useRef<HTMLButtonElement|null>(null)
  const [anchor,setAnchor]=useState<HTMLButtonElement|null>(null)
  const [pickSecond,setPickSecond]=useState(false)
  useEffect(()=>setAnchor(null),[barView,homeVisit])
  const opener=useRef<HTMLButtonElement|null>(null)
  const chosen=selected.map(id=>programs.find(p=>p.id===id)!)
  useEffect(()=>{
    const route=guide??catalogPage??routes.find(r=>r.path===path)??tradingRoutes.find(r=>r.path===root)!
    document.title=route.metaTitle+(path===root?' | TNI':' | TradingNInvestment')
    let description=document.querySelector('meta[name="description"]')
    if(!description){description=document.createElement('meta');description.setAttribute('name','description');document.head.append(description)}
    description.setAttribute('content',('metaDescription' in route&&route.metaDescription)||route.description)
    let c=document.querySelector('link[rel="canonical"]')
    if(!c){c=document.createElement('link');c.setAttribute('rel','canonical');document.head.append(c)}
    c.setAttribute('href','https://tradingninvestment.com'+path)
    if(!firm&&location.hash==='#featured-guides')document.getElementById('featured-guides')?.scrollIntoView()
  },[path])
  useEffect(()=>{
    try{
      const saved=JSON.parse(sessionStorage.getItem('tni-funded-rates')??'{}') as Record<string,SelectedRate>
      if(saved&&typeof saved==='object')savePicks(Object.fromEntries(Object.entries(saved).filter(([id,q])=>programs.some(p=>p.id===id)&&q&&typeof q.alternate==='boolean'&&sizes.includes(q.size)&&attemptCost(id,q.size,q.alternate))))
      const ids=JSON.parse(sessionStorage.getItem('tni-funded-compare')??'[]')
      if(Array.isArray(ids))setSelected([...new Set(ids.filter((id):id is string=>typeof id==='string'&&programs.some(p=>p.id===id)))].slice(0,4))
    }catch{/* Session storage may be disabled. */}
    const url=new URL(location.href)
    const tab=url.searchParams.get('compare')?.toLowerCase()
    const direct=tab==='1'?'Overview':compareTabs.find(s=>s.toLowerCase()===tab)
    if(direct){
      setDirectTab(direct)
      setCompare(true)
      url.searchParams.delete('compare')
      history.replaceState(history.state,'',url)
    }
    setReady(true)
  },[])
  useEffect(()=>{if(ready)try{sessionStorage.setItem('tni-funded-compare',JSON.stringify(selected));sessionStorage.setItem('tni-funded-rates',JSON.stringify(picks))}catch{/* Keep in memory. */}},[ready,selected,picks])
  function toggle(id:string,rate?:SelectedRate){
    setAnchor(lastButton.current)
    if(!selected.includes(id)&&selected.length>=4){setWarn(true);return}
    setWarn(false)
    const remove=selected.includes(id)&&(!rate||picks[id]?.size===rate.size&&picks[id]?.alternate===rate.alternate)
    const next={...picks}
    if(remove||!rate)delete next[id]
    else next[id]=rate
    savePicks(next)
    setSelected(old=>remove?old.filter(x=>x!==id):old.includes(id)?old:[...old,id])
  }
  function clear(){setWarn(false);setSelected([]);savePicks({})}
  function open(e:MouseEvent<HTMLButtonElement>,ids?:string[],alternate?:boolean){
    setAnchor(null)
    // A direct cost simulation has its own single-plan view.
    setPickSecond(!ids?.length)
    opener.current=e.currentTarget
    if(ids?.length){setSelected(ids);savePicks(Object.fromEntries(ids.map(id=>[id,{size:comparisonFit.size??'',alternate:id==='topstep'&&!!alternate}])))}
    if(alternate!==undefined)setComparisonFit(v=>({...v,alternate}))
    setWarn(false)
    setCompare(true)
  }
  function openPlan(e:MouseEvent<HTMLButtonElement>,id:string){
    if(!selected.includes(id)&&(featuredGuide||!selected.length)){
      if(selected.length>=4){setWarn(true);return}
      setSelected([id,...selected])
    }
    open(e)
  }
  function close(){setCompare(false);setDirectTab(undefined);opener.current?.focus({preventScroll:true})}
  function changeSelection(ids:string[]){
    setSelected(ids)
    savePicks(old=>Object.fromEntries(Object.entries(old).filter(([id])=>ids.includes(id))))
  }
  const scenario:ComparisonStart={...comparisonFit,selections:picks,
    section:directTab??comparisonFit.section,direct:!!directTab,
    alternate:picks.topstep?.alternate??comparisonFit.alternate}
  const props={selected,toggle,open,picks}
  const featuredGuide=!!firm&&(featured.includes(firm.id)||!!analysisFor(firm.id))
  // A guide uses its ordinary canonical link. On the scanner itself, reset
  // the workspace without clearing the reader's comparison or saved plans.
  function goHome(e:MouseEvent<HTMLElement>){
    if(catalogPage||firm||guide||e.button!==0||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    const link=e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a[data-scanner-home]'):null
    if(!link||link.pathname!==location.pathname)return
    try{
      history.pushState({scannerVisit:(history.state?.scannerVisit??0)+1},'',link.href)
    }catch{return}
    e.preventDefault()
    setCompare(false)
    setDirectTab(undefined)
    setBarView('all')
    setHomeVisit(n=>n+1)
    requestAnimationFrame(()=>{
      window.scrollTo({top:0,behavior:'instant'})
      document.querySelector<HTMLElement>('.fa-way .fa-home')?.focus({preventScroll:true})
    })
  }
  return <div id="fa-start" className="tni-market-layout fa-layout">
    <aside className="tni-market-sidebar"><p>TRADING</p><nav aria-label="Trading sections"><ScannerLinks/><TradingLinks active={root}/></nav></aside>
    <main data-tni-revision="2027-01-02" data-tni-research="data" data-tni-calculators={path===root?"budget":example?.key??"none"} id="tni-fund-study" className="fa-main" data-featured-guide={featuredGuide?'':undefined} onClick={goHome}
      onClickCapture={e=>{lastButton.current=e.target instanceof Element?e.target.closest('button'):null}}>
      <ScannerBar view={barView} article={firm?.name??guide?.label??catalogPage?.title} sections={sectionsNav}>
        <ScannerLinks/><TradingLinks active={root}/>
      </ScannerBar>
      <div className="etfApp" key={homeVisit}>
        <div className="fa-research-row">
          {firm||catalogPage?<span>Before you trade</span>:<AccountPaths path={path}/>}
          <MarketTools/>
        </div>
        {catalogPage?<CatalogGuide key={path} brand={catalogPage}/>:<>
        {firm&&firmInfo?<Profile {...props} firm={firm} verification={firmInfo.verification} featuredGuide={featuredGuide} openPlan={openPlan}/>:guide?<FundedTopic {...props} guide={guide}/>:<ScannerWorkspace><Directory {...props} onFit={setComparisonFit} onView={setBarView}/></ScannerWorkspace>}
        {firm&&<GuideMenu/>}
        {!firm&&!guide&&<FeatureLibrary rows={programs}/>}
        <AccountQuestions path={path}/>
        {!guide?<ScannerMethodology firmInfo={firmInfo} ready={ready}/>:<section id="fa-methodology">
          <h2>Sources and methodology</h2>
          <ReviewMethod/>
          <p>“Check again” marks entry, activation, drawdown, maximum loss and payout terms last reviewed 30 or more days ago. This is a reminder to verify the rule, not evidence of a change. The budget finder counts one new USD purchase per attempt plus activation after the last pass. It excludes incomplete quotes, optional extras and discounts.</p>
          <p><a href={path+'programs.json'} type="application/json">Program data and sources (JSON) ↓</a> · Each term includes its source and review date. A null value means unconfirmed.</p>
          <p>Each row covers one plan or option. A single firm may offer several. TNI records selected public terms from firm websites and help centers. Use the dated links in each profile to verify current rules. Coverage is selective and the directory order is not a ranking.</p>
          <details><summary>What is a hard breach or a soft breach?</summary><p>A hard breach ends an attempt or funding eligibility. A soft breach can mean a lockout or a recorded strike. Repeated events can end an account. A payout condition can delay withdrawal while trading continues. TNI labels an outcome only when a firm describes it. These categories can overlap and rules can change with the stage, add-on or purchase date.</p></details>
          <details><summary>Which fees and sizes are comparable?</summary><p>Compare the same account size and billing period. “Price listed” includes USD, EUR and GBP. Choosing a size narrows the fee filter to matching quotes. Without a size we use the first quoted base price. Other terms and comparison columns always refer to the profiled example. Entry prices may exclude activation, data, resets, taxes or add-ons. An account labeled $50K can have a much smaller loss limit. Axi Select requires personal funds.</p></details>
          <details><summary>How are evaluation paths and payouts counted?</summary><p>Steps are qualifying phases. Instant programs skip evaluation. Other paths include staged broker allocations. A missing rule is unconfirmed. Profit share applies to eligible amounts only. Passing an evaluation may lead to simulated trading. Check eligibility, drawdown, consistency and withdrawal limits before purchasing.</p></details>
          <details><summary>What does a source confirm?</summary><p>Links document what a firm published on the date shown. We do not audit solvency, guarantee payouts or assign ratings. Terms can change. Evaluation fees can be lost.</p></details>
        </section>}
        </>}
        <details className="tn-answer" id="funded-evidence">
          <summary>How to verify these numbers</summary>
          <p data-tni-method="">We match fees and trading rules to the named plan and account size. Each source has its own review date. Tracked payments come from Payout Junction where available.</p>
          <p data-tni-limitations="">Terms can change. Missing fees are unknown. A tracked transfer cannot establish how likely a trader is to receive a payout. Verify eligibility and payout conditions directly with the firm.</p>
          {example&&<p><a data-tni-example={example.key} href={path+"?"+new URLSearchParams(example.inputs)+"#example-"+example.key}>{example.label}</a> · <output data-tni-result={example.key}>{example.result}</output></p>}
          {path===root&&<p>For two $50K futures evaluation attempts and one activation, the list-price comparison finds <output data-tni-result="budget">{budgetExample(programs).result}</output>. <a data-tni-example="budget" href={root+'?'+new URLSearchParams(budgetExample(programs).inputs)+'#fa-response'}>Open the $200 budget example</a></p>}
          <a href={path+'programs.json'}>Download the programs and sources (JSON)</a>
        </details>
        {compare&&<ProgramComparison start={scenario} chosen={chosen} change={changeSelection} close={close}
          pickSecond={pickSecond&&chosen.length===1}/>}
        {!!chosen.length&&<ComparisonPrompt names={chosen.map(p=>p.name)} trigger={anchor} warning={warn} clear={clear} compare={open}/>}
      </div>
    </main>
  </div>
}

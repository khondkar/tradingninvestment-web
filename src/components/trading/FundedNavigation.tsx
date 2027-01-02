import { useEffect, useState } from 'react'
import programs from './funded-programs.json'
import { emptyFilters, root, type Filters, type Program } from './fundedDirectory'
import { featured } from './fundedRules'
import { analysisFor } from './firmAnalysis'
import { payoutFor } from './payoutEvidence'
import { research } from './fundedMetrics'
import './FundedNavigation.css'
import type { ScenarioState } from './FundedTests'
import type { Fit } from './fundedDecisions'
import type { PriceFilters } from './quickPrices'

const bookmarkKey='tni-scanner-position-v1'
export const returnPath=root+'#scanner-return'
type LocationState = {
  filters:Filters
  sort:string
  view:string
  more:boolean
  info:boolean
  detail:string
  scenario:ScenarioState
  explore:boolean
  topic:string
  section?:string
  budgetFit?:Fit
  prices?:PriceFilters
  expandedBudget?:boolean
}
type Bookmark = LocationState & { y:number; anchor:string; offset:number; expanded:string[] }

export function saveScanner(state:LocationState,anchor:HTMLElement|null,historyOnly=false){
  const expanded=Array.from(document.querySelectorAll<HTMLDetailsElement>('.fa-main details[open][id]'),e=>e.id)
  const bookmark:Bookmark={...state,y:window.scrollY,anchor:anchor?.id??'',offset:anchor?.getBoundingClientRect().top??0,expanded}
  if(!historyOnly)try{sessionStorage.setItem(bookmarkKey,JSON.stringify(bookmark))}catch{/* Storage can be disabled. */}
  try{history.replaceState({...history.state,tniScanner:bookmark},'')}catch{/* Browser back still works. */}
}

export function readScanner(fromResults=false):Bookmark|undefined{
  try{
    const fromGuide=fromResults||location.hash==='#scanner-return'
    const raw=fromGuide?JSON.parse(sessionStorage.getItem(bookmarkKey)??'null'):history.state?.tniScanner
    if(!raw?.filters||!Number.isFinite(raw.y)||!Number.isFinite(raw.offset)||!Array.isArray(raw.expanded))return
    if(!Object.keys(emptyFilters).every(k=>typeof raw.filters[k]===typeof emptyFilters[k as keyof Filters]))return
    if(!['Overview','Rules','Risk','Payouts'].includes(raw.view))return
    return raw
  }catch{return}
}

export function restorePosition(saved:Bookmark){
  for(const id of saved.expanded){
    const el=document.getElementById(id)
    if(el instanceof HTMLDetailsElement)el.open=true
  }
  const url=new URL(location.href)
  if(url.hash==='#scanner-return')url.hash=''
  if(saved.filters.core)url.searchParams.set('coverage','core')
  else url.searchParams.delete('coverage')
  try{history.replaceState({...history.state,tniScanner:undefined},'',url)}catch{/* Restricted file URL. */}
  let cancelled=false
  const frame=requestAnimationFrame(()=>{
    if(cancelled)return
    const target=document.getElementById(saved.anchor)
    const top=target?target.getBoundingClientRect().top+scrollY-saved.offset:saved.y
    window.scrollTo({top,behavior:'instant'})
    target?.focus({preventScroll:true})
  })
  return ()=>{cancelled=true;cancelAnimationFrame(frame)}
}

export function GuideNavigation({firm,plan=firm.id}:{firm:Program;plan?:string}){
  const index=featured.indexOf(firm.id)
  const adjacent=(n:number)=>programs.find(p=>p.id===featured[n])
  const prev=adjacent(index-1),next=adjacent(index+1)
  return <div className="fa-guide-nav" role="navigation" aria-label="Guide navigation">
    <a className="fa-return" href={'#rules-'+plan}>Trading rules</a>
    <a className="fa-jump-pay" href={payoutFor(plan)?'#payouts-'+plan:'#rules-'+plan+'-pay'}>Payouts</a>
    {index>=0?<div className="fa-nearby">
      {prev&&<a href={root+prev.id+'/'} aria-label={'Previous guide, '+prev.name} title={prev.name}><span aria-hidden="true">‹</span> Prev</a>}
      <small aria-label={'Featured guide '+(index+1)+' of '+featured.length}>{index+1} / {featured.length}</small>
      {next&&<a href={root+next.id+'/'} aria-label={'Next guide, '+next.name} title={next.name}>Next <span aria-hidden="true">›</span></a>}
    </div>:<a href={root+'?view=featured'}>Featured guides</a>}
  </div>
}

// The static page includes every plan. After hydration one plan is shown at a time.
// Existing program, rule and worked-example links still open the relevant plan.
export function usePlan(companyId:string){
  const [active,setActive]=useState('')
  useEffect(()=>{
    const family=programs.filter(p=>p.companyId===companyId).sort((a,b)=>b.id.length-a.id.length)
    let frame=0
    function sync(){
      const key=location.hash.slice(1)
      const reviewPlan=key==='review'||key==='review-question'?analysisFor(companyId)?.plan:undefined
      const p=family.find(({id})=>id===reviewPlan || key==='program-'+id || key==='payouts-'+id || key===id+'-example' || key==='rules-'+id || key.startsWith('rules-'+id+'-'))
      setActive(current=>p?.id??(key&&current?current:analysisFor(companyId)?.plan??companyId))
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(key==='fa-references'){
          const sources=document.getElementById(key)
          if(sources instanceof HTMLDetailsElement)sources.open=true
          sources?.scrollIntoView()
        }else if(key==='firm-transfers'||(p&&key==='payouts-'+p.id)){
          document.getElementById('firm-transfers')?.scrollIntoView({block:'start'})
        }else if(p){
          const el=document.getElementById(key)
          if(el instanceof HTMLDetailsElement)el.open=true
          const choices=key.startsWith('program-')?document.getElementById('fa-plans'):null
          ;(choices&&choices.tagName!=='DETAILS'?choices:el)?.scrollIntoView({block:'start'})
        }else if(!key)window.scrollTo({top:0,behavior:'instant'})
      })
    }
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',sync)}
  },[companyId])
  return active
}

export function PlanChoices({family,active,compact=false}:{family:Program[];active:string;compact?:boolean}){
  if(family.length<2)return null
  const choices=<div className="fa-plan-choices" id={compact?undefined:'fa-plans'} role="navigation" aria-label="Choose a plan">
    {family.map(p=><a key={p.id} href={'#program-'+p.id} aria-current={p.id===(active||family[0].id)?'step':undefined}>
      {research[p.id].plan.replace(/^FTMO Challenge · /,'')}
    </a>)}
  </div>
  if(!compact)return choices
  return <details id="fa-plans" className="fa-switch-plan" onClick={e=>{
    if(e.target instanceof Element&&e.target.closest('a')&&!e.ctrlKey&&!e.metaKey)e.currentTarget.open=false
  }}>
    <summary>Change plan</summary>
    {choices}
  </details>
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { root } from './fundedDirectory'
import { readScanner, returnPath } from './FundedNavigation'
import { useAccountBar } from './useAccountBar'
import './ScannerBar.css'

const marketTools=[
  {key:'outlook',label:'Market outlook',product:'Prediction Lab',href:'https://app.tradingninvestment.com/prediction-lab',
    icon:'M3 4v16h18M6 15l4-5 4 3 6-8m-5 0h5v5'},
  {key:'news',label:'Market news',product:'News Agent',href:'https://app.tradingninvestment.com/live/news',
    icon:'M6 6H3v12a2 2 0 0 0 4 0V3h14v15a2 2 0 0 1-2 2H5M11 7h6m-6 4h6m-6 4h4'}
] as const

// Keep the reader's scanner tab, filters and comparison open while researching.
export function MarketTools({compact=false}:{compact?:boolean}){
  return <nav aria-label={compact?'Market tools':'Before you trade'} className={compact?'fa-tools-menu':'fa-market-tools'}>
    {marketTools.map(tool=><a key={tool.key} href={tool.href} data-market-tool={tool.key}
      target="_blank" rel="noopener" aria-label={tool.label+' · '+tool.product+' (opens in a new tab)'}>
      {!compact&&<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={tool.icon}/></svg>}
      <span>{tool.label}{!compact&&<small>{tool.product}</small>}</span>
      <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 12.5l9-9m-8 0h8v8"/></svg>
    </a>)}
  </nav>
}

export function ScannerHome({compact=false,programs=false}:{compact?:boolean;programs?:boolean}){
  return <a className={compact?'fa-home fa-home-icon':'fa-home'} data-scanner-home="" href={root} aria-label={programs?'Back to Programs':'Scanner home'} title={compact?'Scanner home':undefined}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
      <path d={programs?'M20 12H4m7-7-7 7 7 7':'M3 10 12 2.9 21 10v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z'}/>
    </svg>{!compact&&(programs?'Programs':'Scanner home')}
  </a>
}

type BarProps={
  article?:string
  view:string
  sections:ReadonlyArray<readonly [string,string]>
  children:ReactNode
}

export function ScannerBar({article,view,sections,children}:BarProps){
  const bar=useAccountBar()
  const menu=useRef<HTMLDetailsElement>(null)
  const [resume,setResume]=useState(false)
  const names:Record<string,string>={all:'Programs',match:'Find a plan',prices:'Costs',payouts:'Payout analytics',reviews:'Reviews'}
  const tools=sections.map(([key,name])=>({key,name:names[key]??name}))
  const label=article||tools.find(t=>t.key===view)?.name||'Programs'
  useEffect(()=>{
    if(article)setResume(!!readScanner(true))
    const outside=(event:Event)=>{
      if(menu.current?.open&&event.target instanceof Node&&!menu.current.contains(event.target))menu.current.open=false
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  },[article])
  return <div className="fa-top fa-way" ref={bar} data-resume={resume||undefined}>
    <ScannerHome programs={!article&&view==='payouts'}/>
    <span className="fa-where" aria-live="polite" title={label}>{label}</span>
    {!article&&<div id="fa-quick"/>}
    {resume&&<a className="fa-resume" href={returnPath} aria-label="Back to results">
      <span aria-hidden="true">←</span> <span className="fa-back-words">Back to </span>results
    </a>}
    <details className="fa-sections" ref={menu} onKeyDown={e=>{
      if(e.key==='Escape'&&e.currentTarget.open){
        e.currentTarget.open=false
        e.currentTarget.querySelector('summary')?.focus({preventScroll:true})
      }
    }}>
      <summary aria-label="Sections">
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M3 5h14M3 10h14M3 15h14"/>
        </svg><span>Sections</span>
      </summary>
      <div className="fa-section-sheet" onClick={e=>{
        if(e.target instanceof Element&&e.target.closest('a')&&menu.current)menu.current.open=false
      }}>
        <nav aria-label="Jump to a scanner section">
          {tools.map(({key,name})=><a key={key} aria-current={!article&&view===key?'page':undefined}
            href={key==='all'?root+'#program-results':root+'?view='+key}>{name}</a>)}
        </nav>
        <div className="fa-local-jumps">
          <a href="#fa-start" onClick={e=>{
            e.preventDefault()
            bar.current?.querySelector<HTMLElement>('.fa-home')?.focus({preventScroll:true})
            window.scrollTo({top:0,behavior:'instant'})
          }}>Top of this page ↑</a>
          <a href="#fa-methodology">Sources &amp; methods</a>
        </div>
        <MarketTools compact/>
        <details><summary>More guides and tools</summary>{children}</details>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/trading/">Trading</a> › <a href={root} data-scanner-home="">Funded accounts</a></nav>
      </div>
    </details>
  </div>
}

import {useEffect,useRef,useState} from 'react'
import {publicLab} from '../../../components/home/homeLinks'
import {createTabHover} from '../../../components/research/tabHover'
import {Icon,useDismiss} from './ChartTools'
import {date,money,pc,readSelection,studyUrl} from './study.mjs'

const groupNames={returns:'Returns',risk:'Risk & recovery',portfolio:'Portfolio',strategy:'Strategy Lab',trading:'Trading Lab',reference:'Reference'}
function jump(href,replace=false,holdNav=false){
 // Let the study align the selected panel once, after it becomes visible.
 const oldURL=location.href
 if(location.hash!==href)window.history[replace?'replaceState':'pushState'](window.history.state,'',href)
 const change=new HashChangeEvent('hashchange',{oldURL,newURL:location.href})
 change.holdSpyNav=holdNav
 window.dispatchEvent(change)
}
const panelLinks='.sr-nav a[href^="#"],.sr-back[href^="#"]'
const selectors=':is(.sr-periods,.sr-legend,.sp-groups,.sp-ranges,.sp-layout,.tq-switch) button[aria-pressed]'
const primary=e=>!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey
function useTabPress(){
 const pressed=useRef(null)
 // Only reversible, in-page view changes react on mouse down. Touch waits
 // for a tap, preserving scroll. Links out of the study stay native.
 return {
  onPointerDown(e){
   pressed.current=null
   if(!e.isPrimary||e.pointerType!=='mouse'||!primary(e))return
   const tab=e.target.closest(panelLinks+','+selectors)
   if(!tab||tab.matches(':disabled,[aria-disabled=true]'))return
   pressed.current=tab
   if(tab.matches(panelLinks)){
    if(tab.matches('.sr-nav > a[aria-current]')&&location.hash===tab.hash&&tab.closest('[data-pinned]'))return
    jump(tab.hash,false,tab.matches('.sr-nav > a')&&matchMedia('(min-width:731px)').matches)
   }
   else tab.click()
  },
  onPointerCancel(){pressed.current=null},
  onClickCapture(e){
   if(!primary(e))return
   const tab=e.target.closest(panelLinks+','+selectors)
   if(!tab)return
   if(e.detail>0&&pressed.current===tab){
    pressed.current=null
    e.preventDefault()
    e.stopPropagation()
   }else if(tab.matches(panelLinks)){
    e.preventDefault()
    jump(tab.hash)
   }
  }
 }
}
function useCompact(maxWidth=730){
 const [small,size]=useState(false)
 useEffect(()=>{
  const mq=matchMedia('(max-width: '+maxWidth+'px)')
  const apply=()=>size(mq.matches)
  apply();mq.addEventListener('change',apply)
  return()=>mq.removeEventListener('change',apply)
 },[maxWidth])
 return small
}

function ResearchApps({ticker}){
 const outlook=ticker+' outlook'
 const arrow=<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
 return <div className="sr-apps" role="group" aria-label={ticker+' research apps'}>
  <a className="sr-outlook" href={publicLab+'?ticker='+encodeURIComponent(ticker)} target="_blank" rel="noopener"
    aria-label={'Prediction Lab — open the '+outlook+' in a new tab'}>
  <svg className="sr-app-mark" width="31" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
   <path d="M14 12Q23 10 29 3V21Q23 14 14 12Z" fill="currentColor" opacity=".1"/>
   <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 18L7 12L10 15L14 12"/>
    <path d="M14 12Q23 10 29 3M14 12Q23 14 29 21" strokeWidth="1.7" strokeDasharray="2 3"/>
   </g>
   <circle cx="14" cy="12" r="2.4" fill="currentColor"/>
   <circle cx="29" cy="3" r="1.9" fill="currentColor"/>
   <circle cx="29" cy="21" r="1.9" fill="currentColor"/>
  </svg>
   <span>Prediction Lab<small>{outlook}</small></span>{arrow}
  </a>
  <a className="sr-news" href="https://app.tradingninvestment.com/live/news" target="_blank" rel="noopener"
    aria-label="News Agent — open market news in a new tab">
   <svg className="sr-app-mark" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true">
    <path d="M19 21H5a2 2 0 0 1-2-2V4h14v15a2 2 0 0 0 4 0V9h-4M7 9h6M7 13h6M7 17h3"/>
   </svg>
   <span>News Agent<small>Market news</small></span>{arrow}
  </a>
 </div>
}

function Navigation({active,compact,apps,routes,symbol}){
 const [mode,show]=useState('')
 const menu=useDismiss(mode,()=>show(''))
 const timeout=useRef(0)
 const narrow=useCompact(319)
 const entries=routes.slice(0,!compact?6:narrow?3:4)
 const clear=()=>clearTimeout(timeout.current)
 const more=!entries.some(r=>r.id===active)
 const bar=useRef(null)
 const [hover]=useState(createTabHover)
 const browsing=useRef(false)
 // Wait for a resting mouse. Travelling across tabs, touching the screen
 // or pressing a modifier to open a separate tab never follows a link.
 function preview(e){
  const link=e.currentTarget
  if(compact||e.pointerType!=='mouse'||e.buttons||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||
     link.hasAttribute('aria-current')||mode==='pin')return hover.cancel()
  hover.move(link,e.clientX,e.clientY,()=>{
   if(link.hasAttribute('aria-current')||document.hidden)return
   jump(link.hash,browsing.current,true)
   browsing.current=true
  })
 }
 useEffect(()=>{
  const stop=()=>{hover.cancel();browsing.current=false}
  const outside=e=>{if(browsing.current&&!bar.current?.contains(e.target))stop()}
  const events=['keydown','blur','wheel','pointerdown','popstate']
  events.forEach(name=>window.addEventListener(name,stop,{capture:true,passive:true}))
  window.addEventListener('pointermove',outside,{passive:true})
  return()=>{stop();window.removeEventListener('pointermove',outside);events.forEach(name=>window.removeEventListener(name,stop,true))}
 },[hover])
 useEffect(()=>{
  const nav=bar.current
  const place=()=>{
   const tab=nav.querySelector(':scope > a[aria-current]')
   if(!tab){nav.style.setProperty('--line-opacity','0');return}
   const pad=parseFloat(getComputedStyle(tab).paddingLeft)
   nav.style.setProperty('--line-x',tab.offsetLeft+pad+'px')
   nav.style.setProperty('--line-width',tab.offsetWidth-2*pad+'px')
   nav.style.setProperty('--line-opacity','1')
   nav.dataset.line='ready'
  }
  place()
  const observer=new ResizeObserver(place)
  observer.observe(nav)
  nav.querySelectorAll(':scope > a').forEach(a=>observer.observe(a))
  return()=>observer.disconnect()
 },[active,compact,narrow])
 useEffect(()=>{
  const close=()=>show('')
  window.addEventListener('hashchange',close)
  return()=>{clear();window.removeEventListener('hashchange',close)}
 },[])
 return <nav aria-label={symbol+" research"} className="sr-nav sr-ui" ref={bar}
  onPointerLeave={hover.cancel}>
  {entries.map(r=><a key={r.id} href={r.href} aria-current={r.id===active?'location':undefined}
   onPointerMove={preview} onPointerLeave={hover.cancel} onPointerCancel={hover.cancel}
   onMouseEnter={()=>{if(mode==='hover')show('')}}>{r.name}</a>)}
  <div className="sr-actions">
   {!compact&&apps}
   <div className="sr-all" ref={menu}
   onPointerEnter={e=>{clear();if(e.pointerType==='mouse'&&!mode)show('hover')}}
   onPointerLeave={()=>{if(mode==='hover')timeout.current=setTimeout(()=>show(''),180)}}>
   <button type="button" aria-expanded={!!mode} aria-controls={symbol.toLowerCase()+"-contents"} data-active={more}
    onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();show('pin');requestAnimationFrame(()=>menu.current?.querySelector('a')?.focus())}}}
    onClick={()=>{clear();show(mode==='pin'?'':'pin')}}>
    {!compact&&<Icon name="grid" size={16}/>}{compact?'More':'All tools'} <Icon name="drop" size={15}/>
   </button>
   <div id={symbol.toLowerCase()+"-contents"} className="sr-directory" hidden={!mode} onFocus={()=>show('pin')}>
    {Object.keys(groupNames).map(topic=><div key={topic}><b>{groupNames[topic]}</b>
     {routes.filter(r=>r.topic===topic).map(r=><a key={r.id} href={r.href} onClick={()=>show('')} aria-current={active===r.id?'location':undefined}>
       <strong>{r.name}</strong><span>{r.hint}</span></a>)}
    </div>)}
   </div>
   </div>
  </div>
 </nav>
}
export function ToolHeader(){return null}
export {useCompact,useTabPress,primary,jump,ResearchApps}

export function StudyToolbar({symbol,title,series,details,compact,where,active,apps,routes,copyView,copied}){
 const last=series.rows.at(-1),before=series.rows.at(-2)
 return (
   <div className="sr-toolbar">
   <div className="sr-mast sr-ui">
    <a href="/" className="sr-brand"><img src="/favicon.svg" width="29" height="29" alt="" aria-hidden="true"/>TradingNInvestment</a>
    <a className="sr-quote" href={'#'+symbol.toLowerCase()+(where==='quote'?'-growth':'-quote')}>
     <span>{symbol}</span> <b>{money(last[1],2)}</b> <strong style={{color:last[1]<before[1]?'#b33550':'#00775e'}}>{pc((last[1]/before[1]-1)*100)}</strong>
     <span className="sr-asof">{date(last[0])} close</span><small>{date(last[0])} close</small><Icon name="chart" size={17}/>
    </a>
   </div>
   <div className="sr-head sr-ui">
    <h1>{title}</h1>
    <div className="sr-meta">{details}
     {compact&&where!=='compare'&&apps}
     <button aria-label="Copy this research view" title="Copy this research view" onClick={copyView}>{copied?'Copied':<Icon name="link" size={19}/>}</button>
    </div>
   </div>
   <Navigation active={active} symbol={symbol} routes={routes} compact={compact} apps={apps}/>
   </div>
 )
}

// The overview and tool panels share one URL, scroll position and sticky navigation.
export function useStudyLocation({history,overview,byId,resolveHash,prefix,path,boardReady=true,defaultRecovery=2,onFollow,onRestore,intent}){
 const [selection,set]=useState(()=>readSelection(history,''))
 const [where,route]=useState('holdings'),[active,highlight]=useState('holdings')
 const [horizon,setHorizon]=useState(1)
 const [recoveryBasis,setRecovery]=useState(defaultRecovery)
 const [copied,copy]=useState(false)
 const prev=useRef('holdings')
 const main=overview.includes(where)||where==='other'
 const tool=!main&&where!=='quote'
 const viewUrl=chosen=>studyUrl(chosen,location.search,location.hash,path)
 const option=(key,v)=>{
   const url=new URL(location.href)
   url.searchParams.set(key,v)
   window.history.replaceState(window.history.state,'',url)
 }
 const adjust=n=>{setHorizon(n);option('hold',n)}
 const changeRecovery=k=>{setRecovery(k);option('recovery',k===2?'total':'price')}
 const select=patch=>{
   const chosen={...selection,...patch}
   set(chosen);intent?.({type:'selection'});copy(false)
   window.history.replaceState(window.history.state,'',viewUrl(chosen))
 }
 useEffect(()=>{
  let frame,release,fade
  const toolbar=document.querySelector('.sr-toolbar')
  const nav=toolbar.querySelector('.sr-nav')
  // Keep the tabs under the mouse while browsing from the top of the article.
  // Once the reader scrolls, let the masthead slide away with the content.
  function pinHeader(top,navTop){
   toolbar.style.setProperty('--hold-top',top+'px')
   toolbar.dataset.pinned='true'
   const origin=scrollY
   const move=()=>{
    const distance=scrollY-origin
    if(distance>=navTop||distance<0)release()
    else toolbar.style.setProperty('--hold-top',top-distance+'px')
   }
   release=()=>{
    window.removeEventListener('scroll',move)
    window.removeEventListener('resize',release)
    delete toolbar.dataset.pinned
    toolbar.style.removeProperty('--hold-top')
    release=null
   }
   window.addEventListener('scroll',move,{passive:true})
   window.addEventListener('resize',release)
  }
  const follow=event=>{
   const holdNav=event?.holdSpyNav
   const {top:navTop,bottom:offset}=nav.getBoundingClientRect()
   const mastTop=toolbar.firstElementChild.getBoundingClientRect().top
   const keepHeader=holdNav&&navTop>parseFloat(getComputedStyle(nav).top)+2&&navTop<=innerHeight*.45
   if(!keepHeader)release?.()
   const id=resolveHash()
   onFollow?.(id)
   route(id);highlight(id)
   cancelAnimationFrame(frame)
   if(!location.hash)return
   // The static article may already have scrolled to a reference heading.
   // Wait until React reveals the requested tool before aligning the viewport.
   let retries=0
   frame=requestAnimationFrame(function align(){
    const requested=document.getElementById(location.hash.slice(1))
    const target=id==='nested'||id==='other'?requested:
     overview.includes(id)?(requested?.closest('.sr-story,.sr-reference')?requested:document.getElementById(prefix+id)):document.getElementById(prefix+'workspace')
    if(['#article','#board'].includes(location.hash))window.scrollTo({top:0,behavior:'instant'})
    else if(target){
     if(target.tagName==='DETAILS')target.open=true
     if(!target.getClientRects().length&&retries++<15){
      frame=requestAnimationFrame(align)
      return
     }
     if(keepHeader){
      release?.()
      window.scrollBy({top:target.getBoundingClientRect().top-offset,behavior:'instant'})
      pinHeader(mastTop,navTop)
     }else target.scrollIntoView({block:'start',behavior:'instant'})
     if(event&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      fade?.cancel()
      fade=target.animate([{opacity:.62},{opacity:1}],{duration:230,easing:'ease-out'})
     }
    }
   })
  }
  const restore=event=>{
   if(onRestore?.(event)===false)return
   const params=new URLSearchParams(location.search)
   const n=Number(params.get('hold'))
   setHorizon(Number.isInteger(n)&&n>0&&n<=history.filter(r=>!r.partial).length?n:1)
   const basis=params.get('recovery')
   setRecovery(basis==='price'?1:basis==='total'?2:defaultRecovery)
   set(readSelection(history,location.search))
   follow()
  }
  restore()
  window.addEventListener('hashchange',follow)
  window.addEventListener('popstate',restore)
  return()=>{cancelAnimationFrame(frame);release?.();fade?.cancel();window.removeEventListener('hashchange',follow);window.removeEventListener('popstate',restore)}
 },[history])
 useEffect(()=>{
  if(!main)return
  const items=overview.map(id=>[id,document.getElementById(prefix+id)])
  const update=()=>{
   const edge=Math.max(120,document.querySelector('.sr-nav').getBoundingClientRect().bottom+4)
   const key=items.filter(([,el])=>el&&el.getBoundingClientRect().top<=edge).at(-1)?.[0]??'holdings'
   highlight(key);prev.current=key
  }
  update()
  window.addEventListener('scroll',update,{passive:true})
  return()=>window.removeEventListener('scroll',update)
 },[main,boardReady])
 async function copyView(){
  const url=new URL(viewUrl(selection),location.href)
  if(main&&byId[active])url.hash=byId[active].href
  try{await navigator.clipboard.writeText(url.href);copy(true);setTimeout(()=>copy(false),1800)}
  catch{window.prompt('Copy this study link',url.href)}
 }
 return {selection,set,select,where,active,main,tool,horizon,adjust,recoveryBasis,changeRecovery,copied,copyView,prev,option}
}

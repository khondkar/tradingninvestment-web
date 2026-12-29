import {useEffect,useRef,useState,cloneElement} from 'react'
import {publicLab} from '../../../components/home/homeLinks'
import {createTabHover} from '../../../components/research/tabHover'
import {Growth} from './Growth'
import Exposure from './Exposure'
import {StudyContext} from './context'
import {Years,Recovery,Versus} from './Sections'
import {Icon,useDismiss} from './ChartTools'
import {ObservationDates} from './ResearchTables'
import {date,money,pc,readSelection,studyUrl} from './study.mjs'
import {routes,byId} from './researchLinks.mjs'
import './study.css'
import './next.css'
import './guide.css'
import './etf.css'
import './crisis.css'

const overview=['holdings','growth','years','recovery-study','versus','chart-data','return-drawdown-recovery-faq-heading']
const groupNames={returns:'Returns',risk:'Risk & recovery',portfolio:'Portfolio',strategy:'Strategy Lab',trading:'Trading Lab',reference:'Reference'}
const aliases={
 'price-return':'dividend-adjusted-return','inflation-adjusted-return':'dividend-adjusted-return',
 'tab-0':'dividend-adjusted-return','tab-1':'recovery','tab-2':'drawdown',
 'annual-returns':'years','return-measures':'growth','year-table':'years',
 'return-drawdown-recovery-historical-statistics':'dividend-adjusted-return',
 'return-drawdown-recovery-period-returns':'dividend-adjusted-return',
 'trading-lab':'trade-plan','strategy-lab':'custom-backtest','simulation-chart':'chart-data',
 'total-table':'years','real-table':'years','total-chart':'years','real-chart':'years','price-chart':'years'
}
function resolveHash(){
 const value=location.hash.slice(1)
 if(value==='intro')return 'quote'
 if(value==='benchmark-comparison-heading')return 'compare'
 const id=value.replace(/^spy-/,'')
 if(byId[id])return id
 if(aliases[id])return aliases[id]
 if(value==='article'||value==='board'||!value)return 'holdings'
 if(document.getElementById(value)?.closest('[data-tqqq-panel]'))return 'nested'
 return 'other'
}
function jump(href,replace=false,holdNav=false){
 // Let the study align the selected panel once, after it becomes visible.
 const oldURL=location.href
 if(location.hash!==href)window.history[replace?'replaceState':'pushState'](window.history.state,'',href)
 const change=new HashChangeEvent('hashchange',{oldURL,newURL:location.href})
 change.holdSpyNav=holdNav
 window.dispatchEvent(change)
}
const panelLinks='.sr-nav a[href^="#spy-"],.sr-back[href^="#spy-"]'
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

function Navigation({active,compact,apps}){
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
 return <nav aria-label="SPY research" className="sr-nav sr-ui" ref={bar}
  onPointerLeave={hover.cancel}>
  {entries.map(r=><a key={r.id} href={r.href} aria-current={r.id===active?'location':undefined}
   onPointerMove={preview} onPointerLeave={hover.cancel} onPointerCancel={hover.cancel}
   onMouseEnter={()=>{if(mode==='hover')show('')}}>{r.name}</a>)}
  <div className="sr-actions">
   {!compact&&apps}
   <div className="sr-all" ref={menu}
   onPointerEnter={e=>{clear();if(e.pointerType==='mouse'&&!mode)show('hover')}}
   onPointerLeave={()=>{if(mode==='hover')timeout.current=setTimeout(()=>show(''),180)}}>
   <button type="button" aria-expanded={!!mode} aria-controls="spy-contents" data-active={more}
    onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();show('pin');requestAnimationFrame(()=>menu.current?.querySelector('a')?.focus())}}}
    onClick={()=>{clear();show(mode==='pin'?'':'pin')}}>
    {!compact&&<Icon name="grid" size={16}/>}{compact?'More':'All tools'} <Icon name="drop" size={15}/>
   </button>
   <div id="spy-contents" className="sr-directory" hidden={!mode} onFocus={()=>show('pin')}>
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

export default function SpyStudy({data,series,details,price,board,reference,signup,footer,tools,clearPeriod}){
 const compact=useCompact()
 const tabPress=useTabPress()
 const {history}=data
 const [selection,set]=useState(()=>readSelection(history,''))
 const [where,route]=useState('holdings'),[active,highlight]=useState('holdings')
 const [horizon,setHorizon]=useState(1)
 const [editPeers,editComparison]=useState(false)
 const [limit,setLimit]=useState(10)
 const [stock,showStock]=useState(null)
 const [pair,trackPair]=useState('')
 const [guideRange,rangeTo]=useState('5Y')
 const crashes=useCrisisMemo(()=>historicalDeclines(data.crisisPrices,['2007-10-09','2020-02-19','2022-01-03']),[data.crisisPrices])
 const readBuy=()=>{
  const value=new URLSearchParams(location.search).get('buy')
  return value&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>=data.crisisPrices[0][0]&&value<=data.SPY.at(-2)[0]&&
   Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value?value:data.profile.study.peak
 }
 const [entry,setEntry]=useState(data.profile.study.peak)
 const reader=useRef(null)
 function openStock(ticker){
  const spyOrigin=window.navigation?.currentEntry?.key
  window.history.pushState({...window.history.state,spyHolding:ticker,spyOrigin},'')
  reader.current=ticker
  showStock(ticker)
 }
 function closeStock(){
  // A stock's own tabs can add history inside the frame. Return to the
  // original SPY entry directly, even after exploring several stock tools.
  showStock(null)
  const {spyHolding,spyOrigin,...prior}=window.history.state??{}
  if(!spyHolding)return
  const origin=spyOrigin&&window.navigation?.entries().find(item=>item.key===spyOrigin&&item.sameDocument)
  if(origin){
   window.navigation.traverseTo(origin.key).finished.catch(()=>{
    if(window.history.state?.spyHolding===spyHolding)window.history.replaceState(prior,'')
    reader.current=null
   })
  }else{
   // Browsers without navigation entries (including file previews) must
   // never guess how many steps to rewind past a cross-origin frame.
   window.history.replaceState(prior,'')
   reader.current=null
  }
 }
 const [recoveryBasis,setRecovery]=useState(2)
 const [signal,intent]=useState(null),[seen,visit]=useState(new Set())
 const [copied,copy]=useState(false)
 const prev=useRef('holdings')
 const last=series.rows.at(-1),before=series.rows.at(-2)
 const main=overview.includes(where)||where==='other'
 const tool=!main&&where!=='quote'
 const option=(key,v)=>{
   const url=new URL(location.href)
   url.searchParams.set(key,v)
   window.history.replaceState(window.history.state,'',url)
 }
 const adjust=n=>{setHorizon(n);option('hold',n)}
 const expand=n=>{setLimit(n);option('top',n)}
 const changeRecovery=k=>{setRecovery(k);option('recovery',k===2?'total':'price')}
 const select=patch=>{
   const chosen={...selection,...patch}
   set(chosen);intent({type:'selection'});copy(false)
   window.history.replaceState(window.history.state,'',studyUrl(chosen))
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
   if(id==='crisis-test')setEntry(readBuy())
   route(id);highlight(id)
   if(id!=='compare')editComparison(false)
   if((!overview.includes(id)||id==='holdings')&&byId[id]){
    visit(s=>new Set([...s,id]));intent({type:'visit',id})
   }
   if(id==='years'||id==='versus'||id==='recovery-study')visit(s=>new Set([...s,id]))
   cancelAnimationFrame(frame)
   if(!location.hash)return
   // The static article may already have scrolled to a reference heading.
   // Wait until React reveals the requested tool before aligning the viewport.
   let retries=0
   frame=requestAnimationFrame(function align(){
    const requested=document.getElementById(location.hash.slice(1))
    const target=id==='nested'||id==='other'?requested:
     overview.includes(id)?(requested?.closest('.sr-story,.sr-reference')?requested:document.getElementById('spy-'+id)):document.getElementById('spy-workspace')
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
   const ticker=window.history.state?.spyHolding??null
   const stockChange=event&&!!(reader.current||ticker)
   reader.current=ticker
   showStock(ticker)
   // Opening and closing a holding uses the same SPY URL. Leave the
   // investment controls, selected section and scroll position untouched.
   if(stockChange)return
   const params=new URLSearchParams(location.search)
   const tickerParam=params.get('versus')
   rangeTo(['YTD','1Y','3Y','5Y','10Y','ALL'].includes(params.get('period'))?params.get('period'):'5Y')
   const peer=tickerParam&&Object.hasOwn(data.followup,tickerParam)&&tickerParam!=='SPY'?tickerParam:''
   if(peer)tools.compare.applyGroup(['SPY',peer])
   trackPair(peer)
   const n=Number(params.get('hold'))
   const top=Number(params.get('top'))
   setLimit([5,10,25].includes(top)?top:10)
   setHorizon(Number.isInteger(n)&&n>0&&n<=history.filter(r=>!r.partial).length?n:1)
   setRecovery(params.get('recovery')==='price'?1:2)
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
  const items=overview.map(id=>[id,document.getElementById('spy-'+id)])
  const update=()=>{
   const edge=Math.max(120,document.querySelector('.sr-nav').getBoundingClientRect().bottom+4)
   const key=items.filter(([,el])=>el&&el.getBoundingClientRect().top<=edge).at(-1)?.[0]??'holdings'
   highlight(key);prev.current=key
  }
  update()
  window.addEventListener('scroll',update,{passive:true})
  return()=>window.removeEventListener('scroll',update)
 },[main,board!=null])
 async function copyView(){
  const url=new URL(studyUrl(selection),location.href)
  if(main&&byId[active])url.hash=byId[active].href
  try{await navigator.clipboard.writeText(url.href);copy(true);setTimeout(()=>copy(false),1800)}
  catch{window.prompt('Copy this study link',url.href)}
 }
 function openView(url){
   const oldURL=location.href
   window.history.pushState(window.history.state,'',url)
   window.dispatchEvent(new Event('spy-explore'))
   window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}))
 }
 function compareFund(ticker){
   if(!ticker||!Object.hasOwn(data.followup,ticker)||ticker==='SPY')return
   const url=new URL(studyUrl(selection),location.href)
   url.searchParams.set('versus',ticker)
   url.hash='spy-compare'
   clearPeriod()
   tools.compare.applyGroup(['SPY',ticker])
   trackPair(ticker)
   openView(url)
 }
 const compareTickers=tools.compare.tickers
 const compared=compareTickers.length===2&&compareTickers[1]===pair?pair:''
 useEffect(()=>{
  if(pair&&!compared){
   const url=new URL(location.href)
   url.searchParams.delete('versus')
   window.history.replaceState(window.history.state,'',url)
   trackPair('')
  }
 },[compared,pair])
 const setRange=value=>{if(['YTD','1Y','3Y','5Y','10Y','ALL'].includes(value)){rangeTo(value);option('period',value)}}
 const crisis=(id,origin=id)=><CrisisPrompt {...{id,origin,crashes,openView,entry}} amount={selection.amount}/>
 const guide=(id)=>byId[id]?<Guide key={id} {...{id,selection,signal,horizon,adjust,history,compareFund,openView,compareTickers,compared,set,tools,data,crisis}}/>:null
 const changeEntry=value=>{setEntry(value);option('buy',value)}
 const shared={compact,selection,history,set:select,signal:intent,limit,expand,editPeers,editComparison,compareFund,guideRange,setRange,guide:where==='compare'?guide(where):null,crisis,crashes,entry,changeEntry}
 const fromTab=new URLSearchParams(where==='crisis-test'?location.search:'').get('fromTab')
 const origin=where==='crisis-test'&&Object.hasOwn(byId,fromTab)&&fromTab!=='crisis-test'?byId[fromTab]:null
 const apps=<ResearchApps ticker={data.profile.symbol}/>
 return <main className="tni-annual-page xlf-page dow-board ix-fund sr-page">
  <div><article id="article" data-spy-study="" className="sr-article" {...tabPress} onClick={e=>{
   const fundLink=e.target.closest('a[data-etf-study]')
   if(fundLink&&primary(e)){
    e.preventDefault()
    openStock(fundLink.dataset.etfStudy)
    return
   }
   const target=e.target.closest('a[href^="#"]')
   if(!target||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return
   if(target.hash===location.hash){e.preventDefault();jump(target.hash)}
  }}>
   <div className="sr-toolbar">
   <div className="sr-mast sr-ui">
    <a href="/" className="sr-brand"><img src="/favicon.svg" width="29" height="29" alt="" aria-hidden="true"/>TradingNInvestment</a>
    <a className="sr-quote" href={where==='quote'?'#spy-growth':'#spy-quote'}>
     <span>SPY</span> <b>{money(last[1],2)}</b> <strong style={{color:last[1]<before[1]?'#b33550':'#00775e'}}>{pc((last[1]/before[1]-1)*100)}</strong>
     <span className="sr-asof">{date(last[0])} close</span><small>{date(last[0])} close</small><Icon name="chart" size={17}/>
    </a>
   </div>
   <div className="sr-head sr-ui">
    <h1>{data.profile.title}</h1>
    <div className="sr-meta">{details}
     {compact&&where!=='compare'&&apps}
     <button aria-label="Copy this research view" title="Copy this research view" onClick={copyView}>{copied?'Copied':<Icon name="link" size={19}/>}</button>
    </div>
   </div>
   <Navigation active={main?active:where} compact={compact} apps={apps}/>
   </div>
   <ObservationDates data={data}/>
   <div id="board">
    <div className="sr-story sr-ui" data-no-chart-share="" hidden={!main}>
     <StudyContext.Provider value={{...shared,stock,openStock,closeStock}}><Exposure stocks={data.stocks} profile={data.profile}/></StudyContext.Provider>
     <Growth {...shared}/>
     {guide('growth')}
     <Years {...shared} horizon={horizon} adjust={adjust}/>
     {guide('years')}
     <Recovery {...shared} data={data} fund={data.SPY} mode={recoveryBasis} choose={changeRecovery}/>
     {guide('recovery-study')}
     <Versus {...shared}/>
     {guide('versus')}
    </div>
    <div id="spy-workspace" hidden={main}>
     <div className="sr-workhead sr-ui">
      <a className="sr-back" href={origin?.href??'#spy-'+prev.current} aria-label={origin?'Back to '+origin.name:'Back to study'}><Icon name="back" size={16}/><span>{origin?'Back to '+origin.name:compact&&where==='compare'?'Back':where==='compare'&&compared&&prev.current==='holdings'&&new URLSearchParams(location.search).get('story')==='fees'?'Back to fees':'Back to study'}</span></a>
      {where==='compare'?<>
       {compact&&apps}
       <button id="sp-edit-button" aria-label={editPeers?'Done editing tickers':'Edit tickers'} aria-expanded={editPeers} aria-controls="sp-editor" onClick={()=>editComparison(!editPeers)}>{editPeers?<><Icon name="close" size={16}/> Done</>:<><b>+</b> <span><span>Edit </span>tickers</span></>}</button>
      </>:<span>{byId[where]?.hint}</span>}
     </div>
     <div id="spy-quote" className="sf-start" hidden={where!=='quote'}><div id="intro" className="tq-intro">{where==='quote'&&price}</div></div>
     <div className="sr-advanced" hidden={!tool}><StudyContext.Provider value={shared}>{board&&cloneElement(board,{guidedNext:tool&&where!=='compare'?guide(where):null})}</StudyContext.Provider></div>
     {where==='quote'&&guide('quote')}
    </div>
    {main&&signup}
    <div className="sr-reference">{cloneElement(reference,{afterData:guide('chart-data')})}{guide('return-drawdown-recovery-faq-heading')}{footer}</div>
   </div>
  </article></div>
 </main>
}

import {windows as rolling} from './study.mjs'

// Keep every destination accessible from the menu. Offer a short continuation
// at the end of each chart, without requiring the reader to know the tool name.
function Guide({id,selection,signal,horizon,adjust,history,compareFund,openView,compareTickers,compared,set,tools,data,crisis}){
 const [choice,choose]=useState(0)
 const {basis,amount,start,end}=selection
 const dollars=money(amount,amount%1?2:0)
 const length=end-start+1
 const years=length>=30?10:length
 const latest=history.findLast(r=>!r.partial).year
 const other=compared||compareTickers[1]
 const samePair=tools.risk.tickers.join()===compareTickers.join()
 const riskName=tools.risk.tickers.slice(1).join(', ')
 const faq='return-drawdown-recovery-faq-heading'
 const label=years===1?'a single year':years+' years'
 const options=[]
 const add=(title,to,params={})=>options.push({title,to,...params})
 const fees=()=>add('Which S&P 500 ETF would cost less on '+dollars+'?', 'holdings',{story:'fees',fund:'SPYM'})
 const funds=()=>add('How much of my '+dollars+' is in SPY’s largest stocks?', 'holdings',{story:'holdings'})
 const risk=()=>add('How much risk did I take for that return?', 'risk')
 const periods=()=>add('How often did SPY lose money over '+label+'?', 'years',{hold:years})
 const growth=()=>add('What would '+dollars+' have grown to in SPY?', 'growth')
 const recovery=()=>add('Which took longer to recover, 2020 or 2022?', 'recovery-study')
 const historyTest=()=>add('How would a different mix of funds have performed?', 'custom-backtest')
 const sim=()=>add('How wide is the range of simulated outcomes?', 'monte-carlo')
 const method=()=>add('Which data and assumptions are behind these charts?', 'chart-data')
 switch(id){
  case 'growth':
   if(signal?.type==='year'&&signal.year>=start&&signal.year<=end&&length>1)
    add('What did '+dollars+' earn in '+signal.year+' alone?', 'growth',{change:{start:signal.year,end:signal.year}})
   if(signal?.type==='window'&&end<latest)add('What if I started one year later, in '+(start+1)+'?', 'growth',{change:{start:start+1,end:end+1}})
   if(basis===0)add('What if I reinvested the dividends?', 'growth',{change:{basis:1}})
   if(basis===2)add('What did the same investment earn before inflation?', 'growth',{change:{basis:1}})
   if(length===1&&[2020,2022].includes(start))recovery()
   periods()
   if(basis===1)add('How much buying power did inflation take away?', 'growth',{change:{basis:2}})
   fees();break
  case 'years':{
   const worst=rolling(history,horizon,basis).reduce((a,b)=>a.rate<b.rate?a:b)
   const when=horizon===1?worst.start:worst.start+'–'+worst.end
   add('What happened to '+dollars+' in the worst '+(horizon===1?'year':horizon+'-year stretch')+' ('+when+')?', 'growth',{change:{start:worst.start,end:worst.end}})
   recovery()
   add('Did QQQ win more often over ten years?', 'versus');break
  }
  case 'recovery-study':
   add('When did SPY recover from its other declines?', 'recovery')
   add('How deep were other drawdowns?', 'drawdown');break
  case 'versus':
   add('What would '+dollars+' in SPY and QQQ have grown to?', 'compare',{pair:'QQQ'})
   add('What if I held half SPY and half QQQ?', 'holdings',{story:'mix',fund:'QQQ',split:50})
   fees();break
  case 'compare':
   if(samePair&&compareTickers.length===2)add('How did '+other+' compare with SPY on risk?', 'risk')
   if(samePair&&compareTickers.length>2)add('Which of these investments took the most risk?', 'risk')
   if(compareTickers.length===2&&Object.hasOwn(data.followup,other))
    add('How much of each top holding would I own with SPY and '+other+'?', 'holdings',{story:'mix',fund:other,split:50})
   fees()
   if(!samePair)add('What if I compared SPY with just '+(other||'VOO')+'?', 'compare',{pair:other||'VOO'})
   recovery();break
  case 'risk':
   add('What was the worst loss on a '+dollars+' investment?', 'calculator')
   add('How long did SPY take to get back to even?', 'recovery-study')
   if(riskName) add('How did SPY’s returns compare with '+riskName+'?', 'compare',tools.risk.tickers.length===2&&riskName==='QQQ'?{pair:'QQQ'}:{})
   break
  case 'quote':add('What if I bought SPY on a specific date?', 'calculator');add('How far did SPY fall from its highs?', 'drawdown');break
  case 'dividend-adjusted-return':add('What did SPY actually pay per share?', 'video');periods();risk();break
  case 'video':add('What would '+dollars+' have grown to with dividends reinvested?', 'growth',{change:{basis:1}});add('How much was that worth after inflation?', 'growth',{change:{basis:2}});break
  case 'fundamentals':fees();funds();break
  case 'drawdown':add('How many days did it take to get back to even?', 'recovery');risk();break
  case 'recovery':recovery();periods();break
  case 'calculator':risk();growth();break
  case 'crisis-test':add('How did other downturns compare?', 'drawdown');recovery();historyTest();break
  case 'custom-backtest':add('Could different portfolio weights have reduced risk?', 'optimizer');sim();break
  case 'optimizer':add('How sensitive are the results to different market paths?', 'monte-carlo');historyTest();break
  case 'monte-carlo':historyTest();method();break
  case 'trade-plan':add('What could a series of winning and losing trades look like?', 'trade-simulation');add('How would a moving average entry have worked?', 'crossovers');break
  case 'crossovers':add('How could I define an entry, a stop and a target?', 'trade-plan');add('How did past breakouts behave?', 'cup-handle');break
  case 'cup-handle':add('Where could I set my stop and target?', 'trade-plan');add('What if I used moving averages instead?', 'crossovers');break
  case 'trade-simulation':add('How would holding SPY have worked out?', 'growth');add('What if I changed the trade plan?', 'trade-plan');break
  case 'chart-data':add('Why do the risk and drawdown figures differ?',faq);growth();break
  case faq:funds();method();break
  default:return null
 }
 const item=options[choice%options.length]
 const url=new URL(studyUrl({...selection,...item.change},'',''),"https://tradingninvestment.com")
 url.hash=byId[item.to].href
 for(const key of ['hold','fund','story','split'])if(item[key]!=null)url.searchParams.set(key,item[key])
 if(item.story)url.searchParams.set('via','holdings')
 if(item.pair)url.searchParams.set('versus',item.pair)
 function follow(e){
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  e.preventDefault()
  choose(0)
  if(item.pair){compareFund(item.pair);return}
  if(item.hold)adjust(item.hold)
  if(item.change)set({...selection,...item.change})
  const destination=new URL(location.href)
  for(const [key,value] of url.searchParams)destination.searchParams.set(key,value)
  destination.hash=url.hash
  openView(destination)
 }
 return <div className="gf-pair"><aside className="sr-ui gf-next" data-guide={id} aria-label={'Explore after '+byId[id].name}>
   <a href={url.pathname+url.search+url.hash} onClick={follow}>
    <span><small>Explore next</small><strong aria-live="polite">{item.title}</strong></span>
    <i><Icon name="right" size={21}/></i>
   </a>
   <button type="button" aria-label="Another question" title="Another question" onClick={()=>choose((choice+1)%options.length)}><Icon name="reset" size={17}/></button>
 </aside>{crisis(id)}</div>
}

// Dates and miniature charts use the same daily SPY closes as the purchase test.
import {format} from './study.mjs'
import {historicalDeclines,purchasePath} from './episodes.mjs'
import {Amount as CrisisAmount,inspector as inspectCrisis} from './Growth'
import {ChartTools as CrisisTools} from './ChartTools'
import {useMemo as useCrisisMemo,useContext as useCrisisContext} from 'react'

function CrisisPrompt({id,amount,crashes,openView,entry,origin=id}){
 const cash=money(amount,amount%1?2:0)
 const questions={
  holdings:[2022,'correction','What if I put '+cash+' into SPY after a 10% drop?'],
  fees:[2022,'peak','What could a sell-off have cost me in SPY?'],
  mix:[2020,'correction','How much further did SPY fall after losing 10%?'],
  shock:[2020,'peak','How much did the whole fund lose in the crash?'],
  growth:[2020,'peak','How low did '+cash+' fall before SPY recovered?'],
  years:[2022,'correction','What if I bought during the 2022 correction?'],
  'recovery-study':[2022,'correction','Did buying 10% below the peak shorten the wait?'],
  versus:[2020,'peak','How long did SPY take to recover from the crash?'],
  compare:[2022,'correction','What if I bought SPY after it fell 10%?'],
  risk:[2020,'peak','What was the worst loss on '+cash+' in SPY?'],
  quote:[2022,'correction','Where did SPY go after the first 10% drop?'],
  'dividend-adjusted-return':[2022,'peak','Did reinvesting dividends speed up recovery?'],
  video:[2020,'peak','How many days did dividends save in the crash?'],
  fundamentals:[2022,'peak','How far did SPY fall from its January peak?'],
  drawdown:[2020,'correction','After SPY fell 10%, how much further did it fall?'],
  recovery:[2020,'low','What if I bought SPY at the March low?'],
  calculator:[2022,'peak','What happened to '+cash+' invested at the peak?'],
  'custom-backtest':[2020,'peak','How did SPY alone fare in the crash?'],
  optimizer:[2022,'correction','What if I held only SPY after a 10% drop?'],
  'monte-carlo':[2020,'peak','What did an actual crash do to '+cash+'?'],
  'trade-plan':[2022,'correction','What if I entered after SPY fell 10%?'],
  crossovers:[2020,'correction','What happened after SPY crossed 10% below its peak?'],
  'cup-handle':[2022,'peak','What if I bought SPY at the high before it fell?'],
  'trade-simulation':[2020,'peak','What if I held SPY through the sell-off?'],
  'chart-data':[2022,'peak','How do daily closes reveal the low and recovery?'],
  'return-drawdown-recovery-faq-heading':[2020,'correction','What does a 10% correction mean for '+cash+'?'],
  'crisis-test':[entry?.startsWith('2020')?2022:2020,'correction','What if I bought 10% below the other peak?']
 }
 const [year,point,title]=questions[id]
 const event=crashes[year]
 if(!event)return null
 const url=new URL(studyUrl({amount},'',''),"https://tradingninvestment.com")
 url.hash=byId['crisis-test'].href
 url.searchParams.set('amount',amount)
 url.searchParams.set('buy',event[point])
 if(id!=='crisis-test')url.searchParams.set('fromTab',origin)
 return <a className="gf-crisis" data-crisis={id} href={url.pathname+url.search+url.hash}
  onClick={e=>{
   if(!primary(e))return
   e.preventDefault()
   // Read the latest URL on activation, including changes made within a holdings view.
   const next=new URL(location.href)
   for(const k of ['buy','amount','fromTab'])if(url.searchParams.has(k))next.searchParams.set(k,url.searchParams.get(k))
   next.hash=url.hash
   openView(next)
  }}>
   <svg viewBox="0 0 80 36" aria-hidden="true" fill="none" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M2 4H78" stroke="#b7cbd4" strokeDasharray="3 3" strokeWidth="1"/>
    <polyline points={event.down} stroke="#b64059"/><polyline points={event.up} stroke="#007966"/>
    <circle cx="77" cy="4" r="2.6" fill="#007966"/>
   </svg>
   <span><small>Crisis test · SPY {year}</small><strong>{id==='crisis-test'?'Try the '+year+' correction instead':title}</strong></span>
   <Icon name="right" size={19}/>
 </a>
}

export function CrisisView({prices}){
 const {selection:{amount},set,compact,crashes,entry,changeEntry}=useCrisisContext(StudyContext)
 const plot=useRef(null)
 const [cursor,move]=useState(null)
 const [full,extend]=useState(false)
 const event=Object.values(crashes).find(c=>entry>=c.peak&&entry<c.through)
 const year=event?.year
 const study=useCrisisMemo(()=>purchasePath(prices,entry,amount),[prices,entry,amount])
 useEffect(()=>{move(null);extend(false)},[entry])
 const mode=event&&['peak','correction','low'].find(k=>event[k]===entry)
 const buy=day=>{if(day)changeEntry(day)}
 const controls=<div className="cr-controls">
   <div className="cr-pick" role="group" aria-label="SPY sell-off">
    {Object.entries(crashes).map(([id,c])=><button key={id} type="button" aria-pressed={id===year} onClick={()=>buy(c[mode||'correction'])}>{id}</button>)}
   </div>
   <div className="cr-pick" role="group" aria-label="Purchase point">
    {[['peak','Peak'],['correction','Down 10%'],['low','Low']].map(([k,name])=><button type="button" key={k} aria-pressed={mode===k} onClick={()=>buy((event||crashes[2022])[k])}>{name}</button>)}
   </div>
   <label>Buy date<input type="date" min={prices[0][0]} max={prices.at(-2)[0]} value={entry} onChange={e=>changeEntry(e.target.value)}/></label>
   <CrisisAmount amount={amount} set={set}/>
 </div>
 if(!study)return <section className="sr-ui cr-view" data-no-chart-share="">{controls}<p role="alert">Choose a purchase date from {date(prices[0][0])} to {date(prices.at(-2)[0])}.</p></section>
 const {path,results}=study
 const cut=event?path.findIndex(r=>r.date===event.through):-1
 const zoom=!full&&cut>0
 const rows=zoom?path.slice(0,cut+1):path
 const from=rows[0].date,last=rows.at(-1).date
 const [total,price]=results
 const cash=n=>money(n,n%1?2:0)
 const colors=['#007566','#4164bd'],names=['Reinvested','Price only']
 const outcome=r=>r.rate===0?'Never below':r.days==null?'Still below':format(r.days)+' days'
 const title='SPY · '+cash(amount)+' invested on '+date(from)
 const W=compact?375:970,H=compact?222:252,L=compact?52:68,R=W-10,T=21,B=H-34
 const returns=rows.flatMap(row=>row.rates)
 const hi=Math.max(.01,...returns),lo=Math.min(-.01,...returns)
 const x=i=>L+(R-L)*i/(rows.length-1),y=v=>T+(B-T)*(hi-v)/(hi-lo)
 const at=Math.min(cursor??Math.max(0,rows.indexOf(price.low)),rows.length-1)
 const line=j=>rows.map((p,i)=>x(i).toFixed(2)+','+y(p.rates[j]).toFixed(2)).join(' ')
 const note='SPY at the close · '+date(from)+' – '+date(last)+' · Green: reinvested · Blue: price only'
 const csv=[['Date','Dividends reinvested USD','Price only USD'],...rows.map(r=>[r.date,...r.rates.map(v=>(amount*(1+v)).toFixed(2))])]
 const trough=price.rate<0
 return <section className="sr-ui cr-view" data-no-chart-share="" aria-label="SPY crisis test">
  {controls}
  <div className="cr-title" aria-live="polite">
   <small>{mode==='correction'?'SPY was '+format(-event.drop,2)+'% below its peak':'SPY purchase'} · {date(from)}</small>
   <h2>{trough?<>SPY fell {mode==='correction'?'another ':''}<span>{pc(price.rate*100).slice(1)}</span>.<br/>{cash(amount)} became {cash(price.balance)}.</>:'SPY never closed below the purchase price.'}</h2>
   <p>{trough?'Price only at the '+date(price.low.date)+' low. ':''}{price.days!=null?'Back to even '+format(price.days)+' days after purchase.':trough?'Still below the starting balance at '+date(path.at(-1).date)+'.':''}</p>
  </div>
  <div className="cr-inspect">
   <b>{date(rows[at].date)}</b>
   {names.map((name,i)=><span key={name} style={{color:colors[i]}}>{name} <b>{cash(amount*(1+rows[at].rates[i]))}</b></span>)}
   {cut>0&&<button type="button" onClick={()=>{extend(!full);move(null)}}>{zoom?'See through '+date(path.at(-1).date):'Zoom to recovery'}</button>}
  </div>
  <svg className="cr-chart" viewBox={'0 0 '+W+' '+H} ref={plot} aria-label={title} aria-valuetext={date(rows[at].date)+', '+names.map((n,i)=>n+' '+pc(rows[at].rates[i]*100)).join(', ')}
    {...inspectCrisis(rows.length,at,move,move,L/W,R/W)}>
    {[hi,0,lo].filter(n=>!n||Math.abs(y(n)-y(0))>17).map(n=><g key={n}>
     <path d={'M'+L+' '+y(n)+'H'+R} stroke={n?'#dee8ee':'#7994a6'} strokeDasharray={n?undefined:'4 4'}/>
     <text x={L-6} y={y(n)+4} textAnchor="end" fontSize={compact?12:14} fill="#405f74">{pc(n*100,Math.abs(n)<.1?1:0)}</text>
    </g>)}
    {[1,0].map(i=><polyline key={i} points={line(i)} fill="none" stroke={colors[i]} strokeWidth={compact?1.7:2.3} strokeLinejoin="round" strokeDasharray={i?'5 3':undefined}/>)}
    {[0,.5,1].map(f=>{const i=Math.round(f*(rows.length-1));return <text key={f} x={x(i)} y={B+24} textAnchor={f===0?'start':f===1?'end':'middle'} fontSize={compact?11:14} fill="#405f74">{date(rows[i].date)}</text>})}
    <g data-cursor=""><path d={'M'+x(at)+' '+T+'V'+B} stroke="#7994a6"/>
    {[1,0].map(i=><circle key={i} cx={x(at)} cy={y(rows[at].rates[i])} r="4" fill={colors[i]} stroke="white"/>)}</g>
  </svg>
  <div className="cr-results">
   <div><b>From purchase</b><span>Lowest balance</span><span>Back to even</span></div>
   {results.map((r,i)=><div key={i}><b style={{color:colors[i]}}>{names[i]}</b>
    <span>{cash(r.balance)}<small>{date(r.low.date)}</small></span>
    <span>{outcome(r)}<small>{r.back&&date(r.back.date)}</small></span></div>)}
  </div>
  <CrisisTools {...{plot,title,note,rows:csv}} file={'crisis-'+from} source="Yahoo Finance · SPY daily closes">
   <details><summary>How the crisis test works</summary>
    <p>Down 10% selects the first SPY closing price at least 10% below the chosen peak. The low is the lowest close before SPY reclaimed that peak. Neither turning point was known in advance. Non-trading dates use the next trading close.</p>
    <p>The table uses all closes from {date(from)} through {date(path.at(-1).date)}. Days run from purchase to the first close at or above the starting value after the lowest balance. Price only excludes dividends. The other series reinvests them. No taxes or trading costs are included.</p>
    {results.map((r,i)=>r.firstBack&&r.firstBack!==r.back&&<p key={i}>{names[i]} first broke even on {date(r.firstBack.date)}, before the later low.</p>)}
   </details>
  </CrisisTools>
 </section>
}

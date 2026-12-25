import {useRef,useEffect,useState,useLayoutEffect} from 'react'

export const groups={
 'strategy-lab':[
  ['crisis-test','Crisis test','Try buying during a crash'],
  ['custom-backtest','Backtest','Compare a portfolio with SPY'],
  ['monte-carlo','Monte Carlo','Simulate future portfolio values'],
  ['optimizer','Optimizer','Explore portfolio weights']
 ],
 'trading-lab':[
  ['trade-plan','Trade plan','Set an entry, target and stop'],
  ['crossovers','Moving average crossover','Test fast and slow averages'],
  ['cup-handle','Cup with handle','Study historical breakouts'],
  ['trade-simulation','Trade simulation','Run Monte Carlo on trades']
 ],
 risk:[
  ['risk','Risk metrics','Volatility and risk-adjusted returns'],
  ['calculator','Risk calculator','See gains and the worst loss'],
  ['drawdown','Drawdown','See losses from earlier peaks'],
  ['recovery','Recovery','See time to break even']
 ]
}
export function useFlyout(compact,host,closeAll){
 const [tool,setTool]=useState('')
 const timer=useRef(0)
 const last=useRef(null)
 const focusFirst=useRef(false)
 const panel=useRef(null)
 const clear=()=>{clearTimeout(timer.current)}
 const hide=()=>{clear();setTool('')}
 const away=()=>{clear();timer.current=window.setTimeout(()=>setTool(''),190)}
 function enter(e,id){
  if(e.pointerType==='touch'||e.buttons||compact)return
  clear()
  if(!groups[id]){setTool('');return}
  last.current=e.currentTarget
  timer.current=window.setTimeout(()=>{closeAll();setTool(id)},150)
 }
 function keyboard(e){
  if(e.key==='Escape'&&tool){
   e.preventDefault();hide();last.current?.focus({preventScroll:true});return
  }
  const link=e.target.closest('.qn-strip [data-section]')
  if(!compact&&link&&groups[link.dataset.section]&&e.key==='ArrowDown'){
   e.preventDefault();clear();last.current=link;closeAll()
   if(tool===link.dataset.section){panel.current?.querySelector('a')?.focus();return}
   focusFirst.current=true
   setTool(link.dataset.section)
  }
 }
 useEffect(()=>{
  const check=e=>{if(!host.current?.contains(e.target))hide()}
  const onKey=e=>{if(e.key==='Escape')hide()}
  const events=[[document,'pointerdown',check],[document,'focusin',check],[window,'blur',hide],[window,'hashchange',hide],[window,'resize',hide],[document,'keydown',onKey]]
  events.forEach(([el,name,f])=>el.addEventListener(name,f))
  return ()=>{clear();events.forEach(([el,name,f])=>el.removeEventListener(name,f))}
 },[])
 useLayoutEffect(()=>{
  if(!tool||!panel.current)return
  const menu=panel.current
  const bottom=menu.getBoundingClientRect().bottom
  if(bottom>innerHeight-10)window.scrollBy({top:bottom-innerHeight+12,behavior:'instant'})
  if(focusFirst.current){focusFirst.current=false;menu.querySelector('a')?.focus({preventScroll:true})}
 },[tool])
 return {tool,hide,away,clear,enter,keyboard,panel}
}
function selectTool(e,close){
 if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||e.button!==0)return
 e.preventDefault()
 const hash=e.currentTarget.hash
 close?.()
 if(location.hash!==hash)window.history.pushState(window.history.state,'',hash)
 window.dispatchEvent(new HashChangeEvent('hashchange'))
}
export function ToolMenu({prefix,menu,id,caption}){
 if(!menu.tool)return null
 return <div ref={menu.panel} id={id} data-group={menu.tool} className="tn-fly" role="group" aria-label={caption+' tools'} onPointerEnter={menu.clear} onPointerLeave={menu.away} onFocus={menu.clear} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))menu.hide()}}>
   {groups[menu.tool].map(([path,label,description])=><a href={prefix+path} key={path} onClick={e=>selectTool(e,menu.hide)}>
   <strong>{label} <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M2 8h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg></strong>
   <span>{description}</span></a>)}
 </div>
}
export function TradeShortcuts({prefix}){
 return <nav className="tn-trade-links" aria-label="Trading strategy shortcuts">
  <a href={prefix+'crossovers'} onClick={e=>selectTool(e)}>SMA crossover</a>
  <a href={prefix+'cup-handle'} onClick={e=>selectTool(e)}>Cup with handle</a>
 </nav>
}
export function StudyLinks({ticker,slug}){
 const prefix='#'+ticker.toLowerCase()+'-'
 return <nav className="tn-reading" aria-label="Research shortcuts">
   <a className="tn-up" href={prefix+'return-measures'} onClick={e=>{
    if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||e.button!==0)return
    e.preventDefault()
    const current=document.querySelector('.qn-strip a[aria-current],.qn-strip .qn-in-more')
    const board=document.querySelector('.tq-board')
    const active=board?.querySelector('[data-tqqq-panel]:not([hidden])')?.dataset.tqqqPanel
    if(active&&location.hash!==prefix+active)history.pushState(history.state,'',prefix+active)
    board?.scrollIntoView({behavior:'instant',block:'start'})
    current?.focus({preventScroll:true})
   }}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 14V2M3 7l5-5 5 5"/></svg> {ticker} tools</a>
   <a href={prefix+'recovery-study'}>Recovery</a>
   <a href={prefix+'chart-data'}>Data</a>
   <a href={'#'+slug+'-faq-heading'}>FAQ</a>
 </nav>
}

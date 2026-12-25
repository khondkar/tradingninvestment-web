import {Children,useEffect,useLayoutEffect,useRef,useState,useId,useCallback} from 'react'
import type {ReactNode,ReactElement, HTMLAttributes, KeyboardEvent, MouseEvent} from 'react'

const desktop = ['holdings','returns','strategy-lab','trading-lab','compare','risk']
const phone = ['returns','trading-lab','compare']
const directory = ['returns','trading-lab','compare','holdings','strategy-lab','risk','video','fundamentals','drawdown','recovery']
const captions:Record<string,string> = {
  holdings:'Holdings', returns:'Returns','strategy-lab':'Strategy Lab','trading-lab':'Trading Lab',
  compare:'Compare',risk:'Risk',video:'Dividends',fundamentals:'Fundamentals',drawdown:'Drawdown',recovery:'Recovery'
}
const group=(tab:string)=>tab.endsWith('-return')?'returns':tab==='calculator'?'risk':tab
const hints:Record<string,string>={
  holdings:'Companies · Portfolio weights',
  returns:'Calculator · Price · Total · Real',
  'strategy-lab':'Backtest · Optimizer · Monte Carlo',
  'trading-lab':'Trade plan · Crossovers · Cup with handle',
  compare:'SPY · DIA · IWM · Custom',
  risk:'Risk metrics · Risk calculator',
  video:'Payouts · Distribution history',
  fundamentals:'Fees · Holdings · P/E',
  drawdown:'Declines from previous peaks',
  recovery:'Recovery dates · Time to break even'
}
function ordinary(event:MouseEvent){
  return !event.altKey&&!event.metaKey&&!event.shiftKey&&!event.ctrlKey&&event.button===0
}

export default function ResearchMenu({active,children,label,navProps,crashYear}:{
 active:string,children:ReactNode,label:string,navProps:HTMLAttributes<HTMLElement>,crashYear?:string
}){
 const root=useRef<HTMLElement>(null)
 const button=useRef<HTMLButtonElement>(null)
 const [compact,setCompact]=useState(()=>window.innerWidth<=760)
 const [mode,setMode]=useState<'closed'|'hover'|'pinned'>('closed')
 const open=mode!=='closed'
 const [hovered,hover]=useState('')
 const [focused,focus]=useState('')
 const leaving=useRef(0)
 const list=useRef<HTMLDivElement>(null)
 const clear=useCallback(()=>{
    window.clearTimeout(leaving.current)
 },[])
 const close=useCallback(()=>{
    clear()
    setMode('closed')
    hover('')
    focus('')
 },[clear])
 const pin=()=>{
    clear()
    hover('')
    focus('')
    setMode('pinned')
 }
 const leaveSoon=(overAnotherTab=false)=>{
    clear()
    if(mode==='hover'||(overAnotherTab&&open)){
      leaving.current=window.setTimeout(()=>setMode('closed'),overAnotherTab?120:220)
    }
 }
 const shown=hovered||focused||group(active)
 const description=compact&&shown==='trading-lab'?'Trade plan · Crossovers · Cup & handle':hints[shown]
 const menuId=useId()
 const items=new Map<string,any>()
 for(const child of Children.toArray(children) as ReactElement<any>[]){
    const key=child.props.href.replace(/^#qqq-/,'')
    items.set(group(key),child.props)
 }
 const visible=compact?phone:desktop
 const insideMore=!visible.includes(group(active))
 useLayoutEffect(()=>{
   const media=matchMedia('(max-width:760px)')
   const update=()=>{setCompact(media.matches);close()}
   media.addEventListener('change',update)
   return ()=>{clear();media.removeEventListener('change',update)}
 },[clear,close])
 useEffect(()=>{
   const outside=(e:Event)=>{if(!root.current?.contains(e.target as Node))close()}
   const escape=(e:globalThis.KeyboardEvent)=>{
      if(e.key==='Escape'&&!e.defaultPrevented)close()
   }
   document.addEventListener('pointerdown',outside,true)
   document.addEventListener('focusin',outside)
   document.addEventListener('keydown',escape)
   window.addEventListener('blur',close)
   window.addEventListener('hashchange',close)
   return ()=>{
     document.removeEventListener('pointerdown',outside,true)
     document.removeEventListener('focusin',outside)
     document.removeEventListener('keydown',escape)
     window.removeEventListener('blur',close)
     window.removeEventListener('hashchange',close)
   }
 },[close])
 useLayoutEffect(()=>{
    if(!open)return
    const menu=list.current!
    const trigger=button.current!
    const host=root.current!
    // Stay below the bar. Only reveal extra space if the trigger sits at the viewport edge.
    const room=()=>Math.floor(window.innerHeight-trigger.getBoundingClientRect().bottom-14)
    const place=()=>{menu.style.maxHeight=Math.max(70,room())+'px'}
    const needed=Math.min(210,Math.floor(window.innerHeight*.45))
    if(room()<needed)window.scrollBy({top:needed-room(),behavior:'instant'})
    host.dataset.expanded='true'
    menu.scrollTop=0
    place()
    window.addEventListener('resize',place)
    window.addEventListener('scroll',place,{passive:true})
    return ()=>{
      delete host.dataset.expanded
      window.removeEventListener('resize',place)
      window.removeEventListener('scroll',place)
    }
 },[open])
 function dismiss(){
    if(root.current?.contains(document.activeElement))button.current?.focus({preventScroll:true})
    close()
 }
 function keyboard(e:KeyboardEvent<HTMLElement>){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    if(e.key==='Escape'&&open){e.preventDefault();dismiss();return}
    const target=e.target as HTMLElement
    if(target===button.current&&e.key==='ArrowDown'){
      e.preventDefault()
      pin()
      requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>('.qn-choices a')?.focus())
      return
    }
    if(e.key===' '&&target.tagName==='A'){e.preventDefault();target.click();return}
    const row=target.closest<HTMLElement>('.qn-strip,.qn-choices')
    if(!row)return
    const entries=Array.from(row.querySelectorAll<HTMLElement>('a,button'))
    const i=entries.indexOf(target)
    const steps:Record<string,number>={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:entries.length-1}
    if(row.classList.contains('qn-choices')){
      const box=target.closest('a')!.getBoundingClientRect()
      for(const dir of [1,-1]){
         const near=entries.map((el,index)=>({index,r:el.getBoundingClientRect()}))
           .filter(({r})=>dir*(r.y-box.y)>3)
           .sort((a,b)=>dir*(a.r.y-b.r.y)||Math.abs(a.r.x-box.x)-Math.abs(b.r.x-box.x))[0]
         steps[dir===1?'ArrowDown':'ArrowUp']=near?.index??i
      }
    }
    if(!Object.hasOwn(steps,e.key)||i<0)return
    e.preventDefault()
    entries[(steps[e.key]+entries.length)%entries.length].focus()
 }
 function link(id:string,secondary=false){
    const item=items.get(id)
    if(!item)return null
    const selected=group(active)===id
    return <a href={item.href} key={id} data-section={id}
      aria-describedby={menuId+'-'+id}
      aria-current={selected?'location':undefined}
      onPointerEnter={secondary?undefined:event=>{
        if(event.pointerType==='touch'||event.buttons)return
        leaveSoon(true)
        hover(id)
      }}
      onPointerLeave={secondary?undefined:()=>hover('')}
      onFocus={secondary?undefined:event=>{
        if(event.currentTarget.matches(':focus-visible'))focus(id)
      }}
      onBlur={secondary?undefined:()=>focus('')}
      onClick={event=>{
        if(!ordinary(event))return
        if(secondary)dismiss()
        else close()
        item.onClick(event)
        const board=root.current?.closest('.tq-board')
        if(selected&&board&&board.getBoundingClientRect().top < -12)
          board.scrollIntoView({block:'start',behavior:'instant'})
      }}>
      {secondary?<><span className="qn-item-name">{captions[id]}</span>
        <span id={menuId+'-'+id} className="qn-item-hint">{hints[id]}</span>
        <span className="qn-tick" aria-hidden="true">{selected?'✓':'›'}</span>
      </>:captions[id]}
    </a>
 }
 function jump(event:MouseEvent<HTMLAnchorElement>){
    if(!ordinary(event))return
    const hash=event.currentTarget.hash
    dismiss()
    if(hash==='#qqq-custom-backtest')window.dispatchEvent(new Event('show-backtest'))
    if(hash===window.location.hash){
      event.preventDefault()
      const destination=document.getElementById(hash.slice(1))
      const board=root.current?.closest('.tq-board')
      const section=destination?.closest('[data-tqqq-panel]')?board:destination
      if(!section||destination?.closest('[data-tqqq-panel][hidden]')){
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      }else requestAnimationFrame(()=>section.scrollIntoView({block:'start',behavior:'instant'}))
    }
 }
 return <nav className="x-tabs qn-tools" aria-label={label} ref={root} {...navProps} onKeyDown={keyboard}
   onPointerLeave={event=>{navProps.onPointerLeave?.(event);if(event.pointerType!=='touch')leaveSoon()}}>
    <div className="qn-strip">
      {visible.map(key=>link(key))}
      <button ref={button} type="button" className={'qn-more'+(insideMore?' qn-in-more':'')}
        aria-controls={menuId} aria-expanded={open}
        aria-label={insideMore?'All tabs, current section '+captions[group(active)]:'All tabs'}
        onPointerEnter={event=>{
          if(event.pointerType==='touch'||event.buttons)return
          clear()
          hover('')
          if(!open)setMode('hover')
        }}
        onClick={event=>{event.currentTarget.focus({preventScroll:true});if(mode==='pinned')close();else pin()}}>
        All tabs<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
      </button>
    </div>
    <div className="qn-hint" aria-hidden="true">
      {(!compact||!visible.includes(shown))&&<b>{captions[shown]}</b>}
      <span>{description}</span>
    </div>
    <div className="qn-choices" id={menuId} ref={list} hidden={!open}
      onPointerEnter={clear} onFocus={()=>{if(mode==='hover')pin()}}>
      <div className="qn-grid qn-directory">{directory.map(id=>link(id,true))}</div>
      <div className="qn-extra">Quick links</div>
      <div className="qn-grid qn-sub">
        <a href={items.get('returns')?.href} onClick={jump}>Investment calculator</a>
        <a href="#qqq-recovery-study" onClick={jump}>{crashYear} crash study</a>
        <a href="#qqq-custom-backtest" onClick={jump}>Portfolio backtest</a>
        <a href="#qqq-monte-carlo" onClick={jump}>Monte Carlo</a>
        <a href="#qqq-chart-data" onClick={jump}>Chart data</a>
        <a href="#related-research" onClick={jump}>Related research</a>
      </div>
    </div>
 </nav>
}

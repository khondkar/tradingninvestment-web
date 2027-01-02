import {useLayoutEffect,useRef,useState,type MouseEventHandler} from 'react'
import './ComparisonPrompt.css'

type Props={
  names:string[]
  trigger:HTMLElement|null
  clear:()=>void
  compare:MouseEventHandler<HTMLButtonElement>
  limit?:number
  warning?:boolean
  action?:string
  expanded?:boolean
  local?:boolean
}
type Placement={top:number;left:number;tip:number;below?:boolean;beside?:boolean}

// Keep the action near a new selection. Once the reader moves on, dock it
// instead of following the row or leaving the action behind in a long list.
export function ComparisonPrompt({names,trigger,clear,compare,warning,limit=4,action,expanded,local}:Props){
  const box=useRef<HTMLDivElement>(null)
  const [at,place]=useState<Placement>()
  const count=names.length
  const label=action??(count===1?'Compare with…':'Compare '+count)
  const title=names.length>2?names[count-1]+' + '+(count-1)+' more':names.join(' + ')
  const message=warning?'Remove a plan first':count+' of '+limit+' selected'
  useLayoutEffect(()=>{
    place(undefined)
    if(!trigger?.isConnected||!box.current)return
    const r=trigger.getBoundingClientRect()
    const {width,height}=box.current.getBoundingClientRect()
    const w=document.documentElement.clientWidth,h=window.innerHeight
    if(!r.width||r.bottom<0||r.top>h)return
    // On small screens prefer the thumb zone unless it covers this control.
    const inset=parseFloat(getComputedStyle(box.current).getPropertyValue('--fa-safe-bottom'))||0
    if(w<680&&r.bottom<h-height-inset-16)return
    const middle=r.top+r.height/2
    if(local&&r.right+width+24<=w&&middle-height/2>=68&&middle+height/2<=h-8){
      // The cost list has a tight column of pins. Leave every pin tappable.
      place({top:middle-height/2,left:r.right+12,tip:-1,beside:true})
    }else{
      const below=r.top-height-14<68
      const top=below?r.bottom+12:r.top-height-12
      if(top+height>h-8)return
      const center=r.left+r.width/2
      const left=Math.max(8,Math.min(center-width/2,w-width-8))
      const tip=Math.max(23,Math.min(center-left,width-23))
      place({top,left,tip,below})
    }
    const dock=()=>place(undefined)
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')dock()}
    window.addEventListener('scroll',dock,{passive:true,once:true})
    window.addEventListener('resize',dock,{once:true})
    window.addEventListener('keydown',escape)
    return ()=>{
      window.removeEventListener('scroll',dock)
      window.removeEventListener('resize',dock)
      window.removeEventListener('keydown',escape)
    }
  },[trigger,count,warning,local])
  return <div className="fa-compare-pop" ref={box} data-local={local||undefined}
    style={at?{top:at.top,left:at.left,bottom:'auto',transform:'none'}:undefined}>
    {at&&<i aria-hidden="true" style={{left:at.tip}} data-below={at.below||undefined} data-beside={at.beside||undefined}/>}
    <div className="fa-compare-info" role="status" aria-atomic="true" data-pair={count===2&&!warning||undefined}>
      <strong key={title} title={names.join(' + ')}>{title}</strong>
      <span data-warn={warning||undefined}>{message}</span>
      {count===2&&!warning&&<div className="fa-compare-pair"><span>{names[0]}</span><span>{names[1]}</span></div>}
    </div>
    <button className="fa-compare-go" type="button" onClick={compare} aria-label={label} aria-expanded={expanded}>
      {label}<svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
    </button>
    <button className="fa-compare-clear" type="button" onClick={clear} aria-label="Clear comparison" title="Clear comparison">
      <span>Clear</span>
      <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 5l10 10M5 15 15 5"/></svg>
    </button>
  </div>
}

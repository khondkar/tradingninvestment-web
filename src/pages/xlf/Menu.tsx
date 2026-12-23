import {useLayoutEffect,useRef,useState, type ReactNode, type HTMLAttributes} from 'react'

export default function XlfMenu({children,active,label,navProps}:{children:ReactNode,active:string,label:string,navProps:HTMLAttributes<HTMLElement>}){
 const frame=useRef<HTMLDivElement>(null)
 const rail=useRef<HTMLElement>(null)
 const [edges,update]=useState({overflow:false,left:false,right:false})
 useLayoutEffect(()=>{
  const bar=rail.current!,area=frame.current!
  const measure=()=>{
   const overflow=bar.scrollWidth>area.clientWidth+1
   const left=bar.scrollLeft>1
   const right=bar.scrollLeft+bar.clientWidth<bar.scrollWidth-1
   update(prev=>prev.overflow===overflow&&prev.left===left&&prev.right===right?prev:{overflow,left,right})
  }
  const position=()=>{
   const current=bar.querySelector<HTMLElement>('[aria-current]')
   if(current){
    const start=current.offsetLeft, end=start+current.offsetWidth
    if(start<bar.scrollLeft-1||end>bar.scrollLeft+bar.clientWidth+1){
     bar.scrollLeft=start-(bar.clientWidth-current.offsetWidth)/2
    }
   }
   measure()
  }
  position()
  const observer=new ResizeObserver(position)
  observer.observe(area)
  observer.observe(bar)
  bar.addEventListener('scroll',measure,{passive:true})
  return ()=>{observer.disconnect();bar.removeEventListener('scroll',measure)}
 },[active,edges.overflow])
 function arrow(dir:number,canMove:boolean){
  return <button type="button" disabled={!canMove} aria-label={dir<0?'Scroll research tabs left':'Scroll research tabs right'}
    onClick={()=>rail.current?.scrollBy({left:dir*(rail.current.clientWidth-(rail.current.firstElementChild?.clientWidth||0)),behavior:'instant'})}>
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
     <path d={dir<0?'M13 4l-6 6 6 6':'M7 4l6 6-6 6'}/>
    </svg>
  </button>
 }
 return <div ref={frame} className="x-tabs">
  {edges.overflow&&arrow(-1,edges.left)}
  <nav ref={rail} className="tq-nav" aria-label={label} {...navProps}>{children}</nav>
  {edges.overflow&&arrow(1,edges.right)}
 </div>
}



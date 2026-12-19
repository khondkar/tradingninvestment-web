import { createTabHover } from './tabHover'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

// Only in-page panel selectors opt in. Downloads, jumps, form controls and
// links to other pages keep their normal browser behavior.
export function useResearchTabs(open:(id:string)=>void, active:string) {
  const [{move,cancel}]=useState(createTabHover)
  const hovering=useRef(false)
  const from=useRef<DOMRect|null>(null)
  const finish=()=>{cancel();hovering.current=false;from.current=null}
  useEffect(()=>{
    window.addEventListener('blur',finish)
    window.addEventListener('hashchange',finish)
    window.addEventListener('wheel',cancel,{passive:true})
    window.addEventListener('keydown',cancel)
    return ()=>{
      finish()
      window.removeEventListener('blur',finish)
      window.removeEventListener('hashchange',finish)
      window.removeEventListener('wheel',cancel)
      window.removeEventListener('keydown',cancel)
    }
  },[])
  function choose(id:string,hover=false) {
    const hash='#'+id
    if(active!==id)open(id)
    if(location.hash!==hash){
      // Traversing a row of tabs should cost only one Back action.
      if(hover&&hovering.current)history.replaceState(history.state,'',hash)
      else history.pushState(history.state,'',hash)
    }
    hovering.current=hover
  }
  const modifier=(e:MouseEvent)=>e.altKey||e.ctrlKey||e.metaKey||e.shiftKey
  function press(e:MouseEvent<HTMLAnchorElement>,id:string){
    if(modifier(e)||e.button!==0)return
    if(e.type==='click')e.preventDefault()
    finish()
    choose(id)
  }
  function keyboard(e:KeyboardEvent<HTMLAnchorElement>){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    const links=Array.from(e.currentTarget.parentElement!.querySelectorAll('a'))
    const i=links.indexOf(e.currentTarget)
    const columns=links.filter(a=>a.offsetTop===links[0].offsetTop).length
    const next:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,ArrowDown:i+columns,
      ArrowUp:i-columns,Home:0,End:links.length-1,' ':i}
    if(!Object.hasOwn(next,e.key))return
    e.preventDefault()
    const link=links[(next[e.key]+links.length)%links.length]
    link.focus({preventScroll:true})
    link.click()
    link.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  return {
    nav:{onPointerLeave:finish},
    link:(id:string)=>({
      href:'#'+id,'aria-current':id===active?'location' as const:undefined,
      onPointerMove:(e:PointerEvent<HTMLAnchorElement>)=>{
        if(e.pointerType!=='mouse'||e.buttons||modifier(e)||active===id)return cancel()
        // A second row can sit between the selected tab and its content.
        // Allow a longer pause only while crossing straight down from it.
        const origin=from.current
        const crossing=!!origin && e.clientY>=origin.bottom-2 &&
          e.clientX>=origin.left-2 && e.clientX<=origin.right+2
        move(e.currentTarget,e.clientX,e.clientY,()=>choose(id,true),crossing)
      },
      onPointerLeave:(e:PointerEvent<HTMLAnchorElement>)=>{
        cancel()
        const link=e.currentTarget
        from.current=e.pointerType==='mouse' && active===id &&
          link.parentElement!.clientWidth>link.offsetWidth*1.5
          ? link.getBoundingClientRect() : null
      },
      onPointerCancel:cancel,
      onPointerDown:(e:PointerEvent<HTMLAnchorElement>)=>{
        finish()
        if(e.isPrimary&&e.pointerType!=='touch')press(e,id)
      },
      // A finger swipe gets pointercancel instead of pointerup.
      onPointerUp:(e:PointerEvent<HTMLAnchorElement>)=>{
        if(e.isPrimary&&e.pointerType==='touch')press(e,id)
      },
      onClick:(e:MouseEvent<HTMLAnchorElement>)=>press(e,id),
      onKeyDown:keyboard,
    }),
  }
}

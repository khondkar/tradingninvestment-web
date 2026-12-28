import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  active: boolean
  disabled?: boolean
  onSelect: () => void
  children: ReactNode
}

// Only switch in-place views. A mouse crossing the strip, a scroll, or a
// synthetic mouse event after a tap should not change the selected view.
export default function MarketTab({active,disabled,onSelect,children}:Props) {
  const timer=useRef<number | undefined>(undefined)
  const cancel=()=>window.clearTimeout(timer.current)
  useEffect(()=>cancel,[])

  return <button type="button" disabled={disabled} aria-pressed={active}
    onPointerEnter={event=>{
      if(active||disabled||event.pointerType!=='mouse'||event.buttons)return
      const tab=event.currentTarget
      const top=tab.getBoundingClientRect().top
      cancel()
      timer.current=window.setTimeout(()=>{
        if(tab.matches(':hover:enabled')&&tab.getAttribute('aria-pressed')==='false'&&
          Math.abs(tab.getBoundingClientRect().top-top)<2)onSelect()
    },170)
    }}
    onPointerLeave={cancel} onPointerCancel={cancel} onPointerDown={cancel}
    onClick={()=>{cancel();if(!active)onSelect()}}
  >{children}</button>
}

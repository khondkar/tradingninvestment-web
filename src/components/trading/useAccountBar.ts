import {useEffect, useRef} from 'react'

// Account navigation sits under the public site header when there is one.
export function useAccountBar(active=true){
  const bar=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const node=bar.current
    if(!active||!node)return
    const header=document.querySelector<HTMLElement>('.pub-header')
    function measure(){
      if(!node)return
      const inset=header&&['fixed','sticky'].includes(getComputedStyle(header).position)?header.getBoundingClientRect().height:0
      node.style.top=inset+'px'
      node.parentElement?.style.setProperty('--fa-bar-height',inset+node.offsetHeight+'px')
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(node)
    if(header)observer.observe(header)
    return ()=>observer.disconnect()
  },[active])
  return bar
}

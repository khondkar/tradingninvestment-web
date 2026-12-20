import { useEffect, useState, type ReactNode } from 'react'
import { useResearchTabs } from './useResearchTabs'
import measureStyles from './DowReturnSections.css?raw'

const baseTabs=[
  ['holdings','Holdings'],['video','Videos'],
  ['price-return','Price return'],['dividend-adjusted-return','Total return'],
  ['inflation-adjusted-return','Real return'],['calculator','Calculator'],['compare','Compare'],
  ['risk','Risk'],['drawdown','Drawdown'],['recovery','Recovery'],
]

const antTabs=[
  ['holdings','Holdings'],['price-return','Price return'],['risk','Risk'],
  ['options','Options'],['compare','Compare'],['video','Videos'],
  ['dividend-adjusted-return','Total return'],['inflation-adjusted-return','Real return'],
  ['calculator','Calculator'],['drawdown','Drawdown'],['recovery','Recovery'],
]

// Keeping selection here lets React reuse the chart trees across taps.
export default function ResearchBoard({symbol,compare,videos,videoCount,panels}:{
  symbol:string, compare:string, videos:(visible:boolean)=>ReactNode, videoCount:number, panels:Record<string,ReactNode>
}){
  const tabs=symbol==='ANT'&&panels.options?antTabs:baseTabs
  const prefix=symbol.toLowerCase()+'-'
  const [active,setActive]=useState('holdings')
  // Keep the original article's nested links (including the three-fund charts)
  // addressable from other pages, search results, and browser history.
  useEffect(()=>{
    let frame=0
    const board=document.getElementById(prefix+'return-measures')!
    const header=document.querySelector<HTMLElement>('.site-header')
    function align(){
      const pinned=header&&['sticky','fixed'].includes(getComputedStyle(header).position)
      const top=pinned?header!.offsetHeight:0
      board.style.setProperty('--tq-top',top+'px')
      board.style.setProperty('--tq-offset',top+12+'px')
    }
    const observer=new ResizeObserver(align)
    if(header)observer.observe(header)
    align()
    function follow(){
      cancelAnimationFrame(frame)
      const requested=window.location.hash.slice(1)
      const hash=requested==='ant-history-metrics'?'ant-risk':requested
      if(!hash){setActive('holdings');return}
      const target=document.getElementById(hash)
      const key=target?.closest<HTMLElement>('[data-tqqq-panel]')?.dataset.tqqqPanel
      if(!target||!key)return
      setActive(key)
      frame=requestAnimationFrame(()=>{
        const anchor=hash===prefix+key?board:target
        anchor.scrollIntoView({block:'start',behavior:'instant'})
      })
    }
    follow()
    window.addEventListener('hashchange',follow)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange',follow)
    }
  },[prefix])

  const quick=useResearchTabs(key=>{
    const board=document.getElementById(prefix+'return-measures')!
    const rect=board.getBoundingClientRect()
    const top=parseFloat(board.style.getPropertyValue('--tq-top'))||0
    // An ordinary tap updates the view immediately without a browser anchor jump.
    // Bring the panel back only if its opening content is outside the viewport.
    if(rect.top<top-20||rect.top>window.innerHeight*.60)
      board.scrollIntoView({block:'start',behavior:'instant'})
    setActive(key.slice(prefix.length))
  },prefix+active)
  return (
    <div className="tq-board" id={prefix+'return-measures'}>
      <nav className="tq-nav" aria-label={symbol+' research'} {...quick.nav}>
        {tabs.map(([key,label])=><a key={key} {...quick.link(prefix+key)}>
          {key==='compare'?<b className="tq-compare-label">{label}<small>{compare}</small></b>:label}
          {key==='video'?<span>{videoCount}</span>:<span aria-hidden="true">›</span>}</a>)}
      </nav>
      <div className="dow-adjust tq-panels">
        {['risk','options','drawdown','recovery','dividend-adjusted-return','inflation-adjusted-return'].includes(active)&&<style>{measureStyles}</style>}
        {tabs.map(([key])=><div key={key} data-tqqq-panel={key} hidden={active!==key}>{key==='video'?videos(active==='video'):panels[key]}</div>)}
      </div>
    </div>
  )
}

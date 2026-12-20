import { useEffect, useState, type ReactNode } from 'react'
import { useResearchTabs } from './useResearchTabs'
import measureStyles from './DowReturnSections.css?raw'

const returnTabs=[
  ['price-return','Price'],['dividend-adjusted-return','Total'],['inflation-adjusted-return','Real'],
]
const isReturn=(key:string)=>returnTabs.some(([id])=>id===key)
const holdingsTab=['holdings','Holdings']
const videoTab=['video','Videos']
const measures=[...returnTabs.map(([key,label])=>[key,label+' return']),['calculator','Calculator']]
const analysisTabs=[['compare','Compare'],['risk','Risk'],['drawdown','Drawdown'],['recovery','Recovery']]
const baseTabs=[holdingsTab,videoTab,...measures,...analysisTabs]
const strategyTabs=[holdingsTab,...measures,['strategy-lab','Strategy lab'],videoTab,...analysisTabs]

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
  const tabs=symbol==='ANT'&&panels.options?antTabs:panels['strategy-lab']?strategyTabs:baseTabs
  // Keep all three panels mounted for deep links and chart state.
  const grouped=Boolean(panels['strategy-lab'])
  const navigation=grouped?tabs.flatMap(tab=>{
    if(tab[0]==='price-return')return [['return','Return']]
    return isReturn(tab[0])?[]:[tab]
  }):tabs
  const subtitles:Partial<Record<string,string>>={
    compare,
    return:returnTabs.map(([,label])=>label).join(', '),
    'strategy-lab':'Backtest, Optimizer, Monte\u00a0Carlo',
  }
  const prefix=symbol.toLowerCase()+'-'
  const [active,select]=useState('holdings')
  const [returnKey,selectReturn]=useState('price-return')
  // Defer loading until first use, then preserve edits across tab switches.
  const [labOpened,openLab]=useState(false)
  function setActive(key:string){
    if(key==='strategy-lab')openLab(true)
    if(isReturn(key))selectReturn(key)
    select(key)
  }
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
        const anchor=hash===prefix+key||hash===prefix+'custom-backtest'?board:target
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
        {navigation.map(([key,label])=><a key={key} {...quick.link(prefix+(key==='return'?returnKey:key))}>
          {subtitles[key]?<b className="tq-tab-label">{label}<small>{subtitles[key]}</small></b>:label}
          {key==='video'?<span>{videoCount}</span>:<span aria-hidden="true">›</span>}</a>)}
      </nav>
      <div className="dow-adjust tq-panels">
        {['risk','options','drawdown','recovery','dividend-adjusted-return','inflation-adjusted-return'].includes(active)&&<style>{measureStyles}</style>}
        {grouped&&<div className="tq-return-tabs" role="navigation" aria-label={symbol+' return type'} hidden={!isReturn(active)} {...quick.nav}>
          {returnTabs.map(([key,label])=><a key={key} {...quick.link(prefix+key)}>{label}</a>)}
        </div>}
        {tabs.map(([key])=><div key={key} data-tqqq-panel={key} hidden={active!==key}>
          {key==='video'?videos(active==='video'):key==='strategy-lab'?
            <section id={prefix+key} aria-label={symbol+' strategy lab'}><span id={prefix+'custom-backtest'}/>{labOpened&&panels[key]}</section>:panels[key]}
        </div>)}
      </div>
    </div>
  )
}

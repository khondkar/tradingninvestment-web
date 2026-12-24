import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useResearchTabs } from './useResearchTabs'
import measureStyles from './DowReturnSections.css?raw'

const returnTabs=[
  ['price-return','Price'],['dividend-adjusted-return','Total'],['inflation-adjusted-return','Real'],
]
const riskTabs=[['risk','Metrics'],['calculator','Calculator']]
const isReturn=(key:string)=>returnTabs.some(([id])=>id===key)
const isRiskTool=(key:string)=>riskTabs.some(([id])=>id===key)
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
export default function ResearchBoard({symbol,compare,videos,videoCount,panels,Menu,Investment}:{
  Investment?:(key:string)=>ReactNode
  Menu?:typeof import('../../pages/xlf/Menu').default, symbol:string, compare:string, videos:(visible:boolean)=>ReactNode, videoCount:number, panels:Record<string,ReactNode>
}){
  const tabs=symbol==='ANT'&&panels.options?antTabs:panels['strategy-lab']?strategyTabs:baseTabs
  const available=tabs.flatMap(tab=>{
    if(tab[0]==='strategy-lab'&&panels['trading-lab'])return [tab,['trading-lab','Trading lab']]
    if(tab[0]==='risk'&&panels.fundamentals)return [tab,['fundamentals','Fundamentals']]
    return [tab]
  })
  // Group the navigation only. The individual panels keep their original anchors and state.
  const grouped=Boolean(panels['strategy-lab'])
  const groupRisk=grouped&&Boolean(panels['trading-lab'])
  const navigation=grouped?available.flatMap(tab=>{
    if(tab[0]==='price-return')return [['return','Return']]
    if(groupRisk&&tab[0]==='calculator')return []
    return isReturn(tab[0])?[]:[tab]
  }):available
  const subtitles:Partial<Record<string,string>>={
    compare,
    return:returnTabs.map(([,label])=>label).join(', '),
    risk:groupRisk?riskTabs.map(([,label])=>label).join(', '):undefined,
    'strategy-lab':'Backtest, Optimizer, Monte\u00a0Carlo',
    'trading-lab':'Crossovers, Cup with handle',
  }
  const prefix=symbol.toLowerCase()+'-'
  const initialReturn=Investment?'dividend-adjusted-return':'price-return'
  const defaultPanel=symbol==='PG'?initialReturn:'holdings'
  const [active,select]=useState(defaultPanel)
  const [returnKey,selectReturn]=useState(initialReturn)
  const [riskKey,selectRisk]=useState('risk')
  const destinations:Partial<Record<string,string>>={return:returnKey,risk:groupRisk?riskKey:'risk'}
  // Defer loading until first use, then preserve edits across tab switches.
  const [labOpened,openLab]=useState(false)
  const [tradingOpened,openTrading]=useState(false)
  const setActive=useCallback((key:string)=>{
    if(key==='strategy-lab')openLab(true)
    if(key==='trading-lab')openTrading(true)
    if(isReturn(key))selectReturn(key)
    if(groupRisk&&isRiskTool(key))selectRisk(key)
    select(key)
  },[groupRisk])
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
      if(!hash){setActive(defaultPanel);return}
      const target=document.getElementById(hash)
      const key=target?.closest<HTMLElement>('[data-tqqq-panel]')?.dataset.tqqqPanel
      if(!target||!key)return
      setActive(key)
      frame=requestAnimationFrame(()=>{
        const anchor=hash===prefix+key||hash===prefix+'custom-backtest'||(Menu&&[prefix+'crisis-test',prefix+'monte-carlo'].includes(hash))?board:target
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
  },[prefix,setActive,Menu,defaultPanel])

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
  function subTabs(name:string,items:string[][],visible:boolean){
    return <div className="tq-return-tabs" role="navigation" aria-label={symbol+' '+name}
      hidden={!visible} style={{gridTemplateColumns:'repeat('+items.length+',minmax(0,1fr))'}} {...quick.nav}>
      {items.map(([key,label])=><a key={key} {...quick.link(prefix+key)}>{label}</a>)}
    </div>
  }
  return (
    <div className="tq-board" id={prefix+'return-measures'}>
      {Menu?<Menu active={active} label={symbol+' research'} navProps={quick.nav}>
        {navigation.map(([key,label])=><a key={key} {...quick.link(prefix+(destinations[key]??key))} title={subtitles[key]} onPointerMove={undefined}>{key==='video'?'Dividends':label}</a>)}
      </Menu>:<nav className="tq-nav" aria-label={symbol+' research'} {...quick.nav}>
        {navigation.map(([key,label])=><a key={key} {...quick.link(prefix+(destinations[key]??key))}>
          {subtitles[key]?<b className="tq-tab-label">{label}<small>{subtitles[key]}</small></b>:label}
          {key==='video'?<span>{videoCount}</span>:<span aria-hidden="true">›</span>}</a>)}
      </nav>}
      <div className="dow-adjust tq-panels">
        {['risk','options','drawdown','recovery','dividend-adjusted-return','inflation-adjusted-return'].includes(active)&&<style>{measureStyles}</style>}
        {Investment&&<div className="tni-return-tool" hidden={!isReturn(active)}>{Investment(returnKey)}</div>}
        {grouped&&subTabs('return type',returnTabs,isReturn(active))}
        {groupRisk&&subTabs('risk tools',riskTabs,isRiskTool(active))}
        {available.map(([key])=><div key={key} data-tqqq-panel={key} hidden={active!==key}>
          {key==='video'?videos(active==='video'):key==='strategy-lab'?
            <section id={prefix+key} aria-label={symbol+' strategy lab'}><span id={prefix+'custom-backtest'}/>{Menu&&<><span id={prefix+'crisis-test'}/><span id={prefix+'monte-carlo'}/></>}{labOpened?panels[key]:
              <p>Strategy Lab uses JavaScript for custom portfolios, optimization and Monte Carlo simulations. <a href={'#'+prefix+(Menu?'chart-data':'strategy-examples')}>See the historical examples</a>.</p>}</section>:
            key==='trading-lab'?<section id={prefix+key} aria-label={symbol+' trading lab'}>{tradingOpened?panels[key]:
              <p>Trading Lab tests moving average crossovers and cup-with-handle breakouts on {symbol} daily prices. Enable JavaScript to change stops, targets and holding periods.</p>}</section>:panels[key]}
        </div>)}
      </div>
    </div>
  )
}

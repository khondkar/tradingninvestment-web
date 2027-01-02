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
export default function ResearchBoard({nextSteps,guidedNext,signup,signupBelowTabs=false,symbol,compare,videos,videoCount,panels,Menu,Investment,crashYear,showHints=false}:{
  crashYear?:string
  showHints?:boolean
  Investment?:(key:string,onMethod:(key:string)=>void)=>ReactNode
  nextSteps?:(active:string)=>ReactNode
  guidedNext?:ReactNode
  signup?:ReactNode
  signupBelowTabs?:boolean
  Menu?:typeof import('../../pages/sectors/ResearchMenu').default, symbol:string, compare:string, videos:(visible:boolean)=>ReactNode, videoCount:number, panels:Record<string,ReactNode>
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
    return:showHints?'Calculator, Price, Total, Real':returnTabs.map(([,label])=>label).join(', '),
    risk:groupRisk?riskTabs.map(([,label])=>label).join(', '):undefined,
    'strategy-lab':'Backtest, Optimizer, Monte\u00a0Carlo',
    'trading-lab':showHints?'Trade plan, Crossovers, Cup with handle':'Crossovers, Cup with handle',
  }
  const prefix=symbol.toLowerCase()+'-'
  const initialReturn=Investment?'dividend-adjusted-return':'price-return'
  const defaultPanel=['XLC','XLU'].includes(symbol)?'holdings':symbol==='PG'||symbol==='AXP'||symbol==='MMM'||symbol==='QQQ'||symbol==='SPY'||signup?initialReturn:'holdings'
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
      const legacy:Record<string,string>={
        'qqq-returns-historical-statistics':'qqq-price-return',
        'qqq-returns-period-returns':'qqq-price-return',
        'benchmark-comparison-heading':prefix+'compare',
        'spy-tab-0':'spy-price-return','spy-tab-1':'spy-recovery','spy-tab-2':'spy-drawdown',
        'spy-return-drawdown-recovery-historical-statistics':'spy-price-return',
        'spy-return-drawdown-recovery-period-returns':'spy-price-return',
        'spy-annual-returns':'spy-price-return',
        'qqq-historical-annual-returns':'qqq-price-return'
      }
      const hash=symbol==='XLU'&&/^xlu-compare-(vpu|futy|xle|spy|custom)$/.test(requested)?'xlu-compare':symbol==='XLC'&&/^xlc-compare-(vox|fcom|xlk|spy|custom)$/.test(requested)?'xlc-compare':symbol==='XLU'&&requested==='xlu-growth'?'xlu-dividend-adjusted-return':(symbol==='QQQ'||symbol==='SPY')?(legacy[requested]??requested):requested==='ant-history-metrics'?'ant-risk':requested
      if(!hash||(symbol==='XLU'&&hash==='xlu-overview')){setActive(defaultPanel);return}
      const target=document.getElementById(hash)
      if(hash===prefix+'market-tools'&&target){
        frame=requestAnimationFrame(()=>target.scrollIntoView({block:'center',behavior:'instant'}))
        return
      }
      const key=target?.closest<HTMLElement>('[data-tqqq-panel]')?.dataset.tqqqPanel
      if(!target||!key)return
      setActive(key)
      // The study aligns its own panel below the sticky tab strip.
      if(board.closest('.sr-advanced'))return
      frame=requestAnimationFrame(()=>{
        // An XLU history entry can refer to a comparison below the top of the panel.
        const position=symbol==='XLU'?window.history.state?.xluPosition:null
        if(position?.hash===window.location.hash&&Number.isFinite(position.y)){
          window.scrollTo({top:position.y,behavior:'instant'})
          return
        }
        const anchor=hash===prefix+key||hash===prefix+'custom-backtest'||(Menu&&[prefix+'crisis-test',prefix+'monte-carlo',prefix+'optimizer',prefix+'trade-plan',prefix+'crossovers',prefix+'cup-handle',prefix+'trade-simulation'].includes(hash))?board:target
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
  },[prefix,setActive,Menu,defaultPanel,symbol])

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
    <div className="tq-board" id={prefix+'return-measures'} onClickCapture={event=>{
      const item=(event.target as Element).closest('.x-tabs a[aria-current]')
      if(!showHints||!item||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
      const board=event.currentTarget
      if(board.getBoundingClientRect().top>innerHeight*.60)board.scrollIntoView({block:'start',behavior:'instant'})
    }}>
      {Menu?<Menu active={active} crashYear={crashYear} label={symbol+' research'} navProps={quick.nav}>
        {navigation.map(([key,label])=><a key={key} {...quick.link(prefix+(destinations[key]??key))} title={subtitles[key]} onPointerMove={undefined}>{showHints&&subtitles[key]?<b className="tq-tab-label">{label}<small>{subtitles[key]}</small></b>:key==='video'?'Dividends':label}</a>)}
      </Menu>:<nav className="tq-nav" aria-label={symbol+' research'} {...quick.nav}>
        {navigation.map(([key,label])=><a key={key} {...quick.link(prefix+(destinations[key]??key))}>
          {subtitles[key]?<b className="tq-tab-label">{label}<small>{subtitles[key]}</small></b>:label}
          {key==='video'?<span>{videoCount}</span>:<span aria-hidden="true">›</span>}</a>)}
      </nav>}
      {signupBelowTabs&&symbol!=='XLU'&&signup}
      <div className="dow-adjust tq-panels">
        {['risk','options','drawdown','recovery','dividend-adjusted-return','inflation-adjusted-return'].includes(active)&&<style>{measureStyles}</style>}
        {Investment&&<div id={symbol==="XLU"?"xlu-growth":undefined} className="tni-return-tool" hidden={!isReturn(active)}>{Investment(returnKey,next=>{
         if(!isReturn(next)||next===returnKey)return
         setActive(next)
         const hash='#'+prefix+next
         if(window.location.hash!==hash)history.pushState(history.state,'',hash)
       })}</div>}
        {signup||(symbol==='NVDA'&&Investment)?(!signupBelowTabs&&isReturn(active)&&signup):(grouped&&subTabs("return type",returnTabs,isReturn(active)))}
        {groupRisk&&subTabs('risk tools',riskTabs,isRiskTool(active))}
        {available.map(([key])=><div key={key} data-tqqq-panel={key} hidden={active!==key}>
          {key==='video'?videos(active==='video'):key==='strategy-lab'?
            <section id={prefix+key} aria-label={symbol+' strategy lab'}><span id={prefix+'custom-backtest'}/>{Menu&&<><span id={prefix+'crisis-test'}/><span id={prefix+'monte-carlo'}/>{(signup||symbol==='NVDA')&&<span id={prefix+'optimizer'}/>}</>}{labOpened?panels[key]:
              <p>Strategy Lab uses JavaScript for custom portfolios, optimization and Monte Carlo simulations. <a href={'#'+prefix+(Menu?'chart-data':'strategy-examples')}>See the historical examples</a>.</p>}</section>:
            key==='trading-lab'?<section id={prefix+key} aria-label={symbol+' trading lab'}>{(signup||symbol==='NVDA')&&[...(signup?['trade-plan']:[]),'crossovers','cup-handle','trade-simulation'].map(t=><span key={t} id={prefix+t}/>)}{tradingOpened?panels[key]:
              <p>Trading Lab tests moving average crossovers and cup-with-handle breakouts on {symbol} daily prices. Enable JavaScript to change stops, targets and holding periods.</p>}</section>:panels[key]}
        </div>)}
      </div>
      {nextSteps?.(active)}
      {signupBelowTabs&&symbol==='XLU'&&signup}
      {guidedNext}{!signupBelowTabs&&!isReturn(active)&&signup}
    </div>
  )
}

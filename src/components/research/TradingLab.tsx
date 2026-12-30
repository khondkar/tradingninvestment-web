import {hasStudy} from '../../pages/sectors/study/registry'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Close } from '../../research/annual-returns/quoteSeries'
import { crossovers, cupBreakouts, outcomes, simulateTrades, tradingRanges, type Stop, type Target } from '../../research/annual-returns/tradingLab'
import './TradingLab.css'

const dates=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const day=(iso:string)=>dates.format(new Date(iso))
const priceLabel=(p:number)=>'$'+p.toFixed(p<1?4:2)
const pointLabel=(p:number)=>p.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const percent=(n:number|null,places=1)=>n===null?'—':(n>0?'+':'')+n.toFixed(places)+'%'
const hue=(n:number|null)=>n===null||n===0?'':n>0?'tni-trade-gain':'tni-trade-loss'
const standardPairs=[[10,20],[20,50],[50,200]]
const debutPairs=[[5,10],[10,20],[20,50]]
const strategies=[
  {id:'crossover',label:'Moving average crossover',compact:'SMA crossover'},
  {id:'cup',label:'Cup with handle',compact:'Cup with handle'},
] as const
type StrategyId=typeof strategies[number]['id']
type Averages=ReturnType<typeof crossovers>

type Example=ReturnType<typeof outcomes>['events'][number]
const paths={
  candles:'M5 4v5m0 7v4M3 9h4v7H3zM12 2v3m0 8v5M10 5h4v8h-4zM19 6v5m0 7v4m-2-11h4v7h-4z',
  line:'M2 18l6-7 5 4 8-11',
  settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  left:'M15 6l-6 6 6 6', right:'M9 6l6 6-6 6', down:'M6 9l6 6 6-6',
  history:'M3 4v5h5M3 9a9 9 0 1 1 .5 7M12 7v5l3 2',
  simulation:'M3 12h18M3 12c8 0 9-8 18-8M3 12c8 0 9 8 18 8',
}
function Icon({name}:{name:keyof typeof paths}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

function SignalChart({formatPrice,rows,ranges,candles,signal,sessions,averages,fast,slow}:{
  formatPrice:(p:number)=>string,rows:Close[],ranges:ReturnType<typeof tradingRanges>|null,candles:boolean,
  signal:Example,sessions:number,averages?:Averages,fast:number,slow:number
}){
  const gradient=useId()
  const {at,cup,level,goal,fill,stopped,reached,exit}=signal
  const start=Math.max(0,cup?cup.left-12:at-Math.max(45,Math.min(100,slow)))
  const end=Math.min(rows.length-1,at+1+sessions)
  const [cursor,point]=useState<number|null>(null)
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(640)
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width>0)resize(Math.round(entry.contentRect.width))
    })
    observer.observe(ref.current!)
    return ()=>observer.disconnect()
  },[])
  const active=cursor??at
  const compact=width<460
  const h=compact?208:Math.min(305,Math.round(width*.17+158))
  const closes=rows.slice(start,end+1).map(r=>r[1])
  const short=averages?.short.slice(start,end+1)??[]
  const long=averages?.long.slice(start,end+1)??[]
  const bars=candles&&ranges?ranges.slice(start,end+1):null
  const values=[...closes,...short,...long].filter(Number.isFinite)
  bars?.forEach(bar=>values.push(bar.high,bar.low))
  const showStop=level!==null&&level>0
  const low=Math.min(...values,showStop?level:Infinity,fill??Infinity)
  const high=Math.max(...values,goal??0,fill??0)
  const pad=8,right=width-(low<1?64:54)
  const step=(right-pad)/(end-start)
  const x=(i:number)=>pad+(i-start)*step
  const y=(p:number)=>32+(high-p)/(high-low||1)*(h-51)
  const line=(series:number[])=>series.flatMap((p,i)=>Number.isFinite(p)?[x(i+start)+','+y(p)]:[]).join(' ')
  const label=cup?'Breakout':'Cross'
  const readout=day(rows[active][0])+' · '+formatPrice(rows[active][1])
  const tickCount=Math.max(1,Math.min(7,Math.floor((right-pad)/88)))
  const tickDates=Array.from({length:tickCount+1},(_,i)=>Math.round(start+i*(end-start)/tickCount))
  const prices=ranges?.[active]
  function inspect(px:number){
    point(Math.min(end,Math.max(start,start+Math.round((px-pad)/step))))
  }
  const markers=cup?[[cup.left,'Rim'],[cup.bottom,'Low'],[cup.handle,'Handle']] as const:[]
  return <div className="tni-trade-chart" ref={ref}
    data-tni-chart={(cup?'Cup with handle breakout candidate':fast+' / '+slow+' moving average crossover')+' · '+day(rows[signal.at][0])}>
    <div className="tni-trade-key">
      <b>{day(rows[active][0])}</b>
      {bars&&prices&&<span className="tni-ohl">O <b>{formatPrice(prices.open)}</b> H <b>{formatPrice(prices.high)}</b> L <b>{formatPrice(prices.low)}</b></span>}
      <span className="tni-close">Close <b>{formatPrice(rows[active][1])}</b></span>
      {averages?<>{[[fast,averages.short[active]],[slow,averages.long[active]]].map(([span,value],i)=>
        <span className={i?'tni-trade-long':'tni-trade-fast'} key={span}>{span} SMA {Number.isFinite(value)?formatPrice(value):'—'}</span>)}</>:
        cup&&<span className="tni-trade-long">Left rim {formatPrice(rows[cup.left][1])}</span>}
      {showStop&&<span className="tni-trade-stop">Stop {formatPrice(level)}</span>}
      {goal!==null&&<span className="tni-trade-target">Target {formatPrice(goal)}</span>}
    </div>
    <svg viewBox={'0 0 '+width+' '+(h+24)} width="100%" height={h+24}
      role="slider" aria-label={label+' chart, use arrow keys to inspect closes'} tabIndex={0}
      aria-valuemin={start} aria-valuemax={end} aria-valuenow={active} aria-valuetext={readout}
      onPointerDown={e=>inspect(e.clientX-e.currentTarget.getBoundingClientRect().left)}
      onPointerMove={e=>inspect(e.clientX-e.currentTarget.getBoundingClientRect().left)}
      onPointerLeave={e=>{if(e.pointerType!=='touch')point(null)}} onBlur={()=>point(null)}
      onKeyDown={e=>{
        const position:Record<string,number>={ArrowLeft:active-1,ArrowRight:active+1,Home:start,End:end,Escape:at}
        if(Object.hasOwn(position,e.key)){e.preventDefault();point(Math.min(end,Math.max(start,position[e.key])))}
      }}>
      <defs><linearGradient id={gradient} x2="0" y2="1">
        <stop stopColor="#4eacff" stopOpacity=".45"/><stop offset="1" stopColor="#2888e0" stopOpacity=".02"/>
      </linearGradient></defs>
      {at<end&&<rect x={x(at+1)} y={22} width={x(exit??end)-x(at+1)} height={h-22} fill="#408cec" opacity=".12"/>}
      {[0,.25,.5,.75,1].map(t=>{
        const p=low+(high-low)*t
        return <g key={t}>
          <line x1={pad} x2={right+5} y1={y(p)} y2={y(p)} stroke="#27374b"/>
          <text x={width-2} y={y(p)+4} textAnchor="end">{formatPrice(p)}</text>
        </g>
      })}
      {tickDates.map((i,j)=><g key={i}>
        <line x1={x(i)} x2={x(i)} y1={23} y2={h} stroke="#27374b" opacity=".7"/>
        <text x={x(i)} y={h+16} textAnchor={!j?'start':j===tickCount?'end':'middle'}>{day(rows[i][0]).split(',')[0]}</text>
      </g>)}
      {bars?bars.map(({open,low,high},i)=>{
        const close=closes[i],color=close>=open?'#3dd9b5':'#fb7884'
        const body=Math.max(1,Math.min(11,step*.7))
        return <g key={i} transform={'translate('+x(i+start)+',0)'}>
          <line y1={y(high)} y2={y(low)} stroke={color} strokeWidth={step<4 ? .85 : 1.25}/>
          <rect x={-body/2} y={y(Math.max(open,close))} width={body} height={Math.max(1,Math.abs(y(close)-y(open)))} rx={body>4?1:0} fill={color}/>
        </g>
      }):<>
        <polygon points={pad+','+h+' '+line(closes)+' '+right+','+h} fill={'url(#'+gradient+')'}/>
        <polyline points={line(closes)} stroke="#61c2ff" strokeWidth={2.3} strokeLinejoin="round" fill="none"/>
      </>}
      <g fill="none" strokeWidth={compact?1.8:2.25} strokeLinejoin="round">
        {averages&&<><polyline points={line(short)} stroke="#ffc461"/>
          <polyline points={line(long)} stroke="#b49aff"/></>}
        {cup&&<line x1={x(cup.left)} x2={x(at)} y1={y(rows[cup.left][1])} y2={y(rows[cup.left][1])} stroke="#b49aff" strokeDasharray="4 4"/>}
      </g>
      {markers.map(([i,title])=><g key={i} transform={'translate('+x(i)+' '+y(rows[i][1])+')'}>
        <circle r={3.5} stroke="#d2bcff" fill="#111e32" strokeWidth={2}/>
        <text y={i===cup?.left?-10:17} textAnchor="middle" className="tni-trade-point">{title}</text>
      </g>)}
      <line x1={x(at)} x2={x(at)} y1={20} y2={h} stroke="#8bc5ff" strokeDasharray="4 3"/>
      <g transform={'translate('+Math.min(right-16,x(at))+' 0)'}>
        <rect x={cup?-34:-26} width={cup?68:52} height={21} rx={5} fill="#28568b"/>
        <text y={14.5} textAnchor="middle" className="tni-trade-label">{label}</text>
      </g>
      <circle cx={x(at)} cy={y(averages?averages.short[at]:rows[at][1])} r={10} fill="#62b6ff" opacity=".28"/>
      <circle cx={x(at)} cy={y(averages?averages.short[at]:rows[at][1])} r={4.5} fill="#278dff" stroke="white" strokeWidth={2}/>
      {showStop&&<line x1={x(at+1)} x2={x(exit??end)} y1={y(level)} y2={y(level)} stroke="#ff7c87" strokeWidth={2} strokeDasharray="5 3"/>}
      {goal!==null&&<line x1={x(at+1)} x2={x(exit??end)} y1={y(goal)} y2={y(goal)} stroke="#40e3ae" strokeWidth={2} strokeDasharray="5 3"/>}
      {(stopped||reached)&&<circle cx={x(exit!)} cy={y(fill!)} r={5} fill={stopped?'#e03048':'#009d78'} stroke="#fff" strokeWidth={2}/>}
      {cursor!==null&&<g stroke="#cce2ff">
        <path d={'M'+x(active)+' 23V'+h+'M'+pad+' '+y(rows[active][1])+'H'+right} opacity={.7} strokeDasharray="3 3"/>
        <circle cx={x(active)} cy={y(rows[active][1])} r={4} fill="#152537" stroke="white" strokeWidth={2}/></g>}
    </svg>
  </div>
}

function TradeSimulation({returns,trades,setTrades,capital,slippageBps=0}:{
  slippageBps?:number
  returns:number[],trades:number,setTrades:(value:number)=>void,capital:number|null
}){
  const gradient=useId()
  const result=useMemo(()=>simulateTrades(returns,trades),[returns,trades])
  if(!result)return <div role="status" className="tni-trade-notice">
    {returns.length?'Only one completed trade.':'No completed trades.'} Monte Carlo needs at least two. Try a different signal, target or holding period.
  </div>
  const {runs,wins,losses,flat,bands}=result
  const final=bands.at(-1)!
  const top=Math.max(0,...bands.map(b=>b.high))
  const bottom=Math.min(0,...bands.map(b=>b.low))
  const y=(v:number)=>10+132*(top===bottom ? .5 : (top-v)/(top-bottom))
  const coords=(key:'low'|'median'|'high')=>bands.map((b,i)=>[(i/trades)*600,y(b[key])].join(','))
  const pct=(count:number)=>(100*count/runs).toFixed(2)+'%'
  const money=(change:number)=>capital===null?'—':(capital*(1+change/100)).toLocaleString('en-US',{
    style:'currency',currency:'USD',maximumFractionDigits:capital<100?2:0,minimumFractionDigits:0,
  })
  const oneSide=returns.every(r=>r<=0)||returns.every(r=>r>=0)
  return <div className="tni-mc">
    <div className="tni-mc-heading">
      <div><strong>Monte Carlo</strong><small>10,000 simulations · {returns.length} historical trades</small></div>
      <div><small>Trades per simulation</small><div className="tni-trade-horizon" role="group" aria-label="Trades per simulation">
        {[1,5,10,20].map(t=><button key={t} aria-label={t+(t===1?' trade':' trades')}
          aria-pressed={trades===t} onClick={()=>setTrades(t)}>{t}</button>)}
      </div></div>
    </div>
    {returns.length<10||oneSide?<div className="tni-trade-notice">
      {returns.length<10&&<>Only {returns.length} trades. Repeating them adds no new evidence. </>}
      {oneSide&&<>The sample has {returns.every(r=>r===0)?'only flat trades':returns.every(r=>r<=0)?'no wins':'no losses'}. The simulation cannot produce a missing outcome. </>}
      These results are illustrative.
    </div>:null}
    <div className="tni-mc-panel" aria-live="polite">
      <b>Simulated odds after {trades} {trades===1?'trade':'trades'}</b>
      <div className="tni-mc-odds">
        <div>Profit<strong className="tni-trade-gain">{pct(wins)}</strong></div>
        <div>Break even<strong>{pct(flat)}</strong></div>
        <div>Loss<strong className="tni-trade-loss">{pct(losses)}</strong></div>
      </div>
      <div className="tni-mc-bar" aria-hidden="true">
        <i style={{width:pct(wins)}}/><i style={{width:pct(flat)}}/><i style={{width:pct(losses)}}/>
      </div>
      <div className="tni-mc-chart">
        <div><span>Median return</span><span>Middle 80% of paths</span></div>
        <section className="tni-mc-plot">
        <aside>{top!==bottom&&<><span>{percent(top,0)}</span><span>{percent(bottom,0)}</span></>}</aside>
        <svg role="img" aria-label={'Simulated cumulative return. Median '+percent(final.median)+', 10th to 90th percentile '+percent(final.low)+' to '+percent(final.high)}
          viewBox="0 0 600 152" preserveAspectRatio="none">
          {[.25,.5,.75,1].map(x=><line key={x} x1={600*x} x2={600*x} y1={0} y2={152} stroke="#253a52"/>)}
          <defs><linearGradient id={gradient} x2="0" y2="1"><stop stopColor="#47dabb" stopOpacity=".48"/><stop offset="1" stopColor="#4785ed" stopOpacity=".26"/></linearGradient></defs>
          <polygon points={[...coords('low'),...coords('high').reverse()].join(' ')} fill={'url(#'+gradient+')'}/>
          <path d={'M0 '+y(0)+'H600'} stroke="#9fb1cc" strokeWidth={1.25} strokeDasharray="4 4"/>
          <polyline points={coords('median').join(' ')} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2.6} strokeLinejoin="round" stroke="#67f2d2"/>
        </svg></section>
        <div><span>Start · 0%</span><span>{trades} {trades===1?'trade':'trades'}</span></div>
      </div>
      <div className="tni-mc-values">
        {([['10th percentile',final.low],['Median',final.median],['90th percentile',final.high]] as const).map(([title,change])=>
          <div key={title}>{title}<strong>{money(change)}</strong><span className={hue(change)}>{percent(change)}</span></div>)}
      </div>
    </div>
    <div className="tni-trade-note">Each run starts with your position and reinvests the full balance. Profit and loss compare the ending balance with the starting amount. Simulated frequencies cannot predict future results.</div>
    <details><summary>How the simulation works</summary>
      <p>Each trade draws one completed historical return at random, with replacement, using the selected pattern, holding period and exit rules. Skipped entries and unfinished windows stay out. A fixed random seed makes comparisons repeatable.</p>
      <p>Historical windows may overlap. The simulation treats trades as independent and ignores the intervals between signals. It cannot model unseen events. {slippageBps?<>Trade returns include {slippageBps} basis points of slippage on each side. They exclude commissions, taxes and distributions.</>:'No costs, taxes or distributions are included.'} The shaded area spans the 10th to 90th percentiles at each step.</p>
    </details>
  </div>
}

export default function TradingLab({symbol,rows,source,rangeCsv,indexName,execution=false,planner}:{planner?:(props:{rows:Close[],ranges:ReturnType<typeof tradingRanges>,symbol:string,fields:unknown,edit:(fields:unknown)=>void,switchView:(simulation:boolean)=>void})=>React.ReactNode,execution?:boolean,symbol:string,rows:Close[],source:string,rangeCsv:string,indexName?:string}){
  const formatPrice=indexName?pointLabel:priceLabel
  const [slippageBps,setSlippageBps]=useState(0)
  const [strategy,setStrategy]=useState<StrategyId>('crossover')
  const cup=strategy==='cup'
  const pairs=symbol==='SPCX'?debutPairs:standardPairs
  const [pair,setPair]=useState(1)
  const [above,setAbove]=useState(true)
  const [minCup,setMinCup]=useState(35)
  const [sessions,setSessions]=useState(20)
  const [planning,showPlan]=useState(true)
  const [fields,edit]=useState<unknown>(null)
  const [simulation,setSimulation]=useState(false)
     function selectView(id:string){if(symbol==='SPY'||symbol==='NVDA')location.hash='#'+symbol.toLowerCase()+'-'+id}
     function selectResults(mc:boolean,kind=strategy){selectView(mc?'trade-simulation':kind==='cup'?'cup-handle':'crossovers')}
  const [trades,setTrades]=useState(10)
  const [mode,setMode]=useState<Stop['type']|'none'>('none')
  const [distance,setDistance]=useState(5)
  const [multiple,setMultiple]=useState(2)
  const [targetMode,setTargetMode]=useState<Target['type']|'none'>('none')
  const [targetPercent,setTargetPercent]=useState(10)
  const [targetMultiple,setTargetMultiple]=useState(3)
  const [targetPrice,setTargetPrice]=useState('')
  const [amount,setAmount]=useState('10000')
  const capital=Number(amount)
  const valid=Number.isFinite(capital)&&capital>0&&capital<=1e9
  const ranges=useMemo(()=>{
    try{return tradingRanges(rows,rangeCsv)}
    catch(error){console.error(error);return null}
  },[rows,rangeCsv])
  const [index,setIndex]=useState(0)
useEffect(()=>{
function direct(){
   if(symbol!=='SPY'&&symbol!=='NVDA'&&!hasStudy(symbol))return
const key=location.hash.replace('#'+symbol.toLowerCase()+'-','')
if(!['trade-plan','crossovers','cup-handle','trade-simulation'].includes(key))return
showPlan(key==='trade-plan')
setSimulation(key==='trade-simulation')
if(key==='cup-handle'||key==='crossovers'){setStrategy(key==='cup-handle'?'cup':'crossover');setIndex(0)}
}
direct();window.addEventListener('hashchange',direct)
return ()=>window.removeEventListener('hashchange',direct)
},[symbol])
  const [fast,slow]=pairs[pair]
  const closes=useMemo(()=>rows.map(row=>row[1]),[rows])
  const screen=useMemo(()=>{
    if(cup) return {...cupBreakouts(closes,minCup),averages:undefined}
    const averages=crossovers(closes,fast,slow,above)
    return {signals:averages.signals,eligible:averages.eligible,averages}
  },[closes,cup,minCup,fast,slow,above])
  const withStop=mode!=='none'&&ranges!==null
  const withTarget=targetMode!=='none'&&ranges!==null
  const targetValue=targetMode==='price'?Number(targetPrice):targetMode==='atr'?targetMultiple:targetPercent
  const invalidTarget=withTarget&&(!Number.isFinite(targetValue)||targetValue<=0||targetValue>1e9)
  const study=useMemo(()=>{
    const stop=mode!=='none'&&ranges?{type:mode,value:mode==='atr'?multiple:distance,ranges}:undefined
    const target=targetMode!=='none'&&ranges&&!invalidTarget?{type:targetMode,value:targetValue,ranges}:undefined
    return outcomes(closes,screen.signals,screen.eligible,sessions,stop,target,slippageBps)
  },[closes,screen,sessions,ranges,mode,distance,multiple,targetMode,targetValue,invalidTarget,slippageBps])
  const {events,n,wins,median,worst,baseline,total,mean,noStopMean,hits,targets,skipped,ambiguous,holdWins}=study
  const event=events[index]
  const pending=events.length-n-skipped
  const usingRules=withStop||withTarget
  const rate=n?100*wins/n:null
  const last=rows.length-1
  const {averages,eligible}=screen
  const name=cup?'breakout candidate':above?'upward cross':'downward cross'
  const matched=events[0]?.at===last
  const [expanded,setSettings]=useState<boolean|null>(null)
  const [wide,setWide]=useState(false)
  const settings=expanded??wide
  const [candles,setCandles]=useState(true)
  const setupId=useId()
  const root=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const board=root.current?.closest<HTMLElement>('.tq-board')
    const nav=board?.querySelector<HTMLElement>('.tq-nav')
    if(!board||!nav)return
    // Switching from a side rail to a single row changes the anchor as the lazy panel loads.
    const frame=requestAnimationFrame(()=>{
      if(!nav.closest('.x-tabs')&&nav.scrollWidth>nav.clientWidth&&location.hash==='#'+symbol.toLowerCase()+'-trading-lab'){
        board.scrollIntoView({block:'start',behavior:'instant'})
      }
    })
    let previousWidth=0
    const observer=new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width
      if(width===previousWidth)return
      previousWidth=width
      if(!width)return
      setWide(width>=800)
      const current=nav.querySelector<HTMLElement>('a[aria-current][href$="-trading-lab"]')
      if(!nav.closest('.x-tabs')&&current&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=current.offsetLeft-(nav.clientWidth-current.offsetWidth)/2
    })
    observer.observe(root.current!)
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
  },[symbol])
  const positionControl=<label>Position ($)<input type="number" min="0.01" max="1000000000" step="any" inputMode="decimal"
          value={amount} aria-invalid={!valid} onChange={e=>setAmount(e.target.value)}/></label>
  const stake=valid?capital.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0}):'Edit position'
  const stopLabel=withStop?(mode==='atr'?multiple+'× ATR':distance+'%')+' stop':'No stop'
  const targetLabel=withTarget?invalidTarget?'Edit target':(targetMode==='price'?formatPrice(targetValue):targetMode==='atr'?targetMultiple+'× ATR':targetPercent+'%')+' target':'No target'
  if(planning && planner && execution && ranges)return planner({rows,ranges,symbol,fields,edit,switchView:mc=>{setSimulation(mc);showPlan(false);selectResults(mc)}})
  return <div className={planner?"tni-trade-lab td-backtest":"tni-trade-lab"} ref={root}
    data-strategy={cup?'Cup with handle':fast+' / '+slow+' SMA '+name}>
    <div className="tni-trade-header">
      <div className="tni-trade-title">
        <div className="tni-trade-symbol"><Icon name="candles"/></div>
        <div><h2>{indexName??symbol} Trading Lab</h2>
          <div className="tni-trade-latest" role="status">
            <b data-match={matched}>{last<eligible?'Insufficient history':(matched?'New ':'No new ')+name}</b>
            {averages&&last>=eligible&&<span>{fast} SMA {formatPrice(averages.short[last])} · {slow} SMA {formatPrice(averages.long[last])}</span>}
          </div>
        </div>
      </div>
      <div className="tni-trade-quote"><strong>{formatPrice(closes[last])}</strong><span>{day(rows[last][0])} close</span></div>
    </div>
    <div className="tni-trade-setup">
      <label className="tni-trade-strategy">
        <span>Strategy</span>
        <select value={strategy} onChange={e=>{setStrategy(e.currentTarget.value as StrategyId);setIndex(0);selectResults(simulation,e.currentTarget.value as StrategyId)}}>
          {strategies.map(({id,label,compact})=><option key={id} value={id}>{wide?compact:label}</option>)}
        </select>
        <Icon name="down"/>
      </label>
      <div className="tni-trade-controls">
        {cup?<label>Minimum cup length<select value={minCup} onChange={e=>{setMinCup(+e.target.value);setIndex(0)}}>
          {[20,35,60].map(d=><option value={d} key={d}>{d} sessions</option>)}</select></label>:
          <><label>Simple averages<select value={pair} onChange={e=>{setPair(+e.target.value);setIndex(0)}}>
            {pairs.map(([a,b],i)=><option key={a} value={i}>{a} / {b} days</option>)}</select></label>
          <label>Fast average<select value={above?'up':'down'} onChange={e=>{setAbove(e.target.value==='up');setIndex(0)}}>
            <option value="up">Crosses above</option><option value="down">Crosses below</option></select></label></>}
        <div role="group" aria-label="Trading sessions after entry">Sessions after entry
          <div className="tni-trade-horizon">{[5,20,60].map(d=><button key={d} aria-pressed={sessions===d} onClick={()=>setSessions(d)}>{d}</button>)}</div>
        </div>
      </div>
      <button className="tni-trade-toggle" type="button" aria-expanded={settings} aria-controls={setupId} onClick={()=>setSettings(!settings)}>
        <Icon name="settings"/><b>{execution?'Position, exits & slippage':'Position & exits'}</b><span>{stake} · {stopLabel} · {targetLabel}{execution?' · '+slippageBps+' bps/side':''}</span><Icon name="down"/>
      </button>
      <div className="tni-trade-settings" id={setupId} hidden={!settings}>
        <div><label>Stop loss<select disabled={!ranges} value={mode} onChange={e=>setMode(e.target.value as typeof mode)}>
          <option value="none">No stop</option><option value="percent">Percentage</option><option value="atr">ATR (14)</option>
        </select></label>
        {withStop&&<label className="tni-trade-slider">
          {mode==='atr'?'ATR multiple':'Stop distance'} <b>{mode==='atr'?multiple+'×':distance+'%'}</b>
          {mode==='atr'?<input type="range" aria-label="ATR multiple" min=".5" max="4" step=".25" value={multiple}
            onChange={e=>setMultiple(+e.target.value)}/>:<input type="range" aria-label="Stop distance in percent"
            min="1" max="30" step=".5" value={distance} onChange={e=>setDistance(+e.target.value)}/>}
        </label>}</div>
        <div><label>Profit target<select disabled={!ranges} value={targetMode} onChange={e=>{
          if(e.target.value==='price'&&!targetPrice){
            const entry=event?closes[event.at+1]??closes[last]:closes[last]
            setTargetPrice((entry*1.1).toFixed(entry<1?4:2))
          }
          setTargetMode(e.target.value as typeof targetMode)
        }}>
          <option value="none">No target</option><option value="percent">Percentage</option>
          <option value="price">{indexName?'Index points':'Price ($)'}</option><option value="atr">ATR (14)</option>
        </select></label>
        {targetMode==='price'&&<label className="tni-trade-slider">{indexName?'Target (points)':'Target price ($)'}
          <input aria-invalid={invalidTarget} type="number" min="0.0001" max="1000000000" step="any" inputMode="decimal"
            value={targetPrice} onChange={e=>setTargetPrice(e.target.value)}/></label>}
        {targetMode==='percent'&&<label className="tni-trade-slider">Target gain <b>{targetPercent}%</b>
          <input type="range" aria-label="Profit target in percent" min="1" max="60" step=".5" value={targetPercent}
            onChange={e=>setTargetPercent(+e.target.value)}/></label>}
        {targetMode==='atr'&&<label className="tni-trade-slider">ATR multiple <b>{targetMultiple}×</b>
          <input type="range" aria-label="Target ATR multiple" min=".5" max="8" step=".25" value={targetMultiple}
            onChange={e=>setTargetMultiple(+e.target.value)}/></label>}</div>
        {execution?<div className="ix-execution">{positionControl}
        <label className="tni-trade-slider">Slippage per side <b>{slippageBps} bps</b>
          <input type="range" aria-label="Slippage per side in basis points" min="0" max="100" step="1"
            aria-valuetext={slippageBps+' basis points per side'} value={slippageBps} onChange={e=>setSlippageBps(+e.target.value)}/>
        </label></div>:positionControl}
      </div>
      {!valid&&<div role="alert">Enter a position above $0 and up to $1 billion.</div>}
      {!ranges&&<div role="alert">Stops and targets are unavailable because the daily ranges do not match the close history.</div>}
    </div>
    <div className="tni-trade-results">
      {invalidTarget?<div role="alert">Enter a positive target price up to {indexName?'1 billion points':'$1 billion'} or choose No target.</div>:<>
      {targetMode==='price'&&<div className="tni-trade-notice">Fixed target {formatPrice(targetValue)} {indexName?'points':'per share'}. Skipped {skipped} {skipped===1?'entry':'entries'} at or above it.</div>}
      {ambiguous>0&&<div className="tni-trade-notice">Both levels touched in {ambiguous} {ambiguous===1?'case':'cases'} with unknown order. Stop counted first.</div>}
      <div className="tni-trade-views" role="group" aria-label="Trading Lab results">
        {planner&&<button onClick={()=>{showPlan(true);selectView("trade-plan")}} aria-pressed={false}><Icon name="candles"/>Trade plan</button>}
        <button aria-pressed={!simulation} onClick={()=>{setSimulation(false);selectResults(false)}}><Icon name="history"/>Historical results</button>
        <button aria-pressed={simulation} onClick={()=>{setSimulation(true);selectResults(true)}}><Icon name="simulation"/>Monte Carlo</button>
        <span>{pending?pending+' pending · ':''}{rows[eligible]&&'Since '+day(rows[eligible][0])}</span>
      </div>
      {simulation?<TradeSimulation slippageBps={slippageBps} returns={study.returns} trades={trades} setTrades={setTrades} capital={valid?capital:null}/>:<>
      <div aria-live="polite" className="tni-trade-summary">
        <div className="tni-trade-stats">
          <div className="tni-win">
            {rate!==null&&<svg width="48" height="48" aria-hidden="true" viewBox="0 0 48 48" fill="none" strokeWidth="5.5">
              <circle cx="24" cy="24" r="20" stroke="#e5edf6"/>
              <circle cx="24" cy="24" r="20" pathLength="100" stroke="#108677" strokeDasharray={rate+' 100'} transform="rotate(-90 24 24)" strokeLinecap={rate?'round':'butt'}/>
            </svg>}
            <div>Win rate<strong>{rate===null?'—':rate.toFixed(1)+'%'}</strong></div>
          </div>
          {execution?<div>Buy &amp; hold<strong>{n?(100*holdWins/n).toFixed(1)+'%':'—'}</strong><span>win rate, same entries</span></div>:<div>Baseline<strong>{baseline===null?'—':baseline.toFixed(1)+'%'}</strong><span>win rate across all eligible entries</span></div>}
          <div>Avg. P&amp;L<strong className={hue(mean)}>{percent(mean,execution?2:1)}</strong></div>
          <div>Median<strong className={hue(median)}>{percent(median)}</strong></div>
          <div>Worst<strong className={hue(worst)}>{percent(worst)}</strong></div>
        </div>
        <div className="tni-trade-versus">
          <b>{n?wins+(wins===1?' win':' wins')+' in '+n+(n===1?' trade':' trades'):'No completed trades'}</b>
          {execution?<><span>Buy &amp; hold avg. <b>{percent(noStopMean,2)}</b></span>
           <span>Difference <b>{mean===null||noStopMean===null?'—':(mean>noStopMean?'+':'')+(mean-noStopMean).toFixed(2)+' pp'}</b></span>
           <span>Slippage <b>{slippageBps} bps per side</b></span></>:usingRules&&<span>Hold to end <b>{percent(noStopMean)}</b></span>}
          {withTarget&&<span>Target hit <b>{targets} of {n}</b></span>}
          {withStop&&<span>Stopped out <b>{hits} of {n}</b></span>}
          <span className="tni-period">{pending?pending+' pending · ':''}{rows[eligible]&&'Since '+day(rows[eligible][0])}</span>
          {!execution&&!usingRules&&<span className="tni-baseline">The baseline tests every eligible entry with the same exits.</span>}
        </div>
      </div>
      {execution&&<div className="tni-trade-note">Buy &amp; hold uses the same entry dates and holds for {sessions} sessions. Both tests include {(slippageBps/100).toFixed(2)}% slippage on each purchase and sale. {!usingRules&&'With no exit rules, the two tests match. '}The win rate for all eligible entries with these rules was {baseline===null?'unavailable':baseline.toFixed(1)+'%'}.</div>}
      {(cup||(n>0&&n<10))&&<div className="tni-trade-notice">
        {n>0&&n<10&&<b>Very small sample. Treat these as examples. </b>}
        {cup&&<>Price only. Volume confirmation is unavailable.</>}
      </div>}
      {event?<div className="tni-trade-example">
        <div className="tni-trade-display">
          <div className="tni-trade-row">
            <strong>{index===0?'Latest':'Earlier'} {name}</strong>
            <div className="tni-trade-pick">
              <button aria-label="Older signal" disabled={index===events.length-1} onClick={()=>setIndex(index+1)}><Icon name="left"/></button>
              <select aria-label="Signal date" value={index} onChange={e=>setIndex(+e.target.value)}>
                {events.map(({at},i)=><option value={i} key={at}>{day(rows[at][0])}</option>)}
              </select>
              <button aria-label="Newer signal" disabled={index===0} onClick={()=>setIndex(index-1)}><Icon name="right"/></button>
            </div>
            {ranges&&!event.skipped&&<div className="tni-chart-type" role="group" aria-label="Chart type">
              <button aria-label="Candlestick chart" title="Candlestick chart" aria-pressed={candles} onClick={()=>setCandles(true)}><Icon name="candles"/></button>
              <button aria-label="Line chart" title="Line chart" aria-pressed={!candles} onClick={()=>setCandles(false)}><Icon name="line"/></button>
            </div>}
          </div>
          {!event.skipped&&<SignalChart key={[event.at,sessions,name,pair,minCup].join('-')} {...{formatPrice,rows,ranges,candles,signal:event,sessions,averages,fast,slow}}/>}
        </div>
        {event.skipped?<div className="tni-trade-notice" role="status">Skipped. The entry close was {formatPrice(closes[event.at+1])}. Raise the target above that price or select another date.</div>:<>
        <div className="tni-trade-outcome" aria-live="polite">
          <div>{slippageBps?'Entry fill':'Entry close'} <b>{event.at<last?formatPrice(closes[event.at+1]*(1+slippageBps/10000)):'Pending'}</b>{event.at<last&&day(rows[event.at+1][0])}</div>
          <div>{event.reached?'Target hit':event.gap?'Gap exit':event.stopped?'Stop hit':slippageBps?'Exit fill':'Exit close'} <b>{event.fill===null?'Pending':formatPrice(event.fill*(1-slippageBps/10000))}</b>{event.exit!==null&&day(rows[event.exit][0])}</div>
          <div>Profit / loss <b className={hue(event.change)}>{percent(event.change,2)}</b>
            {valid&&event.change!==null&&<span className={hue(event.change)}>{(capital*event.change/100).toLocaleString('en-US',{style:'currency',currency:'USD',signDisplay:'exceptZero'})}</span>}</div>
        </div>
        {usingRules&&<div className="tni-trade-note">
          {(mode==='atr'||targetMode==='atr')&&<>Signal ATR {formatPrice(ranges![event.at].atr)}. </>}
          {event.level!==null&&(event.level>0?'Fixed stop at '+formatPrice(event.level)+'. ':'Stop falls below the price floor. ')}
          {event.goal!==null&&<>Target {formatPrice(event.goal)}. </>}
          {event.ambiguous?'Both levels touched. Stop assumed first. ':event.gap?
            event.reached?'Opened above the target. ':'Opened below the stop. ':event.stopped?'Exited at the stop. ':
            event.reached?'Exited at the target. ':event.exit!==null?'Held to the final close. ':''}
          {event.unprotected!==null?'Hold to end '+percent(event.unprotected,2)+'.':'Full window pending.'}
        </div>}
        </>}
      </div>:<div className="tni-trade-note">No matches in the saved history. Try a different setting.</div>}
      </>}
      </>}
      <details>
        <summary>How this test works</summary>
        {cup?<p>The left rim is a 10-session high after a gain of at least 10% in 30 sessions. The cup spans {minCup}–126 sessions and falls 12–45%. The low must occur in the middle half, with at least five closes in the bottom quarter. The right rim recovers to within 5% of the left. The handle lasts 5–20 sessions, dips 2–15% and stays in the upper half. The first close above the left rim counts once. These are TNI screening rules. <a href="https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-patterns/cup-with-handle">Pattern background</a></p>:
          <p>A simple moving average (SMA) is the mean of the last daily closes, including the current close. We flag the day the {fast}-day average moves {above?'above':'below'} the {slow}-day average after being {above?'at or below':'at or above'} it. <a href="https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/sma">SMA background</a></p>}
        <p>Signals use only prices available at that close. Each example buys at the next close, even after a downward cross. Shading marks time in the position. It exits at the first target or stop, or after {sessions} sessions. {indexName?'Dollar results model a position that tracks the price index.':'Dollar P&L assumes fractional shares.'} Hold to end ignores both exit rules for the same entries.</p>
        <p>The target is a percentage gain, a fixed {indexName?'index level':'price per share'}, or a multiple of signal-day ATR added to the entry. A fixed price skips entries at or above it. Starting after the entry session, a high reaching the target assumes a sale there, or at the open if higher. The green dot marks a target exit. If the open is between both levels and the day touches both, we assume the stop came first. <a href="https://www.investor.gov/introduction-investing/investing-basics/glossary/limit-orders">Limit order fills are not guaranteed.</a></p>
        <p>The stop stays fixed below entry by the chosen percentage or a multiple of the signal day’s <a href="https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/atr">14-session average true range</a> (Wilder smoothing). Beginning the session after entry, a low at or below the stop exits at the stop price, or at the open if it gaps below. The red dot marks a simulated stop exit. <a href="https://www.finra.org/investors/insights/stop-orders-factors-consider-during-volatile-markets">Actual fills can differ.</a></p>
        {execution&&<p>One basis point is 0.01%. Slippage raises the modeled purchase price and lowers the sale price, including a sale after a gap. Stop and target triggers use observed prices. Buy &amp; hold uses the same completed entries, ignores both triggers and exits at the scheduled close. The difference in average returns is in percentage points (pp). It is a comparison of trades, not a compounded portfolio.</p>}
        <p>The baseline win rate applies the same exit rules to {total.toLocaleString('en-US')} complete windows after the minimum history for this rule. Summary figures exclude unfinished windows, even after an early stop. Average P&amp;L is the arithmetic mean of individual returns. Windows can overlap, so observations may be related.</p>
        <p><a href={source}>{indexName?'Index closes':'Split-adjusted closes'}</a> exclude distributions, {execution?'commissions':'trading costs'} and taxes. Past results do not predict future returns.</p>
      </details>
    </div>
  </div>
}

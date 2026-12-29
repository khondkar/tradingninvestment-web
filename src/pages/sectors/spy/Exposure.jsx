import {EtfLink,EtfStudies,EtfDirectory,etfResearch} from "./EtfStudies"
import {useContext,useEffect,useMemo,useState,useRef} from 'react'
import {createPortal} from 'react-dom'
import studies from '../../../research/generated/holding-studies.json'
import {Amount} from './Growth'
import {ChartTools,Icon,SaveCSV} from './ChartTools'
import {teal,ink,navy,format,money,date} from './study.mjs'
import {dots,holdingGroups} from './holdingDots.mjs'

import {StudyContext} from './context'

const names={
 AAPL:'Apple',MSFT:'Microsoft',NVDA:'Nvidia',AMZN:'Amazon',AVGO:'Broadcom',
 GOOGL:'Alphabet A',META:'Meta',GOOG:'Alphabet C',TSLA:'Tesla','BRK.B':'Berkshire'
}
function research(ticker){
 if(ticker==='META')return {href:'/meta-stock-price-returns-risk-backtests/',label:'Meta Platforms (META) Stock Price, Returns, Risk & Backtests'}
 const stock=studies.stocks.find(s=>s.symbol===ticker)
 if(stock)return {href:stock.path,label:stock.title}
 // The two Alphabet share classes have different weights but one company study.
 if(ticker==='GOOG')return {href:'/googl-stock-returns/',label:'Alphabet Class C · Open the GOOGL Class A study',caption:'GOOGL study'}
}

// Keep the article mounted. Returning doesn't have to reconstruct the chart,
// the search field, the selected period or the reader's scroll position.
function StudyReader({ticker,holding,link,close,back}){
 const dialog=useRef(null)
 const [loaded,ready]=useState(false)
 const href=link.href
 const title=holding?link.label:ticker+' · '+link.label+' research'
 useEffect(()=>{
  const panel=dialog.current
  panel.showModal()
  return()=>panel.close()
 },[])
 return createPortal(<dialog ref={dialog} id="spy-stock-reader" aria-label={title}
  onCancel={e=>{e.preventDefault();close()}}>
  <header>
   <button type="button" onClick={close}><Icon name="back" size={20}/>Back to SPY{back}</button>
   <span><strong>{ticker}</strong><small> · {holding?format(holding.weight,2)+'% of SPY':link.label}</small></span>
   <a href={href} target="_top" aria-label={'Open the full '+ticker+' article'}>Full article ↗</a>
  </header>
  {!loaded&&<div role="status">Loading {ticker} research…</div>}
  <iframe src={href} title={title} referrerPolicy="origin" onLoad={()=>ready(true)}/>
 </dialog>,document.body)
}

// An uninterrupted annular target covers the spaces between dots. Only the
// painted layer moves, so a stationary pointer never loses its target.
function point(a,r){
 return [(230+r*Math.sin(a)).toFixed(2),(230-r*Math.cos(a)).toFixed(2)].join(' ')
}
function slices(groups,groupAt){
 const buckets=groups.map(()=>[]),rest=[]
 dots.forEach((dot,i)=>(buckets[groupAt(i)]??rest).push(dot))
 let start=0
 const sectors=groups.map((g,i)=>{
  const section=buckets[i],after=(buckets[i+1]??rest)[0]
  const end=(section.at(-1).t+after.t)/2,angle=(start+end)/2
  // Meet the center link at 106 and include the lifted outer arc plus a little slack.
  const area='M'+point(start,106)+' A106 106 0 0 1 '+point(end,106)+' L'+point(end,242)+' A242 242 0 0 0 '+point(start,242)+'Z'
  const edge='M'+point(start+.008,229)+' A229 229 0 0 1 '+point(end-.008,229)
  start=end
  return {...g,marks:section.map(paint),area,edge,link:research(g.ticker),direction:{'--dx':Math.sin(angle),'--dy':-Math.cos(angle)}}
 })
 return {sectors,rest:rest.map(paint)}
}
const paint=({x,y})=><circle key={x+','+y} cx={x} cy={y} r="3.85"/>

function HoldingRing({chart,limit,total,dollars,plot,focus,highlight,clear,reset,children}){
 const {rest,sectors}=chart
 const selected=sectors[focus]
 const pitch=sectors.length>5?36:57
 const choice=selected?.ticker
 return <div className="sr-wheel">
  <svg viewBox="-12 -12 484 484" ref={plot} role="group" aria-label={'SPY top '+limit+' holdings, '+format(total,2)+'%. Choose a colored segment to open research.'}
   onPointerLeave={e=>{if(e.pointerType==='mouse')clear()}}
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear()}}
   onKeyDown={e=>{if(e.key==='Escape')reset()}}>
   <g fill="#d6e2e9" onPointerEnter={clear}>
    <circle data-cursor="" cx="230" cy="230" r="174" fill="none" stroke="transparent" strokeWidth="112"/>
    {rest}
   </g>
   {sectors.map(({ticker,color,marks,direction,edge},i)=>
    <g key={ticker} className="sr-dot-slice" fill={color} pointerEvents="none"
      data-state={focus===i?'raised':selected?'soft':'idle'} style={direction}>
     {marks}
     <path data-cursor="" d={edge} stroke={color} strokeWidth="3.6" strokeLinecap="round" fill="none"/>
    </g>)}
   <g textAnchor="middle" className={selected?'sr-ring-paused':'sr-ring-summary'}>
    <text x="230" y="190" fill={ink} fontSize="21" fontWeight="600">Top {limit}</text>
    <text x="230" y="248" fill={navy} fontSize="52" fontWeight="720" letterSpacing="-2">{format(total,2)}%</text>
    <text x="230" y="284" fontWeight="630" fontSize={dollars(total).length>12?19:24} fill={teal}>{dollars(total)}</text>
   </g>
   {selected&&<g key={choice} data-cursor="" className="sr-focus-readout" textAnchor="middle" pointerEvents="none">
    <text x="230" y="168" fill={navy} fontSize="22" fontWeight="720">{names[choice]??choice}</text>
    <text x="230" y="197" fill={ink} fontSize="19" fontWeight="600">{names[choice]?choice:'Combined'}</text>
    <text x="230" y="244" fill={selected.color} fontSize="45" fontWeight="730" letterSpacing="-1.6">{format(selected.weight,2)}%</text>
    <text x="230" y="277" fill={navy} fontSize={dollars(selected.weight).length>12?18:24} fontWeight="650">{dollars(selected.weight)}</text>
    <text x="230" y="308" fill={teal} fontWeight="650" fontSize="16">{selected.link?(selected.link.caption??'Open study')+' ↗':'See table ↓'}</text>
   </g>}
   <g data-cursor="">
    {sectors.map(({ticker,area,link,weight},i)=>
     <a key={ticker} href={link?.href??'#spy-positions'} className="sr-arc-link" data-ticker={ticker}
      aria-label={ticker+', '+format(weight,2)+'%, '+dollars(weight)+'. '+(link?.label??'See positions')}
      onFocus={()=>highlight(i)} onPointerEnter={()=>highlight(i)} onPointerDown={()=>highlight(i)}>
      <path d={area} fill="transparent"/>
     </a>)}
    {selected?.link&&<a key={choice} data-ticker={choice} href={selected.link.href} tabIndex={-1} aria-label={selected.link.label}><circle cx="230" cy="230" r="106" fill="transparent"/></a>}
   </g>
   <g display="none" data-export-view="0 0 1024 482">
    {['Holding','Weight','Exposure'].map((s,i)=><text key={s} x={[532,768,1018][i]} y="30" textAnchor={i?'end':'start'} fontSize="19" fontWeight="600" fill={ink}>{s}</text>)}
    {[...sectors,{ticker:'Rest of SPY',weight:100-total,color:'#d6e2e9'}].map((r,i)=>
     <g key={r.ticker} transform={'translate(0 '+(66+i*pitch)+')'} fontSize="20" fontWeight="650" fill={navy}>
      <path d="M503 -24H1018" stroke="#dce6ec"/>
      <circle cx="513" cy="-7" r="7.5" fill={r.color}/>
      <text x="532">{r.ticker}</text>
      <text x="768" textAnchor="end" fill={ink}>{format(r.weight,2)}%</text>
      <text x="1018" textAnchor="end">{dollars(r.weight)}</text>
     </g>)}
   </g>
  </svg>
  {children}
 </div>
}

export default function Exposure({profile,stocks}){
 const [term,search]=useState(''),[hover,pointAt]=useState(null)
 const {selection,set,limit,expand,stock,openStock,closeStock,compareFund,crisis}=useContext(StudyContext)
 const {amount}=selection,plot=useRef(null)
 const {rows,total,chart}=useMemo(()=>{
  const {rows,total,groups,groupAt}=holdingGroups(stocks,limit)
  return {rows,total,chart:slices(groups,groupAt)}
 },[stocks,limit])
 const results=rows.filter(r=>(r.ticker+' '+r.name).toLowerCase().includes(term.trim().toLowerCase()))
 const story=useStory(stocks,limit,stock)
 const returned=story.index
 const markReturn=i=>{if(i!=null&&i<10)story.change({index:i})}
 const focus=hover??returned
 const clear=()=>pointAt(null)
 const highlight=i=>pointAt(i)
 const reset=()=>{clear();story.change({index:0})}
 useEffect(()=>{
   if(hover==null||hover===returned||hover>=10||stock)return
   const timer=setTimeout(()=>markReturn(hover),170)
   return()=>clearTimeout(timer)
 },[hover,returned,stock])
 const reading=rows.find(r=>r.ticker===stock)
 const study=reading?research(stock):etfResearch(stock)
 const reader=study&&<StudyReader ticker={stock} holding={reading} link={study} close={closeStock}
  back={story.stage==='holdings'&&reading?' holdings':''}/>
 const source=useRef(null)
 useEffect(()=>{
  if(stock||!source.current)return
  const {anchor,ticker}=source.current
  source.current=null
  const i=chart.sectors.findIndex(s=>s.ticker===ticker)
  const target=anchor.isConnected?anchor:plot.current?.querySelector('a[data-ticker="'+ticker+'"]')
  target?.focus({preventScroll:true})
  // Native history traversal can blur the opener. Keep the last holding
  // selected until the next chart interaction even if that happens.
  markReturn(i>=0?i:null)
 },[stock,chart])
 function visit(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const anchor=e.target.closest('a[data-ticker]')
  if(!anchor||!research(anchor.dataset.ticker))return
  e.preventDefault()
  source.current={anchor,ticker:anchor.dataset.ticker}
  openStock(anchor.dataset.ticker)
 }
 const other=100-total
 const dollars=x=>money(x*amount/100,2)
 const cols=['Ticker','Company','Weight %','USD','Shares','Holdings as of']
 const csv=list=>[cols,...list.map(r=>[r.ticker,r.name,r.weight,(r.weight*amount/100).toFixed(2),r.shares,profile.holdDate])]
 const go=(stage,extra={})=>{clear();story.change({stage,...extra},true)}
 const picker=<Picker {...{story,rows}}/>
 if(story.stage!=='holdings')return <section id="spy-holdings" className="sr-ui sr-ownership" data-study="holdings" onClick={visit}>
  {reader}
  {story.stage==='fees'?<FeeStory {...{amount,set,story,go,compareFund,crisis}}/>:<FollowUp {...{profile,amount,set,story,go,picker,crisis}}/>}
  <EtfDirectory/>
 </section>
 return <section id="spy-holdings" className="sr-ui sr-ownership" data-study="holdings" onClick={visit}>
  {reader}
  <div className="sr-row sr-options">
   <span className="sr-title">Investment <Amount amount={amount} set={set}/></span>
   <div role="group" aria-label="Largest holdings" className="sr-periods">
    {[5,10,25].map(n=><button key={n} onClick={()=>{reset();expand(n);search('')}} aria-pressed={limit===n}>Top {n}</button>)}
   </div>
  </div>
  <div className="sr-weight">
   <HoldingRing {...{chart,limit,total,dollars,plot,focus,highlight,clear,reset}}>
    <div className="nq-intro">
     <div className="nq-pickline">{picker}<span>Select a slice to open research ↗</span></div>
     <Prompt onClick={()=>go('fees',{via:'holdings'})}>Which S&amp;P 500 ETF costs less than SPY?</Prompt>
     {crisis('holdings')}
     <button className="nq-other" type="button" onClick={()=>go('mix',{via:'holdings',fund:story.peer?story.fund:'SPYM'})}>How much {story.name} would I own in another ETF? →</button>
    </div>
   </HoldingRing>
   <div>
    <div className="sr-kicker">SPY holdings · {date(profile.holdDate)}</div>
    <h2>{limit} of {profile.count} holdings account for <span>{format(total,2)}% of SPY.</span></h2>
    <div className="sr-weights" data-long={amount>=1000000}>
     {chart.sectors.map((r,i)=><a key={r.ticker} data-ticker={r.ticker} href={r.link?.href??'#spy-positions'}
      data-active={focus===i} onFocus={()=>highlight(i)} onBlur={clear} onPointerEnter={()=>highlight(i)} onPointerDown={()=>highlight(i)} onPointerLeave={clear}>
      <b><i style={{background:r.color}}/>{r.ticker}<small>{r.link?.caption??names[r.ticker]}</small></b>
      <span>{format(r.weight,2)}%</span><strong>{dollars(r.weight)}</strong><em aria-hidden="true">{r.link?'↗':'↓'}</em>
     </a>)}
     <div><b>Rest of SPY</b><span>{format(other,2)}%</span><strong>{dollars(other)}</strong></div>
    </div>
   </div>
  </div>
  <ChartTools plot={plot} file={'top-'+limit} rows={csv(rows)}
   title={'SPY · Top '+limit+' holdings · '+format(total,2)+'%'} note={'Exposure on '+money(amount,amount%1?2:0)+' · One dot ≈ 0.1% of assets · '+date(profile.holdDate)}
   source="Stock Analysis · Portfolio weights">
   <details><summary><Icon name="info"/>One dot ≈ 0.1% of assets · {date(profile.holdDate)}</summary>
    <p>The colored dots represent the largest positions. Gray is the rest of the fund. Dollars are estimates based on published weights, rounded before aggregation. <a href={profile.source}>Holdings source ↗</a></p>
    {rows.some(r=>r.ticker==='GOOG')&&<p>Alphabet has two share classes in SPY. GOOGL is Class A and GOOG is Class C. Each has its own weight and dollar amount. Both links open the GOOGL study.</p>}
    <a href="/images/social/spy-holdings.png" download="SPY-Top-10-holdings.png">Download the $10,000 top 10 card</a></details>
  </ChartTools>
  <details className="sr-table" id="spy-positions">
   <summary>Search the top {limit} positions <Icon name="drop"/></summary>
   <div className="sr-row"><input type="search" placeholder="Ticker or company" aria-label="Search SPY holdings" value={term} onChange={e=>search(e.target.value)}/>
   <SaveCSV rows={csv(results)} file="holdings-filtered"/></div>
   <div className="sr-scroll"><table><thead><tr><th>Holding</th><th>Weight</th><th>Exposure</th><th>Shares</th></tr></thead>
    <tbody>{results.map(r=><tr key={r.ticker}><th>{research(r.ticker)?<a data-ticker={r.ticker} href={research(r.ticker).href}>{r.ticker} ↗</a>:r.ticker}<small>{r.name}</small></th><td>{format(r.weight,2)}%</td><td>{dollars(r.weight)}</td><td>{format(r.shares)}</td></tr>)}</tbody>
   </table></div>
   {!results.length&&<p>No matches in the top {limit}.</p>}
  </details>
  <EtfDirectory/>
  <div className="sr-links"><a href="#spy-fundamentals">Fund facts and fees →</a><a href={profile.issuer}>Full portfolio at State Street ↗</a></div>
 </section>
}

import snapshots from './positions.json'
const peers=['SPYM','VOO','IVV','QQQ','VGT','XLK','VTI']
const counterpart=(ticker,fund)=>snapshots[fund]?.stocks.find(s=>s.ticker===ticker)
const sapphire='#3c63ba', red='#b63756'
const percent=v=>format(v,2)+'%'
const signed=(v,fn)=>(v>0?'+':v<0?'−':'')+fn(Math.abs(v))
const usd=cents=>money(cents/100,2)
const whole=v=>money(v,v%1?2:0)
function useStory(stocks,limit,stock){
 const read=(search)=>{
  const q=new URLSearchParams(search)
  const val=(key,low,high,base)=>q.has(key)&&Number.isInteger(+q.get(key))&&+q.get(key)>=low&&+q.get(key)<=high?+q.get(key):base
  const index=Math.max(0,stocks.slice(0,10).findIndex(r=>r.ticker===q.get('holding')))
  const stage=['mix','shock','fees'].includes(q.get('story'))?q.get('story'):'holdings'
  const fund=peers.includes(q.get('fund'))?q.get('fund'):stage==='mix'||stage==='shock'?'QQQ':'SPYM'
  return {index,stage,fund,via:q.get('via')==='fees'?'fees':'holdings',split:val('split',0,100,50),move:val('move',-30,30,-10)}
 }
 const [state,update]=useState(()=>read(""))
 useEffect(()=>{
  const restore=()=>{if(!history.state?.spyHolding&&!stock)update(read(location.search))}
  restore()
  window.addEventListener('popstate',restore)
  window.addEventListener('spy-explore',restore)
  return()=>{window.removeEventListener('popstate',restore);window.removeEventListener('spy-explore',restore)}
 },[stock])
 const index=state.index<limit?state.index:0
 const row=stocks[index],stage=state.stage
 const fund=['mix','shock'].includes(stage)&&!counterpart(row.ticker,state.fund)?'SPYM':state.fund
 const peer=counterpart(row.ticker,fund)
 function change(patch,navigate=false){
  const next={...state,index,fund,...patch}
  if((next.index!==index&&stage==='holdings')||next.stage==='holdings'&&stage==='shock')next.move=-10
  const ticker=stocks[next.index].ticker
  if(['mix','shock'].includes(next.stage)&&!counterpart(ticker,next.fund))next.fund='SPYM'
  const url=new URL(location.href)
  Object.entries({holding:ticker,story:next.stage,split:next.split,move:next.move,fund:next.fund,via:next.via}).forEach(([key,value])=>url.searchParams.set(key,value))
  if(navigate)url.hash='spy-holdings'
  history[navigate?'pushState':'replaceState'](history.state,'',url)
  update(next)
  if(navigate)requestAnimationFrame(()=>{
   const el=document.getElementById('spy-holdings')
   el.scrollIntoView({block:'start',behavior:'instant'})
   el.querySelector('.nq-outcome,.nq-intro button')?.focus({preventScroll:true})
  })
 }
 return {...state,index,stage,row,fund,name:names[row.ticker],peer,change}
}

function Picker({story,rows}){
 return <label className="nq-picker">
  <select aria-label="Explore a holding" value={story.index} onChange={e=>story.change({index:+e.target.value})}>
   {rows.slice(0,10).map((r,i)=><option key={r.ticker} value={i} disabled={story.stage!=='holdings'&&!counterpart(r.ticker,story.fund)}>{names[r.ticker]} · {r.ticker}</option>)}
  </select>
  <span aria-hidden="true">{story.row.ticker}</span><Icon name="drop" size={16}/>
 </label>
}
function Prompt({children,onClick}){
 return <button type="button" className="nq-prompt" onClick={onClick}>
  <span><small>Explore next</small>{children}</span>
  <span className="nq-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16M13 5l7 7-7 7"/></svg></span>
 </button>
}

// Work in cents and basis points. Round once for each aggregate. The displayed
// QQQ leg absorbs any fractional-cent difference between the two components.
function exposure(amount,row,peer,split,move){
 const principal=Math.round(amount*100)
 const spy=Math.round(row.weight*100),qqq=peer?Math.round(peer.weight*100):spy
 const weight=(spy*(100-split)+qqq*split)/10000
 const fraction=spy*(100-split)/(weight*10000)
 const start=Math.round(principal*spy/10000)
 const end=Math.round(principal*qqq/10000)
 const total=Math.round(principal*weight/100)
 const left=Math.round(principal*spy*(100-split)/1000000)
 const effect=Math.sign(move)*Math.round(principal*weight*Math.abs(move)/10000)
 return {weight,fraction,principal,start,end,total,left,right:total-left,delta:total-start,effect}
}
const beadRows=Array.from({length:7},(_,i)=>{
 const r=149+i*11
 const count=80+6*i
 return Array.from({length:count},(_,j)=>{
  const t=(j+0.5)/count*2*Math.PI
  return {x:(230+r*Math.sin(t)).toFixed(2),y:(230-r*Math.cos(t)).toFixed(2),t}
 })
}).flat().sort((a,b)=>a.t-b.t)
function studyAttrs(fund,ticker){
 const link=fund?etfResearch(fund):research(ticker)
 if(!link)return null
 return {href:new URL(link.href,'https://tradingninvestment.com').href,
  'aria-label':'Open '+(fund||ticker)+' research','aria-haspopup':'dialog',
  ...(fund?{'data-etf-study':fund}:{'data-ticker':ticker})}
}
function StudyText({fund,ticker,children}){
 const target=studyAttrs(fund,ticker)
 return target?<a className="nq-study" {...target}>{children}</a>:children
}
function SourceRing({fraction,colors,value,over,under,parts,description,plot,ledger,caption,fund,ticker,byFund}){
 const cut=Math.round(fraction*beadRows.length)
 const segments=[fraction,1-fraction]
 const primary=studyAttrs(ticker?null:fund,ticker)
 const sleeve=byFund&&fraction<1&&studyAttrs(fund)
 return <div className="nq-figure">
  <svg viewBox="0 0 460 460" ref={plot} className="nq-ring" role={primary?'group':'img'} aria-label={description}>
   <g transform="translate(460 0) scale(-1 1)">
   {segments.map((size,i)=>size>0&&<circle key={i} cx="230" cy="230" r="222" fill="none" stroke={colors[i]} strokeWidth="4" strokeLinecap="round"
    pathLength="100" strokeDasharray={size>=1?'100 0':Math.max(.001,size*100-.9)+' 100'}
    transform={'rotate('+(-90+(i?fraction*360:0)+1.62)+' 230 230)'}/>)}
   {beadRows.map(({x,y},i)=><circle key={i} cx={x} cy={y} r="4.32" fill={colors[i<cut?0:1]}/>)}
   </g>
   <g textAnchor="middle" fill={navy}>
    <text x="230" y="183" fontWeight="620" fontSize={Math.min(24,404/over.length)} fill={ink}>{over}</text>
    <text x="230" y="246" fontSize={Math.min(54,475/value.length)} letterSpacing="-1.6" fontWeight="740">{value}</text>
    <text x="230" y="286" fontWeight="610" fontSize="22" fill={ink}>{under}</text>
   </g>
   {/* Continuous targets include the spaces between dots. Keep them out of downloads. */}
   {primary&&<g data-cursor="">
    <a {...primary} className="nq-ring-link">
     <title>{primary['aria-label']}</title>
     <circle cx="230" cy="230" r="228" fill="transparent"/>
     <text x="230" y="332" textAnchor="middle" fill={teal} fontSize="19" fontWeight="650">{ticker||fund} research ↗</text>
    </a>
    {sleeve&&<a {...sleeve} className="nq-ring-link">
     <title>{sleeve['aria-label']}</title>
     <circle cx="230" cy="230" r="184" stroke="transparent" strokeWidth="88" fill="none"
      pointerEvents="stroke" pathLength="100" strokeDasharray={(1-fraction)*100+' 100'} transform="rotate(-90 230 230)"/>
    </a>}
   </g>}
   <g display="none" data-export-view="0 0 1024 478">
    {parts.map(([label,n],i)=><g key={label} transform={'translate('+(520+i*256)+' 60)'}>
     <circle cx="0" cy="-7" r="8" fill={colors[i]}/>
     <text x="17" fontSize="22" fill={ink}>{label}</text>
     <text y="46" fontSize={Math.min(32,368/usd(n).length)} fontWeight="700" fill={navy}>{usd(n)}</text>
    </g>)}
    {ledger.map(([label,pct,amount],i)=><g key={label} transform={'translate(0 '+(200+i*77)+')'} fontSize="21" fill={navy}>
     <path d="M508 -45H1024" stroke="#dce6ec"/>
     <text x="514" fontWeight="600">{label}</text>
     <text x="784" textAnchor="end" fill={ink}>{pct}</text>
     <text x="1018" textAnchor="end" fontWeight="700">{amount}</text>
    </g>)}
    <path d="M508 386H1024" stroke="#dce6ec"/>
    <text x="514" y="425" fontSize="19" fill={ink}>{caption}</text>
   </g>
  </svg>
  <div className="nq-legend">{parts.map(([label,value],i)=><div key={label}>
   <span><i style={{background:colors[i]}}/>{byFund&&i===1&&etfResearch(fund)?<StudyText fund={fund}>{label} ↗</StudyText>:label}</span><b>{usd(value)}</b>
  </div>)}</div>
 </div>
}
function Slider({value,onChange,shock,left,right,stock,fund}){
 const low=shock?-30:0,high=shock?30:100
 const ticks=shock?[-30,-15,0,15,30]:[0,25,50,75,100]
 const label=n=>shock?signed(n,v=>v+'%'):n===0?'All SPY':n===100?'All '+fund:(100-n)+' / '+n
 return <div className="nq-slider" data-shock={shock}>
  <div><b>{left}</b><b style={{color:shock?(value<0?red:teal):sapphire}}>{right}</b></div>
  <input type="range" aria-label={shock?stock+' price change':'Portfolio in '+fund} aria-valuetext={shock?label(value):(100-value)+'% SPY, '+value+'% '+fund}
   min={low} max={high} step="1" value={value} onChange={e=>onChange(+e.target.value)}
   />
  <div className="nq-ticks">{ticks.map(n=><button type="button" key={n} aria-pressed={n===value} onClick={()=>onChange(n)}>{label(n)}</button>)}</div>
 </div>
}
function FollowUp({profile,amount,set,story,go,picker,crisis}){
 const plot=useRef(null)
 const {name,row,peer,stage,change,move,fund,via}=story
 const snapshot=snapshots[fund]
 const sameDate=profile.holdDate===snapshot.date
 const split=peer?story.split:0,shock=stage==='shock'
 const {weight,fraction,principal,start,end,total,left,right,delta,effect}=exposure(amount,row,peer,split,move)
 const price=signed(move,n=>n+'%'),effectPct=signed(weight*move/100,percent)
 const allocation=split===100?'100% '+fund:split===0?'100% SPY':(100-split)+'% SPY + '+split+'% '+fund
 const mixRows=[['SPY alone',percent(row.weight),usd(start)],['Your mix',percent(weight),usd(total)],[fund+' alone',percent(peer.weight),usd(end)]]
 const impactRows=[['Starting balance','',usd(principal)],['Portfolio change',effectPct,signed(effect,usd)],['New balance','',usd(principal+effect)]]
 const rising=move>0
 const parts=shock?[[rising?'Gain':'Loss',Math.abs(effect)],[rising?'Original value':'Remaining',rising?total:total+effect]]:[['Via SPY',left],['Via '+fund,right]]
 const over=shock?name+' after move':name+' exposure'
 const under=shock?price+' in '+row.ticker:percent(weight)+' of portfolio'
 const value=usd(shock?total+effect:total)
 const ledger=shock?impactRows:mixRows
 const title=shock?name+' '+price+' · Portfolio '+signed(effect,usd):name+' exposure · '+(delta===0?'No difference':usd(Math.abs(delta))+(delta>0?' more':' less'))+' vs. SPY alone'
 const dates='SPY '+date(profile.holdDate)+' · '+fund+' '+date(snapshot.date)
 const caption=shock?'Assumes other holdings stay flat.':'Ring shows '+name+' exposure by fund.'
 const rows=[['Ticker','Portfolio USD','SPY allocation %','SPY weight %','SPY date',fund+' allocation %',fund+' weight %',fund+' date','Exposure USD','Stock change %','Portfolio change USD','Ending balance USD'],
  [row.ticker,amount,100-split,row.weight,profile.holdDate,split,peer?.weight??'',peer?snapshot.date:'',total/100,shock?move:'',shock?effect/100:'',shock?(principal+effect)/100:'']]
 return <><div className="nq-answer">
  <div className="nq-head">
   <button className="nq-return" type="button" onClick={()=>go(shock?'mix':via)}><Icon name="back" size={19}/>{shock?'Back to mix':via==='fees'?'Back to fees':'Back to holdings'}</button>
   <div><div className="nq-pair">{picker}<FundChoice story={story} filter={true}/></div><span className="sr-title"><span className="nq-invest-label">Investment</span><Amount amount={amount} set={set}/></span></div>
  </div>
  <div className="nq-layout">
   <div className="nq-outcome" tabIndex="-1" aria-live="polite" aria-atomic="true">
    <div className="gf-topic"><div className="nq-eyebrow">{shock?allocation+' · '+row.ticker+' '+price:row.ticker+' · '+allocation}</div><EtfLink ticker={fund}/></div>
    <h2>{shock?<><StudyText ticker={row.ticker}>{name}</StudyText> {move===0?'stays flat':(move<0?'falls ':'rises ')+Math.abs(move)+'%'}.
     <br/><span style={{color:effect<0?red:teal}}>Your portfolio {effect===0?'is flat':(effect<0?'loses ':'gains ')+usd(Math.abs(effect))}.</span></>:
     delta===0?<>Same dollar exposure to <StudyText ticker={row.ticker}>{name}</StudyText>.</>:<><span>{usd(Math.abs(delta))} {delta<0?'less':'more'}</span> in <StudyText ticker={row.ticker}>{name}</StudyText>.</>}</h2>
    <div className="nq-sub">{shock?'Assuming every other holding stays flat.': 'Compared with putting all '+whole(amount)+' in SPY.'}</div>
    {!sameDate&&<small className="nq-dates">Different dates · {dates}</small>}
   </div>
   <SourceRing {...{value,over,under,parts,plot,ledger,caption,fund}} ticker={row.ticker} byFund={!shock} fraction={shock?Math.abs(move)/(rising?100+move:100):fraction}
    colors={shock?[rising?teal:red,'#bccdda']:[teal,sapphire]}
    description={over+' '+value+'. '+parts.map(([s,n])=>s+' '+usd(n)).join(', ')}/>
   <div className="nq-tune">
    <Slider shock={shock} fund={fund} stock={name} value={shock?move:split} onChange={v=>change(shock?{move:v}:{split:v})}
     left={shock?name+' price change':'SPY '+(100-split)+'%'} right={shock?price:fund+' '+split+'%'}/>
    <div className="nq-values" data-long={amount>=1000000}>
     {ledger.map(([label,pct,dollars],i)=><div key={label} data-emphasis={i===(shock?2:1)}>
      <b>{!shock&&i===2?<StudyText fund={fund}>{label}</StudyText>:label}</b><span>{pct}</span><strong>{dollars}</strong>
     </div>)}
    </div>
    {!shock?<Prompt onClick={()=>{go('shock')}}>What if {name} {move===0?'stayed flat':(move<0?'fell ':'rose ')+Math.abs(move)+'%'}?</Prompt>:
     <Prompt onClick={()=>go('fees')}>How do {fund} and SPY compare on fees?</Prompt>}
    {crisis(stage,'holdings')}
    <button className="nq-other" type="button" onClick={()=>go(shock?'holdings':'fees')}>{shock?'Explore another holding':'Which ETF costs less?'} →</button>
   </div>
  </div>
 </div>
 <ChartTools {...{plot,title,rows}} file={row.ticker+'-'+fund+'-'+stage} source={'Stock Analysis · '+dates} note={whole(amount)+' invested · '+allocation+' · '+row.ticker}>
  <div className="nq-foot">Saved holdings · <a href={profile.source} target="_blank" rel="noopener">SPY {date(profile.holdDate)} ↗</a>
   <span> · <a href={snapshot.source} target="_blank" rel="noopener">{fund} {date(snapshot.date)} ↗</a></span>
   <span>{shock?'Hypothetical price change. No trades or fees.':caption} Only stocks with published weights in both snapshots can be paired.</span>
  </div>
 </ChartTools></>
}

import {fees,estimate,checked} from './fees.mjs'

const sameIndex=peers.slice(0,3)
const benchmarks={SPYM:'S&P 500',VOO:'S&P 500',IVV:'S&P 500',QQQ:'Nasdaq-100',VGT:'US information technology',XLK:'S&P 500 technology sector',VTI:'Total US stock market'}
function FundChoice({story,filter=false}){
 const {fund,row,change}=story
 return <label className="nq-picker">
  <select aria-label="Try another ETF" value={fund} onChange={e=>change({fund:e.target.value})}>
   {['Same S&P 500 index','Different portfolios'].map((name,i)=>
    <optgroup label={name} key={name}>{(i?peers.slice(3):sameIndex).map(t=>
      <option key={t} value={t} disabled={filter&&!counterpart(row.ticker,t)}>{t} · {fees[t].name}</option>
    )}</optgroup>)}
  </select>
  <span aria-hidden="true">{fund}</span><Icon name="drop" size={16}/>
 </label>
}
const ratio=t=>format(fees[t].percent,t==='SPY'?4:2)+'%'
function FeeStory({story,amount,set,go,compareFund,crisis}){
 const {name,fund,change,peer}=story
 const plot=useRef(null)
 const same=sameIndex.includes(fund)
 const tickers=['SPY',...sameIndex,...(same?[]:[fund])]
 const cost=t=>estimate(t,amount).annual
 const difference=estimate(fund,amount).saving
 const saved=difference>=0
 const cheaper=saved?fund:'SPY',higher=saved?'SPY':fund
 const max=cost(higher),min=cost(cheaper)
 const total=Math.round(Math.round(amount*100)*Math.round(fees[higher].percent*10000)/1e6)
 const bottom=Math.round(Math.round(amount*100)*Math.round(fees[cheaper].percent*10000)/1e6)
 const diff=Math.round(Math.round(amount*100)*Math.round(Math.abs(fees[higher].percent-fees[cheaper].percent)*10000)/1e6)
 const parts=[[cheaper+' fee',bottom],[saved?'Saved':'Extra fee',diff]]
 const ledger=[['SPY',ratio('SPY'),money(cost('SPY'),2)],[fund,ratio(fund),money(cost(fund),2)],['Annual difference','',usd(diff)]]
 const rows=[['ETF','Benchmark','Balance USD','Expense ratio %','Annual fund cost USD','Annual savings vs SPY USD','Source','Checked'],...tickers.map(t=>[t,t==='SPY'?'S&P 500':benchmarks[t],amount,fees[t].percent,cost(t).toFixed(6),estimate(t,amount).saving.toFixed(6),fees[t].source,checked])]
 const amountText=whole(amount)
 const answer=diff?usd(diff)+' '+(saved?'less':'more'):'Under 1¢ difference'
 const headline=fund+' vs. SPY · '+answer+' per year'
 const best=cost('SPYM')
 return <><div className="nq-answer nq-costs">
  <div className="nq-head">
   <button type="button" className="nq-return" onClick={()=>go('holdings')}><Icon name="back" size={19}/>Back to holdings</button>
   <div><div className="nq-pair">Try another ETF <FundChoice story={story}/></div>
    <span className="sr-title"><span className="nq-invest-label">Investment</span><Amount amount={amount} set={set}/></span></div>
  </div>
  <div className="nq-layout">
   <div className="nq-outcome" tabIndex="-1" aria-live="polite" aria-atomic="true">
    <div className="gf-topic"><div className="nq-eyebrow">{same?'Same index · S&P 500':benchmarks[fund]}</div><EtfLink ticker={fund}/></div>
    <h2>{diff?<><span style={{color:saved?teal:red}}>{answer}</span> with <StudyText fund={fund}>{fund}</StudyText>.</>:<>Under 1¢ apart per year.</>}</h2>
    <div className="nq-sub">{same?'On '+amountText+', SPYM costs the least at '+money(best,2)+' a year.':'Annual fee compared with SPY. '+fund+' tracks a different index, so your holdings would change.'}</div>
   </div>
   <SourceRing {...{parts,ledger,plot,fund}} over={higher+' annual fee'} value={usd(total)}
    under={format(100*(max-min)/max,1)+'% less with '+cheaper}
    colors={[sapphire,saved?teal:red]} fraction={min/max} caption="Assumes a steady average balance."
    description={headline+'. '+cheaper+' costs '+usd(bottom)+' annually.'}/>
   <div className="nq-tune">
    <div className="nq-costrows" aria-label="Annual fund expenses">
     <div className="nq-costrow"><span>ETF</span><span>Expense ratio</span><span>Annual fee</span></div>
     {tickers.map(t=>{
      const target=t===fund&&studyAttrs(t)
      const Row=t==='SPY'?'div':target?'a':'button'
      return <Row key={t} className="nq-costrow" {...(t==='SPY'?{}:target||{type:'button','aria-pressed':fund===t,onClick:()=>change({fund:t})})}>
       <b>{t}{target&&' ↗'}</b><span>{ratio(t)}</span><strong>{money(cost(t),2)}</strong>
       <i style={{'--width':cost(t)/max*100+'%','--tone':t==='SPY'?ink:t===fund?teal:'#94b8bc'}}/>
      </Row>
     })}
    </div>
    <Prompt onClick={()=>compareFund(fund)}>{same?'Did '+fund+' finish ahead of SPY?':'How did '+fund+' perform against SPY?'}</Prompt>
    {crisis('fees','holdings')}
    {peer?<div className="nq-stock-actions"><button type="button" className="nq-other" onClick={()=>go('mix',{via:'fees'})}>How much {name} would I own with both funds? →</button>
     <StudyText ticker={story.row.ticker}>{story.row.ticker} ↗</StudyText></div>:
     <button type="button" className="nq-other" onClick={()=>go('holdings')}>No shared {story.row.ticker} weight on file. Pick a different holding →</button>}
   </div>
  </div>
 </div>
 <ChartTools plot={plot} title={headline} file={'fees-'+fund} note={'Estimated annual operating expenses on '+amountText+' · Constant balance'} source={'Fund issuers · '+date(checked)} rows={rows}>
  <details><summary>Fee sources &amp; assumptions · {date(checked)}</summary>
   <p>Average investment × expense ratio. Fees come out of fund assets and already affect historical returns. Trading costs, spreads, taxes and market changes are excluded. Differences use unrounded fees, so a displayed total can differ by a cent.</p>
   <p>{tickers.map(t=><a key={t} href={fees[t].source} rel="noopener" target="_blank">{t} ↗ </a>)}</p>
  </details>
 </ChartTools></>
}

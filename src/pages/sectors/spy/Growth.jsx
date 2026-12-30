import {useState,useRef,useId,useMemo,useEffect} from 'react'
import {ChartTools,Icon,useDismiss} from './ChartTools'
import {date,pc,money,format,growth,bases,presets,teal,rose,ink,navy} from './study.mjs'

const short=v=>'$'+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(v)
function niceStep(n){
 const m=10**Math.floor(Math.log10(n))
 return m*([1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*m>=n)??10)
}
export function inspector(size,at,move,commit,left=0,right=1,offset=0){
 const locate=e=>{
  const {width,x}=e.currentTarget.getBoundingClientRect()
  return Math.min(size-1,Math.max(0,Math.round(((e.clientX-x)/width-left)/(right-left)*(size-1+offset)-offset)))
 }
 return {role:'slider',tabIndex:0,'aria-valuemin':1,'aria-valuemax':size,'aria-valuenow':at+1,
  onPointerMove:e=>{if(e.pointerType==='mouse'||e.buttons)move(locate(e))},
  onPointerLeave:e=>{if(e.pointerType==='mouse')move(null)},
  onPointerCancel:()=>move(null),onBlur:()=>move(null),
  onClick:e=>{const i=locate(e);if(e.pointerType==='touch')move(i);commit(i)},
  onKeyDown:e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();commit(at);return}
   const steps={ArrowLeft:at-1,ArrowDown:at-1,ArrowRight:at+1,ArrowUp:at+1,Home:0,End:size-1,Escape:null}
   if(Object.hasOwn(steps,e.key)){e.preventDefault();move(e.key==='Escape'?null:Math.min(size-1,Math.max(0,steps[e.key])))}
  }}
}

function GrowthChart({study,plot,basis,index,move,commit,compact}){
 const {points}=study
 const W=compact?384:766, L=compact?48:63,R=W-20,T=17,B=compact?186:232,H=compact?296:362
 const ytop=B+(compact?35:44),zero=ytop+(H-ytop-5)/2
 const max=Math.max(...points.flatMap(p=>p.balances))
 const step=niceStep(max/4.7)
 const high=Math.max(max*1.055,Math.floor(max/step)*step)
 const ticks=Array.from({length:1+Math.floor(max/step)},(_,i)=>step*i)
 const worst=points.slice(1).reduce((a,b)=>a.rates[basis]<b.rates[basis]?a:b)
 const extreme=worst.rates[basis]<0?worst:points.slice(1).reduce((a,b)=>a.rates[basis]>b.rates[basis]?a:b)
 const extremeX=xIndex(extreme)
 function xIndex(r){return L+points.indexOf(r)*(R-L)/(points.length-1)}
 const peak=niceStep(Math.max(...points.slice(1).map(p=>Math.abs(p.rates[basis])),.1))
 const x=i=>L+i*(R-L)/(points.length-1), y=v=>B-(B-T)*v/high
 const tickN=Math.min(points.length-1,compact?4:6)
 const tickYears=Array.from({length:tickN+1},(_,i)=>Math.round(i*(points.length-1)/tickN))
 const path=k=>'M'+points.map((p,i)=>x(i).toFixed(2)+' '+y(p.balances[k]).toFixed(2)).join('L')
 const color=bases[basis].color
 const grad=useId().replaceAll(':','')
 const at=index??points.length-1
 const point=points[at]
 const selected=point.rates?.[basis]
 const labels=compact?13.6:14.5
 const lineOrder=[0,1,2].filter(k=>k!==basis).concat(basis)
 const readout=point.year+'  '+(selected==null?'Start':pc(selected))
 return <svg ref={plot} viewBox={'0 0 '+W+' '+H} className="sr-plot"
  {...inspector(points.length,at,move,commit,L/W,R/W)}
  aria-label="Year-end values and annual return. Use arrow keys to inspect a year, Enter to select it."
  aria-valuetext={point.year+' '+money(point.balances[basis])+(selected==null?'':', '+pc(selected))}>
  <defs><linearGradient id={grad} x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stopColor={color} stopOpacity=".16"/><stop offset="100%" stopColor={color} stopOpacity=".012"/>
  </linearGradient></defs>
  {ticks.map(v=><g key={v}><path d={'M'+L+' '+y(v)+'H'+R} stroke="#dce5ea" strokeDasharray={v?'3 3':undefined}/>
   <text x={L-8} y={y(v)+4} fontSize={labels} textAnchor="end" fill={ink}>{short(v)}</text></g>)}
  <path d={path(basis)+'L'+R+' '+B+'H'+L+'Z'} fill={'url(#'+grad+')'}/>
  {lineOrder.map(k=><g key={k}>
   <path d={path(k)} fill="none" stroke={bases[k].color} strokeWidth={k===basis?3.6:2.1} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={k===2&&k!==basis?'6 4':undefined}/>
   <circle cx={R} cy={y(points.at(-1).balances[k])} r={basis===k?5.8:4} fill={bases[k].color} stroke="white" strokeWidth="2"/>
  </g>)}
  {tickYears.map(i=><text key={i} fontSize={labels} fill={ink} x={x(i)} y={B+20} textAnchor={i===0?'start':i===points.length-1?'end':'middle'}>{points[i].year}</text>)}
  <path d={'M'+L+' '+zero+'H'+R} stroke="#bacbd4"/>
  {[1,0,-1].map(f=><text key={f} x={L-7} y={zero-f*(zero-ytop)+(f===-1?0:5)} fill={ink} fontSize={labels-1} textAnchor="end">{f===0?'0%':pc(peak*f,peak<1?1:0)}</text>)}
  {points.slice(1).map((p,i)=>{
   const v=p.rates[basis],size=Math.max(1,Math.abs(v)*(zero-ytop)/peak),w=Math.min(33,.66*(R-L)/(points.length-1))
   return <rect key={p.year} x={x(i+1)-w/2} y={zero-(v>=0?size:0)} width={w} height={size} rx={Math.min(2.2,w/4)} fill={v>=0?teal:rose} opacity={index===null||i+1===index?1:.55}/>
  })}
  {(index===null||!compact)&&points.length>=6&&<g>
    <text x={extremeX+(extremeX>R-120?-12:12)} textAnchor={extremeX>R-120?'end':'start'} y={zero+(extreme.rates[basis]<0?1:-1)*(zero-ytop)*.85+3} fontSize={labels-1} fontWeight="680" fill={extreme.rates[basis]<0?rose:teal} stroke="white" strokeWidth="4" paintOrder="stroke">{extreme.year+'  '+pc(extreme.rates[basis],1)}</text>
  </g>}
  {index!==null&&<g data-cursor="">
   <path d={'M'+x(at)+' '+T+'V'+(H-4)} stroke="#60788d" strokeDasharray="3 4"/>
   {lineOrder.map(k=><circle key={k} cx={x(at)} cy={y(point.balances[k])} r={k===basis?6:4} stroke="white" strokeWidth="2" fill={bases[k].color}/>)}
   <g transform={'translate('+Math.max(L,Math.min(R-125,x(at)-62))+','+(x(at)>(L+R)/2?B-43:5)+')'}>
    <rect width="125" height="31" rx="7" fill={navy}/><text x="62.5" textAnchor="middle" y="21" fill="white" fontSize="14" fontWeight="650">{readout}</text>
   </g>
  </g>}
 </svg>
}

function SpanControl({years,selection,set}){
 const {start,end}=selection
 const [open,show]=useState(false)
 const menu=useDismiss(open,()=>show(false))
 const last=years.at(-1),first=years[0]
 return <div className="sr-controls">
  <div className="sr-periods" role="group" aria-label="Investment horizon">{[...presets,years.length].map(n=><button key={n} onClick={()=>set({start:last-n+1,end:last})}
    aria-pressed={end===last&&end-start+1===n}>{n===years.length?'All':n+'Y'}</button>)}</div>
  <div className="sr-range" ref={menu}>
   <button className="sr-date" aria-expanded={open} aria-label={'Choose dates, '+start+' to '+end} onClick={()=>show(!open)}><Icon name="calendar" size={17}/>{start}–{end} <Icon name="drop" size={15}/></button>
   {open&&<div className="sr-picker">
    <label>First year<select value={start} onChange={e=>{const s=+e.target.value;set({start:s,end:Math.max(end,s)})}}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
    <label>Last year<select value={end} onChange={e=>{const y=+e.target.value;set({start:Math.min(start,y),end:y})}}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
    <button onClick={()=>set({start:first,end:last})}>All years</button><button onClick={()=>show(false)}>Done</button>
   </div>}
  </div>
 </div>
}

export function Amount({amount,set,prompt=false,label='Starting investment in dollars'}){
 const [raw,edit]=useState(null)
 const ok=raw===null||(/^\d*(?:\.\d{0,2})?$/.test(raw)&&+raw>=.01&&+raw<=1e9)
 return <span className="sr-amount">
  <label className={prompt?'sp-entry':undefined}>{prompt&&<small>Enter your amount</small>}<span aria-hidden="true">$</span><input inputMode="decimal" aria-label={prompt?'Enter your amount in dollars':label} placeholder={prompt?'Amount':undefined} aria-invalid={!ok}
   style={{width:Math.max(4,Math.min(14,(raw??format(amount,amount%1?2:0)).length))+'ch'}}
   value={raw??format(amount,amount%1?2:0)} onFocus={e=>e.target.select()}
   onChange={e=>{const s=e.target.value.replace(/[$,\s]/g,'');edit(s);if(/^\d*(?:\.\d{0,2})?$/.test(s)&&+s>=.01&&+s<=1e9)set({amount:+s})}}
   onKeyDown={e=>{if(e.key==='Enter'||e.key==='Escape')e.target.blur()}} onBlur={()=>edit(null)}/><Icon name="edit" size={16}/></label>
  {!ok&&<span role="alert">Use $0.01 to $1 billion. Showing the last valid amount.</span>}
 </span>
}

export function Growth({symbol='SPY',history,selection,set,compact,signal}){
 const {start,end,amount,basis}=selection
 const plot=useRef(null)
 const [index,move]=useState(null)
 const study=useMemo(()=>growth(history,amount,start,end),[history,amount,start,end])
 const years=history.filter(r=>!r.partial).map(r=>r.year)
 const at=Math.min(index??study.points.length-1,study.points.length-1)
 const p=study.points[at],endValues=study.points.at(-1).balances
 const detail=study.result[basis]
 const diff=endValues[1]-endValues[0]
 const cash=v=>money(v,amount%1||v<100?2:0)
 const selected=p.balances[basis],balance=cash(selected)
 const annual=at?100*((selected/amount)**(1/at)-1):null
 const range=start+'–'+end
 const data=[['Close','Price only ($)','Total ($)','Real ($)','Price %','Total %','Real %'],...study.points.map(r=>[r.date,...r.balances.map(v=>v.toFixed(2)),...(r.rates??['','',''])])]
 function change(next){move(null);set(next)}
 useEffect(()=>{move(null)},[start,end,basis])
 return <section id={symbol.toLowerCase()+'-growth'} className="sr-stage" data-study="growth">
  <div className="sr-row sr-controls-head">
   <div className="sr-title">Growth of <Amount amount={amount} set={change}/></div>
   <SpanControl selection={selection} years={years} set={change}/>
  </div>
  <div className="sr-composite">
   <div className="sr-values">
    <div className="sr-label">{index===null?bases[basis].note+' · '+range:date(p.date)+' · '+bases[basis].name}</div>
    <div className="sr-balance" style={{'--num':Math.min(1,8.6/balance.length),color:bases[basis].color}}>{balance}</div>
    <div className="sr-gain">{annual!==null?<><strong>{pc(annual)}</strong> per year <i/> {pc(100*(selected/amount-1))} overall</>:'Starting balance'}</div>
    <div className="sr-legend" role="group" aria-label="Choose a series to inspect">
     {[1,0,2].map(k=><button key={k} aria-pressed={basis===k} onClick={()=>change({basis:k})} style={{'--color':bases[k].color}}>
      <i/><span>{bases[k].name}</span><b>{cash(p.balances[k])}</b>
     </button>)}
    </div>
   </div>
   <GrowthChart study={study} plot={plot} basis={basis} index={index===null?null:at} move={move} compact={compact}
    commit={i=>{if(i)signal({type:'year',year:study.points[i].year,n:1})}}/>
  </div>
  <div className="sr-evidence">Reinvesting dividends added <b>{cash(diff)}</b> to the price-only balance.</div>
  <ChartTools symbol={symbol} plot={plot} title={symbol+' · Growth of '+cash(amount)+' · '+range} file={'growth-'+range} rows={data}
    note={'Total '+cash(endValues[1])+' (green)   ·   Price '+cash(endValues[0])+' (blue)   ·   Real '+cash(endValues[2])+' (gold)   ·   Bars show '+bases[basis].name.toLowerCase()} source="Yahoo Finance · CPI-U · Year-end values">
   <details><summary><Icon name="info" size={16}/>Year-end values · {date(detail.begin)} – {date(detail.through)}</summary>
    <p>Each line starts with {cash(amount)} at the last close before {start}. Total return reinvests dividends. Price only excludes payouts. Real return adjusts total return for CPI-U in {start-1} dollars. Results exclude taxes and trading costs.</p>
    <p>Bars show each calendar year’s {bases[basis].name.toLowerCase()}. The annualized rate compounds over the years shown. The chart uses completed years. <a href={'#'+symbol.toLowerCase()+'-chart-data'}>See data and sources</a>.</p>
   </details>
  </ChartTools>
 </section>
}

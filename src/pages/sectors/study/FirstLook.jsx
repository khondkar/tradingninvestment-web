import {useState} from 'react'
import {investmentOutcome} from '../investment.mjs'

function Arrow(){return <svg width="17" height="17" aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10H16M10 4l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>}
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const pct=n=>n.toFixed(2)+'%'
const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
const pretty=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
function episode(series,start){
 const peak=series.findIndex(r=>r[0]===start)
 if(peak<0)throw Error("Missing XLV high "+start)
 const all=series.slice(peak)
 const recovered=all.findIndex((r,i)=>i>0&&r[2]>=all[0][2])
 if(recovered<0)throw Error("Missing XLV recovery after "+start)
 const rows=all.slice(0,recovered+1)
 const bottom=rows.reduce((a,b)=>a[2]<b[2]?a:b)
 const end=rows.at(-1)[0]
 return {year:start.slice(0,4),start,end,low:bottom[0],loss:100*(1-bottom[2]/rows[0][2]),time:days(start,end),series:rows.map(([day,,v])=>[days(start,day),100*(1-v/rows[0][2])])}
}
function Rebound({episodes}){
 const [a,b]=episodes
 const [active,set]=useState(null)
 const x=d=>52+580*d/b.time, y=v=>25+4.95*v
 return <div className="fast-story" id="xlv-quick-recovery">
   <div className="fs-story-title">XLV fell less in {b.year}. Recovery took <em>{b.time-a.time} more days.</em></div>
   <div className="fs-story-grid">
    <div className="fs-pair">{episodes.map((e,i)=><button key={i} type="button" aria-pressed={i===active} onClick={()=>set(active===i?null:i)} style={{'--accent':i?'#315aa1':'#006957'}}>
      <span className="fs-line1"><strong>{e.year}</strong> <b>−{e.loss.toFixed(1)}%</b><span>{e.time} days</span></span>
      <span className="fs-bar"><i style={{width:100*e.time/b.time+'%'}}/></span>
      <span className="fs-date">{pretty(e.start)} → {pretty(e.end)}</span>
     </button>)}
    </div>
    <svg className="fs-trace" viewBox="0 0 664 237" role="img" aria-label="XLV total return from each prior high until recovery, measured in calendar days">
      {[0,10,20,30].map(v=><g key={v}><path d={'M52 '+y(v)+'H632'} stroke={v?'#d7dfdf':'#78929d'}/><text x="44" y={y(v)+5} textAnchor="end">{v?'−'+v:0}%</text></g>)}
      {[0,a.time,365,500,b.time].map(d=><g key={d}><text y="223" x={x(d)} textAnchor={d===b.time?'end':d===0?'start':'middle'}>{d===0?'Peak':d+'d'}</text></g>)}
      {episodes.map((e,i)=><g key={i} opacity={active===null||active===i?1:.18}>
        <path d={'M'+e.series.map(([d,v])=>x(d).toFixed(1)+' '+y(v).toFixed(1)).join('L')} stroke={i?'#315aa1':'#006957'} strokeWidth="2.8" strokeLinejoin="round" fill="none"/>
        <circle cx={x(e.time)} cy={y(0)} r="5" fill={i?'#315aa1':'#006957'}/>
      </g>)}
    </svg>
   </div>
   <div className="fs-note">Calendar days from each peak to the first close back at that level, with dividends reinvested. <a href="#xlv-recovery">All recoveries <Arrow/></a></div>
 </div>
}
export function FirstLook({data}){
 const end=data.history.findLast(r=>!r.partial).year
 const start=end-9
 const total=investmentOutcome(data.history,10000,start,end)[1]
 const [open,show]=useState(false)
 const [episodes]=useState(()=>['2020-01-22','2022-04-08'].map(s=>episode(data.XLV,s)))
 const firstTen=data.stocks.slice(0,10).reduce((s,r)=>s+r.weight,0)
 function follow(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return
  if(location.hash===e.currentTarget.hash){
   e.preventDefault()
   window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
 }
 return <div className="fast-lead">
  <div className="fast-row">
   <div className="fast-focus">
    <div className="fast-number" aria-label={'Ten thousand dollars invested in XLV became '+money(total.balance)}>
     <span>$10,000</span>
     <svg className="fast-arrow" width="47" height="28" viewBox="0 0 46 28" aria-hidden="true"><path d="M3 14H42M30 2l12 12-12 12" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
     <strong>{money(total.balance)}</strong>
    </div>
    <div className="fast-sub"><b>{start}–{end}</b><i>·</i> Dividends reinvested<i>·</i><b>{pct(total.annual)} a year</b></div>
   </div>
   <nav className="fast-actions" aria-label="Explore XLV">
    <a href="#xlv-dividend-adjusted-return" onClick={follow}><span>Calculator <Arrow/></span><small>Try your amount</small></a>
    <a href="#xlv-holdings" onClick={follow}><span>Holdings <Arrow/></span><small>Top 10 · {firstTen.toFixed(1)}%</small></a>
    <button type="button" aria-expanded={open} aria-controls="xlv-quick-recovery" onClick={()=>show(!open)}><span>Recovery <svg width="15" height="15" aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span><small className="nm-years">{episodes.map(e=><span key={e.year}><b>{e.year}</b> {e.time} days</span>)}</small></button>
   </nav>
  </div>
  <div hidden={!open}><Rebound episodes={episodes}/></div>
 </div>
}

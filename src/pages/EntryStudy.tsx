import { useState } from 'react'
import { EtfMarketLinks } from '../components/research/EtfSpotlight'
import results from '../research/tqqq-payday/entry-study.json'
import { paydayPublication } from '../research/tqqq-payday/publication'
import { dateLabel } from './scannerUniverse'
import './EntryStudy.css'

const eventLabels=results.periods.map(p=>p.length===4?p:new Date(p+'-01T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}))
type Test=typeof results.rows[number]['tests'][number]
const labels=['Monthly','20% dip','200-day MA']
const money=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
const period=(t:Test)=>[t.from,t.to].map(d=>dateLabel(d,true).replace(/ \d+,/, '')).join(' – ')
const winner=(t:Test,i:number)=>{
  const a=[t.monthly,i<0?t.dip:t.without[i],t.trend]
  return a.indexOf(Math.max(...a))
}
function exportTests(ticker:string,k:number,tests:Test[]){
  const rows=tests.map(t=>[ticker,t.from,t.to,results.periods[k],t.monthly,t.trend,t.dip,t.without[k],t.first,t.next[k],labels[winner(t,-1)],labels[winner(t,k)]].join(','))
  rows.unshift('Fund,Start,End,Excluded QQQ signal period,Monthly USD,Trend USD,Dip USD,Dip after exclusion USD,Original first purchase,New first purchase,Original winner,New winner')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}))
  a.download=ticker+'-skip-'+results.periods[k]+'.csv'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
export function EntryStudy({back}:{back:()=>void}){
  const [fund,setFund]=useState(2)
  const [event,setEvent]=useState(0)
  const latest=results.rows[0].tests.length-1
  const [index,choose]=useState(latest)
  const {tests,symbol}=results.rows[fund]
  const t=tests[index]
  const firsts=[...new Set(tests.filter(z=>winner(z,-1)===1).map(z=>z.first))]
  const wins=(e:number)=>tests.filter(z=>winner(z,e)===1).length
  const old=wins(-1),after=wins(event)
  const note=(n:number)=>money(Math.abs(n))+(n>=0?' ahead of':' behind')+' monthly investing'
  const gap=(n:number)=> <small className={n>=0?'ed-up':'ed-loss'}>{note(n)}</small>
  const bars=[t.monthly,t.trend,t.dip,t.without[event]]
  const unchanged=t.dip===t.without[event]
  return <section className="es" aria-labelledby="es-title">
    <div className="es-back"><button onClick={back}>← ETF scanner</button><a href={paydayPublication.path}>Read the original study ↗</a></div>
    <header>
      <div><span className="ed-eyebrow">TNI ORIGINAL RESEARCH &nbsp; / &nbsp; ENTRY SENSITIVITY</span>
      <h1 id="es-title">What if you missed the dip?</h1>
      <p>Skip one set of buy signals. Keep every market day, every $500 monthly deposit and the same 3% annual cash yield.</p></div>
      <div className="es-choice">
        <label>Fund<select value={fund} onChange={e=>setFund(+e.target.value)}>{results.rows.map((r,i)=><option value={i} key={r.symbol}>{r.symbol} · {i+1}×</option>)}</select></label>
        <label>Skip QQQ signals in<select value={event} onChange={e=>setEvent(+e.target.value)}>{eventLabels.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
      </div>
    </header>
    <div className="es-grid">
      <div className="es-score" aria-live="polite">
        <span className="ed-eyebrow">{symbol} · DIP STRATEGY WINS</span>
        <div><strong>{old}</strong> <span>→</span> <strong>{after}</strong></div>
        <p>Wins across {tests.length} rolling 10-year periods before and after skipping {results.signals[event]} signals in {eventLabels[event]}.</p>
        {firsts.length===1&&<p>All {old} original wins shared the same first buy on <b>{dateLabel(firsts[0],true)}</b>.</p>}
      </div>
      <div className="es-matrix">
        <h2>Which strategy finished first?</h2>
        <div className="es-legend">{labels.map((name,i)=><span key={name}><i className={'es-w'+i}/>{name}</span>)}</div>
        {[-1,event].map(e=><div className="es-line" key={e}>
          <span>{e<0?'Original test':'With signals removed'}</span>
          <div className="es-lanes" role="img" onClick={ev=>{
            const rect=ev.currentTarget.getBoundingClientRect()
            choose(Math.min(tests.length-1,Math.max(0,Math.floor((ev.clientX-rect.left)*tests.length/rect.width))))
          }} aria-label={labels.map((name,i)=>tests.filter(z=>winner(z,e)===i).length+' '+name+' wins').join(', ')}>
            {tests.map((z,i)=><i key={z.from} className={'es-w'+winner(z,e)+(i===index?' es-focus':'')} title={period(z)+' · '+labels[winner(z,e)]}/>)}
          </div>
        </div>)}
        <div className="es-end"><span>Mar 2010 start</span><span>Dec 2016 start</span></div>
        <p>Select a mark or use the slider to inspect a start month. Adjacent periods share 119 of 120 months, so the results are closely related.</p>
      </div>
    </div>
    <div className="es-detail">
      <div>
        <span className="ed-eyebrow">INSPECT A PERIOD · {index+1} / {tests.length}</span>
        <h2>{period(t)}</h2>
        <input aria-label="Starting month" aria-valuetext={period(t)} type="range" min="0" max={tests.length-1} step="1" value={index} onChange={e=>choose(+e.target.value)}/>
        <div className="es-back"><button disabled={index===0} onClick={()=>choose(index-1)}>← Earlier</button><button disabled={index===tests.length-1} onClick={()=>choose(index+1)}>Later →</button></div>
        <p>First dip purchase<br/><b>{dateLabel(t.first,true)}</b> {t.first===t.next[event]?'(unchanged)':<>→ <b>{t.next[event]?dateLabel(t.next[event],true):'No purchase'}</b></>}</p>
        {unchanged && <p>Skipping these signals left this period’s ending balance unchanged.</p>}
      </div>
      <div aria-live="polite">
        {['Monthly purchases','200-day moving average','Original dip rule','Adjusted dip rule'].map((key,i)=><div className="es-result" key={key}>
          <div>{key}<strong>{money(bars[i])}</strong></div>
          <div className="es-bar"><i className={i===0?'es-w0':i===1?'es-w2':'es-w1'} style={{width:100*bars[i]/Math.max(...bars)+'%'}}/></div>
          {i>=2?gap(bars[i]-t.monthly):null}
        </div>)}
      </div>
    </div>
    <div className="es-back"><button className="ed-btn" onClick={()=>exportTests(symbol,event,tests)}>Download all {tests.length} tests ↓</button><button onClick={()=>{setFund(2);setEvent(0);choose(latest)}}>Reset example</button></div>
    <details><summary>How this test works</summary>
      <p>Each period includes 120 deposits totaling $60,000. The monthly rule invests on the first trading day. The dip rule invests available cash at the next close after QQQ closes at least 20% below its running high. The trend rule uses a QQQ close above its 200-day moving average, also trading at the next close.</p>
      <p>Only dip signals dated inside the chosen period are ignored. Cash keeps earning the assumed yield until a later eligible trade. Prices include splits and reinvested distributions. Costs such as taxes, commissions and spreads are excluded. The simulation uses saved Yahoo Finance adjusted closes through November 30, 2026. <a href="/qqq-qld-tqqq-comparison/">Price history ↗</a></p>
      <p>These are historical sensitivity checks on overlapping samples. They cannot establish an independent probability of success. Leveraged funds reset daily and can suffer substantial losses.</p>
    </details>
    <EtfMarketLinks />
  </section>
}

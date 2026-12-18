import { useMemo, useState } from 'react'
import type { SqqqStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import { fallingWindows, type Observation } from '../../research/annual-returns/sqqqStudy'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import SoxlSeries from './SoxlSeries'
import './SqqqExposure.css'

const issuer='https://www.proshares.com/our-etfs/leveraged-and-inverse/sqqq'
const count=(n:number)=>n.toLocaleString('en-US')
const horizons=[1,5,21,63,252]

function Portfolio({snapshot}:{snapshot:SqqqStudy['snapshot']}) {
  const {asOf,exposure}=snapshot
  const sum=exposure.reduce((n,r)=>n+r.weight,0)
  return <>
    <h3>What does SQQQ hold?</h3>
    <p>On {date(asOf)}, <a href={issuer+'#holdings'}>ProShares reported</a> Nasdaq-100 derivatives with combined exposure of <strong>{sum.toFixed(2)}%</strong> of net assets. The negative sign means the fund benefits when the index falls over the day.</p>
    <div className="sq-portfolio">
      {exposure.map(({label,weight})=><div key={label}>
        <span>{label.replace('NASDAQ 100 INDEX SWAP ','').replace('NASDAQ 100 E-MINI EQUITY INDEX ','E-mini futures · ')}</span>
        <span><i style={{width:Math.abs(weight)/Math.max(...exposure.map(e=>Math.abs(e.weight)))*100+'%'}} /></span>
        <strong>{weight.toFixed(2)}%</strong>
      </div>)}
    </div>
    <p className="dow-adjust-note">Banks on this list are swap counterparties. Each weight measures exposure relative to fund assets. The chart excludes cash and collateral and sums rounded weights. Holdings can change daily.</p>
  </>
}

export default function SqqqExposure({rows,snapshot}:{rows:Observation[],snapshot:SqqqStudy['snapshot']}) {
  const samples=useMemo(()=>horizons.map(n=>fallingWindows(rows,n)),[rows])
  const [days,setDays]=useState(21)
  const [which,setWhich]=useState(0)
  const sample=samples.find(r=>r.days===days)!
  const examples=sample.losses
  const current=examples[examples.length-1-which]
  const windowRows=current?rows.slice(current.offset,current.offset+days+1):[]
  const series=([{key:'ndx',label:'Nasdaq-100',color:'#215da2'},{key:'total',label:'SQQQ',color:'#b23e32'}] as const).map(({key,label,color})=>({
    key,label,color,values:windowRows.map(r=>100*(r[key]/windowRows[0][key]-1))
  }))
  return <section className="dow-adjust-panel soxl-compare" id="sqqq-holdings" aria-labelledby="sq-test">
    <h2 id="sq-test">Can SQQQ lose money when the Nasdaq-100 falls?</h2>
    <p>SQQQ targets <strong>−3× the daily move</strong> of the Nasdaq-100 before fees and expenses. How often did the fund and the index both finish lower over the same period?</p>
    <div className="sq-study">
      <div className="sq-label">Share of index declines in which SQQQ also lost money</div>
      <div className="sq-horizons" role="group" aria-label="Holding period in trading days">
        {samples.map(s=><button key={s.days} aria-pressed={s.days===days} type="button" onClick={()=>{setDays(s.days);setWhich(0)}}>
          <span>{s.days} {s.days===1?'day':'days'}</span>
          <span className="sq-track"><i style={{width:(s.share??0)+'%'}} /></span>
          <strong>{s.share==null?'—':s.share.toFixed(1)+'%'}</strong>
        </button>)}
      </div>
      <div className="sq-summary" aria-live="polite">The index fell in <strong>{count(sample.declines.length)}</strong> of {count(rows.length-days)} rolling {days}-day periods. SQQQ lost money in <strong>{count(examples.length)}</strong> of those declines.</div>
    </div>
    {current && <>
      <div className="sq-example">
        <label>Explore an example
          <select value={which} onChange={e=>setWhich(+e.target.value)}>
            {[...examples].reverse().map((r,i)=><option key={r.end} value={i}>{date(r.start)} – {date(r.end)}</option>)}
          </select>
        </label>
        <span aria-live="polite">Nasdaq-100 <b>{pct(current.index)}</b> · SQQQ <b>{pct(current.fund)}</b></span>
      </div>
      <div className="soxl-chart-box"><SoxlSeries key={current.start+current.end} rows={windowRows} series={series} label="SQQQ total return and Nasdaq-100 price change" /></div>
    </>}
    <p className="dow-adjust-note">We use every {days}-session interval from {date(rows[0].date)} through {date(rows.at(-1)!.date)}. We compare the <a href="https://finance.yahoo.com/quote/%5ENDX/history/">Nasdaq-100 price index</a> with SQQQ market returns including reinvested distributions. A decline means a return strictly below zero. {days>1?'Adjacent periods overlap and share most of their trading days. ':'Small index moves, trading spreads and tracking differences can affect the sign of a one-day return. '}These frequencies describe past observations. They do not predict the next decline.</p>
    <details className="sq-method"><summary>Why does the holding period matter?</summary>
      <p>Suppose the index rises 5% and then falls 5%. It ends 0.25% below its starting level. An ideal daily −3× fund would lose 15% and then gain 15% on a smaller balance. That leaves $97.75 from $100, a 2.25% loss before fees.</p>
      <p>This example isolates compounding. The chart uses actual fund prices. Financing, expenses, differences between market price and net asset value, and imperfect tracking also affect returns. Leveraged inverse funds can lose most of their value.</p>
    </details>
    <Portfolio snapshot={snapshot} />
    <a className="dow-adjust-back" href="#sqqq-return-measures">Back to return measures ↑</a>
  </section>
}

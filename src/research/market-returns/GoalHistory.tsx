import { WriterButtons } from './WriterTools'
import GoalPaths from './GoalPaths'
import {useMemo, useState} from 'react'
import {useInvestment, InvestmentField} from './Investment'
import {amountLabel} from './amount'
import {end, money, pct, start} from './report'
import {frequency, formatYear, outcomes} from './questionData'
import type {Measure} from './math'

export const cash=(n:number)=>n>99999999?n.toLocaleString('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2}):n>0&&n<10?amountLabel(Math.round(n*100)/100):money(n)
const scaleMoney=(v:number)=>v.toLocaleString('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1})
const goals=[2,3,5,10]
const horizons=[1,3,5,7,10,15,20,25,30]
export default function GoalHistory(){
  const [view,setView]=useState<'paths'|'years'>('paths')
  const input=useInvestment(), {amount}=input
  const [n,duration]=useState(7)
  const [basis,changeBasis]=useState<Measure>('total_return')
  const [multiple,choose]=useState(2)
  const [custom,setCustom]=useState('100000')
  const [pick,select]=useState<number|null>(null)
  const [hover,preview]=useState<number|null>(null)
  const series=useMemo(()=>outcomes(n,basis),[n,basis])
  const latest=series.length-1
  const i=Math.min(latest,hover??pick??latest)
  const selected=series[i]
  const target=multiple ? multiple*amount : Number(custom)
  const invalid=!Number.isFinite(target)||target<1||target>1e12
  const ratio=invalid ? 0 : target/amount
  const hits=series.filter(d=>d.multiple>=ratio).length
  const peak=Math.max(...series.map(r=>r.multiple))
  // Keep the plotted balances readable for targets far outside the historical range.
  const limit=Math.max(peak,Math.min(ratio,peak*1.1))*1.12
  const pos=(j:number)=>(j+.5)*100/series.length
  const title=multiple===2?'How often did money double':multiple===3?'How often did money triple':
    multiple?'How often did money grow '+multiple+'×':'How often did investors reach their goal'
  const span=n===1?'1 year':n+' years'
  const unit=basis==='real_total_return'?'In starting-year dollars':basis==='price_return'?'Price only':'Dividends reinvested'
  const period=formatYear(selected.start,selected.end)
  const balance=selected.multiple*amount
  const goalHeight=Math.min(100,ratio/limit*100)
  const ticks=[0,.25,.5,.75,1].map(f=>Math.round(latest*f))
  return <div className="vq-goal" id="investment-goal-history" data-no-chart-share="">
    <div className="mr-tag">Investor questions &nbsp; / &nbsp; {start}–{end}</div>
    <h2 id="return-faq-heading">{title} in {span}?</h2>
    <div className="vq-controls">
      <InvestmentField {...input}/>
      <label>Goal<select value={multiple} onChange={e=>choose(+e.target.value)}>
        {goals.map(g=><option key={g} value={g}>{g}× · {cash(g*amount)}</option>)}<option value={0}>Custom goal</option>
      </select></label>
      {!multiple&&<label>Target ($)<input type="number" min={1} max={1e12} step="any" value={custom} aria-invalid={invalid}
        onChange={e=>setCustom(e.target.value)} inputMode="decimal"/></label>}
      <label>Holding period<select value={n} onChange={e=>{duration(+e.target.value);select(null);preview(null)}}>
        {horizons.map(year=><option key={year} value={year}>{year===1?'1 year':year+' years'}</option>)}
      </select></label>
      <label>Return<select value={basis} onChange={e=>changeBasis(e.target.value as Measure)}>
        <option value="total_return">Total return</option><option value="real_total_return">Real return</option><option value="price_return">Price only</option>
      </select></label>
    </div>
    {invalid?<p role="status">Enter a target from $1 to $1 trillion.</p>:<>
      <div className="vg-summary">
      <div className="vq-result" aria-live="polite">
        <strong>{frequency(hits,series.length)}</strong>
        <div><b>{hits} of {series.length} periods</b> ended at or above <b>{cash(target)}</b>.
          <span>{unit} · {basis==='real_total_return'?'Dividends reinvested':'Before inflation'}</span>
        </div>
      </div>
      <div className="vg-switch" role="group" aria-label="Historical chart view">
        <button type="button" aria-pressed={view==='paths'} onClick={()=>setView('paths')}>
          <svg aria-hidden="true" width="20" height="18" viewBox="0 0 20 18"><path d="M1 12Q6 13 10 7T19 2M1 12Q7 11 11 10T19 9M1 12Q6 12 10 14T19 16" stroke="currentColor" strokeWidth="1.8" fill="none"/></svg>
          Paths</button>
        <button type="button" aria-pressed={view==='years'} onClick={()=>setView('years')}>
          <svg aria-hidden="true" width="19" height="18"><path d="M2 16V10 M7 16V4 M12 16V7 M17 16V1" stroke="currentColor" strokeWidth="3"/></svg>
          Start years</button>
      </div></div>
      <div className="vq-chart-head">
        <div className="vq-key"><span>{hits} reached goal</span><span>{series.length-hits} fell short</span></div>
        <div className="vq-pick">{period}<b>{cash(balance)}</b><span>{pct(selected.rate)} / yr</span></div>
      </div>
      <div className="vg-drawing" data-view={view}>
      {view==='paths'&&<GoalPaths series={series} n={n} basis={basis} amount={amount} goal={target} index={i} select={select} preview={preview}/>}
      <div className="vq-hist" onPointerLeave={()=>preview(null)}>
        <div className="vq-scale" aria-hidden="true">
          {[0,25,50,75,100].filter(line=>Math.abs(line-goalHeight)>10).map(line=>
            <span key={line} style={{bottom:line+'%'}}>{scaleMoney(limit*amount*line/100)}</span>)}
        </div>
        <div className="vq-bars" aria-hidden="true">
          {series.map((d,j)=><i key={d.start} data-hit={d.multiple>=ratio} data-pick={j===i} style={{height:d.multiple*100/limit+'%'}}/>)}
        </div>
        <span aria-hidden="true" className="vq-threshold" style={{bottom:goalHeight+'%'}}>
          <b>{ratio>limit?'↑ ':''}Goal</b>
        </span>
        <div aria-hidden="true" className="vq-cursor" style={{left:pos(i)+'%'}}>
          <i style={{bottom:selected.multiple*100/limit+'%'}}/>
        </div>
        <input type="range" min={0} max={latest} step={1} value={i} aria-label="Explore starting years"
          aria-valuetext={period+', '+money(balance)+', '+(balance>=target?'reached goal':'fell short')}
          onPointerMove={e=>{
            if(e.pointerType==='mouse'&&e.buttons===0){
              const r=e.currentTarget.getBoundingClientRect()
              preview(Math.max(0,Math.min(latest,Math.floor((e.clientX-r.left)/r.width*series.length))))
            }
          }}
          onPointerDown={()=>preview(null)} onChange={e=>{preview(null);select(+e.target.value)}}/>
      </div>
      <div className="vq-ticks">{ticks.map(j=><span key={j}>{series[j].start}</span>)}</div>
      </div>
      {view==='paths'?<div className="vq-caption">Each line follows {cash(amount)} for {span}. Each dot is an ending balance. <b>Drag across starting years.</b></div>:
      <div className="vq-caption"><b>Starting year</b> · Each bar shows the ending balance after {span}. Tap or drag to explore.</div>}
      <div className="vq-jumps">
        {['Lowest','Highest','Latest'].map((tag,j)=>{
          const p=j===2?latest:series.reduce((best,r,k)=>j===0?r.multiple<series[best].multiple?k:best:r.multiple>series[best].multiple?k:best,0)
          return <button type="button" key={tag} aria-pressed={p===i} onClick={()=>select(p)}>
            <span>{tag}</span><strong>{cash(amount*series[p].multiple)}</strong><small>{formatYear(series[p].start,series[p].end)}</small>
          </button>
        })}
      </div>
      <WriterButtons includeShare/>
      <small>Periods begin one year apart. Overlapping results are historical, not forecasts.</small>
    </>}
  </div>
}

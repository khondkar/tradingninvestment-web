import type { SelectedRate } from './ProgramComparison'
import { allCostOptions, costNote, noActivation, priceGap } from './fundedDecisions'
import {useState} from 'react'
import {dateLabel,differentSize,hrefFor,reviewed,routeType,sizes,value,type Program} from './fundedDirectory'
import {Reviews} from './FundedReviews'
import {research} from './fundedMetrics'
import {costOptions,modelNote,shortlist,termReview,usd,type Fit,type OptionCost} from './fundedDecisions'
import './FundedDecisions.css'
import { BudgetCurve, ChartHeader } from './ScannerViews'

function Cite({id,field,label}:{id:string;field:string;label:string}){
  const term=research[id].metrics[field]
  return term?<a href={term.source} target="_blank" rel="noopener noreferrer">{label} ↗ · {dateLabel(reviewed(id,field))}</a>:null
}
export function ReviewFlag({id,plain=false}:{id:string;plain?:boolean}){
  const {overdue}=termReview(id)
  if(!overdue.length)return null
  const names:Record<string,string>={activation:'activation',fee:'price',maxLoss:'loss limit',drawdown:'drawdown',payout:'payout'}
  return <small className="fd-alert">{plain?'Recheck ':'Check again · '}{overdue.map(k=>names[k]).join(', ')}</small>
}
function labelFor(p:Program,cost:OptionCost){
  if(cost.alternate)return 'No Activation Fee · '+cost.size
  const example=research[p.id].plan
  return p.id==='topstep'?'Trading Combine · '+cost.size+' Standard':differentSize(example,cost.size)?example.replace(/\$[\d.]+[KM]\b/,cost.size):example.includes(cost.size)?example:example+' · '+cost.size
}
function Quote({p,cost,n,max}:{p:Program;cost:OptionCost;n:number;max:number}){
  const total=cost.totals[n-1]
  return <div className="fd-quote">
    <div><strong>{p.name}</strong><b>{usd(total)}</b></div>
    <small>{labelFor(p,cost)}</small>
    <span aria-hidden="true"><i style={{width:(100*n*cost.fee/max)+'%'}}/><i style={{width:(100*cost.activation/max)+'%'}}/></span>
    <small>{usd(cost.fee)} {cost.monthly?'monthly':'entry'} × {n} + {usd(cost.activation)} activation</small>{costNote(cost)&&<small>{costNote(cost)}</small>}
  </div>
}
function Attempts({n,set}:{n:number;set:(n:number)=>void}){
  return <div role="group" aria-label="Attempts before passing" className="fa-segment">
    {[1,2,3].map(i=><button key={i} type="button" aria-pressed={n===i} onClick={()=>set(i)}>{i} {i===1?'try':'tries'}</button>)}
  </div>
}
function CostsNote(){
  return <details className="fd-info"><summary>How we calculate costs</summary><p>{modelNote} A reset may cost less than buying again. Actual eligibility and checkout prices can change.</p></details>
}
function QuoteSources({p,cost}:{p:Program;cost:OptionCost}){
  return <div className="fd-links"><Cite id={p.id} field={cost.alternate?'activationOption':'fee'} label={cost.alternate?'Option':'Entry'}/>
    {!cost.alternate&&<Cite id={p.id} field="activation" label="Activation"/>}<Cite id={p.id} field="billing" label="Billing"/></div>
}
export function CostChart({plans,fit}:{plans:Program[];fit?:Fit}){
  const [n,set]=useState(fit?.attempts??1)
  const options=plans.flatMap(p=>fit?.size?costOptions(p,fit.size):allCostOptions(p)).filter(x=>!fit?.zero||noActivation(x.cost)).sort((a,b)=>a.cost.totals[n-1]-b.cost.totals[n-1])
  const max=Math.max(1,...options.map(x=>x.cost.totals[n-1]))
  const unknown=plans.filter(p=>!options.some(x=>x.p.id===p.id))
  return <section className="fd-card">
    <div className="fd-credit">TradingNInvestment · USD</div>
    <h3>What would it cost to pass?</h3>
    {fit&&<p>{fit.size||'Any size'}{fit.zero?' · $0 activation':''} · Shows selected plans even above budget. The rules table uses each firm’s named example.</p>}
    {!options.length?<p>No comparable USD totals for these selections. Check the individual terms below.</p>:<>
      <Attempts n={n} set={set}/>
      <div className="fd-legend"><span>Entry payments</span><span>Activation</span></div>
      {options.map(({p,cost})=><div key={p.id+cost.size+cost.alternate} className="fd-item"><Quote p={p} cost={cost} n={n} max={max}/><QuoteSources p={p} cost={cost}/><ReviewFlag id={p.id}/></div>)}
      <p>One new purchase per try, one activation. Check the size on each plan.</p>
      <CostsNote/>
    </>}
    {unknown.length>0&&<p><b>Outside this calculation</b> · {unknown.map(p=>p.name).join(', ')}. No comparable quote for these plans with the current settings.</p>}
  </section>
}
export function Stages({p}:{p:Program}){
  const {id}=p
  const skip=routeType(id)==='Instant'
  const simulated=value(id,'simStage')||/simulat/i.test(value(id,'account'))
  return <div className="fd-stages">
    <div><b>Evaluation</b><span>{skip?'Skipped':value(id,'evaluation')||'Unconfirmed'}{!skip&&value(id,'target')?' · '+value(id,'target'):''}</span><Cite id={id} field={!skip&&value(id,'target')?'target':'evaluation'} label="Rules"/></div>
    <div><b>{simulated?'Simulated funded':'Funded stage'}</b><span>{value(id,'simStage')||value(id,'payout')||'Payout rules unconfirmed'}</span><Cite id={id} field={value(id,'simStage')?'simStage':'payout'} label="Terms"/></div>
    <div><b>Live trading</b><span>{value(id,'liveStage')||'Live access and conditions unconfirmed.'}</span><Cite id={id} field="liveStage" label="Live terms"/></div>
  </div>
}
type FitProps={rows:Program[];fit:Fit;setFit:(fit:Fit)=>void;more:boolean;show:(more:boolean)=>void;selected:string[];picks:Record<string,SelectedRate>;toggle:(id:string,rate?:SelectedRate)=>void;exit:()=>void}
export function Finder({rows,fit,setFit,selected,toggle,exit,more,show,picks}:FitProps){
  const update=(v:Partial<Fit>)=>{show(false);setFit({...fit,...v})}
  const picked=(id:string,c:OptionCost)=>selected.includes(id)&&picks[id]?.size===c.size&&picks[id]?.alternate===c.alternate
  const {eligible,unpriced}=shortlist(rows,fit)
  const totals=shortlist(rows,{...fit,budget:''}).eligible.map(option=>option.total)
  const max=Math.max(1,...eligible.map(x=>x.total))
  const available=fit.size&&!sizes.includes(fit.size)?[fit.size,...sizes]:sizes
  return <section className="fd-card fd-match">
    <h2>Which plans fit my budget?</h2>
    <div className="fd-inputs">
      <label>Total budget ($)<input type="number" inputMode="decimal" min="0" step="any" placeholder="Any" value={fit.budget} onChange={e=>update({budget:e.target.value})}/></label>
      <label>Account size<select value={fit.size} onChange={e=>update({size:e.target.value})}><option value="">Any size</option>{available.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Market<select value={fit.market} onChange={e=>update({market:e.target.value,nasdaq:false})}><option value="">Any market</option>{['Futures','Forex/CFD','Crypto'].map(v=><option key={v}>{v}</option>)}</select></label>
    </div>
    <div className="fd-checks">
      <label><input type="checkbox" checked={fit.zero} onChange={e=>update({zero:e.target.checked})}/> $0 activation</label>
      <label><input type="checkbox" checked={fit.eod} onChange={e=>update({eod:e.target.checked})}/> EOD evaluation</label>
      <label><input type="checkbox" checked={fit.nasdaq} onChange={e=>update({nasdaq:e.target.checked,market:'Futures'})}/> Nasdaq futures (NQ / MNQ)</label>
    </div>
    <Attempts n={fit.attempts} set={attempts=>update({attempts})}/>
    <div className="sv-paper">
    <ChartHeader>Budget · {fit.size||'All sizes'} · {fit.attempts} {fit.attempts===1?'try':'tries'}</ChartHeader>
    <div className="sv-inside">
      <BudgetCurve totals={totals} budget={fit.budget} count={eligible.length} change={budget=>update({budget})}/>
      <div className="sv-caption">{unpriced.length} incomplete prices excluded. Each try assumes a new purchase. USD list prices exclude discounts and resets. Confirm eligibility with the firm.</div>
    {fit.nasdaq&&<p>Only plans with NQ or MNQ evidence are included. Unverified instruments are excluded.</p>}
    </div></div>
    <CostsNote/>
    {eligible.length>0&&<div className="fd-legend"><span>Entry payments</span><span>Activation</span></div>}
    {eligible.slice(0,more?undefined:4).map(({p,cost})=><article className="fd-item" key={p.id+cost.size+cost.alternate}>
      <Quote p={p} cost={cost} n={fit.attempts} max={max}/>
      <details className="sv-terms"><summary>Drawdown, payouts &amp; sources</summary>
      {differentSize(research[p.id].plan,cost.size)?<p>Price only for {cost.size}. The profile covers {research[p.id].plan}.</p>:<>
      <div className="fd-rule"><strong>Drawdown</strong> · {value(p.id,'drawdown')||'Unconfirmed'}</div>
      {value(p.id,'maxLoss')&&(!fit.size||fit.size===research[p.id].plan.match(/\$[\d.]+[KM]\b/)?.[0])&&<div className="fd-rule"><strong>Max loss</strong> · {value(p.id,'maxLoss')}</div>}
      <div className="fd-rule"><strong>Payout</strong> · {value(p.id,'payout')||'Unconfirmed'}</div>
      </>}
      <Reviews p={p}/>
      <ReviewFlag id={p.id}/>
      <QuoteSources p={p} cost={cost}/>
      {fit.nasdaq&&<div className="fd-links"><Cite id={p.id} field="instruments" label="NQ / MNQ"/></div>}
      </details>
      <div className="fd-actions"><a href={hrefFor(p)}>Rules &amp; sources →</a><button type="button" aria-pressed={picked(p.id,cost)} onClick={()=>toggle(p.id,{size:cost.size,alternate:cost.alternate})}>{picked(p.id,cost)?'✓ Selected':selected.includes(p.id)?'Use this option':'+ Compare'}</button></div>
    </article>)}
    {eligible.length>4&&<button className="fd-more" onClick={()=>show(!more)}>{more?'Show fewer':'Show all '+eligible.length+' options'}</button>}
    {unpriced.length>0&&<details className="fd-info"><summary>Check {unpriced.length} unpriced or incomplete plans</summary>{unpriced.map(p=><p key={p.id}><a href={hrefFor(p)}>{p.name} · {fit.size?priceGap(p.id,fit.size):research[p.id].plan} →</a></p>)}</details>}
    <button type="button" className="fd-more" onClick={exit}>← Back to all programs</button>
  </section>
}

export {labelFor,QuoteSources,Cite}

import { useState } from 'react'
import { type Program, reviewed, dateLabel, sizes, value, hrefFor, root, differentSize, sourceNameFor } from './fundedDirectory'
import { research, getMetric } from './fundedMetrics'
import { quoteFor, tierList, activationFor } from './fundedRules'
import { attemptCost, usd, modelNote, costNote } from './fundedDecisions'
import { dealLink } from './fundedDeals'
import { payoutFor, asOf } from './payoutEvidence'
import './FundedOffers.css'

export function EvidenceLink({id,field,label}:{id:string;field:string;label:string}){
  const d=getMetric(id,field)
  if(!d)return null
  return <a href={d.source} target="_blank" rel="noopener noreferrer">{sourceNameFor(id)} · {label} ↗ · {dateLabel(reviewed(id,field))}</a>
}
export function PayoutTerms({p}:{p:Program}){
  const {id}=p
  const proof=payoutFor(id)
  return <div className="fp-terms">
    <div><b>Trader share</b> {value(id,'split')||'Not verified'}</div>
    <div><b>When you can request money</b> {value(id,'payout')||'Eligibility not verified'}</div>
    <div><b>Withdrawal limits</b> {value(id,'payoutLimits')||'Not verified'}</div>
    <div className="fp-links"><EvidenceLink id={id} field="split" label="Split"/><EvidenceLink id={id} field="payout" label="Payout"/><EvidenceLink id={id} field="payoutLimits" label="Limits"/></div>
    {proof?<div><a href={proof.profile} target="_blank" rel="noopener noreferrer">Payout Junction · {proof.brand} ↗</a> · {usd(proof.totalUSD)} in {proof.transactions.toLocaleString('en-US')} tracked transfers through {dateLabel(asOf.slice(0,10))}. Brand total across tracked wallets. This plan’s payout amount is unknown.</div>:<div>No linked Payout Junction record. Payment history is unknown.</div>}
  </div>
}
export function Pricing({p,requested='',directory=false,onSize}:{p:Program;requested?:string;directory?:boolean;onSize?:(size:string)=>void}){
  const {id}=p
  const options=sizes.filter(s=>quoteFor(id,s))
  const [choice,choose]=useState('')
  const size=choice||requested||(options.includes('$50K')?'$50K':options[0]||'')
  const price=quoteFor(id,size), pass=activationFor(id,size)
  const total=attemptCost(id,size)
  const reset=value(id,'reset')
  const otherSize=differentSize(research[id].plan,size)
  const resetText=total&&total.resetFee!==null?usd(total.resetFee)+' per evaluation reset'+(total.resetTracksPurchase?' at full price. Reset costs $5 less than the price paid.':''):total?.resetAvailable===false?'New purchase required':tierList(reset).length?tierList(reset).find(s=>s.endsWith(' · '+size)):otherSize?'':reset
  const retry=total?.resetFee??NaN
  const alt=attemptCost(id,size,true)
  if(research[id].legacy)return null
  return <section className="fp-card" aria-label="Costs and withdrawal terms">
    <div className="fp-head"><div><small>{p.name} · {otherSize?research[id].plan.split(' · ')[0]+' · '+size:research[id].plan}</small><h3>What will I pay?</h3></div>
      {options.length>1?<select aria-label="Account size for pricing" value={size} onChange={e=>(onSize??choose)(e.target.value)}>
        {requested&&!options.includes(requested)&&<option>{requested}</option>}{options.map(s=><option key={s}>{s}</option>)}</select>:<b>{size}</b>}
    </div>
    <div className="fp-bill" aria-live="polite">
      <div>Entry<b>{total?usd(total.fee)+(total.monthly?'/mo':''):price||'Not verified'}</b></div>
      <div>Activation upfront<b>{total?usd(total.activation):(!requested||price||tierList(value(id,'activation')).length>0)&&pass||'Not verified'}</b></div>
      <div>Cash to pass<b>{total?usd(total.totals[0]):'No total'}</b></div>
    </div>
    {total?<><p>{total.monthly&&total.renewal===null?'Includes the first month. ':total.monthly?'Includes one subscription payment. Further months cost '+usd(total.fee)+' each. ':'One purchase and one activation. '}Before discounts, taxes and extras.</p>
      {costNote(total)&&<p>{costNote(total)}</p>}
      {alt&&<p>No Activation option · {usd(alt.fee)} per month with $0 activation.</p>}
      <details><summary>What if I need another try?</summary>
        <p>Buying twice costs <b>{usd(total.totals[1])}</b> through activation. Three purchases cost <b>{usd(total.totals[2])}</b>.</p>
        {Number.isFinite(retry)&&<p>One evaluation reset instead adds {usd(retry)}, bringing the first purchase, reset and activation to <b>{usd(total.totals[0]+retry)}</b>.</p>}
        {resetText&&<p>Reset terms · {resetText} <EvidenceLink id={id} field="reset" label="Source"/></p>}
        <small>{modelNote}</small>
      </details></>:<p>We only total matching evaluation prices and activation charges with confirmed billing. A missing charge is unknown.</p>}
    <div className="fp-links"><EvidenceLink id={id} field="fee" label="Entry"/><EvidenceLink id={id} field="billing" label="Billing"/><EvidenceLink id={id} field="activation" label="Activation"/><a href={dealLink(p)}>Check deals →</a></div>
    {total&&size&&<a href={root+'?view=prices&size='+size.slice(1)+'&market='+encodeURIComponent(p.market)}>Compare {size} prices →</a>}
    {otherSize?<p>Prices only for {size}. The payout and reset rules in this profile cover {research[id].plan}.</p>:<details><summary>When can I withdraw? · {value(id,'split')||'Check payout terms'}</summary><PayoutTerms p={p}/></details>}
    {directory&&<a href={hrefFor(p)}>All {p.name} rules and sources →</a>}
  </section>
}

import { useState, type CSSProperties, type ReactNode } from 'react'
import { dateLabel, reviewed, value, type Program } from './fundedDirectory'
import { getMetric } from './fundedMetrics'
import { usd, priceGap, costNote, type OptionCost } from './fundedDecisions'
import type { simulateCost } from './fundedCostModel'
import type { evaluationScale } from './FundedGuide'
import type { reviewFor } from './reviewEvidence'
import { checked, offerDate, type dealData } from './fundedDeals'
import './CompareBrief.css'

type Plans = { rows: Program[] }
type Quote = ReturnType<typeof simulateCost> & {
  chosenSize:string; cost:OptionCost|null; alt:boolean; entry:string
  model:(n:number)=>ReturnType<typeof simulateCost>
}
type SpendProps = Plans & {
  costs:Quote[]; n:number; comparable:boolean; modified:boolean; limit?:number|null
  onAttempt:(n:number)=>void; onEdit?:()=>void
}
const palette=['#225cb4','#007764','#8550aa','#a56015']
const side=(i:number)=>({'--cb-firm':palette[i]} as CSSProperties)
const digits=(v:number)=>v.toLocaleString('en-US')
const round=(v:number)=>Math.round(v*100)/100
const percent=(n:number,whole:number)=>100*n/Math.max(whole,1)+'%'
function Heading({label,children,action}:{label:string;children:ReactNode;action?:ReactNode}){
  return <header className="cb-head">
    <div><b>{label}</b>{action}</div>
    <h3 aria-live="polite">{children}</h3>
  </header>
}
function Label({p,i}:{p:Program;i:number}){
  return <b className="cb-name" style={side(i)}>{p.name}</b>
}
function Source({p,term}:{p:Program;term:string}){
  const m=getMetric(p.id,term)
  return m?<a className="cb-cite" href={m.source} target="_blank" rel="noopener noreferrer">{dateLabel(reviewed(p.id,term))} ↗</a>:null
}
function explanation(cost:Quote,id:string){
  return cost.cost?cost.message:(priceGap(id,cost.chosenSize)||'Option unavailable')+(cost.entry?' · Entry only '+cost.entry:'')
}
export function SpendBrief({rows,costs,n,limit,modified,comparable,onAttempt,onEdit}:SpendProps){
  const budget=limit!==undefined
  const known=costs.flatMap((c,i)=>c.total===null?[]:[{amount:c.total,i}]).sort((a,b)=>a.amount-b.amount)
  const largest=Math.max(...known.map(k=>k.amount),limit??0,1)
  const fit=limit==null?0:known.filter(k=>k.amount<=limit).length
  const complete=known.length===rows.length
  const gap=comparable&&known.length>1?round(known[1].amount-known[0].amount):0
  const best=known[0]&&rows[known[0].i].name
  const budgetTitle=limit==null?'Enter a budget in USD':!known.length?'No confirmed total to check':
    !complete?fit+' of '+known.length+' priced plans fit '+usd(limit):
    rows.length===1?(fit?'Within your budget':'Over your budget'):
    fit===rows.length?(fit===2?'Both plans fit ':'All plans fit ')+usd(limit):
    fit===0?'No plan fits '+usd(limit):fit===1?'Only '+best+' fits '+usd(limit):fit+' of '+rows.length+' plans fit '+usd(limit)
  const title=!known.length?'Check the missing costs':!complete?'Some costs need confirmation':
    rows.length===1?usd(known[0].amount)+' to activate':!comparable?'Compare plans at the same size and market':
    gap===0?(rows.length===2?'Both cost ':'Lowest total tied at ')+usd(known[0].amount):
    best+' costs '+usd(gap)+' less'+(rows.length>2?' than the next plan':'')
  const name=(n===1?'First try':n+' purchases')+(comparable?' · '+costs[0].chosenSize:'')+(modified?' · Custom fees':'')
  return <section className="cb-brief cb-spend" aria-label={budget?'Budget comparison by attempt':'Activation fee breakdown'}>
    <Heading label={name} action={onEdit&&<button type="button" onClick={onEdit}>Edit costs →</button>}>{budget?budgetTitle:title}</Heading>
    {!budget&&known.length>0&&<div className="cb-key"><span>{modified?'Before activation':'Entry × '+n}</span><span>Activation once</span></div>}
    {costs.map((c,i)=>{
      const {total,breakdown:b,cost}=c
      const cap=largest
      const delta=total===null||limit==null?null:round(limit-total)
      return <div key={rows[i].id} className="cb-cost">
        <div><Label p={rows[i]} i={i}/><small>{c.chosenSize}</small></div>
        {total===null||!cost||!b?<p className="cb-unknown">{explanation(c,rows[i].id)}</p>:<>
          <div className="cb-meter">
            <div className="cb-track" aria-hidden="true">
              {budget?<><i style={{width:percent(total,cap)}}/>{limit!=null&&<>
                {total>limit&&<i className="cb-excess" style={{left:percent(limit,cap),width:percent(total-limit,cap)}}/>}
                <i className="cb-line" style={{left:percent(limit,cap)}}/>
              </>}</>:<><i style={{width:percent(b.beforeActivation,cap)}}/><i style={{width:percent(cost.activation,cap)}}/></>}
            </div>
            <small>{budget?(limit===null?'Set a budget':'Budget marker at '+usd(limit)):
              usd(b.beforeActivation)+(modified?' before activation':' entry')+' + '+usd(cost.activation)+' activation'}</small>
          </div>
          <div className="cb-amount"><strong>{usd(total)}</strong>
            {delta!==null&&<b className={delta<0?'cb-over':'cb-okay'}>{delta<0?usd(-delta)+' over':delta===0?'At budget':usd(delta)+' left'}</b>}
          </div>
          {costNote(cost)&&<small className="cb-full">{costNote(cost)}</small>}
        </>}
      </div>
    })}
    {budget&&known.length>0&&<div className="cb-tries" role="group" aria-label="Compare the purchase totals">
      <b>Pass on</b>{[1,2,3].map(j=><button key={j} type="button" aria-pressed={n===j} onClick={()=>onAttempt(j)}>Try {j}</button>)}
      {rows.map((p,i)=><div key={p.id}><Label p={p} i={i}/>{[1,2,3].map(j=>{
        const total=costs[i].model(j).total
        const result=total===null||limit==null?'unknown':total>limit?'over':'fits'
        return <span key={j} data-result={result}>{total===null?'—':usd(total)}<small>{result==='unknown'?(total===null?'Check fees':'No budget'):result==='over'?'Over':'Fits'}</small></span>
      })}</div>)}
    </div>}
    <p className="cb-hint">One purchase per try. Activation is charged once after passing.{modified?' Includes your scenario changes.':' Excludes discounts, resets, renewals and extras.'}{!comparable&&rows.length>1?' No cost ranking for unmatched plans.':''}</p>
  </section>
}

export function RiskBrief({rows,scale}:Plans & {scale:ReturnType<typeof evaluationScale>[]}){
  const valid=scale.flatMap(x=>x?[x]:[])
  const sameUnit=new Set(valid.map(x=>x.goal.startsWith('$'))).size===1
  const shared=valid.length===rows.length&&valid.length>1&&sameUnit&&valid.every(x=>x.goal===valid[0].goal&&x.loss===valid[0].loss)
  const maximum=Math.max(1,...valid.flatMap(x=>[x.limit,x.target]))
  const title=shared?valid[0].goal+' target. '+valid[0].loss+' initial loss limit.':valid.length?'How far is the target from the loss limit?':'Check each plan’s loss rules'
  return <section className="cb-brief" aria-label="First profit target and initial loss allowance">
    <Heading label="Evaluation risk">{title}</Heading>
    {valid.length>0&&<div className="cb-axis"><span>Initial loss limit</span><span>Start</span><span>Profit target</span></div>}
    {rows.map((p,i)=>{
      const v=scale[i]
      if(!v)return <div key={p.id} className="cb-missing"><Label p={p} i={i}/>No comparable target and loss limit on file</div>
      const max=sameUnit?maximum:Math.max(v.limit,v.target)
      return <div key={p.id} className="cb-risk">
        <div><Label p={p} i={i}/><b>{(v.target/v.limit).toFixed(2)}×</b></div>
        <div className="cb-balance" aria-hidden="true">
          <span><i style={{width:percent(v.limit,max)}}/></span><span><i style={{width:percent(v.target,max)}}/></span>
        </div>
        <div><strong>−{v.loss}</strong><strong>+{v.goal}</strong></div>
      </div>
    })}
    {valid.length>0&&<p className="cb-hint">Ratio = first target ÷ initial loss allowance. {sameUnit?'The scale is shared.':'Dollar and percentage plans use separate scales.'} Trailing limits can move, and daily limits may apply first.</p>}
  </section>
}

// Only draw a ring when the text starts with an explicit percentage.
// Preserve the source wording for exceptions and changes at other stages.
export function firstShare(term:string){
  const match=/^(\d{1,3}(?:\.\d+)?)%(?=$|[\s,.;])/.exec(term)
  return match&&Number(match[1])<=100?Number(match[1]):null
}
export function PayoutBrief({rows}:Plans){
  const first=rows.length===2?firstShare(value(rows[0].id,'split')):null
  const same=first!==null&&first===firstShare(value(rows[1].id,'split'))
  return <section className="cb-brief" aria-label="Payout eligibility and profit shares">
    <Heading label="Trader profit share">{same?`Both list ${first}%. When can I request a payout?`:'When can I request a payout?'}</Heading>
    <div className="cb-pair cb-shares" style={{'--cb-cols':rows.length} as CSSProperties}>
      {rows.map((p,i)=>{
        const term=value(p.id,'split'),rate=firstShare(term),request=value(p.id,'payout')
        return <div key={p.id} style={side(i)}>
          <div><Label p={p} i={i}/>
          {rate!==null?<div className="cb-ring" aria-hidden="true">
            <svg viewBox="0 0 112 112">
              {[44,51].map((r,row)=><g key={r}>
                {Array.from({length:50},(_,j)=>{
                  const angle=(j*2+row+.5)*Math.PI/50
                  return <circle key={j} cx={56+r*Math.sin(angle)} cy={56-r*Math.cos(angle)} r="2.4"
                    fill={j*2+row<Math.round(rate)?'var(--cb-firm)':'#d6e1e9'}/>
                })}
              </g>)}
            </svg><strong>{rate}%</strong>
          </div>:<div className="cb-empty">{term?'Conditional share':'Check split'}</div>}
          </div>
          <div><b className="cb-rule-label">Request conditions</b><p>{request||'Check with the firm'}</p><Source p={p} term="payout"/></div>
          <div><b className="cb-rule-label">Profit share terms</b><p>{term||'Split unconfirmed'}</p><Source p={p} term="split"/></div>
        </div>
      })}
    </div>
    <p className="cb-hint">Each ring shows the first stated trader share. The actual split can depend on stage, payout number and eligibility.</p>
  </section>
}

type Offers=ReturnType<typeof dealData>['offers']
const statuses=['Verified','Not verified','Previously verified','Expired'] as const
export function DealBrief({rows,offers,adjust}:Plans&{offers:Offers[];adjust:()=>void}){
  const [choice,set]=useState<string>('Verified')
  const shown=statuses.filter(status=>offers.some(list=>list.some(o=>o.status===status)))
  const active=shown.find(s=>s===choice)??shown[0]
  const confirmed=offers.map(list=>list.filter(o=>o.status==='Verified').length)
  const some=confirmed.filter(Boolean).length
  const title=!some?'No firm-confirmed offers on file':some===rows.length&&rows.length>1?'Each brand has a published offer':some===1?rows[confirmed.findIndex(Boolean)].name+' has a published offer':'Which offers did the firms publish?'
  return <section className="cb-brief" aria-label="Published offers by firm">
    <Heading label={'Brand offers · Checked '+dateLabel(checked)} action={<button type="button" onClick={adjust}>Enter savings →</button>}>{title}</Heading>
    {!!shown.length&&<div className="cb-filters">{shown.map(status=><button type="button" key={status} aria-pressed={active===status} onClick={()=>set(status)}>{status}</button>)}</div>}
    <div className="cb-pair" style={{'--cb-cols':rows.length} as CSSProperties}>
      {rows.map((p,i)=>{
        const list=offers[i].filter(o=>o.status===active)
        return <div key={p.id}><Label p={p} i={i}/>
          {list.length===0?<p>{offers[i].length?'None in this category':'No offer on file'}</p>:
            list.map((o,j)=><div key={j} className="cb-offer">
              {o.code&&<b>{o.code}</b>}<p>{o.detail}</p><small>{offerDate(o)}</small>
              {o.endsOn&&<small>{active==='Expired'?'Ended ':'Ends '}{dateLabel(o.endsOn)}</small>}
              {(o.official||o.listing)&&<a className="cb-cite" href={o.official||o.listing!} target="_blank" rel="noopener noreferrer">{o.official?'Firm terms':'PropScorer'} ↗</a>}
            </div>)}
        </div>
      })}
    </div>
    <p className="cb-hint">Previously verified offers need a fresh check. Checkout hasn’t been tested. Confirm the exact plan and date before entering savings in Costs. No offer is applied automatically.</p>
  </section>
}

type Reviews=ReturnType<typeof reviewFor>[]
function reviewSummary(review:Reviews[number]){
  const rated=review.sources.filter(s=>s.weight>0)
  if(!rated.length)return 'No rated sources'
  const describe=(s:typeof rated[number])=>s.platform+' ('+digits(s.count!)+(s.count===1?' review)':' reviews)')
  if(rated.length===1)return 'Only '+describe(rated[0])+(review.smallSample?' · Small sample':'')
  const labels=[rated.length+' sources']
  for(const s of rated){
    if(s.weight<1)labels.push(describe(s)+' gets less weight')
    else if(s.count!==null&&s.count<20)labels.push(describe(s)+' · Small sample')
  }
  return labels.join(' · ')
}
export function ReviewBrief({rows,reviews}:Plans&{reviews:Reviews}){
  const [source,setSource]=useState(-1)
  const platforms=reviews[0]?.sources.map(s=>s.platform)??[]
  const scores=reviews.map(r=>source<0?r.score:r.sources[source].score)
  const rated=scores.filter(x=>x!==null)
  const same=source<0?new Set(reviews.map(r=>r.id)).size===1:new Set(reviews.map(r=>r.sources[source].source)).size===1
  const title=!rated.length?'No published score for this view':rated.length<rows.length?'Some scores are unavailable':same&&rows.length>1?'These plans share a review profile':'How do customers rate each firm?'
  return <section className="cb-brief" aria-label="Firm ratings by review source">
    <Heading label="Customer reviews · Out of 5">{title}</Heading>
    <div className="cb-filters">{['Combined',...platforms].map((name,i)=>
      <button key={name} type="button" aria-pressed={source===i-1} onClick={()=>setSource(i-1)}>{name}</button>)}</div>
    <div aria-live="polite">{reviews.map((r,i)=>{
      const score=scores[i],site=r.sources[source]
      return <div key={rows[i].id} className="cb-rating" style={side(i)}>
        <div><Label p={rows[i]} i={i}/>
        <small>{site?site.count!==null?digits(site.count)+(site.count===1?' review':' reviews')+(site.count<20?' · Small sample':''):site.status==='withheld'?'Score withheld':site.status==='closed'?'Listing closed':'No published count':
          reviewSummary(r)}</small></div>
        {score===null?<b className="cb-unknown">Unrated</b>:<>
          <div className="cb-scale" aria-hidden="true">{[0,1,2,3,4].map(k=><span key={k}><i style={{width:100*Math.min(1,Math.max(0,score-k))+'%'}}/></span>)}</div>
          <strong>{score.toFixed(2)}</strong>
        </>}
      </div>
    })}</div>
    <p className="cb-hint">Scores describe firms. They cannot establish payout reliability. Unavailable ratings are excluded.</p>
  </section>
}

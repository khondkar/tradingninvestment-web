import {scenarioInput} from './fundedScenarios'
import { useEffect, useState } from 'react'
import programs from './funded-programs.json'
import { allFields, getMetric } from './fundedMetrics'
import { dateLabel, hrefFor, reviewed, root, sourceNameFor, type Program } from './fundedDirectory'
import { alertLabels, dailyOutcome, featured, kinds, rulesFor, topics, type Outcome } from './fundedRules'
import './FundedRules.css'
import { PayoutAnswer } from './FundedPayouts'
import { PayoutSummary } from './FirmTransfers'

const labels=new Map<string,string>(allFields)
const nameFor=(id:string)=>programs.find(p=>p.id===id)!.name
const programURL=(p:Program)=>root+p.companyId+'/#rules-'+p.id
const jump=(id:string)=>document.getElementById(id)?.scrollIntoView({block:'start'})
const labelMoney=(n:number)=>'$'+n.toLocaleString('en-US')
function Source({url,date,id}:{url:string;date:string;id?:string}){
  return <a className="rule-source" href={url} target="_blank" rel="noopener noreferrer">{id&&sourceNameFor(id)+' · '}Source ↗ · <time dateTime={date}>{dateLabel(date)}</time></a>
}
function Scenario(){
  const [balance,setBalance]=useState(()=>scenarioInput('balance',50000,49500,50500))
  const status=dailyOutcome(balance)
  const t=rulesFor('take-profit-trader').find(r=>r.kind===status)!
  return <div id="example-daily" className="rule-try">
    <div>
      <span className="rule-eyebrow">Take Profit Trader · $50K EOD Test</span>
      <h3>What happens if I lose $1,000 today?</h3>
      <p>Assume the daily limit was just hit, the overall floor is still intact and no other rule was broken.</p>
      <label htmlFor="rule-balance">Balance when the daily limit hits</label>
      <div className="rule-choices">{[49999,50000,50001].map(n=><button key={n} type="button" aria-pressed={balance===n} onClick={()=>setBalance(n)}>{labelMoney(n)}</button>)}</div>
      <input type="range" id="rule-balance" min="49500" max="50500" step="1" value={balance} aria-valuetext={labelMoney(balance)} onChange={e=>setBalance(Number(e.target.value))}/>
    </div>
    <div className={'rule-verdict is-'+status}>
      <div aria-live="polite" aria-atomic="true"><strong>{labelMoney(balance)}</strong><h3>{status==='hard'?'Reset required':'Done for the day'}</h3>
        <p>{balance===50000?'Right at the starting balance, trading resumes next trading day.':t.result}</p></div>
      <Source id="take-profit-trader" url={t.source} date={t.checkedAt}/>
    </div>
  </div>
}
const questions=[
  ['hard','What can fail me?'],
  ['pause','When can trading pause?'],
  ['soft','What earns a strike?'],
  ['payout','When can I withdraw?'],
  ['consistency','Can one big day hurt?'],
  ['holding','Can I hold overnight?'],
] as const
export function AskRules({active,choose}:{active:string;choose:(key:string)=>void}){
  return <section className="rule-ask" aria-label="Explore funded account rules">
    <section className="fa-featured" id="featured-guides">
      <div className="fa-featured-title">
        <h2>Featured guides</h2>
        <details><summary>Why these {featured.length}?</summary>
          <p>We included ten firms from <a href="https://bestprops.com/most-popular-prop-firms/" target="_blank" rel="noopener noreferrer">BestProps’ November 2026 US search study ↗</a> and added My Funded Futures and FundingPips for their tracked transfer volume on <a href="https://payoutjunction.com/alltime" target="_blank" rel="noopener noreferrer">Payout Junction ↗</a>. Neither search activity nor payment volume establishes payout reliability.</p>
        </details>
      </div>
      <div className="fa-guide-grid">{featured.map(id=><a key={id} id={'featured-'+id} href={root+id+'/'}>{nameFor(id)}<span aria-hidden="true">→</span></a>)}</div>
    </section>
    <div className="rule-questions">{questions.map(([key,label])=><button type="button" key={key} aria-pressed={active===key} onClick={()=>{choose(active===key?'':key); requestAnimationFrame(()=>jump('program-results'))}}>{label}</button>)}</div>
    <details className="rule-demo" id="daily-example"><summary>Can $1 change a pause into a failed account? <span>Try it</span></summary><Scenario/></details>
    <EodCheck/>
  </section>
}
export function RuleLine({r,id}:{r:Outcome;id?:string}){
  return <div className={'rule-event is-'+r.kind}>
    <div><b>{kinds[r.kind]}</b><small>{r.stage}</small></div>
    <div><strong>{r.trigger}</strong><p>{r.result}</p><Source id={id} url={r.source} date={r.checkedAt}/></div>
  </div>
}
export function RuleSummary({p,active='',quick=false}:{p:Program;active?:string;quick?:boolean}){
  const all=rulesFor(p.id)
  const r=all.find(r=>r.kind===active)??all.find(r=>r.kind==='hard')??all[0]
  const term=active&&getMetric(p.id,active)
  if(!quick&&r&&!term)return <div className="rule-brief">
    <b className={'rb-tag is-'+r.kind}>{kinds[r.kind]} · {r.stage}</b>
    <div className="rb-route"><span>{r.trigger}</span><i aria-hidden="true">→</i><span>{r.result}</span></div>
    <a href={programURL(p)}>Check plan →</a>
    <Source id={p.id} url={r.source} date={r.checkedAt}/>
  </div>
  return <div className="rule-brief">
    {term?<><b>{labels.get(active)}</b> {term.value}</>:r?<><b className={'is-'+r.kind}>{kinds[r.kind]} · {r.stage}</b> {r.trigger} → {r.result}</>:<span>Consequences unconfirmed. Check the listed limits with the firm.</span>}
    <a href={quick?hrefFor(p):programURL(p)}>{quick?'Open full guide →':'Check plan →'}</a>
  </div>
}
export function Rulebook({p}:{p:Program}){
  const id=p.id
  return <section id={'rules-'+id} className="rule-book">
    <div className="rule-eyebrow">Explore this plan</div>
    <DecisionGuide id={id}/>
    {id==='take-profit-trader'&&<Scenario/>}
    <p className="rule-caveat">Browse the full terms below. A missing answer does not mean the activity is allowed.</p>
    {topics.map(([slug,q,keys])=>{
      const fields=keys.filter(key=>getMetric(id,key))
      const missing=keys.filter(key=>!getMetric(id,key))
      return <details className="rule-topic" key={slug} id={'rules-'+id+'-'+slug}>
        <summary>{q}<span>{fields.length?fields.length+' listed':'Check with firm'}</span></summary>
        {slug==='pay'&&<PayoutSummary id={id}/>}
        <dl>{fields.map(key=>{
          const m=getMetric(id,key)!
          return <div key={key}><dt>{labels.get(key)}</dt><dd>{m.value}<Source id={id} url={m.source} date={reviewed(id,key)}/></dd></div>
        })}</dl>
        {!!missing.length&&<p className="rule-caveat"><b>To confirm</b> · {missing.map(key=>labels.get(key)).join(' · ')}</p>}
      </details>
    })}
    <details className="rule-topic"><summary>Which details should I get in writing?</summary><p>Ask for the rulebook tied to your purchase date, selected size and add-ons. Check the daily reset time and time zone, open losses, commissions and the trailing floor after a payout.</p>
      <p>Ask about news windows, copy trading, automation, hedging, trade duration, inactivity, position size, device and IP rules, and multiple accounts. Confirm how the firm counts strikes and whether it can reject a payout, close an account or review trades at its discretion.</p></details>

  </section>
}
export function OutcomeTable({chosen}:{chosen:Program[]}){
  return <>{(['hard','pause','soft','gate','review'] as const).map(key=><tr key={key}><th scope="row">{alertLabels[key]}</th>{chosen.map(p=>{
    const rules=rulesFor(p.id).filter(t=>t.kind===key)
    return <td key={p.id}>{rules.length?rules.map((r,i)=><div key={i} className="rule-compare"><b>{r.stage}</b> · {r.trigger}. {r.result}<Source id={p.id} url={r.source} date={r.checkedAt}/></div>):'Unconfirmed'}</td>
  })}</tr>)}</>
}

const decisionKeys=[
 ['proof','Has this firm paid traders?',[]],
 ['breach','What can fail me?',[]],
 ['cost','What will I pay?',['fee','billing','activation','activationOption','reset','data','refund']],
 ['loss','How much can I lose?',['maxLoss','dailyLoss','drawdown']],
 ['pass','How do I qualify?',['evaluation','target','days','consistency']],
 ['pay','When can I get paid?',['payout','payoutLimits','split','account']],
 ['trade','Can I use my strategy?',['capacity','copying','news','holding','restrictions','contracts','leverage','platforms']],
] as const

function DecisionGuide({id}:{id:string}){
  const [choice,setChoice]=useState('breach')
  const proofAnchor='rules-'+id+'-proof'
  useEffect(()=>{
    const sync=()=>{if(location.hash==='#'+proofAnchor)setChoice('proof')}
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[proofAnchor])
  const items=rulesFor(id)
  const [,question,keys]=decisionKeys.find(([key])=>key===choice)!
  const terms=keys.filter(k=>getMetric(id,k))
  const missing=keys.filter(k=>!getMetric(id,k))
  const essential=['fee','activation','maxLoss','dailyLoss','drawdown','payout','payoutLimits','split','account']
  const gaps=essential.filter(k=>!getMetric(id,k)).map(k=>labels.get(k))
  if(!rulesFor(id).some(r=>r.kind==='hard'))gaps.push('Account failure conditions')
  return <div className="rule-decision">
    <div className="rule-choices" role="group" aria-label="Questions about this program">
      {decisionKeys.map(([k,label])=><button key={k} id={k==='proof'?proofAnchor:undefined} className={k==='proof'?'fa-proof-btn':undefined} aria-pressed={choice===k} type="button" onClick={()=>setChoice(k)}>{label}</button>)}
    </div>
    <div className="rule-answer" aria-live="polite" aria-atomic="true">
      <div hidden={choice!=='proof'}><PayoutAnswer id={id}/></div>
      <div hidden={choice!=='breach'}>
        <h3>What happens if I break a rule?</h3>
    {items.length>0?<>{items.map((r,i)=><RuleLine key={i} r={r} id={id}/>)}<p className="rule-caveat">{items.some(x=>x.kind==='hard'||x.kind==='soft')?'Other breaches may still end the account. Check the stage and purchase date before applying these rules.':'Hard and soft breach penalties still need confirmation for this product. Do not interpret missing terms as permission.'}</p></>:
      <p className="rule-caveat">We have terms for this plan, but haven’t confirmed the penalties. Ask the firm which limits end the attempt, which reset, and whether warnings carry into funding.</p>}
      </div>
      {choice!=='breach'&&choice!=='proof'&&<>
      <h3>{question}</h3>
      {choice==='pay'&&<PayoutSummary id={id}/>}
      {terms.map(key=>{
        const item=getMetric(id,key)!
        return <div className="rule-fact" key={key}><b>{labels.get(key)}</b><div>{item.value}<Source id={id} url={item.source} date={reviewed(id,key)}/></div></div>
      })}
      {!!missing.length&&<p className="rule-caveat"><b>Check with the firm</b> · {missing.map(k=>labels.get(k)).join(' · ')}</p>}
      {choice==='cost'&&<p className="rule-caveat">Count every billing cycle, reset and required add-on. A missing fee is not a zero fee.</p>}
      {choice==='loss'&&<p className="rule-caveat">Check what moves the loss floor and when the firm enforces it. Open trades, commissions and withdrawals can change your remaining room.</p>}
      </>}
    </div>
    {!!gaps.length&&<details className="rule-open-items"><summary>Before I pay, what’s still unclear? <span>{gaps.length}</span></summary><p>These key terms are missing from this profile or need confirmation for this plan. Ask for them in writing.</p><ul>{gaps.map(g=><li key={g}>{g}</li>)}</ul></details>}
  </div>
}

function EodCheck(){
  return <details className="rule-demo" id="eod-example"><summary>Can I fail before the close on an end-of-day plan? <span>Compare</span></summary>
    <div className="rule-eod">
      <h3>Same $48,000 floor. Different outcomes.</h3>
      <p>Imagine a $50K evaluation. Equity dips to $47,900, then recovers to $48,200 by the close if trading can continue. Assume no other rule is broken.</p>
      {['blueberry-futures','futureselite'].map((id,i)=>{
        const rule=rulesFor(id).find(r=>r.kind==='hard'&&r.stage.includes('evaluation'))!
        return <div className="rule-fact" key={id}>
          <a href={root+programs.find(p=>p.id===id)!.companyId+'/#rules-'+id}>{nameFor(id)} · {i?'Nitro':'Ascent'} →</a>
          <div><b>{i?'Still eligible':'Failed intraday'}</b> · {i?'In evaluation the firm checks the floor at the close. Sim Funded checks continuously.':'The floor updates at the close, but the firm enforces it during the session.'}
          <Source url={rule.source} date={rule.checkedAt}/></div>
        </div>
      })}
    </div>
  </details>
}

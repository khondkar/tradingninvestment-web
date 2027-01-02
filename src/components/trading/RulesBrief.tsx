import type { CSSProperties } from 'react'
import { dateLabel, reviewed, value, type Program } from './fundedDirectory'
import { getMetric } from './fundedMetrics'
import { kinds, rulesFor, type Outcome } from './fundedRules'
import './RulesBrief.css'

const questions = [
  ['maxLoss', 'Maximum loss', 'What ends the attempt?'],
  ['dailyLoss', 'Daily loss', 'Can I trade tomorrow?'],
  ['consistency', 'Best day', 'Can one day delay a pass?'],
] as const
type Topic=typeof questions[number][0]
const classify=(r:Outcome):Topic|'other'=>{
  // Group only by the event. The reported consequence always comes from the firm record.
  if(/\bdaily (?:loss |drawdown )?limit\b|\bdaily (?:loss|drawdown)\b|\bdaily \$[\d,]+ limit\b|\$[\d,]+ daily limit/i.test(r.trigger))return 'dailyLoss'
  if(/best.day|consistency|(?:single |a )day exceeds.*profit/i.test(r.trigger))return 'consistency'
  if(/maximum (?:loss|drawdown)|max (?:loss|drawdown)|trailing (?:floor|threshold|drawdown)|minimum account balance|overall (?:loss|drawdown)/i.test(r.trigger))return 'maxLoss'
  return 'other'
}

function Mark({topic}:{topic:Topic}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    {topic==='maxLoss'?<><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M8 12h8"/></>:
      topic==='dailyLoss'?<><circle cx="12" cy="12" r="9.6"/><path d="M10 9v6m4-6v6"/></>:
      <><circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="5.1"/><circle cx="12" cy="12" r="1"/></>}
  </svg>
}

function Evidence({p,term}:{p:Program;term:string}){
  const m=getMetric(p.id,term)
  if(!m)return null
  return <div className="rb-term">{term==='drawdown'&&<strong>Drawdown · </strong>}{m.value}
    <a href={m.source} target="_blank" rel="noopener noreferrer">Source · {dateLabel(reviewed(p.id,term))} ↗</a>
  </div>
}
function Event({r}:{r:Outcome}){
  return <div className="rb-event">
    <small data-effect={r.kind}>{kinds[r.kind]} · {r.stage}</small>
    <b>{r.trigger}</b>
    <p>{r.result}</p>
    <a href={r.source} target="_blank" rel="noopener noreferrer">Source · {dateLabel(r.checkedAt)} ↗</a>
  </div>
}

// Keep stage and option qualifiers. Never select one of several percentages as a universal cap.
export function ruleFigure(term:string,topic:Topic){
  if(!term)return {main:'Unconfirmed',caption:'',small:true}
  if(topic==='maxLoss'&&/^\$[\d,]+ · \$\d+K( EOD)?$/.test(term)){
    const [amount,plan]=term.split(' · ')
    return {main:amount,caption:'on the '+plan+' plan',small:false}
  }
  if(topic==='consistency'&&term.startsWith('Trading Combine · Keep your best day at or below 55% of total profit.'))
    return {main:'55%',caption:'of total profit · Combine',small:false}
  if(topic==='dailyLoss'&&term==='Optional $1,000 for the $50K Combine')return {main:'$1,000',caption:'Optional at checkout',small:false}
  const parsed=/^(\$[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?%|None)(?:\s+(?:· )?(.+))?$/i.exec(term)
  if(!parsed||/\d%|\bor \d|\$[\d,]+\b(?![KkMm])/i.test(parsed[2]||''))return {main:term,caption:'',small:true}
  return {main:parsed[1],caption:parsed[2]||'',small:false}
}
function Consequence({r}:{r:Outcome}){
  // Short labels only for single, explicitly documented cases. Full wording is one tap away.
  const text=r.kind==='hard'&&r.trigger==='Touch the maximum loss limit, including open losses'&&r.result.includes('until you reset')?'Touch floor → Reset required':
    r.kind==='hard'&&r.trigger==='Net liquidation value touches the trailing floor'&&r.result.includes('fails')?'Touch floor → Attempt fails':
    r.kind==='pause'&&r.trigger==='Hit the daily loss limit set at checkout'&&r.result.includes('stops for the session')?'Limit hit → Session ends':
    r.kind==='gate'&&r.trigger.startsWith('Your best day exceeds 55%')&&r.result.includes('target increases')?'Above cap → Target rises':
    r.kind==='gate'&&r.trigger==='Best day exceeds the selected consistency cap'&&r.result.startsWith('Keep trading')?'Above cap → Keep trading':''
  return <span className="rb-effect" data-effect={r.kind}>{text||r.trigger+' → '+kinds[r.kind]}</span>
}
function Figure({p,topic,events,i}:{p:Program;topic:Topic;events:Outcome[];i:number}){
  const term=value(p.id,topic)
  const {main,caption,small}=ruleFigure(term,topic)
  const rate=topic==='consistency'&&/^\d+%$/.test(main)?Number(main.slice(0,-1)):null
  const multiple=new Set(events.map(e=>e.kind)).size>1
  const conditional=topic==='dailyLoss'&&events.length===2&&events.some(e=>e.kind==='pause'&&e.trigger.includes('at or above the starting balance'))&&events.some(e=>e.kind==='hard'&&e.trigger.includes('below the starting balance')&&e.result.includes('reset'))
  return <span className="rb-figure" style={{'--rb-ink':['#225cb4','#007764','#8550aa','#965814'][i]} as CSSProperties}>
    <span className={'rb-number'+(small?' rb-copy':'')+(!term?' rb-unknown':'')}>{main}</span>
    {rate!==null&&rate<=100&&rate%5===0&&<span className="rb-dots" aria-hidden="true">{Array.from({length:20},(_,j)=><i key={j} data-on={j*5<rate}/>)}</span>}
    {caption&&<span className="rb-detail">{caption}</span>}
    {conditional?<><span className="rb-effect" data-effect="pause">At or above start → Pause</span>
      <span className="rb-effect" data-effect="hard">Below start → Reset</span></>:multiple?<span className="rb-effect" data-effect="review">Outcome depends on the trigger ↓</span>:events[0]&&<>
      <Consequence r={events[0]}/>
      {events.length>1&&<span className="rb-detail">More stages ↓</span>}
    </>}
  </span>
}
export function RuleBrief({rows,differences}:{rows:Program[];differences:boolean}){
  const all=rows.map(p=>rulesFor(p.id))
  const other=all.map(a=>a.filter(r=>classify(r)==='other'))
  const topics=questions.map(([key,label,question])=>{
    const events=all.map(a=>a.filter(r=>classify(r)===key))
    const cells=rows.map((p,i)=>JSON.stringify([value(p.id,key),key==='maxLoss'?value(p.id,'drawdown'):'',events[i].map(r=>[r.stage,r.trigger,r.result,r.kind])]))
    return {key,label,question,events,match:rows.length>1&&new Set(cells).size===1}
  })
  const visible=topics.filter(t=>!differences||!t.match)
  const shared=value(rows[0].id,'maxLoss')
  const same=rows.length>1&&/^\$[\d,]+ · \$\d+K$/.test(shared)&&rows.every(p=>value(p.id,'maxLoss')===shared)
  const title=same&&rows.every(p=>value(p.id,'dailyLoss'))&&new Set(rows.map(p=>value(p.id,'dailyLoss'))).size>1?
    'Same '+shared.split(' · ')[0]+' limit. Different daily rules.':'What happens if I hit a limit?'
  return <section className="rb-story cb-brief" aria-label="Consequences of rule breaches">
    <header className="cb-head">
      <div><b>Trading rules</b><span>Open a row for sources</span></div>
      <h3>{title}</h3>
    </header>
    {visible.map(({key,label,question,events})=><details key={key} className="rb-row" data-topic={key}>
      <summary>
        <span className="rb-key"><Mark topic={key}/><span>{label}<small>{question}</small></span></span>
        {rows.map((p,i)=><Figure key={p.id} p={p} topic={key} i={i} events={events[i]}/>)}
      </summary>
      <div className="rb-evidence">
        {rows.map((p,i)=><div key={p.id}>
          <strong>{p.name}</strong>
          <Evidence p={p} term={key}/>
          {key==='maxLoss'&&<Evidence p={p} term="drawdown"/>}
          {events[i].map((r,j)=><Event key={j} r={r}/>)}
          {!events[i].length&&<p>No separate consequence on file. Check the firm’s terms.</p>}
        </div>)}
      </div>
    </details>)}
    {visible.length===0&&<p className="cb-hint">All three summaries match. Turn off “Hide matching terms” to see them.</p>}
    {other.some(a=>a.length>0)&&<details className="rb-row rb-more">
      <summary>Other triggers and consequences</summary>
      <div className="rb-evidence">{rows.map((p,i)=><div key={p.id}><strong>{p.name}</strong>
        {other[i].length?other[i].map((r,j)=><Event key={j} r={r}/>):<p>No further outcomes recorded.</p>}
      </div>)}</div>
    </details>}
    <p className="cb-hint">Limits apply to the named plan and stage. A trailing floor can rise. Check the firm’s terms before trading.</p>
  </section>
}

import { subjects, features, featureField, featureFor, findTopic, type Topic, type Feature } from './fundedAnswers'
import { type Program, differentSize, hrefFor, reviewed, dateLabel, firmCount, root } from './fundedDirectory'
import { allFields, baseSplit, research } from './fundedMetrics'
import { baseUSD, rulesFor, topstepOptions, quoteFor } from './fundedRules'
import './FundedAnswers.css'
import { Pricing, PayoutTerms } from './FundedPricing'

const labels=new Map<string,string>(allFields)
export function Questions({topic,select,rows}:{topic:Topic|'';select:(key:Topic|'')=>void;rows:Program[]}){
  return <>
    <div className="fa-prompts fa-features" role="group" aria-label="Browse by account feature">
      {features.map(([key,label,q])=><button key={key} title={q} aria-pressed={topic===key} onClick={()=>select(topic===key?'':key)}>
        {label} <b>{rows.filter(p=>featureField(p,key)).length}</b>
      </button>)}
    </div>
    <details className="fa-more-prompts" open={!!findTopic(topic)}>
      <summary>Fees, payouts &amp; trading rules</summary>
      <div className="fa-prompts" role="group" aria-label="Questions about matching plans">
        {subjects.map(([key,q])=><button key={key} aria-pressed={topic===key} onClick={()=>select(topic===key?'':key)}>{q}</button>)}
      </div>
    </details>
  </>
}
export function FeatureRule({plan,feature,size}:{plan:Program;feature:Feature;size?:string}){
  const key=featureField(plan,feature)
  if(!key)return null
  const {metrics}=research[plan.id]
  const field=metrics[key]
  const prices=key==='activationOption'&&plan.id==='topstep'&&size?topstepOptions.find(row=>row[0]===size):undefined
  const payout=feature==='instant'?metrics.payout:null
  const entry=key==='activation'&&size?quoteFor(plan.id,size):''
  const showTerms=feature==='zero'&&size&&!differentSize(research[plan.id].plan,size)
  return <div className="fa-feature-rule">
    {key==='activation'?<b>$0 activation on this plan</b>:prices?<><b>{size} No Activation Fee path · </b>{prices[2]} monthly, $0 to activate. Standard costs {prices[1]} monthly plus $149 at activation.</>:key==='activationOption'?<><b>Separate option · </b>{field.value}</>:field.value}
    {' '}<a target="_blank" rel="noopener noreferrer" href={field.source}>Source ↗ · {dateLabel(reviewed(plan.id,key))}</a>
    {key==='activation'&&size&&<div>{size} entry · {entry&&metrics.fee?<>{entry} <a href={metrics.fee.source} target="_blank" rel="noopener noreferrer">Fee ↗ · {dateLabel(reviewed(plan.id,'fee'))}</a></>:'Price unconfirmed'}</div>}
    {showTerms&&metrics.drawdown&&<div>{metrics.drawdown.value} <a href={metrics.drawdown.source} target="_blank" rel="noopener noreferrer">Drawdown ↗ · {dateLabel(reviewed(plan.id,'drawdown'))}</a></div>}
    {feature==='instant'&&<div>{payout?<>{payout.value} <a target="_blank" rel="noopener noreferrer" href={payout.source}>Payouts ↗ · {dateLabel(reviewed(plan.id,'payout'))}</a></>:'Payout conditions unconfirmed.'}</div>}
  </div>
}
export function FeatureLibrary({rows}:{rows:Program[]}){
  return <section className="fa-library" aria-label="Funded account questions">
    <h2>Five questions before choosing a plan</h2>
    {features.map(([key,,q,note])=><details key={key} id={'feature-'+key}>
      <summary>{q}</summary><p>{note}</p>
      {rows.filter(p=>featureField(p,key)).map(p=><article key={p.id}>
        <a href={hrefFor(p)}>{p.name} · {research[p.id].plan} →</a>
        <FeatureRule plan={p} feature={key}/>
      </article>)}
    </details>)}
    <p>These lists overlap. Counts cover documented program matches. Unlisted programs may have other options.</p>
  </section>
}
// Show contrasting rules first, independently of the user's sort order in the full table.
const examplesByFeature:Record<Feature,string[]>={
  instant:['fundednext-instant','goat-instant'],
  capacity:['top-one-futures','apex-trader-funding'],
  copying:['top-one-futures','apex-trader-funding'],
  zero:['topstep','my-funded-futures'],
  usFutures:['topstep','apex-trader-funding'],
}
function Answer({plan,topic}:{plan:Program;topic:Topic}){
  const {id}=plan
  const {metrics}=research[id]
  const rule=topic==='loss'?rulesFor(id).find(r=>r.kind==='hard'):undefined
  const field=findTopic(topic)![2][0]
  const data=metrics[field]
  const answer=rule?rule.stage+' · '+rule.trigger+'. '+rule.result:data?.value
  const source=rule?.source||data?.source
  const date=rule?.checkedAt||reviewed(id,field)
  return <article><a href={hrefFor(plan)}>{plan.name} →</a>
    <small>{research[id].plan}</small>
    {answer?<p>{!rule&&<b>{labels.get(field)} · </b>}{answer}</p>:<p>We haven’t confirmed this rule for this plan. Check with the firm before relying on it.</p>}
    {topic==='payout'&&metrics.payoutLimits&&<p>{metrics.payoutLimits.value} <a className="fa-cite" href={metrics.payoutLimits.source} target="_blank" rel="noopener noreferrer">Limits ↗ · {dateLabel(reviewed(id,'payoutLimits'))}</a></p>}
    {topic==='cost'&&<p>Activation · {metrics.activation?.value??'Check with the firm'} {metrics.activation&&<a className="fa-cite" href={metrics.activation.source} target="_blank" rel="noopener noreferrer">Source ↗ · {dateLabel(reviewed(id,'activation'))}</a>}</p>}
    {source&&<a className="fa-cite" target="_blank" rel="noopener noreferrer" href={source}>{rule?'Failure rule':labels.get(field)} ↗ · {dateLabel(date)}</a>}
  </article>
}
export function ShortAnswer({rows,topic,size='',months,update,choose,onSize}:{rows:Program[];topic:Topic|'';size?:string;months:number;update:(n:number)=>void;choose:(id:string)=>void;onSize?:(size:string)=>void}){
  const plan=rows[0]
  const feature=featureFor(topic)
  if(feature){
    const [key,,question,note]=feature
    const examples=[...new Set([...examplesByFeature[key].flatMap(id=>rows.filter(p=>p.id===id)),...rows])].slice(0,2)
    const firms=firmCount(rows)
    const alternate=rows.filter(p=>featureField(p,key)==='activationOption').length
    const priced=key==='zero'&&size?rows.filter(p=>featureField(p,key)==='activation'&&Number.isFinite(baseUSD(quoteFor(p.id,size)))).length:0
    return <section className="fa-brief" aria-label="Feature answers">
      <div className="fa-eyeline">{rows.length} documented {rows.length===1?'match':'matches'} · {firms} {firms===1?'firm':'firms'}</div>
      <h2>{question}</h2>
      {key==='zero'&&rows.length>0&&<b>{rows.length-alternate} with $0 activation on the listed plan{size&&<> ({priced} with a {size} entry price in USD)</>} · {alternate} with a separate option</b>}
      <p>{plan?note:'No documented match in this selection. Check the firm’s official terms or clear a filter.'}</p>
      <div className="fa-samples">{examples.map(p=><div key={p.id}><article>
        <a href={hrefFor(p)}>{p.name} →</a>
        <small>{key==='zero'&&research[p.id].metrics.activationOption?'Alternative to the standard plan':research[p.id].plan}</small>
        <FeatureRule plan={p} feature={key} size={size}/>
      </article></div>)}</div>
      {rows.length>2&&<div className="fa-trace"><a href="#program-results">See all {rows.length} matches ↓</a></div>}
    </section>
  }
  if(!plan)return null
  if(topic==='share'){
    const priced=rows.filter(p=>Number.isFinite(baseSplit(p.id)))
    const max=Math.max(...priced.map(p=>baseSplit(p.id)))
    const leaders=priced.filter(p=>baseSplit(p.id)===max)
    return <section className="fa-brief" aria-label="Profit splits">
      <div className="fa-eyeline">Initial trader share · {priced.length} of {rows.length} programs with a comparable split</div>
      <h2>{leaders.length?<><em>{max}%</em> is the highest listed starting share</>:'No comparable starting share on file'}</h2>
      <p>A profit split is the share a trader keeps. It can change after the first withdrawal. Actual trader earnings are unknown.</p>
      <div className="fa-samples">{leaders.slice(0,4).map(p=><div key={p.id}><Answer plan={p} topic="share"/></div>)}</div>
      <div className="fa-trace"><a href="#program-results">Compare plans ↓</a><a href={root+'?view=payouts'}>See the largest tracked payouts →</a></div>
    </section>
  }
  const justOne=rows.length===1
  if(!topic&&!justOne)return null
  const {id}=plan
  const selected=topic||'cost'
  if(justOne&&selected==='cost'&&id==='topstep'){
    const data=research[id].metrics
    const prices=topstepOptions.find(row=>row[0]===(size||'$50K'))
    if(!prices)return null
    const standard=Number(prices[1].slice(1)),alternate=Number(prices[2].slice(1))
    const activation=Number(data.activation.value.match(/\d+/)?.[0])
    const crossover=Math.floor(activation/(alternate-standard))+1
    const [a,b]=[{name:'Standard',fee:standard,activation},{name:'No Activation',fee:alternate,activation:0}]
      .map(x=>({...x,total:x.fee*months+x.activation})).sort((x,y)=>x.total-y.total)
    return <section className="fa-brief" aria-label="Topstep cost comparison">
      <div className="fa-eyeline">TOPSTEP · {prices[0]} TRADING COMBINE</div>
      <h2 aria-live="polite">{a.name.replace('Topstep ','')} costs <em>${b.total-a.total} less</em></h2>
      <p>With one Express activation, Standard becomes cheaper at payment {crossover}.</p>
      <div className="fa-months" role="group" aria-label="Monthly payments before qualifying"><strong>Monthly payments</strong>
        {[1,2,3,4,5,6].map(n=><button type="button" key={n} aria-pressed={n===months} onClick={()=>update(n)}>{n}</button>)}</div>
      {[a,b].map(row=><div key={row.name} className="fa-costrow"><div><b>{row.name.replace('Topstep ','')}</b> <span>${row.fee} × {months} + ${row.activation}</span> <strong>${row.total}</strong></div>
        <div className="fa-line" aria-hidden="true"><i style={{width:100*row.total/b.total+'%',background:row.name.endsWith('Standard')?'#12629a':'#007662'}}/></div>
      </div>)}
      <details><summary>How the total works</summary><p>Monthly price × payments + one activation after passing. The {prices[1]} Standard path adds ${activation}. The {prices[2]} path has no activation charge. This assumes no extra resets, sales tax, promotions or optional data. Topstep locks in the path at purchase.</p></details>
      <div className="fa-trace"><a href={data.fee.source} target="_blank" rel="noopener noreferrer">Topstep pricing ↗ · {dateLabel(reviewed(id,'fee'))}</a><a href={hrefFor(plan)}>All Topstep rules →</a></div>
    </section>
  }
  if(justOne&&!research[id].legacy&&selected==='cost')return <Pricing key={id+size} p={plan} requested={size} onSize={onSize} directory/>
  if(justOne&&selected==='payout'&&!differentSize(research[id].plan,size))return <section className="fp-card"><h3>{plan.name} · {research[id].plan}</h3><PayoutTerms p={plan}/><a href={hrefFor(plan)}>Full rules and sources →</a></section>
  if(size&&!rows.every(p=>research[p.id].plan.includes(size)))return <section className="fa-brief" aria-label="Plan answers">
    <h2>{size} account terms</h2>
    <p>These firms list this size. Some rules on file cover a different account size. Check the exact plan before using its limits.</p>
    {justOne&&<p>{selected==='cost'&&(quoteFor(id,size)||'No confirmed fee at this size.')} <a href={hrefFor(plan)}>{plan.name} rules and sources →</a></p>}
  </section>
  const key=findTopic(selected)![2][0]
  const withAnswers=rows.filter(p=>selected==='loss'?rulesFor(p.id).some(r=>r.kind==='hard'):research[p.id].metrics[key])
  const examples=justOne?rows:withAnswers.slice(0,2)
  return <section className="fa-brief" aria-label="Plan answers">
    <div className="fa-eyeline">{justOne?plan.market+' · '+plan.name:withAnswers.length+' of '+rows.length+' programs with '+(selected==='loss'?'failure rules':labels.get(key)?.toLowerCase())+' on file'}</div>
    <h2>{findTopic(selected)![1]}</h2>
    {!justOne&&<p>{examples.length?'Examples from the results below. Choose a plan for its full terms.':'Check with the firm. No matching plan has this rule on file.'}</p>}
    <div className="fa-samples">{examples.map(p=><div key={p.id}><Answer plan={p} topic={selected}/>{!justOne&&<button onClick={()=>choose(p.id)}>Explore {p.name} →</button>}</div>)}</div>
    {justOne&&<div className="fa-trace"><a href={hrefFor(plan)}>See full plan and sources →</a></div>}
  </section>
}

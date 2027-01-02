import {monthlyFees,scenarioInput} from './fundedScenarios'
import {Evidence} from './FundedReading'
import { useEffect, useState } from 'react'
import { Reviews } from './FundedReviews'
import { guideRows, guideByKey, guides, references, topicSchema, type Guide } from './fundedTopics'
import { content } from './fundedTopicContent'
import { dateLabel, differentSize, firmCount, hasEod, hrefFor, orderPrograms, reviewed, root, sizes, value, type Program } from './fundedDirectory'
import { allFields, getMetric, research } from './fundedMetrics'
import { PayoutChart } from './FundedPayouts'
import { activationFor, quoteFor } from './fundedRules'
import './FundedTopic.css'

const labels=new Map<string,string>(allFields)
export function GuideMenu({current}:{current?:Guide}){
  return <details className="fg-menu">
    <summary>{current?'Change guide':'Explore '+guides.length+' comparison guides'} <span aria-hidden="true">⌄</span></summary>
    <nav aria-label="Funded account guides">{guides.map(g=><a key={g.key} aria-current={current===g?'page':undefined} href={g.path}>{g.label}<span>→</span></a>)}</nav>
  </details>
}
export function GuideLink({guide,input=''}:{guide:Guide;input?:string}){
  const copy=content[guide.key]
  const instrument=copy.instruments&&/\b(m?nq|nasdaq|gold|xau.?usd|eur.?usd)\b/i.test(input)?copy.instruments:undefined
  return <a className="fg-answer-link" href={guide.path+(instrument?'#instruments':'')}><span>{instrument?.question??copy.question}
    {input&&<small>{instrument?.answer??copy.answer}</small>}</span> <b>See guide →</b></a>
}
const usd=(n:number)=>'$'+n.toLocaleString('en-US')
function FloorExample(){
  const [gain,setGain]=useState(()=>scenarioInput('gain',1000,0,1900,50)),[closed,setClosed]=useState(()=>scenarioInput('close',Math.min(200,gain),0,gain,50))
  const step=(label:string,n:number,max:number,change:(v:number)=>void)=><label>{label} <b>{usd(50000+n)}</b>
    <input type="range" min={0} max={max} step={50} value={n} onChange={e=>change(Number(e.target.value))}/></label>
  return <div id="example-floor" className="fg-cost">
    <div className="fg-scenarios">
      <button type="button" onClick={()=>{setGain(1500);setClosed(0)}}>Try a $1,500 gain that closes flat</button>
      <button type="button" onClick={()=>{setGain(1000);setClosed(200)}}>Reset</button>
    </div>
    {step('Intraday high',gain,1900,v=>{setGain(v);setClosed(Math.min(closed,v))})}
    {step('Closing balance',closed,gain,setClosed)}
    <table><caption>Loss floor after a trading session</caption><thead><tr><th>Next session</th><th>Loss floor</th><th>Room to floor</th></tr></thead>
      <tbody>{([['EOD',closed],['Intraday',gain]] as const).map(([name,n])=><tr key={name}><th>{name}</th><td>{usd(48000+n)}</td><td>{usd(2000+closed-n)}</td></tr>)}</tbody>
    </table>
    <p role="status">{gain===closed?'Both trails produce the same floor.':'The EOD trail leaves '+usd(gain-closed)+' more room at this close.'}</p>
    <small>Apex EOD also applies a separate $1,000 daily loss limit. It can pause trading before the account reaches the floor.</small>
  </div>
}
function MonthlyCost(){
  const [months,setMonths]=useState(()=>scenarioInput('months',4,1,12))
  const {standard,noActivation}=monthlyFees(months)
  return <div id="example-fees" className="fg-cost">
    <label>Monthly payments before passing <b>{months}</b>
      <input type="range" min="1" max="12" step="1" value={months} onChange={e=>setMonths(Number(e.target.value))}/>
    </label>
    {([['Standard',standard],['No activation',noActivation]] as const).map(([name,n])=><div key={name}><span>{name}</span><span><i style={{width:100*n/Math.max(standard,noActivation)+'%'}}/></span><b>${n}</b></div>)}
    <p role="status">{standard<noActivation?'Standard':'No activation'} costs <strong>${Math.abs(standard-noActivation)} less</strong> after {months} {months===1?'payment':'payments'}.</p>
  </div>
}
function GuideExample({guide}:{guide:Guide}){
  const copy=content[guide.key]
  return <section className="fa-brief fg-example">
    <div className="fa-eyeline">TNI Research · {guide.label}</div>
    <h2>{copy.example}</h2>
    {guide.key==='zero'?<MonthlyCost/>:guide.key==='eod'?<FloorExample/>:<table><caption>{guide.title}</caption><thead><tr>{copy.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{copy.comparison.map(([first,...rest])=><tr key={first}><th scope="row">{first}</th>{rest.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table>}
    <p>{copy.takeaway}</p>
    {guide.key==='tier'&&<details open={scenarioInput('months',0,1,12)>0}><summary>Calculate Topstep costs for 1 to 12 monthly payments</summary><MonthlyCost/></details>}
    <details>
      <summary>Check the sources and dates</summary>
      {references(guide).map(r=><a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">{r.name} ↗ <small>{dateLabel(r.date)}</small></a>)}
    </details>
  </section>
}
function TopicTerm({plan,field,size}:{plan:Program;field:string;size:string}){
  const key=field==='activationOption'&&!getMetric(plan.id,'activationOption')?'activation':field
  const term=key!=='fee'&&key!=='activation'&&differentSize(research[plan.id].plan,size)?undefined:getMetric(plan.id,key)
  const text=key==='fee'&&size?quoteFor(plan.id,size):key==='activation'&&size&&quoteFor(plan.id,size)?activationFor(plan.id,size):term?.value
  return <div><small>{labels.get(key)}</small>
    {term&&text?<>{text}<a href={term.source} target="_blank" rel="noopener noreferrer">Source ↗ · {dateLabel(reviewed(plan.id,key))}</a></>:<span>Unconfirmed</span>}
  </div>
}
type GuideProps={guide:Guide;selected:string[];toggle:(id:string,rate?:{size:string;alternate:boolean})=>void}
function norm(v:string){return v.toLowerCase().replace(/[^a-z0-9]+/g,'')}
export function FundedTopic({guide,selected,toggle}:GuideProps){
  const {key}=guide, copy=content[key]
  useEffect(()=>{
    if(location.hash==='#instruments')document.getElementById('instruments')?.scrollIntoView()
  },[key])
  const rows=guideRows(guide)
  const [input,setInput]=useState(''),[market,setMarket]=useState(''),[size,setSize]=useState('')
  const markets=[...new Set(rows.map(p=>p.market))]
  const cost=key==='cost',payouts=key==='payouts'
  const [noFee,setNoFee]=useState(false),[eod,setEod]=useState(false),[timing,setTiming]=useState('')
  const quoteSize=key==='tier'?'$50K':size
  const canNarrow=['once','tier','futures','cost','eod'].includes(key)
  const options=cost?sizes.filter(s=>rows.some(p=>quoteFor(p.id,s))):[]
  const matches=rows.filter(p=>(!market||p.market===market)&&(!size||quoteFor(p.id,size))&&
    (!noFee||(/^\$0(?: |$)/.test(activationFor(p.id,quoteSize))&&!research[p.id].costTerms?.deferred))&&(!eod||hasEod(p.id,quoteSize))&&
    (!timing||new RegExp(timing,'i').test(value(p.id,'payout')))&&
    norm(p.name+' '+research[p.id].plan+' '+p.market).includes(norm(input)))
  const list=cost?orderPrograms(matches,'fee',size):matches
  const reset=()=>{setInput('');setMarket('');setSize('');setNoFee(false);setEod(false);setTiming('')}
  return <article className="fg-topic">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(topicSchema(guide,rows)).replace(/</g,'\\u003c')}}/>
    <nav className="fa-browser-nav" aria-label="Scanner views"><a href={root}>All programs</a><a href={root+'?view=featured'}>Featured</a><a href={guideByKey('payouts').path} aria-current={payouts?'page':undefined}>Verified payouts</a><GuideMenu current={guide}/></nav>
    <h1>{guide.title}</h1>
    <div className="fa-byline">By <a rel="author" href="/about/#kamal-khondkar">Kamal Khondkar</a></div>
    <div className="fg-jump"><a href="#program-results">Compare {rows.length} plans ↓</a><span>·</span><a href="#guide-questions">Common questions ↓</a>
      {copy.instruments&&<a href="#instruments">{key==='futures'?'NQ and MNQ':'Gold and EUR/USD'} ↓</a>}
    </div>
    <section className="fg-lead" id="quick-answer" data-tni-answer=""><h2>{copy.question}</h2><p data-tni-finding="">{copy.answer}</p>
      <details className="fg-basis"><summary>How we compared these plans</summary><p>{copy.method}</p>
        <Evidence items={references(guide).map(({name:label,date,url})=>({label,date,url}))}/>
      </details>
    </section>
    {payouts?<PayoutChart rows={rows}/>:<GuideExample guide={guide}/>}
    {copy.instruments&&<section className="fg-instruments" id="instruments">
      <h2>{copy.instruments.question}</h2><p>{copy.instruments.answer}</p><p>{copy.instruments.example}</p>
      {references(guide).filter(r=>r.name.includes('instruments')||r.name.startsWith('CME')||r.name.includes('symbols')||r.name.includes('contract examples')).map(r=><a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">{r.name} ↗</a>)}
    </section>}
    <section id="guide-questions" className="fg-faq">
      <h2>Common questions</h2>
      {copy.faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <section id="program-results" className="fg-results">
      <h2>Compare {key==='versus'?'the $50K plans':'matching plans'}</h2>
      <a href="#quick-answer">Comparison method and sources ↑</a>
      {rows.length>4&&<div className="fg-filters">
        <input type="search" aria-label="Search these plans" placeholder="Search these plans" value={input} onChange={e=>setInput(e.target.value)}/>
        {markets.length>1&&<select value={market} onChange={e=>setMarket(e.target.value)} aria-label="Market"><option value="">All markets</option>{markets.map(m=><option key={m}>{m}</option>)}</select>}
        {cost&&<select value={size} onChange={e=>setSize(e.target.value)} aria-label="Quoted size"><option value="">All sizes</option>{options.map(s=><option key={s}>{s}</option>)}</select>}
        {key==='fast'&&<select value={timing} onChange={e=>setTiming(e.target.value)} aria-label="Request window">
          <option value="">All windows</option><option value="on[- ]demand">On demand</option><option value="daily">Daily</option><option value="weekly|7 days">Weekly or 7 days</option>
        </select>}
        {canNarrow&&<button aria-pressed={noFee} onClick={()=>setNoFee(!noFee)}>$0 activation</button>}
        {canNarrow&&key!=='eod'&&<button aria-pressed={eod} onClick={()=>setEod(!eod)}>EOD drawdown</button>}
      </div>}
      <div className="fg-count"><b role="status">{firmCount(list)} {firmCount(list)===1?'firm':'firms'} · {list.length} of {rows.length} plans</b>
        {(input||market||size||noFee||eod||timing)?<button onClick={reset}>Clear filters ×</button>:<span>Compare up to four</span>}
      </div>
      {quoteSize&&list.some(p=>differentSize(research[p.id].plan,quoteSize))&&<p>Rows marked “fee only” have a price for {quoteSize}. Their risk and payout rules describe the profiled size.</p>}
      {list.map(p=><article className="fg-line" key={p.id} id={'plan-'+p.id}>
        <div><a href={hrefFor(p)}>{p.name} →</a><span>{differentSize(research[p.id].plan,quoteSize)?quoteSize+' fee only · Profile covers '+research[p.id].plan:research[p.id].plan}</span>
          <button type="button" onClick={()=>toggle(p.id,quoteSize&&!selected.includes(p.id)?{size:quoteSize,alternate:false}:undefined)} aria-pressed={selected.includes(p.id)} aria-label={'Compare '+p.name+' '+research[p.id].plan}>{selected.includes(p.id)?'✓ Selected':'+ Compare'}</button>
          <Reviews p={p}/>
        </div>
        {copy.fields.map(field=><TopicTerm key={field} plan={p} size={quoteSize} field={field}/>)}
      </article>)}
      {!list.length&&<p>Try another firm or clear the filters to see all plans in this guide.</p>}
    </section>
    <section className="fg-next"><h2>What would you like to check next?</h2>
      {copy.next.map(k=><GuideLink key={k} guide={guideByKey(k)}/>)}
      <a href={root}>← Back to all funded accounts</a>
    </section>
  </article>
}

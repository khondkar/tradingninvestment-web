import {SaveComparison} from './SavedPlans'
import {DealCheck,EvidenceNote,LossCheck} from './ResearchTools'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import programs from './funded-programs.json'
import { ScannerHome } from './ScannerBar'
import { dateLabel, hrefFor, reviewed, sizes, value, type Program } from './fundedDirectory'
import { activationFor, alertLabels, kinds, quoteFor, rulesFor, type Kind } from './fundedRules'
import { allFields, getMetric, research } from './fundedMetrics'
import { simulateCost, simulationNote, type Adjustments } from './fundedCostModel'
import { attemptCost, modelNote, usd } from './fundedDecisions'
import { dealData, offerDate } from './fundedDeals'
import { methodology, payoutFor, payoutNote, payoutPeriod, payoutWindow, periodNames, type WindowKey } from './payoutEvidence'
import { evaluationScale } from './FundedGuide'
import { reviewFor, reviewMethod } from './reviewEvidence'
import './ProgramComparison.css'
import { CostComparison } from './CostComparison'
import { SpendBrief, RiskBrief, PayoutBrief, ReviewBrief, DealBrief } from './CompareBrief'
import { RuleBrief } from './RulesBrief'

export const sections=['Overview','Costs','Risk','Rules','Payouts','Deals','Budget','Reviews'] as const
export type CompareSection=typeof sections[number]
export type ComparisonStart={section:CompareSection;direct?:boolean;size?:string;attempts?:number;budget?:string;alternate?:boolean;period?:WindowKey;selections?:Record<string,SelectedRate>}
export type SelectedRate={size:string;alternate:boolean}
const fields=new Map<string,string>(allFields)
const example=['topstep','tradeify']
const find=(id:string)=>programs.find(p=>p.id===id)!
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const missing=<span className="pc-muted">Unconfirmed</span>
const fmt=(n:number)=>n.toLocaleString('en-US')
const brief=(amount:number)=>'$'+amount.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2})
const tier=(id:string)=>research[id].plan.match(/\$[\d.]+[KM]\b/)?.[0]||''
const buttons=(label:string,items:readonly string[],current:string,select:(name:string)=>void)=>
  <div className="pc-switch" role="group" aria-label={label}>{items.map(name=><button key={name} type="button" aria-pressed={name===current} onClick={()=>select(name)}>{name}</button>)}</div>

function Evidence({p,k}:{p:Program;k:string}){
  const m=getMetric(p.id,k)
  if(!m)return null
  const label=p.name+' · '+(fields.get(k)??k)+' · '+dateLabel(reviewed(p.id,k))
  return <a className="pc-source" href={m.source} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>↗</a>
}

function PlanPicker({chosen,add,back,replace,match,alternate}:{chosen:Program[];add:(id:string,sameSize:boolean)=>void;back:()=>void;replace?:Program;match:string;alternate:boolean}){
  const [query,search]=useState('')
  const [market,setMarket]=useState<string>(replace?.market??'All')
  const options=programs.filter(p=>!chosen.some(q=>q.id===p.id)&&(market==='All'||market===p.market)&&
    query.trim().split(/\s+/).every(word=>norm([p.name,research[p.id].plan,p.market].join(' ')).includes(norm(word))))
  const priced=(p:Program)=>match?attemptCost(p.id,match,alternate&&p.id==='topstep'):null
  const choices=options.map(p=>({p,rate:priced(p)})).sort((a,b)=>Number(!!b.rate)-Number(!!a.rate))
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>input.current?.focus(),[])
  return <div className="pc-picker">
    <div className="pc-tools">
      <input ref={input} type="search" placeholder="Search a firm, plan or size" aria-label="Add program to comparison" value={query}
        onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&choices.length===1)add(choices[0].p.id,!!choices[0].rate)}}/>
      <select aria-label="Filter by market" value={market} onChange={e=>setMarket(e.target.value)}>
        {['All',...new Set(programs.map(p=>p.market))].map(m=><option key={m} value={m}>{m==='All'?'All markets':m}</option>)}
      </select>
      {!!chosen.length&&<button onClick={back}>Cancel</button>}
    </div>
    <small role="status">{options.length?options.length+' available · '+(replace?'Replace '+replace.name:chosen.length===1?'Compare with '+chosen[0].name:'Choose a program to add'):'No matching plan. Try another firm or market.'}</small>
    {match&&choices.some(c=>c.rate)&&<div className="cx-compare-hint">{match} quotes first · Entry and activation on the first try</div>}
    {choices.map(({p,rate})=><button key={p.id} className="pc-option" onClick={()=>add(p.id,!!rate)}>
      <span><b>{p.name}</b><small>{p.market} · {rate?.alternate?'No activation fee':research[p.id].plan}{research[p.id].legacy?' · Legacy':''}</small></span>
      <span>{rate?<><b>{usd(rate.totals[0])}</b><small>{match} total</small></>:match?'No '+match+' total':value(p.id,'fee').split(' · ')[0].split(';')[0]||'Check price'}</span><span aria-hidden="true">＋</span>
    </button>)}
  </div>
}

type Props={chosen:Program[];change:(ids:string[])=>void;close:()=>void;start:ComparisonStart;pickSecond?:boolean}
export function ProgramComparison({chosen,change,close,start,pickSecond=false}:Props){
  const ref=useRef<HTMLDialogElement>(null)
  const body=useRef<HTMLDivElement>(null)
  const [demo,setDemo]=useState(!chosen.length)
  const selection=demo?example.map(find):chosen
  const [picking,pick]=useState(pickSecond)
  const [replacement,replace]=useState<Program>()
  const showPicker=(p?:Program)=>{replace(p);pick(true)}
  const [section,setSection]=useState<CompareSection>(demo&&!start.direct&&start.section==='Payouts'?'Overview':start.section)
  const [n,tries]=useState(start.attempts??1)
  const [size,setSize]=useState(start.size??'')
  const [alternate,setAlternate]=useState(start.selections?.topstep?.alternate??!!start.alternate)
  const [renewals,setRenewals]=useState(0)
  const [resets,setResets]=useState(0)
  const [quotes,setQuotes]=useState<Record<string,Adjustments>>({})
  const [custom,setCustom]=useState(false)
  const [budget,setBudget]=useState(start.budget??'200')
  const [period,setPeriod]=useState<WindowKey>(start.period??'30d')
  const [compact,setCompact]=useState(false)
  const [pair,setPair]=useState([0,1])
  const [differences,onlyDifferences]=useState(false)
  const deals=useMemo(()=>dealData().offers,[])
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    const observer=new ResizeObserver(()=>setCompact(d.clientWidth<760))
    observer.observe(d)
    return ()=>{observer.disconnect();d.close()}
  },[])
  useEffect(()=>{if(body.current)body.current.scrollTop=0},[section,picking])
  const update=(ids:string[])=>{
    setDemo(false)
    change(ids)
    setPair(ids.length>selection.length&&ids.length>2?[pair[0],ids.length-1]:[0,1])
    if(ids.length){pick(false);replace(undefined)}else showPicker()
  }
  const paired=compact&&selection.length>2
  const nextPair=()=>{
    const pairs=selection.flatMap((_,i)=>selection.slice(i+1).map((_,j)=>[i,i+j+1]))
    const position=pairs.findIndex(q=>q.every(v=>pair.includes(v)))
    setPair(pairs[(position+1)%pairs.length])
    if(body.current)body.current.scrollTop=0
  }
  const rows=paired?pair.map(i=>selection[i]):selection
  const money=section==='Costs'||section==='Budget'
  const pricing=money||section==='Overview'
  const activeSize=size
  const resetModel=()=>{
    tries(1)
    setSize(start.size??'')
    setAlternate(start.selections?.topstep?.alternate??!!start.alternate)
    setBudget(start.budget??'200')
    setRenewals(0)
    setResets(0)
    setQuotes({})
    setCustom(false)
  }
  const costs=rows.map(p=>{
    const id=p.id
    const chosenSize=activeSize||start.selections?.[id]?.size||tier(id)||attemptCost(id)?.size||sizes.find(s=>attemptCost(id,s))||''
    const alt=alternate&&id==='topstep'
    const cost=attemptCost(id,chosenSize,alt)
    const entry=alt?cost?usd(cost.fee)+'/month':'':quoteFor(id,chosenSize)
    const activation=alt?cost?'$0':'':entry?activationFor(id,chosenSize):''
    const key=id+'/'+chosenSize+'/'+alt
    const edit=quotes[key]??{}
    const model=(purchases:number)=>simulateCost(cost,{purchases,renewals,resets},edit)
    return {cost,entry,activation,chosenSize,alt,key,edit,model,...model(n)}

  })
  const limit=/^(?:\d{1,9}(?:\.\d{0,2})?|\.\d{1,2})$/.test(budget.trim())?Number(budget):null
  const comparable=!!costs[0]?.chosenSize&&costs.every(c=>c.chosenSize===costs[0].chosenSize&&c.total!==null)&&rows.every(p=>p.market===rows[0].market)
  const adjusted=costs.some(c=>Object.values(c.edit).some(Boolean))
  const modified=!!(renewals||resets||adjusted)
  const quoteField=(i:number,k:keyof Adjustments,label:string,placeholder='0')=>{
    const {key,edit}=costs[i]
    return <label className="pc-cash">{label}<input inputMode="decimal" type="text" maxLength={10}
      placeholder={placeholder} aria-label={rows[i].name+' '+label} value={edit[k]??''}
      onChange={e=>{const v=e.target.value;setQuotes(prev=>({...prev,[key]:{...prev[key],[k]:v}}))}}/></label>
  }
  const scale=rows.map(p=>evaluationScale(p.id))
  const listings=rows.map(p=>payoutFor(p.id))
  const transfers=listings.map(r=>r?payoutPeriod(r,period):null)
  const largest=Math.max(1,...transfers.map(t=>t?.totalUSD??0))
  const reviews=rows.map(p=>reviewFor(p))
  const offers=rows.map(p=>deals.filter(o=>o.firmId===p.companyId))
  const sameSize=rows.some((p,i)=>costs[i].chosenSize&&tier(p.id)&&tier(p.id)!==costs[i].chosenSize)
  const columns=(label:string,show:(p:Program,i:number)=>ReactNode,key=label,hero=false)=>
    <div className={'pc-grid pc-line'+(hero?' pc-hero':'')} key={key} role="row">
      <div role="rowheader">{label}</div>{rows.map((p,i)=><div key={p.id} role="cell">{show(p,i)}</div>)}
    </div>
  function facts(keys:string[]){
    const included=keys.filter(k=>{
      const cells=rows.map(p=>value(p.id,k))
      return cells.some(Boolean)&&(!differences||rows.length<2||new Set(cells).size>1)
    })
    return <>{included.map(k=>columns(fields.get(k)!,p=>value(p.id,k)?<>{value(p.id,k)} <Evidence p={p} k={k}/></>:missing,k))}
      {!included.length&&<div className="pc-note">{keys.some(k=>rows.some(p=>value(p.id,k)))?'The recorded terms here match.':'These terms need confirmation from the firm.'}</div>}
    </>
  }
  const bar=(amount:number,cap:number)=><span aria-hidden="true" className="pc-bar">
    <i style={{width:100*amount/cap+'%'}}/>
  </span>
  const firstTry=Math.min(n,5)
  const showRanking=section==='Overview'&&comparable&&rows.length>1&&!modified
  const matchSize=rows.length&&costs[0].chosenSize&&costs.every(c=>c.chosenSize===costs[0].chosenSize)?costs[0].chosenSize:''
  const matchedSizes=section==='Overview'&&!comparable&&rows.length>1&&rows.every(p=>p.market===rows[0].market)?
    sizes.filter(s=>rows.every((p,i)=>attemptCost(p.id,s,costs[i].alt))):[]
  const common=showRanking&&!sameSize&&rows.every(p=>tier(p.id)===costs[0].chosenSize)&&scale[0]&&scale.every(s=>s&&s.goal===scale[0]!.goal&&s.loss===scale[0]!.loss)?scale[0]:null
  const firstPlan=rows[0]
  const suggestions=selection.length===1&&costs[0].chosenSize&&costs[0].cost?
    programs.filter(p=>p.id!==firstPlan.id&&p.market===firstPlan.market&&attemptCost(p.id,costs[0].chosenSize)).slice(0,3):[]
  const content=()=>{
    if(pricing)return <>
      {money&&<div className="pc-model cb-model" aria-label="Real cost simulator" role="group">
        <div className="cb-fields">
          {section==='Budget'&&<label>Budget (USD)<input aria-label="Budget in USD" inputMode="decimal" type="number" min="0" step="0.01" value={budget} onChange={e=>setBudget(e.target.value)}/></label>}
          <label>Account size<select value={size} aria-label="Comparison account size" onChange={e=>setSize(e.target.value)}>
            <option value="">{matchSize?matchSize:Object.keys(start.selections??{}).length?'Selected sizes':'Profiled sizes'}</option>{sizes.filter(s=>s===size||rows.some(p=>quoteFor(p.id,s))).map(s=><option key={s}>{s}</option>)}
          </select></label>
          <label>Pass on<select aria-label="Pass on attempt" value={n} onChange={e=>tries(Number(e.target.value))}>
            {[1,2,3,4,5,6].map(v=><option key={v} value={v}>{v===1?'First try':'Try '+v}</option>)}
          </select></label>
          <button type="button" className="cb-more" aria-expanded={custom} onClick={()=>setCustom(!custom)}>{custom?'Fewer settings':modified||alternate?'Edit fees':'More fees'} {custom?'−':'+'}</button>
          <button type="button" className="cb-reset" onClick={resetModel}>Reset</button>
        </div>
        {custom&&<div className="cb-extra">
          <label>Extra months<select value={renewals} onChange={e=>setRenewals(+e.target.value)}>
            {Array.from({length:13},(_,v)=><option key={v} value={v}>{v}</option>)}
          </select></label>
          <label>Paid resets<select value={resets} onChange={e=>setResets(+e.target.value)}>
            {Array.from({length:11},(_,v)=><option key={v} value={v}>{v}</option>)}
          </select></label>
          {rows.some(p=>p.id==='topstep')&&<label>Topstep fee option<select aria-label="Topstep fee option" value={alternate?'alt':'standard'} onChange={e=>setAlternate(e.target.value==='alt')}>
            <option value="standard">Standard</option><option value="alt">$0 activation</option></select></label>}
          <small>Extra months apply only to subscriptions. Each earlier try assumes a new purchase.</small>
        </div>}
        {!custom&&modified&&<small>{renewals} extra months · {resets} resets{adjusted?' · Custom amounts included':''}</small>}
      </div>}
      {section==='Budget'&&limit===null&&(budget.trim()
        ?<div className="pc-warning">Enter a budget from $0 to $999,999,999.99, with up to two decimal places.</div>
        :<div className="pc-note">Any budget · Enter a limit to see how much you would have left.</div>)}
      {money&&custom&&<>
        {columns('Checkout adjustments',(_,i)=>costs[i].cost?<div className="pc-adjust">
          {quoteField(i,'discount','First discount ($)')}
          {quoteField(i,'extras','Other fees ($)')}
        </div>:missing)}
        <div className="pc-note">Enter dollar savings on the first purchase and any extra fees for the entire scenario. Coupons from Deals are never applied automatically.</div>
      </>}
      {sameSize&&<div className="pc-warning">Cost estimates use the selected size. Profile rules cover {rows.map(p=>p.name+' ('+research[p.id].plan+')').join(' and ')}.</div>}
      {!showRanking&&<SpendBrief rows={rows} costs={costs} n={n} comparable={comparable} modified={modified}
        limit={section==='Budget'&&budget.trim()?limit:undefined} onAttempt={k=>{tries(k);if(body.current)body.current.scrollTop=0}} onEdit={!money?()=>setSection('Costs'):undefined}/>}
      {money&&<>
        {modified&&columns('Purchases',(_,i)=>{
          const {cost,breakdown:b}=costs[i]
          return b&&cost?<>{usd(cost.fee)} × {n}{b.discount?' − '+usd(b.discount):''} = <b>{usd(b.entries)}</b></>:missing
        })}
        {renewals>0&&columns('Additional bills',(_,i)=>{
          const {cost,breakdown:b}=costs[i]
          if(!cost)return missing
          if(!cost.monthly)return <span>One-time · no bills</span>
          return <>{cost.renewal===null&&quoteField(i,'renewal','Renewal ($)','Required')}{b&&<b>{renewals} × {usd(b.renewals/renewals)} = {usd(b.renewals)}</b>}</>
        })}
        {(resets>0||section==='Costs')&&columns('Evaluation resets',(p,i)=>{
          const {cost,edit,breakdown:b}=costs[i]
          if(!cost)return missing
          if(cost.resetAvailable===false)return <>Purchase again <Evidence p={p} k="reset"/></>
          const manual=cost.resetFee===null||cost.resetTracksPurchase&&Number(edit.discount)>0&&(n>1||cost.fee-Number(edit.discount)<5)
          return <>
            {!!resets&&manual&&quoteField(i,'reset','Reset price ($)','Required')}
            {!resets?(cost.resetFee===null?missing:usd(cost.resetFee)+' each at list'):b?<b>{resets} × {usd(b.resets/resets)} = {usd(b.resets)}</b>:null}
            {' '}<Evidence p={p} k="reset"/>
          </>
        })}
        {costs.some(c=>c.breakdown?.extras)&&columns('Other fees',(_,i)=>costs[i].breakdown?usd(costs[i].breakdown!.extras):missing)}
        {columns('Entry fee',(p,i)=>costs[i].entry?<>{costs[i].entry} <Evidence p={p} k={costs[i].alt?'activationOption':'fee'}/></>:missing)}
        {columns('Activation fee',(p,i)=>costs[i].activation?<>{costs[i].activation} <Evidence p={p} k={costs[i].alt?'activationOption':'activation'}/></>:missing)}
        <details className="cx-detail"><summary>{section==='Costs'?'Billing, refunds and other terms':'Eligibility and payout rules'}</summary>
        {facts(section==='Costs'?[...(sameSize?[]:['reset','activationOption']),'billing','refund','data','sizes']:['days','consistency','payout'])}
        </details>
      </>}
      {!money&&<>
        {showRanking&&columns('Fee sources',(p,i)=><>
          <span>{usd(costs[i].cost!.fee)} {costs[i].cost!.monthly?'per month':'per purchase'}</span> <Evidence p={p} k={costs[i].alt?'activationOption':'fee'}/>
          <small>{usd(costs[i].cost!.activation)} activation <Evidence p={p} k={costs[i].alt?'activationOption':'activation'}/></small>
          <small>Checked {dateLabel(costs[i].alt?reviewed(p.id,'activationOption'):[reviewed(p.id,'fee'),reviewed(p.id,'activation')].sort()[0])}</small>
        </>)}
        {facts(common?['drawdown','evaluation']:['target','maxLoss','drawdown','evaluation'])}
        {common&&<details className="cx-detail"><summary>Target and loss limit sources</summary>{facts(['target','maxLoss'])}</details>}
        <details className="cx-detail"><summary>Profit splits and payout conditions</summary>
          {facts(['split','payout','payoutLimits'])}
        </details>
      </>}
      <details className="cx-detail"><summary>Cost assumptions</summary><div className="pc-note">{money||modified?simulationNote+' Taxes, discounts and extras are excluded unless entered. A later payout deduction is separate.':modelNote} {!comparable&&rows.length>1&&'Compare totals only at the same size and market.'}</div></details>
    </>
    if(section==='Payouts')return <>
      <PayoutBrief rows={rows}/>
      <details className="cx-detail"><summary>Withdrawal limits and funding stages</summary>
        {facts(['payoutLimits','simStage','liveStage','account'])}
      </details>
      <div className="pc-subhead">How much did each firm transfer?</div>
      <div className="pc-tools">{buttons('Transfer period',Object.values(periodNames),periodNames[period],s=>setPeriod((Object.keys(periodNames) as WindowKey[]).find(k=>periodNames[k]===s)!))}</div>
      {columns('On-chain transfers',(_,i)=>{
        const t=transfers[i]
        return t?<><strong title={usd(t.totalUSD)}>{brief(t.totalUSD)}</strong><small>{fmt(t.transactions)} transfers</small>
          {bar(t.totalUSD,largest)}<a href={t.profile} target="_blank" rel="noopener noreferrer">{t.brand} ↗</a></>:<b>{listings[i]?'No period data':'No matched listing'}</b>
      },'wallets',true)}
      <div className="pc-note"><a href={methodology} target="_blank" rel="noopener noreferrer">Payout Junction ↗</a> · {dateLabel(payoutWindow(period).asOf.slice(0,10))} · Firm or business line. {new Set(listings.filter(Boolean)).size<listings.filter(Boolean).length&&'Some plans share a listing. Do not add their totals. '}Transfers can include expenses and exclude bank payments. Missing records do not mean zero payouts.</div>

      <details><summary>What do the transfers prove?</summary>{payoutNote}</details>
    </>
    if(section==='Reviews')return <>
      <ReviewBrief rows={rows} reviews={reviews}/>
      {reviews[0]?.sources.map((s,j)=>columns(s.platform,(_,i)=>{
        const site=reviews[i].sources[j]
        return <>{site.score!==null?<><b>{site.score.toFixed(2)} / 5</b><small>{fmt(site.count!)} {site.count===1?'review':'reviews'}{site.count!<20?' · Small sample':''}</small></>:site.status==='withheld'?'Score withheld':site.status==='closed'?'Listing closed':site.below?'Fewer than '+site.below+' reviews':'No score'}
          {site.source&&<small><a href={site.source} target="_blank" rel="noopener noreferrer">{site.snapshot?dateLabel(site.snapshot):'Review page'} ↗</a></small>}</>
      }))}
      <details className="cx-detail"><summary>How consistent are the review sources?</summary>
        {rows.map((p,i)=><div key={p.id}><b>{p.name}</b><EvidenceNote r={reviews[i]}/></div>)}
      </details>
      <details><summary>How scores are combined</summary><p>{reviewMethod}</p></details>
    </>
    if(section==='Deals')return <>
      <DealBrief rows={rows} offers={offers} adjust={()=>{setCustom(true);setSection('Costs')}}/>
      {columns('List entry',(_,i)=>costs[i].entry||missing)}
      {columns('Activation',(_,i)=>costs[i].activation||missing)}
      {facts(['refund','billing'])}
        <details className="cx-detail"><summary>Check a checkout price</summary>
          {rows.map((p,i)=><div key={p.id}><b>{p.name} · Brand offers</b>
            {offers[i].length?offers[i].map((o,j)=><div key={j+'-'+o.brand+'-'+o.code}><p>{o.brand} · {o.code||'No code'} · {o.status}</p>
              <small>{offerDate(o)}</small><p>{o.detail}</p><DealCheck o={o}/></div>):<p>No recorded offer.</p>}
          </div>)}
        </details>
    </>
    if(section==='Risk')return <>
      <RiskBrief rows={rows} scale={scale}/>
      <LossCheck rows={rows} sizes={costs.map(x=>x.chosenSize)}/>
      {facts(['dailyLoss','drawdown','consistency'])}
      <details className="cx-detail"><summary>Limits, targets and position sizes</summary>
        {facts(['maxLoss','target','days','contracts','leverage'])}
      </details>
      <details className="cx-detail"><summary>What happens at the limit?</summary>
      {(Object.keys(kinds) as Kind[]).filter(k=>rows.some(p=>rulesFor(p.id).some(t=>t.kind===k))).map(k=>columns(alertLabels[k],p=>{
        const rules=rulesFor(p.id).filter(t=>t.kind===k)
        return rules.length?rules.map((r,i)=><div className="pc-deal" key={i}><b>{r.stage}</b>{r.trigger}. {r.result}
          <small><a href={r.source} target="_blank" rel="noopener noreferrer">{dateLabel(r.checkedAt)} ↗</a></small></div>):missing
      }))}
      </details>
      <div className="pc-note">A trailing limit can move after a profitable trade. Confirm how the firm treats unrealized gains and when it resets the daily limit.</div>
    </>
    return <>
      <RuleBrief rows={rows} differences={differences}/>
      <details className="cx-detail"><summary>Can I trade my usual strategy?</summary>
      {facts(['news','holding','copying','capacity','restrictions'])}
      </details>
      <details className="cx-detail"><summary>Which products and platforms are supported?</summary>
      {facts(['instruments','platforms','contracts','leverage'])}
      </details>
      <details className="cx-detail"><summary>Who can participate?</summary>
      {facts(['us','countries','evaluation','established','headquarters'])}
      </details>
      <div className="pc-note">Check restrictions at each stage. Missing terms do not imply permission.</div>
    </>
  }
  return <dialog className="pc-dialog" ref={ref} aria-labelledby="fa-compare-title"
    onCancel={e=>{e.preventDefault();if(picking&&selection.length)pick(false);else close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="pc-shell" style={{'--pc-count':Math.max(1,rows.length)} as React.CSSProperties}>
      <div className="pc-top">
        <ScannerHome/>
        <h2 id="fa-compare-title">{picking?replacement?'Change program':selection.length===1?'Add a second plan':'Add a program':'Compare'}</h2>
        {demo?<span className="pc-example"><span>Example · </span>{selection.length} of 4</span>:paired&&!picking?<button className="pc-count ut-cycle" onClick={nextPair}
    aria-label={'Show next pair. Viewing '+rows.map(p=>p.name).join(' and ')+' of '+selection.length+' plans'}
    title={'Next pair · '+selection.map(p=>p.name).join(', ')}>2 of {selection.length} ↻</button>:<span className="pc-count" role="status">{paired&&!picking?`2 of ${selection.length} shown`:`${selection.length} of 4`}</span>}
        <div className="pc-tools">
          {!picking&&<button className="pc-clear" onClick={()=>update([])}>{demo?'Choose my own':'Clear all'}</button>}
          {!picking&&selection.length<4&&<button className="pc-add" onClick={()=>showPicker()}>+ Add<span> program</span></button>}
          <button className="pc-close" aria-label="Close comparison" onClick={close}>×</button>
        </div>
      </div>
      {picking?<PlanPicker chosen={selection} replace={replacement} match={matchSize} alternate={alternate} add={(id,match)=>{
          if(match&&matchSize)setSize(matchSize)
          const ids=selection.map(p=>p.id)
          if(replacement)ids[selection.indexOf(replacement)]=id
          else ids.push(id)
          const swapped=pair
          update(ids)
          if(replacement&&paired)setPair(swapped)
        }} back={()=>pick(false)}/>:<>
        <div className="pc-nav" role="group" aria-label="Comparison sections">
          {sections.map(s=><button key={s} aria-pressed={s===section} onClick={()=>setSection(s)}>{s}</button>)}
        </div>
        <div className="pc-grid pc-head">
          <div><span>Selected plans</span></div>
          {rows.map((p,i)=><div key={p.id}>
            {paired?<span className="rb-switch"><span aria-hidden="true">{p.name}</span><select value={pair[i]} aria-label={'Switch or replace '+p.name+' in column '+(i+1)} onChange={e=>{
              if(e.target.value==='replace'){showPicker(p);return}
              const v=Number(e.target.value)
              setPair(pair.map((j,c)=>c===i?v:j===v?pair[i]:j))
            }}><optgroup label="Selected plans">{selection.map((q,j)=><option key={q.id} value={j}>{q.name}</option>)}</optgroup><option value="replace">Replace {p.name}…</option></select></span>:<a href={hrefFor(p)}>{p.name} ↗</a>}
            {!paired&&<button type="button" className="cx-change" aria-label={'Change '+p.name} onClick={()=>showPicker(p)}>Change</button>}
            <button className="pc-remove" aria-label={'Remove '+p.name} onClick={()=>update(selection.filter(q=>q!==p).map(q=>q.id))}>×</button>
            <small>{p.market} · {costs[i].alt?costs[i].chosenSize+' · No activation fee':
              costs[i].cost&&tier(p.id)&&costs[i].chosenSize!==tier(p.id)?costs[i].chosenSize+' · Price only':
              research[p.id].plan}{research[p.id].legacy?' · Legacy':''}</small>
          </div>)}
        </div>
        <div className="pc-body" ref={body} tabIndex={0} role="region" aria-label={section+' comparison'}>
          {selection.length===1&&<div className="cx-alone">
            <b>{suggestions.length?'Compare another '+costs[0].chosenSize+' plan':'Choose a second plan'}</b>
            {suggestions.map(p=><button type="button" key={p.id} onClick={()=>{
              setSize(costs[0].chosenSize)
              update([firstPlan.id,p.id])
            }}>+ {p.name}</button>)}
            <button type="button" onClick={()=>showPicker()}>Find a plan →</button>
          </div>}
          {showRanking&&<CostComparison key={rows.map(p=>p.id).join('/')} first={firstTry} size={costs[0].chosenSize}
            lines={rows.map((plan,i)=>({plan,cost:costs[i].cost!,totals:[costs[i].model(firstTry).total!,costs[i].model(firstTry+1).total!]}))}
            edit={()=>setSection('Costs')}/>}
          {common&&<div className="cx-match">
            <b>{rows.length===2?'Both plans':'All plans'}</b>
            <span><strong>{common.goal}</strong> profit target</span>
            <span><strong>{common.loss}</strong> initial loss limit</span>
            <button type="button" onClick={()=>setSection('Risk')}>Check risk rules →</button>
          </div>}
          {section==='Overview'&&rows.length>1&&!comparable&&<div className="cx-alone">
            <b>{rows.some(p=>p.market!==firstPlan.market)?'Different markets. Compare the rules separately.':
              matchedSizes.length?'Choose a common size to compare activation costs':'A matching quote is missing. Costs are shown separately.'}</b>
            {matchedSizes.map(s=><button key={s} type="button" onClick={()=>setSize(s)}>{s}</button>)}
          </div>}
          {!pricing&&(sameSize||costs.some(c=>c.alt))&&section!=='Reviews'&&section!=='Deals'&&<div className="pc-warning">The costs use your selected size and fee option. The rules below describe the published plan examples · {rows.map(p=>p.name+' '+research[p.id].plan).join(' / ')}.</div>}
          <div role="table" aria-label="Comparison table" key={section}>{content()}</div>
          <div className="pc-note">An arrow beside a term opens its source. Unconfirmed terms are never counted as zero.</div>
        </div>
        <div className="pc-foot">
          {['Overview','Costs','Risk','Rules','Payouts','Budget'].includes(section)&&rows.length>1&&<button aria-pressed={differences} onClick={()=>onlyDifferences(!differences)}><i/>{' '}Hide matching terms</button>}
          <SaveComparison {...{selection,section,size,attempts:n,budget,alternate,start:{...start,period},modified:modified||Object.values(quotes).some(edit=>Object.values(edit).some(Boolean))}}/>
          <button className="pc-mobile-reset" onClick={()=>update([])}>{demo?'Choose my own':'Clear all'}</button>
          <span>{paired?'Showing 2 of '+selection.length+' · Switch above':'TradingNInvestment'}</span>
        </div>
      </>}
    </div>
  </dialog>
}

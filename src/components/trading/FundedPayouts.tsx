import { hrefFor, root, value, type Program } from './fundedDirectory'
import { research } from './fundedMetrics'
import { PayoutTerms } from './FundedPricing'
import { useState } from 'react'
import { asOf,methodology,payoutFor,payoutNote,listingByName,payoutWindow,payoutPeriod,periodNames,rankedListings,type WindowKey,type Evidence } from './payoutEvidence'
import './FundedPayouts.css'
import { ChartHeader } from './ScannerViews'
import { PayoutSummary, PayoutHistory } from './PayoutHistory'
import { FirmTrendChart } from './FirmTrendChart'
import { historyFirms, pairFor, type TrendView } from './firmTrends'

const number=(n:number)=>n.toLocaleString('en-US')
const money=(n:number)=>'$'+number(n)
const dateStamp=(date:string)=>new Date(date).toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'})+' · '+date.slice(11,16)+' UTC'
const stamp=dateStamp(asOf)
function EvidenceNote({period='all'}:{period?:WindowKey}){
  const {asOf,source}=payoutWindow(period)
  return <div className="fa-evidence-note">
    <a href={source} target="_blank" rel="noopener noreferrer">Payout Junction ↗</a> · {periodNames[period]} · <time dateTime={asOf}>{dateStamp(asOf)}</time>
    <p>{payoutNote} <a href={methodology} target="_blank" rel="noopener noreferrer">How tracking works ↗</a></p>
  </div>
}
function RecentPayouts({record}:{record:Evidence}){
  return <div className="fa-recent-payouts">{(['7d','30d'] as const).map(k=>{
    const item=payoutPeriod(record,k),period=payoutWindow(k)
    return <div key={k}><a href={period.source} target="_blank" rel="noopener noreferrer">{periodNames[k]} ↗</a> · {item?<><strong>{money(item.totalUSD)}</strong> · {number(item.transactions)} transfers</>:'Unknown'}<small> {dateStamp(period.asOf)}</small></div>
  })}</div>
}
export function PayoutAnswer({id,compact=false}:{id:string;compact?:boolean}){
  const r=payoutFor(id)
  if(compact)return r?<div className="fa-proof-short">
    <a href={r.profile} target="_blank" rel="noopener noreferrer">{r.brand} ↗</a> · All time · {money(r.totalUSD)} across {number(r.transactions)} tracked payments · Brand level · {stamp}
    <RecentPayouts record={r}/>
  </div>:<div className="fa-proof-short">No Payout Junction match · Payout history unknown</div>
  return <div className="fa-payout-answer">
    {r?<><h3>What payouts can I check for {r.brand}?</h3>
      <div className="fa-payment-figures"><div><small>All time · On-chain USD</small><b>{money(r.totalUSD)}</b></div>
        <div><small>Transfers</small><b>{number(r.transactions)}</b></div></div>
      <RecentPayouts record={r}/>
      {historyFirms.includes(r)&&<p><a href={root+'?view=payouts&trend='+r.id}>Explore {r.brand} monthly trends →</a></p>}
      <p>These figures cover the {r.brand} listing across {r.methods.join(' and ')}. This plan’s share is unknown. One trader can receive several payments.</p>
      <a href={r.profile} target="_blank" rel="noopener noreferrer">Check {r.brand} on Payout Junction ↗</a>
    </>:<><h3>Can I verify this firm’s payouts?</h3><p>We found no matching listing in this snapshot. Its payment history is unknown. A firm can pay through other channels. Ask for recent payment records for this plan.</p></>}
    <EvidenceNote/>
  </div>
}
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
type ChartProps={rows:Program[];query?:string;planFilters?:boolean;clear?:()=>void;compareShare?:()=>void;selected?:string[];toggle?:(id:string)=>void;periodChoice?:WindowKey;onPeriod?:(k:WindowKey)=>void;trends?:TrendView;onTrends?:(active:TrendView)=>void}
export function PayoutChart({rows,query='',planFilters=false,clear,compareShare,selected=[],toggle,periodChoice,onPeriod,trends=false,onTrends}:ChartProps){
  const [mode,setMode]=useState<'rules'|'transfers'>()
  const [localPeriod,setLocalPeriod]=useState<WindowKey>('all')
  const period=periodChoice??localPeriod,setPeriod=onPeriod??setLocalPeriod
  const [byCount,setByCount]=useState(false)
  const {asOf}=payoutWindow(period)
  const records=rankedListings(period)
  const linked=records.filter(r=>r.programIds.length>0).length
  const search=normalize(query)
  const exact=listingByName(query)
  const all=records.map(r=>({r,plan:rows.find(p=>r.programIds.includes(p.id))}))
  const ranked=all.filter(({r,plan})=>{
    if(exact&&exact.id!==r.id)return false
    return !!plan||(!planFilters&&(!search||normalize(r.brand).includes(search)))
  })
  const filtered=ranked.length!==all.length
  if(byCount)ranked.sort((a,b)=>b.r.transactions-a.r.transactions)
  const rules=clear&&rows.length>0&&(mode?mode==='rules':!ranked.length)
  const documented=rules?rows.filter(p=>value(p.id,'payout')).length:0
  const metric=(r:Evidence)=>byCount?r.transactions:r.totalUSD
  const lead=ranked[0]?.r
  const pair=typeof trends==='object'?trends:null
  const start=historyFirms.find(f=>f.id===exact?.id)??historyFirms.find(f=>f.id===lead?.id)
  const unit=byCount?'transfers':'USD'
  const limit=lead?metric(lead):0
  const compact=(v:number)=>new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(v)
  const bars=ranked.map(({r,plan},i)=>clear?<li key={r.id}>
    <div>
      <b>{String(i+1).padStart(2,'0')}</b>
      {plan?<a href={hrefFor(plan).split('#')[0]+'#rules-'+plan.id+'-proof'}>{r.brand} →</a>:<a href={r.profile} target="_blank" rel="noopener noreferrer">{r.brand} ↗</a>}
      <strong>{byCount?number(r.transactions):money(r.totalUSD)}</strong>
    </div>
    <div className="sv-transfer-bar" aria-hidden="true"><i style={{width:100*metric(r)/(limit||1)+'%'}}/></div>
    <div><small>{byCount?money(r.totalUSD)+' tracked':number(r.transactions)+' transfers'}</small>
      {onTrends&&historyFirms.some(f=>f.id===r.id)&&<button className="ft-open" aria-label={'See monthly trends for '+r.brand} onClick={()=>{
        onTrends(pairFor(r.id))
        document.getElementById('verified-payouts')?.scrollIntoView({block:'start'})
      }}>Trends ↗</button>}
      {plan&&toggle&&<button type="button" className="pc-inline" aria-label={'Compare '+plan.name} aria-pressed={selected.includes(plan.id)} onClick={()=>toggle(plan.id)}>{selected.includes(plan.id)?'✓ Selected':'+ Compare'}</button>}
      {plan?<a href={r.profile} target="_blank" rel="noopener noreferrer">Source ↗</a>:<small>Source only</small>}</div>
  </li>:<li key={r.id}>
    <div>{plan?<a href={hrefFor(plan).split('#')[0]+'#rules-'+plan.id+'-proof'}>{r.brand} →</a>
      :<a href={r.profile} target="_blank" rel="noopener noreferrer">{r.brand} ↗</a>}<b>{money(r.totalUSD)}</b></div>
    <span aria-hidden="true"><i style={{width:(100*r.totalUSD/(limit||1))+'%'}}/></span>
    <div><small>{number(r.transactions)} transfers</small>{plan?<a href={r.profile} target="_blank" rel="noopener noreferrer">Check source ↗</a>:<small>Source only</small>}</div>
  </li>)
  return <section className="fa-brief fa-proof-chart" id="verified-payouts">
    {clear&&(rows.length>0||ranked.length>0||trends)&&<div className="fp-switch ph-switch" role="group" aria-label="Payout information">
      <button aria-pressed={!trends&&!rules} onClick={()=>{onTrends?.(false);setMode('transfers')}}>Rankings</button>
      {onTrends&&<button aria-pressed={!!pair} disabled={!start&&!pair} onClick={()=>{if(!pair&&start)onTrends(pairFor(start.id))}}>Firm trends</button>}
      {onTrends&&<button title="Monthly trends across all firms" aria-pressed={trends===true} onClick={()=>onTrends(true)}>Market trends</button>}
      {rows.length>0&&<button aria-pressed={!trends&&!!rules} onClick={()=>{onTrends?.(false);setMode('rules')}}>Payout rules</button>}
    </div>}
    {pair?<FirmTrendChart pair={pair} select={next=>onTrends?.(next)}/>:trends?<PayoutHistory/>:rules?<div className="fp-rules">
      <div className="sv-paper">
        <ChartHeader>Payout rules · {rows.length} {rows.length===1?'plan':'plans'}</ChartHeader>
        <div className="sv-inside">
          <h2>When can I withdraw?</h2>
          <div className="sv-budget">
            <div className="sv-stat"><strong>{documented} of {rows.length}</strong> with request rules on file</div>
            <div className="sv-meter"><i style={{width:100*documented/rows.length+'%'}}/></div>
          </div>
          <p>Open a plan to check eligibility, timing and restrictions. Requesting a payout and receiving it are separate steps.</p>
        </div>
      </div>
      {!ranked.length&&<p>No tracked listing for this selection. This does not mean zero payouts.</p>}
      {rows.map(p=><details key={p.id} open={rows.length===1}>
        <summary>{p.name} · {research[p.id].plan}<span>{value(p.id,'split')||'Split not verified'}</span></summary>
        <PayoutTerms p={p}/><a href={hrefFor(p)}>All rules →</a>
      </details>)}
    </div>:<>
    <div className={clear?'sv-paper':undefined}>
    {clear?<ChartHeader>On-chain · {periodNames[period]}</ChartHeader>:<div className="fa-eyeline">Payout Junction · {all.length} listings · <time dateTime={asOf}>{dateStamp(asOf)}</time></div>}
    <div className={clear?'sv-inside':undefined}>
    {clear?<h2>{lead?<>{lead.brand}{ranked.length>1?' leads with':' recorded'} <em>{byCount?number(limit)+' transfers':(limit>=1e6?'$'+compact(limit):money(limit))}</em></>:'Tracked wallet transfers'}</h2>:<h2>Which firms have verified payouts?</h2>}
    <div className={clear?'sv-line sv-rank-controls':undefined}>
    <div className="fa-segment" role="group" aria-label="Payout period">{(Object.keys(periodNames) as WindowKey[]).map(k=><button type="button" key={k} aria-pressed={k===period} onClick={()=>setPeriod(k)}>{periodNames[k]}</button>)}</div>
    {clear&&<div className="sv-options" role="group" aria-label="Rank transfers by"><button aria-pressed={!byCount} onClick={()=>setByCount(false)}>Dollars</button><button aria-pressed={byCount} onClick={()=>setByCount(true)}>Transfers</button></div>}
    </div>
    <div role="status">{ranked.length>0?<p>{filtered?<b>Showing {ranked.length} of {all.length}. </b>:<b>{linked} linked to scanner plans · {all.length-linked} source only. </b>}{clear?'Ranked by '+unit+' per listing.':'Ranked by total on-chain transfers for each brand or business line.'}</p>
      :rows.length?<p><b>No tracked listing for {rows.length===1?rows[0].name:'these plans'}.</b> The source may miss other payment methods. This does not mean zero payouts.</p>
      :<p><b>{query?'No listing matches “'+query+'”.':'No listing matches these filters.'}</b> Try a firm name or view the full ranking.</p>}</div>
    {filtered&&clear&&<button type="button" className="fa-proof-reset" onClick={clear}>Show all {all.length} payout listings →</button>}
    {compareShare&&<p>Individual profits are unknown. <button type="button" className="fa-proof-reset" onClick={compareShare}>Compare trader profit splits →</button></p>}
    {ranked.length>0&&<ol>{bars.slice(0,5)}</ol>}
    {ranked.length>5&&<details><summary>Show {ranked.length-5} more listings</summary><ol start={6}>{bars.slice(5)}</ol></details>}
    {clear&&<div className="sv-caption">Tracked wallet transfers may include business expenses. They don’t establish a trader’s payout odds.<div className="sv-source">Payout Junction · <time dateTime={asOf}>{dateStamp(asOf)}</time></div></div>}
    </div></div>
    <EvidenceNote period={period}/>
    {!clear&&!filtered&&<PayoutSummary/>}
    </>}
  </section>
}

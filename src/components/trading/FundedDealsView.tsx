import { useState } from 'react'
import { dateLabel, hrefFor } from './fundedDirectory'
import programs from './funded-programs.json'
import { research } from './fundedMetrics'
import { dealData, checked, sourcePage, dealNote, offerDate, offerCaveat } from './fundedDeals'
import './FundedOffers.css'
import { OfferChart, ChartHeader } from './ScannerViews'

const normalized=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
type Deal=ReturnType<typeof dealData>['offers'][number]
const labels=['All','Verified','Not verified','PropScorer','Expired','Previously verified','No offer on file'] as const
function Coupon({code}:{code:string}){
  const [status,show]=useState('Copy')
  return <button className="fp-code" type="button" onClick={async()=>{
    try{await navigator.clipboard.writeText(code);show('Copied')}
    catch{show('Select code to copy')}
  }}><strong>{code}</strong><span aria-live="polite">{status}</span></button>
}

export function Deals({query,selected=[],toggle}:{query:string;selected?:string[];toggle?:(id:string)=>void}){
  const [filter,setFilter]=useState<typeof labels[number]>('All')
  const {offers,firms}=dealData()
  const q=normalized(query.replace(/\b(?:show|me|all|the|a|for|deals?|coupons?|promo(?:tion)?|codes?|discounts?|offers?)\b/gi,' '))
  const rows: {firmId:string|null;brand:string;offer?:Deal}[]=offers.map(offer=>({...offer,offer}))
  for(const f of firms)if(!f.offers){
    const plan=programs.find(p=>p.companyId===f.firmId)!
    rows.push({firmId:f.firmId,brand:plan.name})
  }
  const entries=rows.map((r,i)=>{
    const o=r.offer,plan=programs.find(p=>p.companyId===r.firmId)
    const status:typeof labels[number]=o?.status??'No offer on file'
    return {...r,o,plan,status,key:r.brand+i}
  }).filter(({brand,firmId,o,plan})=>!q||[brand,firmId,plan?.name,o?.code,o?.detail,o?.propScorer?'PropScorer':''].some(s=>s&&normalized(s).includes(q)))
  const belongs=(row:typeof entries[number],key:typeof filter)=>key==='All'||(key==='PropScorer'?row.o?.propScorer:row.status===key)
  const count=(key:typeof filter)=>entries.filter(row=>belongs(row,key)).length
  const results=entries.filter(r=>belongs(r,filter)).sort((a,b)=>labels.indexOf(a.status)-labels.indexOf(b.status)||a.brand.localeCompare(b.brand))
  return <section className="fp-card fp-deals">
    <div className="sv-paper">
      <ChartHeader>Deals · {dateLabel(checked)}</ChartHeader>
      <div className="sv-inside">
        <OfferChart key={q+'|'+filter} offers={entries.flatMap(r=>r.o?[r.o]:[]).sort((a,b)=>a.brand.localeCompare(b.brand))} active={filter} choose={setFilter}/>
      </div>
    </div>
    <div className="fp-switch" role="group" aria-label="Offer status or source">
      {labels.map(k=>(k!=='Previously verified'||count(k)||filter===k)?<button key={k} type="button" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k} · {count(k)}</button>:null)}
    </div>
    <details><summary>Sources and price checks</summary><p>{firms.length} scanner firms · {offers.filter(o=>!o.firmId).length} additional deal listings. <b>Not verified</b> means we could not confirm the exact offer with the firm. Check the final price before paying.</p><p>{dealNote} Dates follow the firm’s stated deadline when available. The scanner flags expired offers by calendar day in UTC and asks for another check after seven days. Offers can end earlier.</p>
      <a href={sourcePage} target="_blank" rel="noopener noreferrer">PropScorer deals ↗</a> · {offers.filter(o=>o.propScorer).length} listings reviewed. Codes may be referral codes.</details>
    <div role="status" className="fp-count">{results.length?results.length+(results.length===1?' result':' results')+' · '+new Set(results.map(r=>r.firmId||r.brand)).size+(new Set(results.map(r=>r.firmId||r.brand)).size===1?' firm':' firms'):'No results for this search and filter.'}
      {filter!=='All'&&<button type="button" onClick={()=>setFilter('All')}>Show all statuses</button>}</div>
    {results.map(({o,brand,plan,status,key})=>{
      const metrics=plan?research[plan.id].metrics:null
      const source=metrics?.fee?.source||metrics?.evaluation?.source
      return <article className="fp-item" key={key}>
        <div><div className="fp-label" data-state={status}>{status}</div>
          <h3>{brand}</h3>
          {plan?<a href={hrefFor(plan)}>Firm profile →</a>:<small>Deal only</small>}
          {plan&&toggle&&<button type="button" className="pc-inline" aria-label={'Compare '+plan.name+' · '+research[plan.id].plan} aria-pressed={selected.includes(plan.id)} onClick={()=>toggle(plan.id)}>{selected.includes(plan.id)?'✓ Selected':'+ Compare plan'}</button>}
        </div>
        <div>{o?<>{o.detail}<div><small>{offerDate(o)} {offerCaveat(o)}</small></div>
          <div className="fp-links">
            {o.endsOn&&<b>{status==='Expired'?'Ended ':'Ends '}{dateLabel(o.endsOn)}</b>}
            {o.official&&<a href={o.official} target="_blank" rel="noopener noreferrer">{o.officialSourceName} · official offer ↗</a>}
            {o.listing&&<a href={o.listing} target="_blank" rel="noopener noreferrer">PropScorer ↗</a>}
            {!o.official&&source&&<a href={source} target="_blank" rel="noopener noreferrer">Check firm ↗</a>}
          </div></>:<>No promotion confirmed in this review. {source&&<a href={source} target="_blank" rel="noopener noreferrer">Check firm ↗</a>}</>}</div>
        {o?.code?(status==='Verified'?<Coupon code={o.code}/>:<strong className="fp-unconfirmed">{o.code}</strong>):o?<small>See conditions</small>:null}
      </article>
    })}
  </section>
}

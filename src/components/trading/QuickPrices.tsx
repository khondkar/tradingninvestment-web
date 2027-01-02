import { useState, type MouseEvent } from 'react'
import { hrefFor, sizes, type Program } from './fundedDirectory'
import { usd, modelNote, costNote, priceGap } from './fundedDecisions'
import { EvidenceLink } from './FundedPricing'
import { dealLink } from './fundedDeals'
import { ReviewFlag } from './FundedDecisions.tsx'
import { priceDefaults, priceList, priceMarkets, sortNames, type PriceFilters, type PriceRow, type PriceSort } from './quickPrices'
import './QuickPrices.css'
import { ChartHeader, PriceSnapshot } from './ScannerViews'

const common=['$25K','$50K','$100K','$150K']
export function PlanDetails({row,tries,size}:{row:PriceRow;tries:number;size:string}){
  const {p,cost,quote}=row
  return <div className="fq-details">
    {cost?<><div><b>{usd(cost.fee)} × {tries} + {usd(cost.activation)} = {usd(row.total!)}</b> through activation.</div>
      <div>{cost.monthly&&cost.renewal===null?'One month per try.':cost.monthly?'One subscription payment per try. Each additional month adds '+usd(cost.fee)+'.':'One purchase per try. A reset may cost less.'}</div></>:<div>{quote}. {priceGap(p.id,size)}. Excluded from total rankings.</div>}
    {cost&&costNote(cost)&&<div>{costNote(cost)}</div>}
    <ReviewFlag id={p.id}/>
    <div className="fp-links">
      <EvidenceLink id={p.id} field={cost?.alternate?'activationOption':'fee'} label={cost?.alternate?'Option':'Entry'}/>
      <EvidenceLink id={p.id} field="billing" label="Billing"/>
      {!cost?.alternate&&<EvidenceLink id={p.id} field="activation" label="Activation"/>}
      <a href={hrefFor(p)}>Plan rules →</a><a href={dealLink(p)}>Firm deals →</a>
    </div>
  </div>
}
type Props={programs:Program[];filters:PriceFilters;change:(next:PriceFilters)=>void;query:string;clear:()=>void;compare?:(e:MouseEvent<HTMLButtonElement>,ids:string[],alternate:boolean)=>void}
export function QuickPrices({programs,filters:f,change,query,clear,compare}:Props){
  const [pins,setPins]=useState<string[]>([])
  const {rows,missing,unmatched,complete,cheapestEntry}=priceList(programs,f,query)
  const update=(v:Partial<PriceFilters>)=>change({...f,...v})
  const id=(row:PriceRow)=>row.p.id+(row.cost?.alternate?'-alternate':'')
  const selected=rows.filter(row=>pins.includes(id(row)))
  const pinnedIds=[...new Set(selected.map(row=>row.p.id))]
  const visible=[...selected,...rows.filter(row=>!pins.includes(id(row)))]
  const max=Math.max(1,...rows.map(r=>r.total??0))
  const comparison=selected.filter(r=>r.total!==null).sort((a,b)=>a.total!-b.total!)
  const count=f.attempts
  const full=rows.filter(r=>r.total!==null).sort((a,b)=>a.total!-b.total!||a.entry-b.entry)
  const sample=selected.length?selected:full.filter((r,i,a)=>a.findIndex(x=>x.p.id===r.p.id)===i).slice(0,2)
  const plans=comparison.length>=2?comparison:cheapestEntry&&!full.slice(0,5).includes(cheapestEntry)
    ?[...full.slice(0,4),cheapestEntry]:full.slice(0,5)
  return <section className="fp-card fq-prices" aria-label="Quick price comparison">
    <div className="fq-title">
      <h2>Compare evaluation prices</h2>
      <button onClick={()=>{clear();change(priceDefaults);setPins([])}}>Reset</button>
    </div>
    <div className="fq-tools">
      <select aria-label="Price market" value={f.market} onChange={e=>update({market:e.target.value})}>
        {priceMarkets.map(m=><option key={m} value={m}>{m==='All'?'All markets':m}</option>)}
      </select>
      <div className="fq-options fq-sizes" role="group" aria-label="Account size">
        {common.map(s=><button key={s} aria-pressed={f.size===s} onClick={()=>update({size:s})}>{s}</button>)}
        <select aria-label="More account sizes" value={common.includes(f.size)?'':f.size} onChange={e=>update({size:e.target.value})}>
          <option value="" disabled>More</option>{sizes.filter(s=>!common.includes(s)).map(s=><option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="fq-options" role="group" aria-label="Purchases before passing">
        {[1,2,3].map(n=><button key={n} aria-pressed={count===n} onClick={()=>update({attempts:n})}>{n} {n===1?'try':'tries'}</button>)}
      </div>
      <label><input type="checkbox" checked={f.zero} onChange={e=>update({zero:e.target.checked})}/> $0 activation</label>
    </div>
    <div className="sv-paper">
    <ChartHeader>{f.size} · {f.market==='All'?'All markets':f.market} · {count} {count===1?'try':'tries'}</ChartHeader>
    <div className="sv-inside" role="status">
      {plans.length?<PriceSnapshot plans={plans} cheapest={cheapestEntry} tries={count} pinned={comparison.length>=2}/>:rows.length?<strong>Entry prices only · no confirmed totals</strong>:<strong>No matching prices</strong>}
      {!!unmatched.length&&<p>No matching evaluation for {unmatched.join(', ')} at this size and market.</p>}
    </div>
    </div>
    {compare&&sample.length>0&&pinnedIds.length<=4&&<button className="pc-launch" onClick={e=>compare(e,[...new Set(sample.map(r=>r.p.id))],sample.some(r=>r.cost?.alternate)&&!sample.some(r=>r.p.id==='topstep'&&!r.cost?.alternate))}>
      Simulate real costs · {selected.length?'Pinned plans':sample.map(r=>r.p.name).join(' vs ')} →
    </button>}
    <div className="fq-meta"><span>{f.size} · {complete} {complete===1?'total':'totals'}{rows.length>complete?' · '+(rows.length-complete)+' entry only':''} · USD list prices</span>

      {pins.length>0?<button onClick={()=>setPins([])}>Unpin all ({pins.length})</button>:<span>+ Pin two plans to compare</span>}</div>
    {pinnedIds.length>4&&<small>Keep up to four programs pinned to compare their rules.</small>}
    {pinnedIds.length<selected.length&&<small>Topstep is one program. Switch its fee option in Costs.</small>}
    <div className="fq-grid fq-columns">
      <b>Firm &amp; plan</b>
      {(Object.keys(sortNames) as PriceSort[]).map(k=><button key={k} aria-pressed={f.sort===k} onClick={()=>update({sort:k})}>{k==='entry'&&count>1?'Per try':sortNames[k]}{f.sort===k?' ↑':''}</button>)}
    </div>
    {visible.map(row=>{
      const {p,entry,activation,total,cost}=row
      const key=id(row),pinned=pins.includes(key)
      return <div key={key} className={'fq-row'+(pinned?' fq-pin':'')}>
        <button className="fq-add" aria-label={(pinned?'Unpin ':'Pin ')+p.name+' '+row.label} aria-pressed={pinned}
          onClick={()=>setPins(pinned?pins.filter(x=>x!==key):[...pins.filter(x=>p.id!=='topstep'||(x!=='topstep'&&x!=='topstep-alternate')),key])}>{pinned?'✓':'+'}</button>
        <details>
          <summary className="fq-grid">
            <span className="fq-firm"><b>{p.name} <i aria-hidden="true">⌄</i></b><small>{row.label}{f.market==='All'?' · '+p.market:''}</small></span>
            <span>{usd(entry)}<small>{cost?.monthly||row.quote.includes('/month')?'/mo':cost||row.quote.includes('one-time')?'once':'check'}</small></span>
            <span>{activation===null?'—':usd(activation)}{cost?.deferred&&<small>+{usd(cost.deferred)} later</small>}</span>
            <span className="fq-total">{total===null?'—':usd(total)}
              {total!==null&&<span className="fq-track" aria-hidden="true"><i style={{width:(entry*count/max*100)+'%'}}/><i style={{width:(activation!/max*100)+'%'}}/></span>}
            </span>
          </summary>
          <PlanDetails row={row} tries={count} size={f.size}/>
        </details>
      </div>
    })}
    {!rows.length&&<p>Try a different size, market or firm. Reset restores $50K futures.</p>}
    <div className="fq-notes">
      <p><b>USD list prices</b> · {count} {count===1?'entry payment':'entry payments'} + one activation. Discounts excluded. A dash means unknown.</p>
      <details><summary>How the comparison works</summary><p>{modelNote} Only evaluation paths with matching USD quotes appear. Sort by entry to include partial quotes by cost. The lowest figures use complete totals only. Other plan rules can vary by size.</p></details>
      {!!missing.length&&<details><summary>{missing.length} other evaluations without a matching {f.zero?'$0 activation ':''}quote</summary>
        <div className="fp-links">{missing.map(p=><a key={p.id} href={hrefFor(p)}>{p.name} · {priceGap(p.id,f.size)||"Check activation"} →</a>)}</div>
      </details>}
      <small>TradingNInvestment · Open a row for its calculation, source and review date.</small>
    </div>
  </section>
}

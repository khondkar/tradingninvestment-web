import type { ReactNode } from 'react'
import { dateLabel, root, type Program } from './fundedDirectory'
import { historyFirms } from './firmTrends'
import { asOf, methodology, payoutFor, payoutPeriod, payoutWindow, periodNames, type Evidence } from './payoutEvidence'
import './FirmTransfers.css'

const windows=['7d','30d','all'] as const
const money=(n:number)=>'$'+n.toLocaleString('en-US')
type ViewLink=(query:string,children:ReactNode,label:string)=>ReactNode
const openScanner:ViewLink=(query,children,label)=><a href={root+'?'+query} aria-label={label}>{children}</a>

export function PayoutSummary({id}:{id:string}){
  const record=payoutFor(id)
  const recent=record&&payoutPeriod(record,'30d')
  const entry=recent||record
  const date=recent?payoutWindow('30d').asOf:asOf
  if(!entry)return <div className="fa-payout-inline">
    <b>Payout history unavailable</b>
    <span>No matching wallet record as of {dateLabel(date.slice(0,10))}.</span>
  </div>
  return <a className="fa-payout-inline" href={'#payouts-'+id}>
    <span>Payout history · {entry.brand} · {recent?'30 days':'All time tracked'}</span>
    <b>{money(entry.totalUSD)} <span>in {entry.transactions.toLocaleString('en-US')} wallet transfers</span></b>
    <span>Through <time dateTime={date}>{dateLabel(date.slice(0,10))}</time> · Transfers may include expenses. This plan’s share is unknown.</span>
    <strong>View all periods and charts ↑</strong>
  </a>
}

export function FirmTransfers({record,link=openScanner}:{record?:Evidence;link?:ViewLink}){
  const sharedDate=windows.every(k=>payoutWindow(k).asOf===asOf)
  const stamp=(time:string)=><time dateTime={time}>{dateLabel(time.slice(0,10))}</time>
  if(!record)return <div className="fa-transfer-empty" data-payout-status="unmatched">
    <b>Payout history unavailable</b>
    <span>No matching Payout Junction record as of {stamp(asOf)}. Payments through other channels may exist.</span>
  </div>
  const brand=record.brand
  return <section className="fa-transfer-card" data-payout-record={record.id} aria-label={brand+' payout history'}>
    <div className="fa-transfer-head">
      <strong>Payout history <span>· {brand}</span></strong>
      <span>Tracked wallet transfers{sharedDate&&<> · {stamp(asOf)}</>}</span>
    </div>
    <div className="fa-transfer-values">
      {windows.map(key=>{
        const r=payoutPeriod(record,key),when=payoutWindow(key).asOf
        const period=key==='all'?'All time tracked':periodNames[key]
        const content=<><span>{period}</span><b>{r?money(r.totalUSD):'Unavailable'}</b>
          {r&&<span>{r.transactions.toLocaleString('en-US')} {r.transactions===1?'transfer':'transfers'}</span>}
          {!sharedDate&&<span>{stamp(when)}</span>}</>
        const query=new URLSearchParams({view:'payouts',listing:brand})
        if(key!=='all')query.set('period',key)
        return <div key={key} data-payout-window={key}>
          {r?link(query.toString(),content,brand+' · '+period+' · '+money(r.totalUSD)+' · '+r.transactions.toLocaleString('en-US')+' transfers. Open payout chart.'):content}
        </div>
      })}
    </div>
    <div className="fa-transfer-caption">
      <span>These transfers can include operating expenses and exclude bank and card payments. We can’t isolate payouts to traders on this plan.</span>
      <div>
        {historyFirms.some(r=>r.id===record.id)&&link('view=payouts&trend='+record.id,'Monthly chart →','Open monthly transfer chart for '+brand)}
        <a href={record.profile} target="_blank" rel="noopener noreferrer">Payout Junction ↗</a>
        <a href={methodology} target="_blank" rel="noopener noreferrer">Method ↗</a>
      </div>
    </div>
  </section>
}

// Static guides show each matched business line once. After plan selection,
// only show the listing explicitly associated with the current program.
export function GuideTransfers({family,active}:{family:Program[];active:string}){
  const matches=new Map<string,Evidence>()
  for(const plan of family){
    if(active&&plan.id!==active)continue
    const r=payoutFor(plan.id)
    if(r)matches.set(r.id,r)
  }
  return <div id="firm-transfers">
    {family.map(p=><span key={p.id} id={'payouts-'+p.id} className="fa-payout-target"/>)}
    {matches.size?
    [...matches.values()].map(r=><FirmTransfers key={r.id} record={r}/>):<FirmTransfers/>}
    <a className="fa-transfer-explain" href="#verify-payouts">How we source payout data ↓</a>
  </div>
}

import type {Offer} from './AccountCatalog'
import {dateLabel} from './fundedDirectory'
import index from './funded-option-index.json'
import './FeeEvidence.css'

type Quote=Pick<Offer,'price'|'billing'|'activation'|'date'|'source'|'provider'|'currency'>
type Key='price'|'activation'|'billing'
const fields:Key[]=['price','activation','billing']
const names={price:'Entry fee',activation:'Activation',billing:'Billing'}
const amounts=new Intl.NumberFormat('en-US',{maximumFractionDigits:4})
function amount(n:number|null,currency:string){
  if(n==null)return 'Unknown'
  const symbol=currency==='USD'?'$':currency==='GBP'?'£':currency==='EUR'?'€':currency+' '
  return symbol+amounts.format(n)
}
export function feeSources(row:Offer):Quote[]{
  // A third-party listing that links to a firm is still a directory observation.
  // Only exact, hand-mapped TNI tiers supply a firm quote.
  return [row,...row.checks].sort((a,b)=>Number(b.provider==='tni')-Number(a.provider==='tni'))
}
export function differences(row:Offer){
  const sources=feeSources(row)
  return fields.filter(key=>new Set(sources.filter(q=>q[key]!=null)
    .map(q=>key==='billing'?q.billing:q.currency+q[key])).size>1)
}
export const hasGap=(row:Offer)=>row.status==='conflict'||row.checks.some(c=>!c.match)
export function feeValue(q:Quote,k:Key){
  if(k==='billing')return q.billing==='monthly'?'Monthly':q.billing==='one-time'?'One time':q.billing||'Unknown'
  return amount(q[k],q.currency)
}
export function listedFee(row:Offer,k:Key){
  const first=feeSources(row)[0]
  if(first.provider!=='tni'&&hasGap(row)&&differences(row).includes(k))return 'Varies'
  if(k==='price'&&first.billing==='monthly')return feeValue(first,k)+' / mo'
  return feeValue(first,k)
}
export function FeeEvidence({row}:{row:Offer}){
  const quotes=feeSources(row),changed=differences(row)
  const isFirm=quotes[0].provider==='tni'
  return <section className="fee-proof" aria-label="Fee sources">
    <h4>{changed.length?changed.map(k=>names[k]).join(' and ')+' '+(changed.length===1?'differs':'differ'):'Check the fee terms'}</h4>
    <p>{isFirm?'The firm’s published quote appears first.':'These directories disagree. No firm quote is on file for this tier.'} Confirm the plan and final fees at checkout.</p>
    <div className="fee-sources">
      {quotes.map(q=><div className="fee-source" key={q.provider} data-firm={q.provider==='tni'}>
        <a href={q.source} target="_blank" rel="noopener noreferrer">{q.provider==='tni'?'Firm terms':index.providers[q.provider].name} ↗</a>
        <small>{q.provider==='tni'?'TNI checked':'Snapshot'} · {dateLabel(q.date)}</small>
        {fields.map(k=><div className="fee-pair" key={k} data-changed={changed.includes(k)}>
          <span>{names[k]}</span><b>{feeValue(q,k)}</b>
        </div>)}
      </div>)}
    </div>
  </section>
}

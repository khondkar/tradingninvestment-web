import {offerDate,offerCaveat} from './fundedDeals'
import { useEffect } from 'react'
import { kamalResearchAuthor } from '../../research/author'
import { dateLabel, root } from './fundedDirectory'
import { scannerVerification, verificationSections as sections } from './verificationData'
import type { firmPageData } from './fundedTopics'
import type { FirmVerification } from './firmVerification'
import { payoutWindow, type WindowKey } from './payoutEvidence'
import { reports, type TrendView } from './firmTrends'
import monthly from './funded-payout-history.json'
import optionIndex from './funded-option-index.json'
import './ScannerVerification.css'

const count=(v:number)=>v.toLocaleString('en-US')
const formatDay=(value:string)=><time dateTime={value}>{dateLabel(value.slice(0,10))}</time>
function SourceDates({from,through}:typeof sections[number]['dates']){
  if(!through)return <>No dated record</>
  return from&&from!==through?<>{formatDay(from)} – {formatDay(through)}</>:formatDay(through)
}
const hints:Record<string,[string,string]>={
  terms:['Term checks','Verify the rule for your plan and trading stage.'],
  catalog:['Account catalog','A fee match covers only the quoted tier.'],
  prices:['Fee checks','Compare the same size, billing cycle and activation fee.'],
  reviews:['Review snapshots','Platform scores can cover more than one plan.'],
  deals:['Offer checks','Check the code and renewal price at checkout.'],
  payouts:['Wallet records','A transfer can include expenses and cover several plans.'],
}
type NoteProps={view:string;catalog:boolean;period:WindowKey;trends:TrendView}
export function ScannerVerificationNote({view,catalog,period,trends}:NoteProps){
  const topic=catalog?'catalog':view==='match'?'prices':Object.hasOwn(hints,view)?view:'terms'
  const [heading,hint]=hints[topic]
  const section=sections.find(item=>item.id===topic)!
  const month=trends===true?monthly.period:reports.at(-1)?.month
  return <aside id="scanner-data" aria-label="Data verification" className="fa-verify-note">
    {view==='all'&&!catalog?<div className="fa-snapshot-dates">
      <span>Catalog · {formatDay(optionIndex.directorySnapshot)}</span>
      <span>Term checks · <SourceDates {...section.dates}/></span>
    </div>:<div><span>{heading} · {topic!=='payouts'?<SourceDates {...section.dates}/>:trends&&month?
      <>Through <time dateTime={month}>{new Date(month+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})}</time></>:formatDay(payoutWindow(period).asOf)}</span>
      <span>{hint}</span>
    </div>}
    <a href="#fa-methodology" aria-label="Data verification, sources and methodology">
      <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 5Q7 2 2 4v12q5-2 8 1 3-3 8-1V4q-5-2-8 1v12"/></svg>
      Sources &amp; methods
    </a>
  </aside>
}

export function FirmVerificationNote({verification:v}:{verification:FirmVerification}){
  const {offers,listings}=v.counts
  return <aside className="fa-verify-note fa-firm-note" aria-label="Data verification">
    <a href="#fa-methodology">Sources &amp; methods <span aria-hidden="true">↓</span></a>
    <a href="#verify-payout-rules">Payout rules</a>
    <a href="#verify-payouts">Transfers · {listings?listings+' listing'+(listings>1?'s':''):'No match'}</a>
    <a href="#verify-deals">Deals · {offers?offers+' on file':'None on file'}</a>
  </aside>
}

type FirmInfo=Pick<ReturnType<typeof firmPageData>,'verification'|'deals'>
function OfferEvidence({firmInfo}:{firmInfo:FirmInfo}){
  const {deals,verification}=firmInfo
  return <>
    {!!deals.offers.length&&<ul className="fa-offer-evidence" aria-label="Offer sources">
      {deals.offers.map((o,i)=><li key={i}>
        <strong>{o.brand}{o.code?' · '+o.code:''}</strong> · {o.status}
        <p>{o.detail}</p>
        <small>{offerDate(o)} · {o.endsOn?<>End date {formatDay(o.endsOn)}</>:'No end date on file'}</small>
        <div className="fa-method-links">
          {o.official&&<a href={o.official} target="_blank" rel="noopener noreferrer">{o.officialSourceName} · official offer ↗</a>}
          {o.listing&&<a href={o.listing} target="_blank" rel="noopener noreferrer">{o.listingSourceName} · listing ↗</a>}
        </div>
        {offerCaveat(o)&&<p>{offerCaveat(o)}</p>}
        {!o.official&&<small>No confirmation from {o.brand} on file.</small>}
      </li>)}
    </ul>}
    <div className="fa-method-links"><a href={root+'?view=deals&brand='+verification.firmId}>See {verification.name} in Deals →</a></div>
  </>
}

function WithdrawalEvidence({firm}:{firm:FirmVerification}){
  return <>
    {firm.payoutRules.map(plan=><div key={plan.programId} className="fa-rule-evidence">
      <h4><a href={'#rules-'+plan.programId+'-pay'}>{plan.plan} ↑</a></h4>
      {plan.items.length?<dl>{plan.items.map(t=><div key={t.field}>
        <dt>{t.label}</dt>
        <dd>{t.value}
          <small><a href={t.source} target="_blank" rel="noopener noreferrer">{t.sourceName} ↗</a> · Checked {formatDay(t.checkedAt)}</small>
        </dd>
      </div>)}</dl>:<p>No documented withdrawal terms for this plan.</p>}
    </div>)}
    <a href="#verify-payouts">How we track actual transfers ↓</a>
  </>
}

export function ScannerMethodology({firmInfo,ready}:{firmInfo?:FirmInfo;ready:boolean}){
  const firm=firmInfo?.verification
  const evidence=firm??scannerVerification
  const items=evidence.sections
  const path=firm?root+firm.firmId+'/':root
  const anchorPrefix=new URL('.',evidence.programData).href+'#'
  useEffect(()=>{
    // Static HTML includes all plans. Align the target after the first client
    // render has hidden the inactive plans and changed the article height.
    if(!ready)return
    let frame=0
    function reveal(){
      const id=location.hash.slice(1)
      if(!['scanner-data','firm-overview','fa-methodology','verify-data'].includes(id)&&!items.some(s=>id==='verify-'+s.id))return
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        const target=document.getElementById(id)
        if(target instanceof HTMLDetailsElement)target.open=true
        target?.scrollIntoView({block:'start'})
      })
    }
    reveal()
    window.addEventListener('hashchange',reveal)
    return ()=>{window.removeEventListener('hashchange',reveal);cancelAnimationFrame(frame)}
  },[items,ready])
  return <div className="fa-sources-wrap">
    <section id="fa-methodology" aria-labelledby="fa-verification-title">
      <div className="fa-verification-byline">Research by <a href={kamalResearchAuthor.url} rel="author">{kamalResearchAuthor.name}</a> · TradingNInvestment</div>
      <h2 id="fa-verification-title">{firm?firm.name+' sources and methodology':'Data verification, sources and methodology'}</h2>
      <p>{firm?firm.scope:'Check the date of the specific fee, rule or payment record you’re using. A provider can change one price while the other terms still carry older dates.'}</p>
      <div className="fa-verification-ledger">
        <table>
          <caption>{firm?'Data verification across '+firm.counts.plans+(firm.counts.plans===1?' plan.':' plans.'):'Full scanner coverage before filters.'} Select a row to see how we check it.</caption>
          <thead><tr><th scope="col">Data and sources</th><th scope="col">Coverage</th><th scope="col">Source dates</th></tr></thead>
          <tbody>{items.map(s=><tr key={s.id}>
            <th scope="row"><a href={'#verify-'+s.id}>{s.title} <span aria-hidden="true">↓</span></a><small>{s.sourceLabel}</small></th>
            <td>{s.coverage}</td><td><SourceDates {...s.dates}/></td>
          </tr>)}</tbody>
        </table>
      </div>
      <h3>How we check for changes</h3>
      <p>{evidence.process}</p>
      <p>Dates use the source’s stated snapshot or the day TNI checked a term. For a purchase, confirm the exact tier, stage, billing cycle, location, add-ons and contract date with the firm. When sources disagree, check the agreement for that plan and ask the firm to confirm the disputed term in writing. We do not audit solvency or guarantee withdrawals.</p>
      <h3>How each figure is calculated</h3>
      {items.map(s=><details key={s.id} id={'verify-'+s.id}>
        <summary>{s.question}</summary>
        <div className="fa-method-body">
          {s.method.map((text,i)=><p key={i}>{text}</p>)}
          {firmInfo&&s.id==='deals'&&<OfferEvidence firmInfo={firmInfo}/>}
          {firm&&s.id==='payout-rules'&&<WithdrawalEvidence firm={firm}/>}
          <div className="fa-method-links">
            {!(firm&&(s.id==='deals'||s.id==='payout-rules'))&&s.sources.map(item=>item.url.startsWith(anchorPrefix)?
              <a key={item.url} href={new URL(item.url).hash}>{item.label} ↑</a>:
              <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">{item.label} ↗</a>)}
            {firm&&s.id==='catalog'&&firm.counts.options>0&&<a href={root+'?view=prices&catalog=1&offer_brand='+firm.firmId}>Compare options →</a>}
            {firm&&s.id==='payouts'&&<><a href="#firm-transfers">Payout history ↑</a><a href="#verify-payout-rules">{firm.name} payout rules ↑</a></>}
          </div>
          <a href="#fa-methodology">All data sources ↑</a>
        </div>
      </details>)}
      <details id="verify-data">
        <summary>How can I reproduce a result from the data?</summary>
        <div className="fa-method-body">
          <p>Start with <code>programs.json</code>. Use <code>firmId</code> to group a company’s plans and <code>programId</code> to select one. Each entry in <code>terms</code> carries its value, source and <code>checkedAt</code> date. A null term means unconfirmed. The {count(evidence.counts.terms)} recorded terms and {count(evidence.counts.outcomes)} rule outcomes are separate counts.</p>
          <p>For costs, match the size and payment path in <code>attemptCosts</code>. The three totals cover one, two and three purchases. In the separate catalog, inspect the row’s source and date before comparing it with a reviewed plan.</p>
          <p>Join <code>payoutRecordId</code> to <code>trackedPayouts.records</code> by ID. Count each listing once. Use <code>recentWindows</code> for shorter periods. The full timestamp is in <code>asOf</code>. Use <code>customerReviewId</code> to find review sources and weights.</p>
          <p>Use the <code>verification</code> section for coverage and methods. The export’s <code>reviewAsOf</code> and the offers’ <code>statusAsOf</code> date the status calculations. Use the original observation date when citing a price, score or transfer.</p>
          {firm&&<p>For {firm.name}, filter by <code>firmId</code> equal to <code>{firm.firmId}</code>. In <code>deals.offers</code>, check <code>official</code> for the firm link and <code>listing</code> for the directory. A missing official link means the offer lacks firm confirmation.</p>}
        </div>
      </details>
      <div className="fa-method-actions">
        <a href={path+'programs.json'} type="application/json">{firm?firm.name+' data and sources':'Plans and sources'} (JSON) ↓</a>
        <a href={root+'account-options.json'} type="application/json">Account options (JSON) ↓</a>
        <a href={root} data-scanner-home="">Back to scanner</a>
        {firm&&<a href="#firm-overview">Back to {firm.name} ↑</a>}
      </div>
    </section>
  </div>
}

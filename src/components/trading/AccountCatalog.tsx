import {catalogRoute,aliases} from './catalogResearch'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ComparisonPrompt } from './ComparisonPrompt'
import index from './funded-option-index.json'
import { matchesOffer, normalizeOffer as plain } from './offerSearch'
import { root, dateLabel } from './fundedDirectory'
import './AccountCatalog.css'
import {FeeEvidence,feeSources,feeValue,hasGap,listedFee} from './FeeEvidence'

type Provider=keyof typeof index.providers
type Quote={provider:Provider;source:string;date:string;price:number;currency:string;billing:string|null;activation:number|null}
export type Offer=Quote & {
  id:string;firmId:string;firm:string;plan:string;variant?:string;size:number;profile:boolean;checks:(Quote&{match:boolean})[]
  markets:string;model?:string;status:'listed'|'matched'|'conflict'|'profile';reset:number|null;note?:string
  target?:string;drawdown?:string;daily?:string;method?:string;days?:string;consistency?:string
  split?:string;payout?:string;platform?:string;us?:string;promotional?:boolean;funding?:string;ruleSource?:string;stageSource?:string
  termSources?:{date:string;url:string;fields:string[]}[];totalQuote?:Quote
}
export const offerDefaults={tier:'',asset:'',path:'',cycle:'',proof:'',unit:'',activation:'',brand:'',funding:'',loss:''}
export type OfferFilters=typeof offerDefaults
const keys=Object.keys(offerDefaults) as (keyof OfferFilters)[]
export function readOffers(p:URLSearchParams){
  const filters={...offerDefaults}
  for(const key of keys)filters[key]=p.get('offer_'+key)||''
  return filters
}
export function syncOffers(p:URLSearchParams,f?:OfferFilters){
  if(f)p.set('catalog','1')
  else p.delete('catalog')
  for(const key of keys){
    if(f?.[key])p.set('offer_'+key,f[key])
    else p.delete('offer_'+key)
  }
}
const fmt=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:4})
const markets:Record<string,string>={futures:'Futures',forex:'Forex / CFD',stocks:'Stocks',crypto:'Crypto',perps:'Perpetuals',prediction:'Prediction',unknown:'Market unspecified'}
const status={profile:'TNI source',matched:'Entry matches',listed:'One source',conflict:'Check price'}
const stages:Record<string,string>={simulated:'Simulated',live:'Live',mixed:'Mixed',unknown:'Unknown'}
const lossType=(o:Offer)=>{
  const s=o.method||''
  if(/\b(EOD|end.of.day)\b/i.test(s))return 'eod'
  if(/intraday|intra.day/i.test(s))return 'intraday'
  if(/static/i.test(s))return 'static'
  return 'other'
}
const labels=(o:Offer)=>o.markets?o.markets.split('|').map(x=>markets[x]||x).join(' · '):markets.unknown
const size=(n:number)=>n>=1e6?fmt(n/1e6)+'M':n>=1000?fmt(n/1000)+'K':fmt(n)
const symbols:Record<string,string>={USD:'$',GBP:'£',EUR:'€'}
const fee=(n:number|null,o:Quote)=>n==null?'Unknown':symbols[o.currency]?symbols[o.currency]+fmt(n):fmt(n)+' '+o.currency
const price=(o:Quote)=>fee(o.price,o)+(o.billing==='monthly'?' / mo':'')
const direct=(o:Offer)=>o.status!=='conflict'&&(o.provider==='tni'||o.status==='matched'&&o.checks.some(c=>c.provider==='tni'))
const unique=(a:string[])=>[...new Set(a)]
export function CatalogLink({firm,query='',enter}:{firm?:string;query?:string;enter?:()=>void}){
  const items=firm?index.firms.filter(r=>r.id===firm):query?index.firms.filter(r=>plain(query)&&(plain(r.name).includes(plain(query))||plain(r.id).includes(plain(query))||plain(aliases[r.id]||"").includes(plain(query)))):index.firms
  if(!items.length)return null
  const count=items.reduce((n,r)=>n+r.count,0)
  return <a className="ac-link" href={root+'?view=prices&catalog=1'+(firm?'&offer_brand='+firm:query?'&firms='+encodeURIComponent(query):'')}
    onClick={e=>{if(enter&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();enter()}}}>
    {firm?'See ':''}{fmt(count)}{firm&&aliases[firm]?' '+aliases[firm]:''} account {count===1?'option':'options'}{!firm&&' across '+items.length+(items.length===1?' firm':' firms')} →</a>
}
function Source({row}:{row:Quote}){
  return <a target="_blank" rel="noopener noreferrer" href={row.source}>{index.providers[row.provider].name} · {dateLabel(row.date)} ↗</a>
}
const termLabels:Record<string,string>={markets:'market',model:'evaluation',funding:'account type',days:'days',target:'target',activation:'activation',daily:'daily loss',note:'fee schedule',split:'trader share',method:'drawdown type'}
function RuleSources({row:o}:{row:Offer}){
  return <>
    {o.totalQuote&&<span><Source row={o.totalQuote}/> · Combined fee {price(o.totalQuote)}</span>}
    {o.termSources?.map(s=><span key={s.url+s.date}><a href={s.url} target="_blank" rel="noopener noreferrer">
      Firm rules · {s.fields.map(k=>termLabels[k]||k).join(', ')} · {dateLabel(s.date)} ↗</a></span>)}
  </>
}
function total(o:Offer){
  if(o.status==='conflict')return 'Check price'
  if(o.activation==null)return 'Unknown activation fee'
  return fee(Math.round((o.price+o.activation)*10000)/10000,o)
}
function terms(o:Offer){
  return [
    ['Market',labels(o)],['Evaluation',o.model],['Funded stage',stages[o.funding||'unknown']],['Size',fmt(o.size)],['Entry fee',listedFee(o,'price')],['Billing',listedFee(o,'billing')],
    ['Activation',listedFee(o,'activation')],['Entry + activation',total(o)],['Reset',fee(o.reset,o)],['Profit target',o.target],['Daily loss',o.daily],
    ['Max drawdown',o.drawdown],['Drawdown type',o.method],['Minimum days',o.days],['Consistency',o.consistency],
    ['Trader share',o.split],['Payout terms',o.payout],['Platforms',o.platform],['US access',o.us]
  ]
}
function Details({row:o}:{row:Offer}){
  return <div className="ac-details">
    {hasGap(o)&&<FeeEvidence row={o}/>}
    {o.note&&<p><strong>{o.note}</strong></p>}
    <dl>{terms(o).map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v||'Unknown'}</dd></div>)}</dl>
    <div className="ac-evidence">{!hasGap(o)&&<b>Price sources</b>}
      {!hasGap(o)&&feeSources(o).map(r=><div key={r.provider}><Source row={r}/><span>{price(r)}{r===o&&o.termSources?.some(s=>s.fields.includes('activation'))?'':' · Activation '+fee(r.activation,r)}</span></div>)}
      <RuleSources row={o}/>
      {o.ruleSource&&<a target="_blank" rel="noopener noreferrer" href={o.ruleSource}>Additional firm rules ↗</a>}
      {o.stageSource&&<div><a target="_blank" rel="noopener noreferrer" href={o.stageSource}>Funded stage ↗</a></div>}
    </div>
    {(o.profile||catalogRoute(root+o.firmId+'/'))&&<a href={root+o.firmId+'/'}>Read the {o.firm} guide →</a>}
  </div>
}
function SideBySide({rows,toggle}:{rows:Offer[];toggle:(o:Offer)=>void}){
  const facts=rows.map(terms)
  return <div className="ac-panel">
    <div className="ac-heading"><h3>Selected accounts</h3><span>{rows.length} of 3</span></div>
    {rows.length===1&&<p>Choose another account below to compare terms.</p>}
    {unique(rows.map(o=>o.currency)).length>1&&<p>Different fee currencies. No exchange rates applied.</p>}
    <div className="ac-grid" style={{gridTemplateColumns:'repeat('+rows.length+', minmax(0,1fr))'}}>
      {rows.map(o=><div key={o.id}><button onClick={()=>toggle(o)} aria-label={'Remove '+o.firm+' '+o.plan}>Remove ×</button><b>{o.firm}</b><span>{o.plan} {o.variant}</span></div>)}
      {facts[0].flatMap(([label],i)=>[<strong key={'h'+i}>{label}</strong>,...rows.map((o,j)=><div key={o.id+i}>{facts[j][i][1]||'Unknown'}</div>)])}
      <strong>Evidence</strong>{rows.map(o=><div key={o.id}><b>{status[o.status]}</b>{feeSources(o).map(r=><span key={r.provider}><Source row={r}/> · {feeValue(r,'price')} · {feeValue(r,'billing')} · Activation {feeValue(r,'activation')}</span>)}<RuleSources row={o}/>{o.note&&<span>{o.note}</span>}</div>)}
    </div>
  </div>
}
function Method(){
  return <details className="ac-method"><summary>How prices are checked · Data sources</summary>
    <p>One option is a distinct plan, size and fee configuration. Related brands are grouped. The size is nominal buying power, not the amount at risk. Prices use the published fee currency. Monthly fees recur. Taxes, extensions, optional extras and discounts can change checkout totals.</p>
    <p>“Entry matches” means two records agree on entry price and any billing and activation terms both supply. “One source” is a directory listing. “TNI source” uses a firm schedule reviewed by TradingNInvestment. “Check price” means sources differ. We show the dated firm schedule first for an exact tier. If only directories disagree, we show “Varies” for the disputed amount. Missing charges stay unknown. Only the separate total cost tool ranks comparable scenarios.</p>
    <p>TradingNInvestment combined, filtered and classified data from <a href={index.providers.mint.url}>PropFirmMint (propfirmmint.com)</a> and <a href={index.providers.vs.url}>PropFirmVS</a> under <a href={index.providers.mint.license}>CC BY 4.0</a>, with additional entries and checks from <a href={index.providers.center.url}>Prop Firm Center</a> and TNI research. Dates are source snapshots. Check current rules and availability with the firm.</p>
    <p>{index.profiled} of the {index.profileTotal} firm guides have sized offers here. The other guides cover different pricing models or earlier brands.</p>
    {index.profileOnly.map(({id,name})=>{
      const info=index.otherModels.find(x=>x.id===id)
      return <p key={id}><a href={root+id+'/'}>{name}</a> · {info?.text} {info&&<a href={info.source} target="_blank" rel="noopener noreferrer">Source ↗</a>}</p>
    })}
    <a href={index.url} download>Download all account options and sources (JSON) ↓</a>
  </details>
}
let cache:Offer[]|undefined
const pageSize=20
export function AccountCatalog({query,f,change,clear}:{query:string;f:OfferFilters;change:(f:OfferFilters)=>void;clear:()=>void}){
  const [rows,save]=useState(cache)
  const [failed,fail]=useState(false)
  const [retry,again]=useState(0)
  const [take,show]=useState(pageSize)
  const [picked,pick]=useState<Offer[]>([])
  const [pickBox,setPickBox]=useState<HTMLInputElement|null>(null)
  const [showCompare,setShowCompare]=useState(false)
  const compareRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!picked.length)setShowCompare(false)
  },[picked.length])
  useEffect(()=>{
    if(showCompare)compareRef.current?.scrollIntoView({block:'start'})
  },[showCompare])
  useEffect(()=>{
    if(cache){save(cache);return}
    const controller=new AbortController()
    const load=async()=>{
      const embedded=document.getElementById('tni-preview-options')
      if(embedded)return JSON.parse(embedded.textContent||'')
      const res=await fetch(index.url,{signal:controller.signal})
      if(!res.ok)throw Error()
      return res.json()
    }
    fail(false)
    load().then(data=>{
      if(controller.signal.aborted)return
      if(data.asOf!==index.asOf||data.options.length!==index.optionCount)throw Error()
      cache=data.options;save(cache)
    }).catch(()=>{if(!controller.signal.aborted)fail(true)})
    return ()=>controller.abort()
  },[retry])
  useEffect(()=>show(pageSize),[query,f])
  const filtered=useMemo(()=>rows?.filter(o=>
    (!f.brand||o.firmId===f.brand)&&(!f.tier||Number(f.tier)===o.size)&&(!f.unit||o.currency===f.unit)&&
    (!f.asset||(o.markets||'unknown').split('|').includes(f.asset))&&(!f.path||(o.model||'Unknown')===f.path)&&
    (!f.funding||(o.funding||'unknown')===f.funding)&&(!f.loss||lossType(o)===f.loss)&&
    (!f.cycle||feeSources(o).every(r=>!r.billing||r.billing===f.cycle)&&feeSources(o).some(r=>r.billing===f.cycle))&&(!f.proof||(f.proof==='direct'?direct(o):f.proof===o.status))&&
    (!f.activation||(f.activation==='unknown'?o.activation==null:o.status!=='conflict'&&(f.activation==='zero'?o.activation===0:(o.activation??0)>0)))&&
    (!query||matchesOffer(o,query,labels(o),size(o.size)))
  )||[],[rows,f,query])
  if(failed)return <p role="alert">The price list could not load. <button onClick={()=>again(v=>v+1)}>Try again</button></p>
  if(!rows)return <p role="status">Loading account sizes and fees…</p>
  const field=(k:keyof OfferFilters,label:string,options:string[][],all:string)=><label>{label}
    <select value={f[k]} onChange={e=>change({...f,[k]:e.target.value})}>
      <option value="">{all}</option>{options.map(([key,v])=><option key={key} value={key}>{v}</option>)}
    </select></label>
  const firms=unique(filtered.map(o=>o.firmId)).length
  const toggle=(o:Offer)=>pick(prev=>prev.includes(o)?prev.filter(r=>r!==o):[...prev,o].slice(0,3))
  const quick=(key:keyof OfferFilters,val:string,label:string)=><button aria-pressed={f[key]===val} onClick={()=>change({...f,[key]:f[key]===val?'':val})}>{label}</button>
  const conflict=filtered.filter(x=>x.status==='conflict').length
  const checked=filtered.filter(direct).length
  const concordant=filtered.filter(o=>o.status==='matched'&&!direct(o)).length
  const active=!!(query||Object.values(f).some(Boolean))
  return <section className="ac-catalog" aria-label="Account options">
    <div className="ac-heading"><h2 aria-live="polite">{fmt(filtered.length)} account {filtered.length===1?'option':'options'} <span>· {firms} {firms===1?'firm':'firms'}</span></h2>
      {active?<button onClick={clear}>Clear filters ×</button>:<span>{dateLabel(index.asOf)}</span>}</div>
    <p>Compare up to three accounts. Entry + activation uses one purchase or the first month and assumes you pass on the first try. Extra fees and renewals are excluded.</p>
    {filtered.some(o=>o.activation==null)&&<p role="status">{fmt(filtered.filter(o=>o.activation==null).length)} with unknown activation fees. We exclude these options from cost totals.</p>}
    <div className="ac-filters">
      {field('brand','Firm',[...index.firms].sort((a,b)=>a.name.localeCompare(b.name)).map(r=>[r.id,r.name+' ('+r.count+')']),'All firms')}
      {field('asset','Market',Object.entries(markets),'All markets')}
      {field('tier','Account size',[...new Set(rows.map(r=>r.size))].sort((a,b)=>a-b).map(n=>[String(n),size(n)]),'All sizes')}
      {field('path','Account type',unique(rows.map(o=>o.model||'Unknown')).sort().map(v=>[v,v]),'All types')}
    </div>
    <details className="ac-more" open={!!(f.funding||f.loss||f.cycle||f.unit||f.proof||f.activation)}>
      <summary>Billing, funding model, drawdown and sources</summary>
      <div className="ac-filters">
      {field('cycle','Billing',[['one-time','One-time'],['monthly','Monthly']],'All cycles')}
      {field('unit','Fee currency',unique(rows.map(r=>r.currency)).sort().map(v=>[v,v]),'All currencies')}
      {field('activation','Activation',[['zero','No fee'],['paid','Fee applies'],['unknown','Unknown']],'All fees')}
      {field('funding','Funded stage',Object.entries(stages),'All models')}
      {field('loss','Drawdown',[['eod','End of day'],['intraday','Intraday'],['static','Static'],['other','Other or unknown']],'All methods')}
      {field('proof','Entry price',[['direct','TNI checked'],['matched','Two sources agree'],['listed','One source'],['conflict','Check price']],'All sources')}
      </div>
    </details>
    <div className="ac-shortcuts">{quick('proof','conflict','Check price')}{quick('tier','50000','50K')}{quick('path','Direct / instant','Instant')}{quick('activation','zero','No activation fee')}{quick('cycle','one-time','One-time fee')}</div>
    <div className="ac-summary"><span><b>{fmt(checked)}</b> TNI checked</span><span><b>{fmt(concordant)}</b> other matches</span><span><b>{fmt(filtered.length-checked-concordant-conflict)}</b> single source</span><span><b>{fmt(conflict)}</b> check price</span></div>
    <p className="ac-caption">Entry and activation fees are separate. “Other matches” counts entry fees that agree across directories without a TNI check.</p>
    <Method/>
    <div ref={compareRef} className="ac-anchor">{picked.length>0&&showCompare&&<SideBySide rows={picked} toggle={toggle}/>}</div>
    {filtered.length===0?<div className="ac-empty"><b>No accounts match these filters.</b> <button onClick={clear}>Show all accounts</button></div>:<>
      <div className="ac-row ac-columns" aria-hidden="true"><span/><span>Firm and plan</span><span>Size</span><span>Entry fee</span><span>Activation</span><span>Price evidence</span></div>
      {filtered.slice(0,take).map(o=><div key={o.id} className="ac-entry">
        <label className="ac-pick"><input type="checkbox" checked={picked.includes(o)} disabled={picked.length===3&&!picked.includes(o)}
          onChange={e=>{setPickBox(e.currentTarget);toggle(o)}} aria-label={'Compare '+o.firm+' '+o.plan+' '+(o.variant||'')+' '+size(o.size)}/></label>
        <details><summary className="ac-row"><span/><span className="ac-name"><b>{o.firm}</b><small>{o.plan}{o.variant?' · '+o.variant:''}</small></span>
          <span className="ac-size">{size(o.size)}</span><span className="ac-price">{listedFee(o,'price')}{o.promotional&&<small>First purchase</small>}</span>
          <span className="ac-act"><small>Activation </small>{listedFee(o,'activation')}</span>
          <span className="ac-badge" data-state={o.status}>{status[o.status]}</span></summary>
          <Details row={o}/>
        </details>
      </div>)}
      <div className="ac-next"><span>Showing {fmt(Math.min(take,filtered.length))} of {fmt(filtered.length)}</span>
        {take<filtered.length&&<button onClick={()=>show(n=>n+pageSize)}>Show {Math.min(pageSize,filtered.length-take)} more ↓</button>}
        <a href="#fa-response">Back to filters ↑</a>
      </div>
    </>}
    {picked.length>0&&<ComparisonPrompt local names={picked.map(o=>o.firm+' '+size(o.size))} limit={3} trigger={pickBox}
      expanded={showCompare&&!pickBox} clear={()=>pick([])}
      action={showCompare&&!pickBox?'Hide comparison':picked.length===1?'View account':'Compare '+picked.length}
      compare={()=>{
        if(showCompare&&pickBox)compareRef.current?.scrollIntoView({block:'start'})
        else setShowCompare(!showCompare)
        setPickBox(null)
      }}/>}
  </section>
}

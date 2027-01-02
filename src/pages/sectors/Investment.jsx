import {EtfLink,EtfStudies,EtfDirectory,etfResearch} from "./spy/EtfStudies"
import {hasStudy} from './study/registry'
import {StudyContext as GuideState} from './spy/context'
import {useState,useId,useContext,useEffect} from 'react'
import {bases,investmentOutcome,initialInvestment,comparisonMetrics} from './investment.mjs'
import InvestmentShare from './InvestmentShare.jsx'
import './investment.css'
import {GrowthFigure} from './study/UtilitiesGrowth'

const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const exact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const date=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
const percent=n=>(n>0?'+':'')+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'%'
const parse=s=>/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(s)?Number(s):NaN

export function PairedResults({metrics}){
 return <div className="ti-results ti-pairs" aria-live="polite" aria-atomic="true">
  {metrics.map(({key,label,zero,rows})=><div key={key} className="ti-metric" data-metric={key} role="group" aria-label={label}>
   <div className="ti-caption">{label}</div>
   {!rows.length?<div className="ti-short">Under 1 year</div>:rows.map(({ticker,text,value,color,left,width})=>
    <div className="ti-fund" key={ticker} style={{'--ti-fund':color}}>
     <div className="ti-figures"><b>{ticker}</b><strong data-loss={value<0}>{text}</strong></div>
     <div aria-hidden="true" className="ti-track">
      <i style={{left:left+'%',width:width+'%'}}/>
      {zero>0&&<em style={{left:zero+'%'}}/>}
     </div>
    </div>
   )}
  </div>)}
 </div>
}

export function createInvestment({symbol,name,slug,benchmark='SPY'},history){
 const peers=history.filter(r=>r.benchmarkRates||r.spyRates).map(row=>({...row,rates:row.benchmarkRates??row.spyRates}))
 const spyHistory=peers.length?peers:null
 const years=[...history].reverse()
 const first=history[0].year,latest=history.at(-1).year
 const lastFull=history.findLast(r=>!r.partial).year
 const initial=initialInvestment(history)
 const periods=[1,3,5,10,15,20,30,40,50].filter(n=>n<=lastFull-first+1)
 return function Investment({explore,spyFrom,embedded=false,method,onMethod,edit}){
  const [{raw:localRaw,start,end,basis:localBasis},change]=useState(()=>(embedded||['XLC','XLU'].includes(symbol))&&typeof location!=='undefined'?initialInvestment(history,location.search):initial)
  const raw=edit?.raw??localRaw
  const ctx=useContext(GuideState)
   const sync=!embedded&&symbol==='SPY'&&ctx?.selection
   useEffect(()=>{if(sync)change(p=>({...p,raw:String(sync.amount)}))},[sync?.amount])
   useEffect(()=>{if(sync)change(p=>({...p,start:sync.start,end:sync.end}))},[sync?.start,sync?.end])
   const basis=method ? bases.findIndex(row=>row.id===method) : localBasis
  const [editing,focus]=useState(false)
  const id=useId()
  const amount=parse(raw)
  const result=symbol==='XLU'&&amount>1e9?null:investmentOutcome(history,amount,start,end)?.[basis]
  useEffect(()=>{
   if(symbol!=='XLU'||embedded||!result||!edit)return
   const state=new URL(location.href)
   if(!state.hash.endsWith('-return'))return
   for(const [key,value] of Object.entries({amount,start,end,basis:bases[basis].id}))state.searchParams.set(key,value)
   window.history.replaceState(window.history.state,'',state)
  },[amount,start,end,basis,symbol,embedded,method,!!result])
  const spy=spyHistory&&result?investmentOutcome(spyHistory,amount,start,end)?.[basis]:null
  const length=end-start+1
  const range=start===first&&end===latest?'all':end<=lastFull&&periods.includes(length)?String(length):'custom'
  const link=destination=>({
   href:'#'+symbol.toLowerCase()+'-'+destination,
   onClick:e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    explore?.(destination,{amount,begin:result.begin,through:result.through,partial:end>lastFull,basis:bases[basis].name})
   }
  })
  const patch=values=>{
    if(edit&&values.raw!=null)edit.update(values.raw)
    change(previous=>({...previous,...values}))
    if(!sync)return
    const {raw,...dates}=values
    if(raw!=null&&parse(raw)>=.01&&parse(raw)<=1e9)ctx.set({amount:parse(raw)})
    if(dates.start&&dates.end&&dates.end<=lastFull)ctx.set({start:dates.start,end:dates.end})
   }
  function chooseRange(value){
   if(value==='all')return patch({start:first,end:latest})
   const n=Number(value)
   const last=Math.max(first+n-1,Math.min(end,lastFull))
   patch({start:last-n+1,end:last})
  }
  const money=n=>amount%1||Math.abs(n)<100?exact.format(n):usd.format(n)
  const metrics=spy?comparisonMetrics(symbol,result,spy,basis,money,percent,benchmark):null
  const basisNote=['Price only, excluding dividends','Dividends reinvested','Dividends reinvested, in '+(start-1)+' dollars'][basis]
  return <div className="tni-invest" role="region" aria-label={symbol+' historical investment calculator'}>
   <div className="ti-head">
    <div className="ti-heading" role="heading" aria-level="3">
     <svg width="19" height="22" viewBox="0 0 20 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="1" y="1" width="18" height="22" rx="3"/><path d="M5 6h10M5 11h1m4 0h.1m4 0h1M5 15h1m4 0h.1m4 0h1M5 19h1m4 0h5"/></svg>
     {symbol==='XLU'?'Growth of your investment':symbol+' investment calculator'}
    </div>
    <div className="ti-basis" role="radiogroup" aria-label={(symbol==='SPY'||hasStudy(symbol))&&!embedded?"Return type for the calculator, statistics, yearly chart and table":"Calculator return type"}>
     {bases.map(({id:key,name,detail},i)=><label key={key} title={detail}>
      <input type="radio" name={id+'-basis'} value={key} checked={basis===i} onChange={()=>onMethod?onMethod(key):patch({basis:i})}/>
      <span>{name}</span>
     </label>)}
    </div>
    <button type="button" className="ti-reset" aria-label="Reset investment calculator" onClick={()=>{change(initial);edit?.update(initial.raw);onMethod?.(bases[initial.basis].id)}}>
     <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v5h5M3 8a7.4 7.4 0 1 1 .4 5"/></svg>Reset
    </button>
   </div>
   <div className="ti-fields">
    <label>{spyHistory&&symbol!=='NVDA'?'Amount per ETF':'Amount invested'}<span className="ti-cash"><span aria-hidden="true">$</span><input aria-label={spyHistory&&symbol!=='NVDA'?'Amount invested per ETF in dollars':'Amount invested in dollars'} inputMode="decimal" type="text" autoComplete="off" value={editing||!result?raw:amount.toLocaleString('en-US',{maximumFractionDigits:2})} aria-invalid={!result}
      onFocus={e=>{focus(true);e.target.select()}} onBlur={()=>focus(false)} onChange={e=>patch({raw:e.target.value.replace(/[$,\s]/g,'')})}/></span></label>
    <label>Period<select value={range} onChange={e=>chooseRange(e.target.value)}>
      <option disabled value="custom">Custom</option>
      {periods.map(n=><option key={n} value={n}>{n} {n===1?'year':'years'}</option>)}
      <option value="all">All years</option>
    </select></label>
    <label>First year<select value={start} onChange={e=>{const y=+e.target.value;patch({start:y,end:Math.max(y,end)})}}>{years.map(({year})=><option key={year} value={year}>{year}</option>)}</select></label>
    <label>Last year<select value={end} onChange={e=>{const y=+e.target.value;patch({end:y,start:Math.min(y,start)})}}>{years.map(({year,partial})=><option key={year} value={year}>{year}{partial?(symbol==='XLU'?(basis===2?' to Nov':''):' YTD'):''}</option>)}</select></label>
   </div>
   {result?<>{metrics?symbol==='XLU'?<GrowthFigure key={[amount,start,end,basis].join('-')} {...{history,amount,start,end,basis,metrics}}/>:<PairedResults metrics={metrics}/>:<div className="ti-results" aria-live="polite" aria-atomic="true">
    <div><span>{basis===2?'Real ending value':'Ending value'}</span><strong>{money(result.balance)}</strong></div>
    <div><span>{result.gain<0?'Loss':'Gain'}</span><strong data-loss={result.gain<0}>{money(Math.abs(result.gain))}</strong></div>
    <div><span>Return</span><strong data-loss={result.change<0}>{percent(result.change)}</strong></div>
    <div><span>Annualized</span><strong data-loss={result.annual<0}>{result.annual===null?'Under 1 year':percent(result.annual)}</strong></div>
   </div>}
   {!metrics&&spyHistory&&<div className="ti-note">{symbol==='NVDA'?'QQQ comparisons use completed calendar years.':benchmark+' comparisons start in '+spyHistory[0].year+', its first full calendar year.'}</div>}
   <div className="ti-note">{symbol!=='XLU'&&<span>{date(result.begin)} – {date(result.through)}</span>}<span>{basisNote} · Before trading costs and taxes</span></div>
   {!embedded&&<div className="ti-links">{symbol==="SPY"&&<EtfLink ticker={benchmark}/>}
    {result.begin<spyFrom?<span>Daily risk and {benchmark} tools start with {Number(spyFrom.slice(0,4))+1} returns.</span>:<a {...link('compare')}>Compare with {benchmark} <span aria-hidden="true">→</span></a>}
    {result.begin>=spyFrom&&<a {...link('risk')}>View investment risk <span aria-hidden="true">→</span></a>}
   </div>}
   <InvestmentShare interactive={(symbol==='SPY'||hasStudy(symbol))||['PG','AXP','MMM','QQQ','IWM'].includes(symbol)} {...{benchmark,symbol,name,slug,embedded,history,amount,start,end,basis,result,basisNote,metrics,spyHistory}}
    amountText={money(amount)} balanceText={money(result.balance)} gainText={money(Math.abs(result.gain))}
    returnText={percent(result.change)} annualText={result.annual===null?'Under 1 year':percent(result.annual)}
    dates={date(result.begin)+' – '+date(result.through)}/>
   </>
   :<div className="ti-error" role="alert">{symbol==='XLU'&&amount>1e9?'Enter up to $1 billion.':Number.isFinite(amount)&&amount>0?'Return data is incomplete for this period. Choose a different year range.':'Enter a positive amount with up to two decimal places.'}</div>}
  </div>
 }
}

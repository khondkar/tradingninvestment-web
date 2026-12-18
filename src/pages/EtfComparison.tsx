import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { archives,universe as candidates } from './scannerUniverse'
import { objective, formatTarget } from './leveragedTargets'
import { paydayPublication } from '../research/tqqq-payday/publication'
import snapshot from './leveraged-etf-daily-metrics.json'
import saved from './four-etf-metrics.json'
import { scannerResearchProfiles as profiles } from './scannerResearchProfiles'
import { PriceComparison } from './PriceComparison'
import { performanceDate } from './scannerReturns'
import './EtfComparison.css'

type Daily = {price:number|null;changePct:number|null;volume:number|null;sessionDate:string|null;aum:number|null;expenseRatioPct:number|null;fundAsOf:string|null}
type Metric = {aumBillion:number|null;expenseRatioPct:number|null;avgVolumeMillion:number|null;avgVolumePeriod:string|null;lastVolumeMillion:number|null;lastVolumeDate:string|null;asOf:string;sources:string[]}
const daily:Record<string,Daily> = Object.fromEntries(candidates.map(f=>[f.ticker,{
  ...snapshot.funds[f.ticker as keyof typeof snapshot.funds],
  sessionDate:f.date,price:f.price,changePct:f.change,volume:f.volume
}]))
const metrics = saved as Record<string,Metric>
const number = (v:number|null|undefined, suffix='') => v == null || !Number.isFinite(v) ? 'Not available' : `${v.toLocaleString('en-US',{maximumFractionDigits:2})}${suffix}`
const compact = (v:number|null|undefined, money=false) => v == null ? 'Not available' : `${money?'$':''}${Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(v)}`
const colors = ['#1763ce','#087f72','#9256b8','#bb5422']
export default function EtfComparison({tickers,onClose}:{tickers:string[];onClose:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [tab,setTab] = useState('Performance')
  useEffect(()=>{
    const active = document.activeElement as HTMLElement|null
    const overflow = document.body.style.overflow
    dialog.current?.showModal(); document.body.style.overflow='hidden'
    return ()=>{document.body.style.overflow=overflow;active?.focus({preventScroll:true})}
  },[])
  const rows:{label:string;value:(t:string)=>string}[]=[
    {label:'Saved price',value:t=>daily[t]?.price == null?'Not available':`$${number(daily[t].price)}`},
    {label:'Session change',value:t=>number(daily[t]?.changePct,'%')},
    {label:'Price / change session',value:t=>daily[t]?.sessionDate??'Not available'},
    {label:'Assets under management',value:t=>compact(daily[t]?.aum??(metrics[t]?.aumBillion == null?null:metrics[t].aumBillion!*1e9),true)},
    {label:'AUM as of',value:t=>(daily[t]?.aum != null?daily[t].fundAsOf:metrics[t]?.aumBillion != null?metrics[t].asOf:null)??'Not available'},
    {label:'Expense ratio',value:t=>number(daily[t]?.expenseRatioPct??metrics[t]?.expenseRatioPct,'%')},
    {label:'Fee as of',value:t=>(daily[t]?.expenseRatioPct != null?daily[t].fundAsOf:metrics[t]?.expenseRatioPct != null?metrics[t].asOf:null)??'Not available'},
    {label:'Average volume',value:t=>metrics[t]?.avgVolumeMillion == null?'Not available':`${compact(metrics[t].avgVolumeMillion!*1e6)} shares (${metrics[t].avgVolumePeriod??'period unspecified'})`},
    {label:'Average volume as of',value:t=>metrics[t]?.avgVolumeMillion == null?'Not available':metrics[t].asOf},
    {label:'Last-session volume',value:t=>compact(daily[t]?.volume??(metrics[t]?.lastVolumeMillion == null?null:metrics[t].lastVolumeMillion!*1e6))},
    {label:'Volume session',value:t=>(daily[t]?.volume != null?daily[t].sessionDate:metrics[t]?.lastVolumeDate)??'Not available'},
    {label:'Daily objective',value:t=>{const f=objective(t);return f?formatTarget(f.target)+' · '+f.exposure:'Not available'}},
    {label:'Issuer',value:t=>objective(t)?.issuer??'Not available'},
  ]
  return createPortal(<dialog ref={dialog} className="tni-compare-dialog" aria-labelledby="compare-title" onCancel={e=>{e.preventDefault();onClose()}}>
    <header className="tni-compare-header"><button onClick={onClose}>← Back to scanner</button><button aria-label="Close comparison" onClick={onClose}>✕</button></header>
    <div className="tni-compare-body"><p className="tni-compare-eyebrow">TNI / ETF INTELLIGENCE</p><h2 id="compare-title">Compare ETFs</h2><p className="tni-compare-description">{tickers.join(' + ')}</p>
    <div className="tni-compare-tabs" aria-label="Comparison sections">{['Performance','Overview','Sources'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab==='Overview'&&<><p className="tni-compare-note">Saved snapshots · Not live. Dates and average-volume windows can differ. “Not available” does not mean zero.</p>{tickers.length>2&&<p className="tni-compare-scroll-hint">Swipe the table to see every fund →</p>}<div className="tni-compare-table-wrap" tabIndex={0} role="region" aria-label="Fund metrics, scroll horizontally"><table className={`tni-compare-table tni-compare-count-${tickers.length}`}><thead><tr><th scope="col">Fund metrics</th>{tickers.map((t,i)=><th scope="col" key={t}><span style={{color:colors[i]}}>{t}</span><small>{profiles[t]?.name??candidates.find(f=>f.ticker===t)?.name}</small></th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.label}><th scope="row">{r.label}</th>{tickers.map(t=><td key={t}>{r.value(t)}</td>)}</tr>)}</tbody></table></div></>}
    {tab==='Performance'&&<PriceComparison tickers={tickers}/>}
    {tab==='Sources'&&<section className="tni-compare-sources"><h3>Trace the numbers</h3><p>Overview shows the date of each observation. Historical listings have separate price sources and issuer notices.</p><p>Saved on {snapshot.updatedAt}</p><p>Performance uses saved closes through {performanceDate} or the last available archive date. The charts exclude dividends. Older calendar years use TNI research where available.</p>{tickers.map(t=><article key={t}><h4>{t}</h4>{archives[t]?<p>Archived {archives[t].kind} · <a href={archives[t].notice} target="_blank" rel="noreferrer">Issuer notice ↗</a></p>:<p>{objective(t)?'Daily objective from '+objective(t)?.issuer:'Directory listing. Daily objective unavailable.'}</p>}{objective(t)&&<a href={objective(t)?.url} target="_blank" rel="noreferrer">Issuer objective ↗</a>}{candidates.find(f=>f.ticker===t)?.research&&<a href={candidates.find(f=>f.ticker===t)?.research??undefined}>Open {t} research ↗</a>}{['QLD','TQQQ'].includes(t)&&<a href={paydayPublication.path}>82 rolling backtests ↗</a>}<a href={archives[t]?.source??`https://finance.yahoo.com/quote/${encodeURIComponent(t)}/history/`} target="_blank" rel="noreferrer">Historical closes ↗</a>{!archives[t]&&daily[t]?.price != null && <a href={`https://finance.yahoo.com/quote/${encodeURIComponent(t)}/`} target="_blank" rel="noopener noreferrer">Yahoo Finance snapshot provider ↗</a>}{metrics[t]?.sources.map((s,i)=><a key={s} href={s} target="_blank" rel="noopener noreferrer">Metric source {i+1} ↗</a>)}{!metrics[t]&&!daily[t]&&<p>No saved market metrics for this fund.</p>}</article>)}</section>}
    <aside className="tni-compare-risk">Daily leverage resets. Multi-day returns can diverge materially from the stated multiple. Compare objectives, costs and risks before investing.</aside></div>
  </dialog>,document.body)
}

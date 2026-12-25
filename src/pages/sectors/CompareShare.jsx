import {useState,useEffect,useId} from 'react'
import './compareTools.css'
import {date} from '../../components/research/IndexRiskSections'
import {loadLibrary,loadHistory} from '../../research/portfolioArchive'
import {joinPrices} from './FundTickers.jsx'
import library from './indexdata/tickers.json'

const origin='https://tradingninvestment.com'
const titleFor=(loss,amount)=>loss?'Drawdown from peak':'Growth of '+amount.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:amount%1?2:0})
export function CompareShare({slug,amount,chosen,sample,palette,first,last,loss,canEmbed}){
 const [open,toggle]=useState(false),[busy,setBusy]=useState(false),[error,warn]=useState(''),[copied,setCopied]=useState('')
 const id=useId()
 const title=titleFor(loss,amount)+' · '+chosen.join(' vs. ')
 const query=new URLSearchParams({tickers:chosen.join(','),from:first,to:last,amount:String(amount),view:loss?'drawdown':'growth'})
 const url=origin+'/embed/'+slug+'/compare/?'+query
 const code='<iframe src="'+url.replaceAll('&','&amp;')+'" title="'+title+'" width="100%" height="520" style="display:block;border:0;max-width:960px" loading="lazy"></iframe>'
 async function copy(){
  try{await navigator.clipboard.writeText(code);setCopied(code)}
  catch{document.getElementById(id).select();setCopied('manual')}
 }
 async function save(){
  setBusy(true);warn('')
  try{
   const {saveComparison}=await import('./comparePng.mjs')
   await saveComparison({slug,chosen,sample,amount,loss,palette,title:titleFor(loss,amount),period:date(first)+' – '+date(last)})
  }catch{warn('Could not save the chart. Please try again.')}
  finally{setBusy(false)}
 }
 return <div className="ix-share">
  <div className="ix-share-row">
   <a href={origin+'/'+slug+'/#'+chosen[0].toLowerCase()+'-compare'} target="_blank" rel="noopener">
    <img src="/favicon.svg" width="23" height="23" alt="" aria-hidden="true"/>TradingNInvestment
   </a>
   <div>
    <button type="button" onClick={save} disabled={busy}>
     <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2v11m-4-4 4 4 4-4M2 13v4h16v-4"/></svg>
     {busy?'Saving…':'Download PNG'}
    </button>
    <button type="button" aria-label="Embed comparison chart" aria-expanded={open} onClick={()=>{toggle(!open);setCopied('')}}><span aria-hidden="true">{'</>'}</span> Embed</button>
   </div>
  </div>
  {error&&<div role="alert">{error}</div>}
  {open&&(canEmbed?<div className="ix-code">
   <label htmlFor={id}>Embed this comparison</label>
   <div>{chosen.join(' · ')}<br/>{titleFor(loss,amount)} · {date(first)} – {date(last)}</div>
   <textarea id={id} readOnly rows={4} value={code} onFocus={e=>e.target.select()}/>
   <div className="ix-code-actions">
    <button type="button" onClick={copy}>Copy embed code</button>
    <a target="_blank" rel="noopener" href={url}>Preview chart ↗</a>
   </div>
   <span role="status">{copied===code?'Embed code copied.':copied==='manual'?'Copy the selected code manually.':''}</span>
  </div>:<div className="ix-code" role="status">Imported CSV data stays in this browser. Download a PNG or remove imported tickers to embed the interactive chart.</div>)}
 </div>
}

async function loadComparison(data,signal){
 const q=new URLSearchParams(location.search)
 const chosen=(q.get('tickers')??data.profile.symbol+',SPY').split(',')
 const amount=Number(q.get('amount')??10000)
 const loss=q.get('view')==='drawdown'
 if(!(amount>0&&Number.isFinite(amount))||chosen.length>7||chosen[0]!==data.profile.symbol||new Set(chosen).size!==chosen.length)throw Error()
 const included=[data.profile.symbol,'SPY',...data.profile.peers]
 if(chosen.some(t=>!included.includes(t)&&!library.includes(t)))throw Error()
 const levels=new Map()
 const index=chosen.some(t=>!included.includes(t))?await loadLibrary(signal):null
 await Promise.all(chosen.map(async t=>{
  const prices=included.includes(t)?data[t].map(([day,,v])=>[day,v]):(await loadHistory(index,t,signal)).levels
  levels.set(t,new Map(prices))
 }))
 const calendar=data[data.profile.symbol].map(r=>r[0]).filter(d=>(!q.has('from')||d>=q.get('from'))&&(!q.has('to')||d<=q.get('to')))
 const {rows}=joinPrices(calendar,levels,chosen)
 if((q.has('from')&&q.get('from')!==rows[0].date)||(q.has('to')&&q.get('to')!==rows.at(-1).date))throw Error()
 return {chosen,rows,amount,loss}
}

export function CompareEmbed({data,Curve}){
 const [settings,set]=useState(null),[failed,fail]=useState(false)
 useEffect(()=>{
  const c=new AbortController()
  loadComparison(data,c.signal).then(value=>{if(!c.signal.aborted)set(value)}).catch(()=>{if(!c.signal.aborted)fail(true)})
  return ()=>c.abort()
 },[data])
 if(failed)return <p role="alert">This comparison is unavailable. <a href={origin+'/'+data.profile.slug+'/#'+data.profile.key+'-compare'} target="_blank" rel="noopener">Open {data.profile.symbol} research</a></p>
 if(!settings)return <p role="status">Loading comparison…</p>
 const {chosen,rows,amount,loss}=settings
 return <section className="ix-compare-frame">
  <h2>{titleFor(loss,amount)}</h2>
  <div>{date(rows[0].date)} – {date(rows.at(-1).date)} · Dividends reinvested</div>
  <Curve records={rows} amount={amount} keys={chosen} labels={chosen} loss={loss}/>
 </section>
}

import ChartActions from '../../chart-sharing/ChartActions'
import {useState,useEffect,useId} from 'react'
import './compareTools.css'
import {date} from '../../components/research/IndexRiskSections'
import {loadLibrary,loadHistory} from '../../research/portfolioArchive'
import {joinPrices} from './FundTickers.jsx'
import library from './indexdata/tickers.json'

const origin='https://tradingninvestment.com'
const titleFor=(loss,amount)=>loss?'Drawdown from peak':'Growth of '+amount.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:amount%1?2:0})
export function CompareShare({slug,amount,chosen,sample,palette,first,last,loss,canEmbed}){
 const [open,toggle]=useState(false),[copied,setCopied]=useState('')
 const id=useId()
 const title=titleFor(loss,amount)+' · '+chosen.join(' vs. ')
 const query=new URLSearchParams({tickers:chosen.join(','),from:first,to:last,amount:String(amount),view:loss?'drawdown':'growth'})
 const url=origin+'/embed/'+slug+'/compare/?'+query
 const code='<iframe src="'+url.replaceAll('&','&amp;')+'" title="'+title+'" width="100%" height="520" style="display:block;border:0;max-width:960px" loading="lazy"></iframe>'
 async function copy(){
  try{await navigator.clipboard.writeText(code);setCopied(code)}
  catch{document.getElementById(id).select();setCopied('manual')}
 }
 const file=async()=> (await import('./comparePng.mjs')).comparisonPng({slug,chosen,sample,amount,loss,palette,title:titleFor(loss,amount),period:date(first)+' – '+date(last)})
 return <div className="ix-share">
  <div className="ix-share-row">
   <a href={origin+'/'+slug+'/#'+chosen[0].toLowerCase()+'-compare'} target="_blank" rel="noopener">
    <img src="/favicon.svg" width="23" height="23" alt="" aria-hidden="true"/>TradingNInvestment
   </a>
   <div>
    <ChartActions download source={file} title={canEmbed?title:'Portfolio comparison'} embed={!canEmbed}/>
    {canEmbed&&<button type="button" aria-label="Embed comparison chart" aria-expanded={open} onClick={()=>{toggle(!open);setCopied('')}}><span aria-hidden="true">{'</>'}</span> Embed</button>}
   </div>
  </div>
  {open&&canEmbed&&<div className="ix-code">
   <label htmlFor={id}>Embed this comparison</label>
   <div>{chosen.join(' · ')}<br/>{titleFor(loss,amount)} · {date(first)} – {date(last)}</div>
   <textarea id={id} readOnly rows={4} value={code} onFocus={e=>e.target.select()}/>
   <div className="ix-code-actions">
    <button type="button" onClick={copy}>Copy embed code</button>
    <a target="_blank" rel="noopener" href={url}>Preview chart ↗</a>
   </div>
   <span role="status">{copied===code?'Embed code copied.':copied==='manual'?'Copy the selected code manually.':''}</span>
  </div>}
  {!canEmbed&&<small>Imported data stays in this browser. Embed includes only a snapshot of the visible chart.</small>}
 </div>
}

async function loadComparison(data,signal){
 const q=new URLSearchParams(location.search)
 const {symbol,benchmark='SPY'}=data.profile
 const chosen=(q.get('tickers')??[symbol,benchmark].join(',')).split(',')
 const amount=Number(q.get('amount')??10000)
 const loss=q.get('view')==='drawdown'
 if(!(amount>0&&Number.isFinite(amount))||chosen.length>7||chosen[0]!==symbol||new Set(chosen).size!==chosen.length)throw Error()
 const included=[symbol,benchmark,...data.profile.peers,...Object.keys(data.peerPrices?.levels??{})]
 if(chosen.some(t=>!included.includes(t)&&!library.includes(t)))throw Error()
 const levels=new Map()
 const index=chosen.some(t=>!included.includes(t))?await loadLibrary(signal):null
 await Promise.all(chosen.map(async t=>{
  const levelsForPeer=data.peerPrices?.levels[t]
  const prices=levelsForPeer?data.peerPrices.calendar.map((day,i)=>[day,levelsForPeer[i]]):included.includes(t)?data[t].map(([day,,v])=>[day,v]):(await loadHistory(index,t,signal)).levels
  levels.set(t,new Map(prices))
 }))
 const calendar=data[symbol].map(r=>r[0]).filter(d=>(!q.has('from')||d>=q.get('from'))&&(!q.has('to')||d<=q.get('to')))
 const {rows}=joinPrices(calendar,levels,chosen)
 if((q.has('from')&&q.get('from')!==rows[0].date)||(q.has('to')&&q.get('to')!==rows.at(-1).date))throw Error()
 return {chosen,rows,amount,loss,gap:q.get('view')==='gap',monthly:q.get('frequency')==='monthly',overlay:q.get('layout')==='lines'}
}

export function CompareEmbed({data,Curve,StudyFrame}){
 const {profile}=data
 const [settings,set]=useState(null),[failed,fail]=useState(false)
 useEffect(()=>{
  const c=new AbortController()
  loadComparison(data,c.signal).then(value=>{if(!c.signal.aborted)set(value)}).catch(()=>{if(!c.signal.aborted)fail(true)})
  return ()=>c.abort()
 },[data])
 if(failed)return <p role="alert">This comparison is unavailable. <a href={origin+'/'+profile.slug+'/#'+profile.key+'-compare'} target="_blank" rel="noopener">Open {profile.symbol} research</a></p>
 if(!settings)return <p role="status">Loading comparison…</p>
 if(StudyFrame)return <StudyFrame {...settings}/>
 const {chosen,rows,amount,loss}=settings
 return <section className="ix-compare-frame">
  <h2>{titleFor(loss,amount)}</h2>
  <div>{date(rows[0].date)} – {date(rows.at(-1).date)} · Dividends reinvested</div>
  <Curve records={rows} amount={amount} keys={chosen} labels={chosen} loss={loss}/>
 </section>
}

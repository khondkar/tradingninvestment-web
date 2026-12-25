import {useId,useState} from 'react'
import {bases} from './investment.mjs'

export default function InvestmentShare(props){
 const {symbol,slug,amount,start,end,basis,embedded}=props
 const id=useId()
 const [open,toggle]=useState(false)
 const [busy,working]=useState(false)
 const [error,warn]=useState('')
 const [copied,mark]=useState('')
 const origin='https://tradingninvestment.com'
 const article=origin+'/'+slug+'/#'+symbol.toLowerCase()+'-dividend-adjusted-return'
 const query=new URLSearchParams({amount:amount.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:2}),start,end,basis:bases[basis].id})
 const url=origin+'/embed/'+slug+'/investment/?'+query
 const title=symbol+(props.metrics?' vs. SPY':'')+' investment calculator'
 const height=props.metrics?'clamp(448px, 2300px - 265cqw, 740px)':'clamp(360px, 1110px - 110cqw, 575px)'
 const code='<div style="container-type:inline-size;max-width:720px;margin:auto">\n'+
  '  <iframe src="'+url.replaceAll('&','&amp;')+'" title="'+title+'" width="100%" height="'+(props.metrics?740:575)+'" loading="lazy" style="display:block;border:0;height:'+height+'"></iframe>\n'+
  '  <a href="'+article+'" rel="nofollow noopener" target="_blank">'+title+' by TradingNInvestment</a>\n</div>'
 async function copy(){
  try{
   await navigator.clipboard.writeText(code)
   mark(code)
  }catch{
   document.getElementById(id).select()
   mark('manual')
  }
 }
 async function download(){
  working(true)
  warn('')
  try{
   const {saveInvestmentPng}=await import('./investmentPng.mjs')
   await saveInvestmentPng(props)
  }catch{warn('Could not create the PNG. Please try again.')}
  finally{working(false)}
 }
 return <>
  <div className="ti-share">
   <a href={article} className="ti-credit" rel="noopener" target="_blank">
    <img src="/favicon.svg" width="23" height="23" alt="TradingNInvestment logo" aria-hidden="true"/>TradingNInvestment
   </a>
   <div>
    <button type="button" disabled={busy} onClick={download}>
     <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v11m-4-4 4 4 4-4M2 13v4h16v-4"/></svg>
     {busy?'Saving…':'Download PNG'}
    </button>
    {!embedded&&<button type="button" aria-label={'Embed '+title} aria-expanded={open} onClick={()=>{toggle(!open);mark('')}}>
     <span aria-hidden="true">{'</>'}</span> Embed
    </button>}
   </div>
  </div>
  {error&&<div role="alert" className="ti-error">{error}</div>}
  {open&&<div className="ti-code">
   <label htmlFor={id}>Embed the {title} on your website</label>
   <span className="ti-help">Visitors start with your amount, years and return type. They can change all three.</span>
   <textarea id={id} aria-label="Investment calculator embed HTML" rows={4} readOnly value={code} onFocus={e=>e.target.select()}/>
   <div><button type="button" onClick={copy}>Copy embed code</button>
    <a href={url} target="_blank" rel="noopener">Preview calculator ↗</a>
   </div>
   <div role="status">{copied===code?'Embed code copied.':copied==='manual'?'Copy the selected code manually.':''}</div>
  </div>}
 </>
}

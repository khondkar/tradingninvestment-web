import ChartActions from '../../chart-sharing/ChartActions'
import {useId,useState} from 'react'
import {bases} from './investment.mjs'

export default function InvestmentShare(props){
 const {symbol,slug,amount,start,end,basis,embedded}=props
 const id=useId()
 const [open,toggle]=useState(false)
 const [copied,mark]=useState('')
 const origin='https://tradingninvestment.com'
 const query=new URLSearchParams({amount:amount.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:2}),start,end,basis:bases[basis].id})
 const article=origin+'/'+slug+'/'+(symbol==='XLU'?'?'+query:'')+'#'+symbol.toLowerCase()+'-'+bases[basis].id
 const url=origin+'/embed/'+slug+'/investment/?'+query
 const title=symbol+(props.metrics?' vs. '+props.benchmark:'')+' investment calculator'
 const height=symbol==='XLU'?'clamp(1090px, 1610px - 75cqw, 1390px)':props.metrics?'clamp(448px, 2300px - 265cqw, 740px)':'clamp(360px, 1110px - 110cqw, 575px)'
 const code='<div style="container-type:inline-size;max-width:720px;margin:auto">\n'+
  '  <iframe src="'+url.replaceAll('&','&amp;')+'" title="'+title+'" width="100%" height="'+(symbol==='XLU'?1220:props.metrics?740:575)+'" loading="lazy" style="display:block;border:0;height:'+height+'"></iframe>\n'+
  '  <a href="'+article.replaceAll('&','&amp;')+'" rel="nofollow noopener" target="_blank">'+title+' by TradingNInvestment</a>\n</div>'
 async function copy(){
  try{
   await navigator.clipboard.writeText(code)
   mark(code)
  }catch{
   document.getElementById(id).select()
   mark('manual')
  }
 }
 const file=async()=> (await import('./investmentPng.mjs')).investmentPng(props)
 return <>
  <div className="ti-share">
   <a href={article} className="ti-credit" rel="noopener" target="_blank">
    <img src="/favicon.svg" width="23" height="23" alt="TradingNInvestment logo" aria-hidden="true"/>TradingNInvestment
   </a>
   <div>
    <ChartActions source={file} title={title} url={article} download embed={!props.interactive&&!embedded} share={!embedded}/>
    {props.interactive&&!embedded&&<button type="button" aria-label={'Embed '+title} aria-expanded={open} onClick={()=>{toggle(!open);mark('')}}>
     <span aria-hidden="true">{'</>'}</span> Embed
    </button>}
   </div>
  </div>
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

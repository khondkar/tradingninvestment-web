import ChartActions from '../../chart-sharing/ChartActions'
import {slug as originalSlug} from './publication.json'
import {useMemo,useState,useRef} from 'react'
import {altText,drawFan,money,primary} from './fan.mjs'
import original from './mc-meta.json'
import {sourceCsv} from '../../research/leveraged-etf/soxlDownloads'

const site='https://tradingninvestment.com'
export default function Fan({plan,years,block,seed,result,notes,profile}){
 const {symbol='XLF',slug=originalSlug,mc=original,labels,sample}=profile??{}
 const meta={...mc,logo:original.logo}
 const article=site+'/'+slug+'/#'+symbol.toLowerCase()+'-monte-carlo'
 const standard=meta.src
 const [log,setLog]=useState(false),[at,setAt]=useState(null),[open,toggle]=useState(false)
 const [status,setStatus]=useState('')
 const preview=useRef(null),input=useRef(null)
 const opts={stock:profile?.stock,sector:profile?.sector,labels,sample,plan,years,block,seed,result}
 const fixed=primary(opts)&&!log&&(!profile?.defaultSample||sample===profile.defaultSample),alt=altText(opts)
 const src=useMemo(()=>fixed?standard:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawFan(opts,meta.logo,log)),[result,log,sample,fixed])
 const code=useRef(null)
 const [rendered,setRendered]=useState(null)
 const pngHref=fixed?standard:rendered?.src===src?rendered.url:undefined
 const {points}=result,last=points.length-1
 const i=Math.min(last,at??last),now=points[i]
 const readout=[now.label,...['Median','10th','90th','Invested'].map((label,k)=>label+' '+money(now.values[k]))].join(' · ')
 const file='TNI-'+(plan.mix[0]===100?symbol:'portfolio')+'-monte-carlo-'+years+'-year'
 const embedSource=fixed?new URL(meta.src,site).href:src
 const snippet='<figure style="margin:0"><a href="'+article+'"><img src="'+embedSource+'" width="2160" height="1398" alt="'+alt+'" style="display:block;width:100%;height:auto"></a><figcaption>Source: <a href="'+article+'">TradingNInvestment · '+symbol+' Monte Carlo simulation</a></figcaption></figure>'
 async function copy(){
  try{await navigator.clipboard.writeText(snippet);setStatus('Copied')}
  catch{code.current.focus();code.current.select();setStatus('Code selected. Press Ctrl+C to copy.')}
 }
 function preparePng(event){
  if(fixed)return
  try{
   const canvas=document.createElement('canvas')
   canvas.width=2160;canvas.height=1398
   canvas.getContext('2d').drawImage(event.currentTarget,0,0,2160,1398)
   setRendered({src,url:canvas.toDataURL('image/png')})
  }catch{setStatus('Image is loading. Try Download PNG again.')}
 }
 const csvHref=useMemo(()=>{
  const data=sourceCsv([['Month','10th percentile','25th percentile','Median','75th percentile','90th percentile','Invested','Setup'],
   ...points.map(({values:v,quartiles:q},m)=>[m,...[v[1],q[0],v[0],q[1],v[2],v[3]].map(n=>+n.toFixed(6)),m?'':notes])],slug)
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(data)
 },[result,notes])
 return <figure className="mc-figure" data-no-chart-share="" data-tni-chart="Monte Carlo portfolio paths">
  <div className="mc-plot">
   <img onLoad={preparePng} src={src} alt={alt} width="2160" height="1398"/>
   <div className="mc-hit" onPointerMove={e=>{
    if(e.pointerType==='mouse'){const rect=e.currentTarget.getBoundingClientRect();setAt(Math.max(0,Math.min(last,Math.round((e.clientX-rect.left)*last/rect.width))))}
   }} onPointerLeave={()=>setAt(null)}>
    {at!==null&&<i style={{left:i/last*100+'%'}}/>}
    <input ref={input} aria-label="Inspect simulated monthly balances" type="range" min={0} max={last} value={i} aria-valuetext={readout} onChange={e=>setAt(+e.target.value)} onBlur={()=>setAt(null)}/>
   </div>
  </div>
  <div className="mc-controls">
   <a className="mc-main" download={file+".png"} href={pngHref}>{pngHref?"Download PNG ↓":"Preparing PNG…"}</a>
   <ChartActions source={pngHref || (async()=>{throw Error('PNG still rendering')})} title={symbol+' · '+years+'-year Monte Carlo simulation'} url={article}/>
   <button type="button" aria-label="Embed Monte Carlo chart" aria-expanded={open} onClick={()=>{toggle(!open);setStatus('')}}>{'</> Embed'}</button>
   <a download={file+".csv"} href={csvHref}>CSV ↓</a>
   <button type="button" onClick={()=>preview.current.showModal()}>Enlarge ↗</button>
   <button type="button" aria-pressed={log} onClick={()=>{setLog(!log);setStatus('')}}>{log?'✓ Log scale':'Log scale'}</button>
  </div>
  {open&&<div className="mc-embed">
   <b>Embed this chart</b>
   <p>{fixed?'Use this code to display the original '+symbol+' chart and its source.':'This code includes your custom chart and links back to the '+symbol+' study.'}</p>
   <textarea ref={code} readOnly rows={3} aria-label="Monte Carlo embed code" value={snippet} onFocus={e=>e.currentTarget.select()}/>
   <button type="button" onClick={copy}>Copy code</button> <span role="status">{status}</span>
  </div>}
  <figcaption aria-live="off">{readout}</figcaption>
  <dialog className="mc-zoom" ref={preview} onClick={e=>{if(e.target===preview.current)preview.current.close()}}>
   <form method="dialog"><button aria-label="Close enlarged chart">Close ×</button></form><img loading="lazy" src={src} alt={alt}/>
  </dialog>
 </figure>
}

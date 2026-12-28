import ChartActions from '../../chart-sharing/ChartActions'
import {useState,useRef} from 'react'
import {chartFile} from '../../chart-sharing/export'
import publication from './publication.json'
const icon='/favicon.svg'
import {usd,pct,date,palette,data,end,amountValue} from './math.mjs'
export function save(file){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function Tools({name,title,note='Source · ChartExchange   /   TradingNInvestment calculations',selector}){
 const ref=useRef(),[busy,setBusy]=useState(false),[code,show]=useState(''),[error,err]=useState(false)
 const source=()=>chartFile(selector?ref.current.parentNode.querySelector(selector):ref.current.previousElementSibling,{url:'https://tradingninvestment.com'+publication.path,fileName:'TNI-SPCX-'+name+'.png',title,note})
 async function go(embed){
   if(embed&&code){show('');return}
   err(false);setBusy(true)
   try{
    const file=await source()
    if(!embed)save(file)
    else {const r=new FileReader();r.onload=()=>show('<a href="https://tradingninvestment.com'+publication.path+'"><img alt="'+title.replaceAll('&','&amp;').replaceAll('"','&quot;')+'" style="max-width:100%;height:auto" src="'+r.result+'"></a>');r.readAsDataURL(file)}
   }catch(e){err(true);console.error(e)}finally{setBusy(false)}
 }
 return <div className="s-tools" ref={ref}><div><span><img alt="TradingNInvestment logo" src={icon} width="22" height="22"/>TradingNInvestment</span>
 <button type="button" disabled={busy} onClick={()=>go(false)} data-png={name}><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2"><path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/></svg>{busy?'Preparing…':'Download PNG'}</button>
 <ChartActions title={title} source={source}/>
 <button type="button" disabled={busy} aria-expanded={!!code} onClick={()=>go(true)}>&lt;/&gt; Embed</button></div>
 {error&&<div role="alert">Export unavailable. Try again with the chart in view.</div>}
 {code&&<label>Static chart HTML · Select and copy to embed this snapshot.<textarea readOnly rows="2" onFocus={e=>e.target.select()} value={code}/></label>}</div>
}
export function Cash({value,set,label="Amount invested"}){
 const [edit,focus]=useState(false)
 return <label>{label}<span className="ti-cash"><span>$</span><input inputMode="decimal" aria-label={label} value={!edit&&amountValue(value)?Number(value).toLocaleString('en-US',{maximumFractionDigits:2}):value} onFocus={e=>{focus(true);e.target.select()}} onBlur={()=>focus(false)} onChange={e=>set(e.target.value.replace(/[,$\s]/g,''))}/></span></label>
}
export function Dates({a,b,change,limit=end}){
 const choose=(v,first)=>{const n=+v.target.value;change(first?n:Math.min(n-1,a),first?Math.max(n+1,b):n)}
 return <>{['Buy at close','End date'].map((label,j)=><label key={label}>{label}<select value={j?b:a} onChange={e=>choose(e,!j)}>{data.slice(j,limit+j).map(({i})=><option value={i} key={i}>{date(i,false)}</option>)}</select></label>)}</>
}
export function Table({cols,rows,label}){
 return <div className="s-scroll"><table aria-label={label}><thead><tr>{cols.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=>j?<td key={j}>{v}</td>:<th key={j} scope="row">{v}</th>)}</tr>)}</tbody></table></div>
}
export function Tone({n}){return <b className={n>=0?'s-up':'s-down'}>{pct(n)}</b>}
export function Lines({series,names,title,start=0,loss=false,simulation=false,detail,filename,source}){
 const [cursor,point]=useState(null)
 const N=series[0].length, i=Math.min(cursor??N-1,N-1)
 const value=v=>loss?pct(v):usd(v,Math.abs(v)<100?2:0)
 const all=series.flat(),hi=Math.max(...all),lo=Math.min(...all),pad=(hi-lo||1)*.06
 const top=loss?0:hi+pad,bottom=lo-pad
 const x=j=>5+790*j/(N-1),y=v=>6+208*(top-v)/(top-bottom)
 const path=arr=>arr.map((v,j)=>x(j).toFixed(2)+','+y(v).toFixed(2)).join(' ')
 const t=n=>simulation?'Day '+n:date(start+n,false)
 const at=e=>{const rect=e.currentTarget.getBoundingClientRect();point(Math.min(N-1,Math.max(0,Math.round((N-1)*(e.clientX-rect.left)/rect.width))))}
 return <><div className="s-plot">
 <div className="s-plot-label">{detail}</div>
 <div className="s-key"><strong>{t(i)}</strong>{names.map((k,j)=><span key={k} style={{color:palette[j]}}>{k} <b>{value(series[j][i])}</b></span>)}</div>
 <div className="s-area"><div className="s-scale">{[top,(bottom+top)/2,bottom].map(n=><span key={n}>{value(n)}</span>)}</div>
 <svg viewBox="0 0 800 220" preserveAspectRatio="none" role="slider" aria-label={title} tabIndex={0} aria-valuemax={N-1} aria-valuemin={0} aria-valuenow={i} aria-valuetext={t(i)+' '+series.map((a,j)=>names[j]+' '+value(a[i])).join(' ')}
 onPointerMove={at} onPointerDown={at} onPointerLeave={()=>point(null)} onBlur={()=>point(null)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();point(e.key==='Home'?0:e.key==='End'?N-1:Math.max(0,Math.min(N-1,i+(e.key==='ArrowLeft'?-1:1))))}}}>
 {[6,58,110,162,214].map(j=><path key={j} d={'M0 '+j+'H800'} stroke="#d7d9cf" strokeWidth="1"/>)}
 {simulation&&<polygon points={path(series[0])+' '+path(series[2]).split(' ').reverse().join(' ')} fill="#137d7022"/>}
 {!simulation&&series.length===1&&<polygon points={'5,'+y(0)+' '+path(series[0])+' 795,'+y(0)} fill="#04776922"/>}
 {series.map((arr,j)=><polyline key={names[j]} points={path(arr)} stroke={palette[j]} strokeWidth={j?2:2.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" fill="none"/>)}
 <path d={'M'+x(i)+' 0V220'} stroke="#657780" strokeDasharray="4 4"/>
 {series.map((arr,j)=><circle key={j} cx={x(i)} cy={y(arr[i])} r="5" fill={palette[j]} stroke="white"/>)}</svg></div>
 <div className="s-horizontal">{[...new Set([0,Math.floor((N-1)/2),N-1])].map(j=><span key={j}>{t(j)}</span>)}</div></div>
 <Tools title={title} name={filename} note={source}/></>
}
export function Bars({rows,title,name,source,caption}){
 const m=Math.max(...rows.map(r=>Math.abs(r[1])),.00001)
 return <><div className="s-plot"><div className="s-plot-label">{caption}</div>
 {rows.map(([text,n])=><div className="s-row" key={text}><span>{text}</span><div><i style={{background:n<0?'#bd513e':'#077865',left:50+Math.min(0,n/m*50)+'%',width:Math.abs(n/m*50)+'%'}}/></div><Tone n={n}/></div>)}</div>
 <Tools title={title} name={name} note={source}/></>
}

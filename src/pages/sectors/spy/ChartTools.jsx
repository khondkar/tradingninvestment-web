import mark from '../../../../public/favicon.svg?raw'
import {useEffect,useId,useRef,useState} from 'react'
import {navy,ink,teal} from './study.mjs'

export function Icon({name,size=18}){
 const d={
  drop:'M5 9l7 7 7-7',right:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6 6-6-6 6-6',
  edit:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',calendar:'M4 6h16v14H4zM4 10h16M8 4v4m8-4v4',
  menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
  chart:'M3 3v17h18M6 15l4-5 4 3 7-8',link:'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
  info:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 11v5m0-9v.5',
  grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  layers:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7'
 }
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d[name]}/></svg>
}
export function useDismiss(open,close){
 const el=useRef(null)
 useEffect(()=>{
  if(!open)return
  const outside=e=>{if(!el.current?.contains(e.target))close()}
  const esc=e=>{if(e.key==='Escape'){close();el.current?.querySelector('button')?.focus({preventScroll:true})}}
  document.addEventListener('keydown',esc)
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  return ()=>{document.removeEventListener('keydown',esc);document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside)}
 },[open,close])
 return el
}
export function SaveCSV({rows,file,children,symbol='SPY'}){
 const fileText=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 return <a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(fileText)} download={symbol+'-'+file+'.csv'}><Icon name="download" size={16}/>{children??'CSV'}</a>
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function exportChart(svg,title,note,source){
 const copy=svg.cloneNode(true)
 const legend=copy.querySelector('[data-export-view]')
 if(legend){
  copy.setAttribute('viewBox',legend.dataset.exportView)
  legend.removeAttribute('display')
 }
 const box=copy.viewBox.baseVal
 const width=1024,height=width*box.height/box.width
 for(const el of copy.querySelectorAll('[data-cursor]'))el.remove()
 for(const attr of ['class','style','role','tabindex','aria-valuenow','aria-valuetext','aria-valuemin','aria-valuemax','aria-label'])copy.removeAttribute(attr)
 copy.setAttribute('font-family','Arial, sans-serif')
 copy.setAttribute('x','48');copy.setAttribute('y','141')
 copy.setAttribute('width',width);copy.setAttribute('height',height)
 const outH=Math.ceil(225+height)
 const id='spy'+Math.random().toString(36).slice(2)
 let chart=new XMLSerializer().serializeToString(copy)
 for(const e of copy.querySelectorAll('[id]'))chart=chart.replaceAll('id="'+e.id+'"','id="'+id+e.id+'"').replaceAll('url(#'+e.id+')','url(#'+id+e.id+')')
 const label=(x,y,size,weight,text,color)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'">'+esc(text)+'</text>'
 return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(title+' · '+note)+'" width="1120" height="'+outH+'" viewBox="0 0 1120 '+outH+'" style="max-width:100%;height:auto" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="white"/>'+
 label(48,62,Math.min(36,1720/title.length),700,title,navy)+label(48,106,Math.min(22,1680/note.length),500,note,ink)+chart+
 '<path d="M48 '+(outH-67)+'H1072" stroke="#cfdde0"/>'+footerLogo(outH-33)+label(93,outH-25,21,700,'TradingNInvestment',navy)+
 '<text x="1072" y="'+(outH-25)+'" text-anchor="end" fill="'+ink+'" font-size="18">'+esc(source)+'</text></svg>'
}
function footerLogo(y){
 const k='logo'+Math.random().toString(36).slice(2)
  return '<g transform="translate(48 '+(y-17)+') scale(.53)">'+mark.slice(mark.indexOf('<defs>'),mark.indexOf('</svg>')).replaceAll('id="','id="'+k).replaceAll('url(#','url(#'+k)+'</g>'
}
async function png(markup,file,symbol){
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup)
 await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=2240;canvas.height=2*img.naturalHeight
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=symbol+'-'+file+'.png';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export function ChartTools({plot,rows,file,symbol='SPY',title,note,frame,source='Yahoo Finance · Annual returns',children}){
 const [embed,setEmbed]=useState(''),[msg,status]=useState('')
 const field=useRef(null),id=useId()
 const [live,mode]=useState(false)
 const code=live&&frame?'<iframe src="'+esc(frame.url)+'" title="'+esc(title)+'" width="100%" height="'+(frame.height??520)+'" style="border:0;max-width:960px" loading="lazy"></iframe>':embed
 const create=()=>exportChart(plot.current,title,note,source)
 useEffect(()=>{setEmbed('');status('')},[title,note,frame?.url,file])
 async function download(){try{await png(create(),file,symbol)}catch{status('PNG unavailable. Try the SVG embed.')}}
 async function copy(){
  try{await navigator.clipboard.writeText(code);status('Copied')}
  catch{field.current.select();status('Selected. Copy the code to continue.')}
 }
 return <div className="sr-out">
  <div className="sr-row"><div className="sr-method">{children}</div>
   <div className="sr-files"><SaveCSV symbol={symbol} file={file} rows={rows}/><button onClick={download}><Icon name="download" size={16}/>PNG</button>
    <button aria-expanded={!!embed} aria-controls={id} onClick={()=>{setEmbed(embed?'':create());status('')}}><Icon name="code" size={17}/>Embed</button></div>
  </div>
  {embed&&frame&&<div className="sp-embed"><button aria-pressed={!live} onClick={()=>{mode(false);status('')}}>Static SVG</button><button aria-pressed={live} onClick={()=>{mode(true);status('')}}>Interactive iframe</button><a href={location.protocol==='file:'?'./SPY.html?embed=compare&'+frame.query:frame.url} target="_blank" rel="noopener">Preview interactive chart ↗</a></div>}
  {embed&&<div className="sr-snippet" id={id}><label>{live&&frame?'Interactive chart · Hosted version':'Responsive SVG · Current selection'}<textarea ref={field} readOnly rows={2} value={code} onFocus={e=>e.target.select()}/></label><button onClick={copy}>Copy code</button></div>}
  {msg&&<span role="status">{msg}</span>}
 </div>
}

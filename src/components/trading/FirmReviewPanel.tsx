import {useEffect,useRef,useState} from 'react'
import {dateLabel,root} from './fundedDirectory'
import {analyses,analysisFor,reviewIds} from './firmAnalysis'
import type {ReviewCase,FirmAnalysis} from './firmAnalysis'
import './FirmAnalysis.css'

export function ReviewLinks({compact=false}:{compact?:boolean}){
  return <div className={'fa-analysis-links'+(compact?' compact':'')} role="navigation" aria-label="TNI firm reviews">
    <strong>Firm reviews</strong>
    {reviewIds.map(id=><a key={id} id={'review-link-'+id} href={root+id+'/'} aria-label={analyses[id].name+' review'}>{analyses[id].name} <span aria-hidden="true">↗</span></a>)}
  </div>
}

const amount=(v:number)=>'$'+v.toLocaleString('en-US',{maximumFractionDigits:2})
const colors=['#00816f','#325fbe']
function renderChart(review:FirmAnalysis,item:ReviewCase){
  const canvas=document.createElement('canvas')
  canvas.width=1920
  canvas.height=1120
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.scale(2,2)
  ctx.fillStyle='white'
  ctx.fillRect(0,0,960,560)
  function write(text:string,x:number,y:number,size:number,weight:number,color='#10283e',width=866){
    ctx!.fillStyle=color
    ctx!.font=weight+' '+size+'px Arial, sans-serif'
    ctx!.fillText(text,x,y,width)
  }
  write(review.name+'  /  '+review.scope,46,53,20,700,'#007260')
  write(review.question,46,105,36,700)
  write(item.answer,46,178,57,700)
  write(item.label,46,211,21,600,'#486273')
  write(review.control+' · '+item.input,46,251,17,500)
  const max=Math.max(...item.rows.map(([,n])=>n))
  item.rows.forEach(([label,value],index)=>{
    const y=298+index*78
    write(label,46,y,20,600)
    ctx.textAlign='right'
    write(amount(value),914,y,22,700,colors[index])
    ctx.textAlign='left'
    ctx.fillStyle='#ecf2f3'
    ctx.fillRect(46,y+12,868,17)
    ctx.fillStyle=colors[index]
    ctx.fillRect(46,y+12,868*value/max,17)
  })
  write('Illustrative calculation · Other plan conditions apply.',46,459,18,500,'#496371')
  ctx.fillStyle='#d7e3e6'
  ctx.fillRect(46,489,868,1)
  write('TradingNInvestment',46,529,19,700)
  ctx.textAlign='right'
  write(review.sources[0][0]+' · '+dateLabel(review.date),914,529,17,500,'#496371',560)
  return canvas.toDataURL('image/png')
}

export function AnalysisPanel({id}:{id:string}){
  const review=analysisFor(id)
  const [index,select]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const [png,setPng]=useState<string>()
  useEffect(()=>{
    if(!review)return
    const sync=()=>{
      const i=Number(new URLSearchParams(location.search).get('example'))-1
      select(Number.isInteger(i)&&review.cases[i]?i:0)
    }
    sync()
    window.addEventListener('popstate',sync)
    return ()=>window.removeEventListener('popstate',sync)
  },[review])
  if(!review)return null
  const item=review.cases[index]??review.cases[0]
  const max=Math.max(...item.rows.map(([,n])=>n))
  function choose(i:number){
    select(i)
    const url=new URL(location.href)
    if(i)url.searchParams.set('example',String(i+1))
    else url.searchParams.delete('example')
    url.hash='review'
    try{history.replaceState(history.state,'',url)}catch{/* A local file may not support URL edits. */}
  }
  return <section id="review" aria-labelledby="review-question" className="fa-analysis">
    <div className="fa-review-top"><span>{review.scope}</span>
      <button className="fa-review-png" onClick={()=>{setPng(renderChart(review,item));dialog.current?.showModal()}} aria-label="Preview this example as PNG">↓ PNG</button>
    </div>
    <dialog className="fa-review-preview" ref={dialog} aria-label={review.name+' chart preview'} onClose={()=>setPng(undefined)}>
      <div><button onClick={()=>dialog.current?.close()}>← Back</button>
        {png&&<a href={png} download={id+'-review-'+(index+1)+'.png'}>Save PNG ↓</a>}
      </div>
      {png?<img src={png} width="1920" height="1120" alt={review.name+' · '+item.input+' · '+item.answer+' '+item.label}/>:<p>Unable to render this example. Try another browser.</p>}
    </dialog>
    <h2 id="review-question">{review.question}</h2>
    <p>{index===0?review.takeaway:item.explanation??review.takeaway}</p>
    <div className="fa-review-calc">
      <div aria-live="polite" aria-atomic="true"><strong>{item.answer}</strong><span>{item.label}</span></div>
      <div className="fa-review-bars">{item.rows.map(([label,value],i)=>
        <div key={label}><div><span>{label}</span><b>{amount(value)}</b></div>
          <i aria-hidden="true"><i style={{backgroundColor:colors[i],width:(100*value/max)+'%'}}/></i>
        </div>)}</div>
    </div>
    <div className="fa-review-picker"><span>{review.control}</span><div role="group" aria-label={review.control}>
      {review.cases.map((c,i)=><button key={c.input} aria-pressed={c===item} onClick={()=>choose(i)}>{c.input}</button>)}
    </div></div>
    <p className="fa-review-note">{review.note}</p>
    <details><summary>Calculation and official sources</summary>
      <p>{item.calculation}</p>
      <p>These examples use published plan terms. They do not measure how often traders pass or get paid.</p>
      <div>Checked <time dateTime={review.date}>{dateLabel(review.date)}</time></div>
      <div className="fa-review-source">{review.sources.map(([label,href])=><a key={href} href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
    </details>
    <div className="fa-review-other"><a href={'#program-'+review.plan}>See plan terms ↑</a><a href={root+review.related+'/'}>{review.relatedText} →</a></div>
  </section>
}

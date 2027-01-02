import { useState, type CSSProperties } from 'react'
import { dateLabel, firmCount, latest, routeType, sections, type Program } from './fundedDirectory'

type Group={key:string;label:string;color:string;count:number}
function points(total:number){
  const radii = total>54?[94,119,144]:total>24?[106,141]:[128]
  const sum=radii.reduce((a,b)=>a+b,0)
  let remaining=total
  return radii.flatMap((r,j)=>{
    const count=j===radii.length-1?remaining:Math.round(total*r/sum)
    remaining-=count
    return Array.from({length:count},(_,i)=>{
      const u=(i+.5)/count, angle=2*Math.PI*u
      const radius=Math.min(total>54?8:total>24?10:14, .39*2*Math.PI*r/count)
      return {u,x:160+r*Math.sin(angle),y:160-r*Math.cos(angle),radius}
    })
  }).sort((a,b)=>a.u-b.u)
}
function arc(u:number){return [160+155*Math.sin(u*Math.PI*2),160-155*Math.cos(u*Math.PI*2)].join(' ')}

async function downloadChart(svg:SVGSVGElement,groups:Group[],scope:string,total:number,companies:number){
  const canvas=document.createElement('canvas')
  canvas.width=1800
  canvas.height=1000
  const ctx=canvas.getContext('2d')!
  ctx.scale(1.5,1.5)
  const surface=svg.closest('.fa-chart')??svg
  const style=getComputedStyle(surface)
  const face=style.getPropertyValue('--sv-font').trim()||'Arial, sans-serif'
  ctx.fillStyle=style.backgroundColor
  ctx.fillRect(0,0,1200,667)
  const picture=svg.cloneNode(true) as SVGSVGElement
  picture.setAttribute('width','1000')
  picture.setAttribute('height','1000')
  const ring=new Image(),logo=new Image()
  ring.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(picture))
  logo.src='/favicon.svg'
  await Promise.all([ring.decode(),logo.decode()])
  function label(s:string,x:number,y:number,size:number,color='#10283d',align:CanvasTextAlign='left'){
    ctx.fillStyle=color
    ctx.font='bold '+size+'px '+face
    ctx.textAlign=align
    ctx.fillText(s,x,y)
  }
  label('FUNDED ACCOUNTS   /   '+scope.toUpperCase(),52,55,22,'#006a5c')
  label('How traders qualify for funding',50,121,52)
  ctx.drawImage(ring,50,151,422,422)
  label(String(total),261,374,74,'#10283d','center')
  label(total===1?'program':'programs',261,410,24,'#006a5c','center')
  label(companies+' firm '+(companies===1?'profile':'profiles')+'  ·  One dot per program',537,207,25)
  groups.forEach((g,i)=>{
    const y=267+i*53
    ctx.fillStyle=g.color
    ctx.beginPath();ctx.arc(551,y-8,9,0,Math.PI*2);ctx.fill()
    label(g.label,580,y,24)
    label(String(g.count),1122,y,25,'#006a5c','right')
  })
  ctx.fillStyle=style.borderTopColor
  ctx.fillRect(52,591,1096,1)
  label('TNI directory selection  ·  Latest directory update '+dateLabel(latest),52,637,18,'#42596c')
  ctx.drawImage(logo,863,605,42,42)
  label('TradingNInvestment',916,635,23)
  const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!png)throw new Error('PNG encoding failed')
  const link=document.createElement('a')
  link.download='TNI-funded-programs-'+scope.replace(/[^a-z]+/gi,'-')+'.png'
  link.href=URL.createObjectURL(png)
  document.body.append(link)
  try{link.click()}finally{
    link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(link.href),60_000)
  }
}

export function FundedChart({rows,active,market,choose}:{rows:Program[];active:string;market:string;choose:(key:string)=>void}){
  const [hover,setHover]=useState(''),[error,setError]=useState(false)
  const total=rows.length, companies=firmCount(rows)
  if(!total) return null
  const groups=sections.map(([key,label,color])=>({key,label,color,count:rows.filter(p=>routeType(p.id)===key).length})).filter(g=>g.count)
  const dots=points(total)
  let offset=0
  const selected=groups.find(g=>g.key===(hover||active))
  const single=groups.find(g=>g.key==='1')?.count
  const pick=(key:string)=>choose(active===key?'':key)
  return <div className="hero atlas fa-chart" data-tni-chart="">
    <div className="radial">
      <div className="wheel">
        <svg className="dots" viewBox="0 0 320 320" aria-hidden="true">
          {groups.map(g=>{
            const start=offset, end=offset+=g.count
            return <g key={g.key} fill={g.color} className={selected&&selected!==g?'mutedDot':''}
              onClick={()=>pick(g.key)} onMouseEnter={()=>setHover(g.key)} onMouseLeave={()=>setHover('')}>
              <path d={'M'+arc(start/total+.002)+' A155 155 0 '+(g.count>total/2?1:0)+' 1 '+arc(end/total-.002)} stroke={g.color} fill="none" strokeWidth="3.5" strokeLinecap="round"/>
              {dots.slice(start,end).map(({x,y,radius},i)=><circle key={i} cx={x} cy={y} r={radius}/>)}
            </g>
          })}
        </svg>
        <div className="center"><small>{selected?.label??(market==='All'?'All markets':market)}</small><b>{selected?.count??total}</b><span>{selected?Math.round(100*selected.count/total)+'%':total===1?'program':'programs'}</span></div>
      </div>
    </div>
    <div className="markets">
      <div className="kicker">Steps to qualify</div>
      <div className="lead"><h2>{single&&total>1
        ? <><em>{single} {single===1?'program':'programs'}</em> {single===1?'requires':'require'} <span className="fa-path-name">one step</span></>
        : <><em>{total} {total===1?'program':'programs'}</em> from {companies} {companies===1?'firm':'firms'}</>}</h2>
        <p>Each dot is one program. Choose a path to filter the list.</p>
      </div>
      <div className="legend more" style={{gridTemplateRows:'repeat('+Math.ceil(groups.length/2)+',1fr)'}}>
        {groups.map(g=><button key={g.key} style={{'--dot':g.color} as CSSProperties} aria-pressed={active===g.key}
          onMouseEnter={()=>setHover(g.key)} onMouseLeave={()=>setHover('')} onFocus={()=>setHover(g.key)} onBlur={()=>setHover('')}
          onClick={()=>pick(g.key)}><i/><span>{g.label}</span><b>{g.count}</b></button>)}
      </div>
      <div className="fa-credit"><span><img src="/favicon.svg" alt="TNI" width="20" height="20"/> TradingNInvestment</span>
        <button type="button" title="Download all evaluation paths in this chart" onClick={e=>{
          const svg=e.currentTarget.closest('.fa-chart')!.querySelector('svg.dots') as SVGSVGElement
          setError(false)
          downloadChart(svg,groups,market==='All'?'All markets':market,total,companies).catch(()=>setError(true))
        }}>↓ Download PNG</button>{error&&<span role="alert">Could not create the PNG.</span>}
      </div>
    </div>
  </div>
}

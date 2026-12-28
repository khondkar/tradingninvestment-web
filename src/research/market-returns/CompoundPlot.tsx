import { useId, useRef, useState, useEffect, type PointerEvent } from 'react'
import { ReinvestmentFan, fanLayout } from './ReinvestmentFan'
import {geometry,description,dollars,spoken,mark,rate,totalInk,priceInk,ink,muted,delayedBalance,type Point,type PlotProps as Props} from './compoundMath'
function Diagram({points,log,width,selected,delay,print=false}:{width:number;selected:number|null;print?:boolean}&Props){
  if(delay!==null)return <ReinvestmentFan points={points} log={log} width={width} delay={delay} selected={selected} print={print}/>
  return <Comparison points={points} log={log} width={width} selected={selected} print={print}/>
}
function Comparison({points,log,width,selected,print}:{points:Point[];log:boolean;width:number;selected:number|null;print:boolean}){
  const id='compound'+useId().replace(/\W/g,'')
  const {n,compact,tiny,H,h,x,y,values,dates,labelSize,left,right}=geometry(width,points,log)
  const half=Math.floor(n/2),mid=points[half],last=points[n],start=points[0]
  const line=(k:'price'|'total')=>points.map((p,i)=>x(i).toFixed(2)+','+y(p[k]).toFixed(2))
  const hi=line('total'),lo=line('price')
  const pY=y(last.price),tY=y(last.total)
  const box=width>=835?194:166
  const endpoint=(isTotal:boolean)=>{
    const key=isTotal?'total':'price'
    const cy=isTotal?tY:pY, tone=isTotal?totalInk:priceInk
    if(compact)return <circle cx={right} cy={cy} r="4.5" fill={tone} stroke="white" strokeWidth="1.8"/>
    const cY=isTotal?Math.max(45,Math.min(cy,h-135)):Math.min(h-35,Math.max(cy,Math.max(45,tY)+103))
    const fs=box>170?28:23
    return <g>
      <path d={'M'+right+' '+cy+' h6 L'+(right+18)+' '+cY+' h5'} stroke={tone} fill="none" strokeWidth="1.7"/>
      <circle cx={right} cy={cy} r="5.8" fill={tone} stroke="white" strokeWidth="2.2"/>
      <g transform={'translate('+(right+30)+','+cY+')'} fill={tone}>
        <text y="-18" fontWeight="700" fontSize="16">{isTotal?'Total return':'Price return'}</text>
        <text y="12" fontWeight="750" fontSize={fs} letterSpacing="-.9">{dollars(last[key])}</text>
        <text y="35" fontSize="15" fill={muted} fontWeight="600">{rate(start.price,last[key],n)} / yr</text>
      </g>
    </g>
  }
  const midX=x(half),midY=(y(mid.price)+y(mid.total))/2
  const textX=left+(right-left)*(compact?.055:.088)
  const textY=Math.max(44,Math.min(midY-76,compact?60:78))
  const gap0='+'+dollars(mid.gap),gap1='+'+dollars(last.gap)
  const col=Math.max(gap0.length,gap1.length)
  const pad=compact?(tiny?70:85):118
  const arrow=compact?30:54
  const labelW=Math.max(pad,Math.ceil(col*(compact?10:14)))
  const paired=textX+2*labelW+arrow<right-(right-left)*(log?.3:.22)
  const amountSize=compact?(tiny?16:18):(width<800?21:25)
  const inspect=selected===null?null:points[selected]
  return <svg role="img" aria-label={description(points,log)} xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 '+width+' '+H}
      width={width} height={H} fontFamily={print?'Arial,sans-serif':'Instrument Sans,Segoe UI,Arial,sans-serif'} fill={ink} fontWeight="600">
    <defs>
      <linearGradient id={id+'base'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#dbe8f8" stopOpacity=".86"/><stop offset="1" stopColor="#edf4fc" stopOpacity=".23"/>
      </linearGradient>
      <linearGradient id={id+'fill'}>
        <stop stopColor="#c8f3e6"/><stop offset="1" stopColor="#9fe5ce"/>
      </linearGradient>
      <pattern id={id+'lines'} patternUnits="userSpaceOnUse" width="7" height="7">
        <path d="M-2 2L2 -2M0 7L7 0M5 9L9 5" stroke="#008367" strokeOpacity=".32" strokeWidth="1"/>
      </pattern>
    </defs>
    <rect width={width} height={H} fill="white"/>
    {values.map(t=><g key={t} transform={'translate(0,'+y(t)+')'}>
      <line x1={left} x2={right} stroke={t===0?'#b8c9d5':'#d9e3e8'} strokeDasharray={t===0?'':'3 4'}/>
      <text x={left-9} y={labelSize*.34} fontSize={labelSize} textAnchor="end" fill={muted}>{mark(t)}</text>
    </g>)}
    {dates.map((i,j)=><g key={i}>
      <line x1={x(i)} x2={x(i)} y1={h} y2={h+5} stroke="#b7c7d4"/>
      <text x={x(i)} y={h+(compact?24:29)} textAnchor={j===0?'start':compact&&i===n?'end':'middle'} fontSize={labelSize} fill={muted}>
        {i===0?'Start':points[i].year}
      </text>
    </g>)}
    <polygon points={left+','+h+' '+lo.join(' ')+' '+right+','+h} fill={'url(#'+id+'base)'}/>
    {['fill','lines'].map(k=><polygon key={k} points={hi.concat(lo.slice().reverse()).join(' ')} fill={'url(#'+id+k+')'}/>)}
    <g strokeWidth={compact?2.7:3.8} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <polyline points={lo.join(' ')} stroke={priceInk}/>
      <polyline points={hi.join(' ')} stroke={totalInk}/>
    </g>
    <circle cx={left} cy={y(start.price)} r={compact?4:5.5} fill={ink} stroke="white" strokeWidth="2"/>
    {endpoint(false)}{endpoint(true)}
    {selected===null&&midY>textY+60&&<g>
      <path d={'M'+(textX+6)+' '+(textY+15)+' v11 H'+midX+' V'+(midY-6)} stroke="#466878" strokeDasharray="3 3" strokeWidth="1.3" fill="none"/>
      <circle cx={midX} cy={midY} r={compact?4:5.5} stroke="white" strokeWidth="1.8" fill={ink}/>
      {(paired?[mid,last]:[mid]).map((p,j)=><g key={p.year} transform={'translate('+(textX+j*(labelW+arrow))+' '+textY+')'}
          stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
        <text y={compact?-20:-26} fontSize={compact?13:16} fontWeight="650" fill={muted}>Gap in {p.year}</text>
        <text y={compact?1:3} fontSize={amountSize} fontWeight="700" letterSpacing="-.5" fill={totalInk}>{j===0?gap0:gap1}</text>
      </g>)}
      {paired&&<g transform={'translate('+(textX+labelW+arrow/2-6)+' '+(textY-(compact?7:9))+')'} fill="none" stroke="#477264" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={compact?'M-8 0H8M3 -5L8 0L3 5':'M-16 0H16M9 -7L16 0L9 7'}/>
      </g>}
    </g>}
    {selected!==null&&inspect&&<g>
      <path d={'M'+x(selected)+' 20V'+h} stroke="#13374c" strokeWidth="1.5" strokeDasharray="4 4"/>
      {(['price','total'] as const).map(k=><circle key={k} cx={x(selected)} cy={y(inspect[k])}
        fill={k==='price'?priceInk:totalInk} stroke="white" strokeWidth="2.2" r={compact?5:6.5}/>)}
    </g>}
  </svg>
}

export function CompoundPlot({points,log,delay,pick}:Props&{pick:(i:number)=>void}){
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(1040)
  const [selected,select]=useState<number|null>(null)
  useEffect(()=>{
    const host=ref.current!
    const measure=()=>{if(host.clientWidth)resize(host.clientWidth)}
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(host)
    return ()=>observer.disconnect()
  },[])
  const fan=delay!==null?fanLayout(width,points,log):null
  const {n,x,left,right,compact}=fan??geometry(width,points,log)
  const active=selected===null?points[n]:points[selected]
  const show=(e:PointerEvent<HTMLDivElement>)=>{
    const box=e.currentTarget.getBoundingClientRect()
    const px=(e.clientX-box.left)*width/box.width
    if(fan&&px>right+3){
      select(null)
      const py=(e.clientY-box.top)*fan.H/box.height
      let best=Infinity,idx=-1
      fan.dots.forEach(({cx,cy},i)=>{
        const d=Math.hypot(cx-px,cy-py)
        if(d<best){best=d;idx=i}
      })
      if((e.type==='pointerdown'||e.buttons)&&best<(compact?15:20)&&idx>=0)pick(idx)
      return
    }
    select(Math.max(0,Math.min(n,Math.round((px-left)*n/(right-left)))))
  }
  return <>
    {compact&&<div className="dc-legend">{(['total','price'] as const).map(k=><div key={k}>
      <span>{k==='total'?'Reinvested':'Price only'}</span><b>{dollars(points[n][k])}</b><small>{rate(points[0].price,points[n][k],n)} a year</small>
    </div>)}</div>}
    <div className="dc-graphic" ref={ref} role="slider" aria-label="Inspect year-end balances"
      aria-valuemin={0} aria-valuemax={n} aria-valuenow={selected??n}
      aria-valuetext={(selected===0?'Start':active.year)+', price return '+spoken(active.price)+', total return '+spoken(active.total)+', difference '+spoken(active.gap)}
      tabIndex={0} onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)show(e)}}
      onPointerDown={show} onPointerLeave={e=>{if(e.pointerType==='mouse')select(null)}} onPointerCancel={()=>select(null)}
      onBlur={()=>select(null)} onKeyDown={e=>{
        if(e.key==='Escape'){select(null);return}
        const keys:Record<string,number>={ArrowLeft:(selected??n)-1,ArrowRight:(selected??n)+1,Home:0,End:n,ArrowUp:(selected??n)+1,ArrowDown:(selected??n)-1}
        if(e.key in keys){e.preventDefault();select(Math.max(0,Math.min(n,keys[e.key])))}
      }}>
      <Diagram points={points} log={log} width={width} selected={selected} delay={delay}/>
      {selected!==null&&<div className="dc-hover" role="tooltip" style={{[x(selected)>(right+left)/2?'right':'left']:compact?5:'auto',
        ...(compact?{}:x(selected)>(right+left)/2?{left:left+12}:{right:width-right+12})}}>
        <strong>{selected?'Dec '+active.year:'Start of '+points[1].year}</strong>
        <span>Total return <b>{dollars(active.total)}</b></span>
        <span>Price return <b>{dollars(active.price)}</b></span>
        {delay!==null&&delay>0&&delay<n&&<span>From {points[delay].year+1} <b>{dollars(delayedBalance(points,delay,selected))}</b></span>}
        <span>Difference <b>+{dollars(active.gap)}</b></span>
      </div>}
    </div>
  </>
}
export function CompoundPrint(props:Props){
  return <div hidden className="dc-print" aria-hidden="true">
    <Diagram {...props} width={1000} selected={null} print/>
  </div>
}

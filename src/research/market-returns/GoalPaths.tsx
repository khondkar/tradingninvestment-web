import { pack } from './packBalances'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { line, curveMonotoneX, tickStep } from 'd3'
import { complete, money } from './report'
import { formatYear, type outcomes } from './questionData'
import type { Measure } from './math'
import './Paths.css'

type Entry=ReturnType<typeof outcomes>[number]
type Props={series:Entry[]; n:number; basis:Measure; amount:number; goal:number; index:number; select:(i:number)=>void; preview:(i:number|null)=>void}
const ink='#0e2c46', green='#00755f', blue='#42659d'
const paths=line<[number,number]>().curve(curveMonotoneX)
function compact(v:number) {
  return v.toLocaleString('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:v<10?2:1})
}

export default function GoalPaths({series,n,basis,amount,goal,index,select,preview}:Props){
  const panel=useRef<HTMLDivElement>(null)
  const [width,size]=useState(950)
  useEffect(()=>{
    const node=panel.current!
    const observer=new ResizeObserver(([entry])=>{
      const w=Math.round(entry.contentRect.width)
      if(w>0)size(w)
    })
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const compactView=width<650
  const xs=width<385
  const drawing=useMemo(()=>{
    const h=compactView?252:Math.round(Math.min(382,width*.38+28))
    const left=xs?45:compactView?52:74
    const swarm=compactView?Math.max(58,width*.194):Math.max(120,width*.17)
    const right=width-swarm-(compactView?11:20)
    const top=14,bottom=h-35
    const levels=series.map((_,i)=>{
      const points=[amount]
      for(let t=0;t<n;t++)points.push(points[t]*(1+complete[i+t][basis]/100))
      return points
    })
    const high=Math.max(...levels.flat())
    const max=Math.max(high,Math.min(high*1.12,goal))*1.08
    const tick=tickStep(0,max,compactView?4:5)
    const ticks=Array.from({length:Math.floor(max/tick)+1},(_,i)=>i*tick)
    const x=(k:number)=>left+k*(right-left)/n
    const y=(v:number)=>bottom-(bottom-top)*v/max
    const target=y(Math.min(goal,max))
    const axis=Array.from({length:n+1},(_,i)=>i).filter(i=>{
      const stride=Math.ceil(n/(compactView?4:9))
      return i===0||i===n||(i%stride===0&&i>=stride&&n-i>=stride)
    })
    const dots=pack(levels.map(level=>y(level[n])),swarm-6,compactView?2.8:5.2)
    const lines=levels.map((level,i)=>({
      coords:level.map((v,k)=>[x(k),y(v)] as [number,number]),
      tone:series[i].multiple*amount>=goal?green:blue,
      endY:y(level[n]),endX:right+(compactView?8:15)+dots.xs[i],
    })).map(d=>({...d,path:paths(d.coords)!}))
    return {lines,h,left,right,top,bottom,x,y,max,target,axis,ticks,r:dots.r}
  },[series,n,amount,goal,basis,compactView,xs,width])
  const {lines,h,left,right,top,bottom,x,y,max,target,axis,ticks,r}=drawing
  const focus=lines[index], data=series[index]
  const [font,small]=compactView?[11.5,11]:[14,13]
  const cloud=useMemo(()=>lines.map((l,i)=><path key={i} d={l.path} fill="none"
    stroke={l.tone} opacity={l.tone===green?.168:.153} strokeWidth={compactView?.87:1.3}/>),[lines,compactView])
  const dots=useMemo(()=>lines.map((l,i)=><circle key={i} cx={l.endX} cy={l.endY} r={r} fill={l.tone} fillOpacity=".85" />),[lines,r])

  function closest(e:PointerEvent<SVGSVGElement>){
    const box=e.currentTarget.getBoundingClientRect()
    const px=(e.clientX-box.left)*width/box.width,py=(e.clientY-box.top)*h/box.height
    if(px<left+3)return null
    let dist=Infinity,pick=0
    const progress=Math.min(n,Math.max(0,(px-left)*n/(right-left)))
    const k=Math.min(Math.floor(progress),n-1)
    lines.forEach((l,j)=>{
      const delta=px>=right ? Math.hypot(l.endX-px,l.endY-py)
        :Math.abs(l.coords[k][1]+(l.coords[k+1][1]-l.coords[k][1])*(progress-k)-py)
      if(delta<dist){dist=delta;pick=j}
    })
    return dist<(px>=right?34:24)?pick:null
  }
  const targetLabel=(goal>max?'↑ ':'')+'Goal '+compact(goal)
  const labelWidth=targetLabel.length*(compactView?6.4:7.9)+(compactView?12:22)
  const labelY=Math.max(15,Math.min(bottom-13,target))
  const endPos=focus.endY
  return <div className="vg-path" ref={panel}>
    <svg width="100%" height={h} viewBox={'0 0 '+width+' '+h} role="img"
      aria-label={series.length+' historical investment paths. Selected '+formatYear(data.start,data.end)+' ended at '+money(data.multiple*amount)+'. Each dot marks one ending balance.'}
      fontFamily="Arial,sans-serif" fontWeight="600" fontSize={font} fill="#344e64"
      onPointerMove={e=>{if(e.pointerType==='mouse')preview(closest(e))}}
      onPointerLeave={()=>preview(null)} onPointerUp={e=>{const p=closest(e);if(p!==null){select(p);preview(null)}}}>
      <rect x={left} width={width-left} y={top} height={bottom-top} fill="#f7fafc"/>
      <rect x={left} width={width-left} y={top} height={Math.max(0,target-top)} fill="#eff9f5"/>
      {ticks.map(v=><g key={v}>
        <path d={'M'+left+' '+y(v)+' H'+width} stroke="#cedde6" strokeDasharray={v?'3 4':'none'}/>
        <text x={left-7} y={y(v)+4} textAnchor="end">{compact(v)}</text>
      </g>)}
      {axis.map(k=><g key={k}>
        <path d={'M'+x(k)+' '+top+' V'+bottom} stroke="#e1eaf0"/>
        <text x={x(k)} y={bottom+22} fontSize={small} textAnchor="middle">{k===0?'Start':k===n?'Yr '+n:k}</text>
      </g>)}
      <text x={right+(width-right)/2} y={bottom+22} textAnchor="middle" fontSize={small}>{xs?'Ends':compactView?'Final':'End balances'}</text>
      {cloud}
      <path d={'M'+left+' '+target+'H'+width} stroke="#245571" strokeWidth="1.45" strokeDasharray="5 4"/>
      <path d={focus.path} fill="none" stroke="#fff" strokeWidth={compactView?4.6:6.5}/>
      <path d={focus.path} fill="none" stroke={ink} strokeWidth={compactView?2.4:3.35}/>
      {focus.coords.map(([px,py],k)=>(n<=10||k===0||k===n)&&
        <circle key={k} cx={px} cy={py} r={k===0||k===n?5:compactView?2.6:3.8} fill={ink} stroke="white" strokeWidth="1.5"/>)}
      <path d={'M'+right+' '+endPos+' H'+focus.endX} stroke={ink} strokeDasharray="2 2" strokeWidth="1.5"/>
      {dots}
      <circle cx={focus.endX} cy={endPos} r={r+4} fill="none" stroke={ink} strokeWidth="1.3"/>
      <circle cx={focus.endX} cy={endPos} r={r+1.8} fill={ink} stroke="white" strokeWidth="1.6"/>
      <g transform={'translate('+(left+6)+' '+labelY+')'}>
        <rect y={-12} width={labelWidth} height="24" fill="#fff" stroke="#558295" rx="6"/>
        <text x={labelWidth/2} y="4" textAnchor="middle" fill="#14344a" fontSize={small}>{targetLabel}</text>
      </g>
    </svg>
  </div>
}

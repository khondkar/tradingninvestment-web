import { useId } from 'react'
import { pct } from './report'

type Year={year:number;state:number}
export function OutcomeFlow({years,labels,colors,active}:{years:Year[];labels:string[];colors:string[];active:number|null}){
  const uid='river'+useId().replace(/\W/g,'')
  const thickness=115/years.length
  const counts=labels.map((_,i)=>years.filter(y=>y.state===i).length)
  const gaps=[0,1,2].map(g=>counts.slice(0,g).reduce((n,c)=>n+c,0)*thickness+g*23+3)
  const order=[0,0,0]
  const bands=years.map((r,i)=>{
    const start=26+i*thickness
    const finish=gaps[r.state]+thickness*order[r.state]++
    return {color:colors[r.state],d:`M6 ${start} C98 ${start},116 ${finish},210 ${finish} v${thickness-.3} C116 ${finish+thickness-.3},98 ${start+thickness-.3},6 ${start+thickness-.3}Z`}
  })
  return <div className="vq-river">
    <svg viewBox="0 0 220 166" preserveAspectRatio="none" aria-hidden="true">
      <defs>{colors.map((color,i)=><linearGradient key={i} id={uid+i}>
        <stop offset="0" stopColor="#54708c" stopOpacity=".43"/><stop offset=".82" stopColor={color} stopOpacity=".52"/>
        <stop offset="1" stopColor={color} stopOpacity=".82"/>
      </linearGradient>)}</defs>
      <rect x={1} y={26} width={6} height={115} rx={2} fill="#294c65"/>
      {bands.map(({d},i)=><path key={i} d={d} fill={'url(#'+uid+years[i].state+')'}/>)}
      {counts.map((count,i)=><rect key={i} x={209} width={8} y={gaps[i]} height={count*thickness} fill={colors[i]} rx={2}/>)}
      {active!=null&&bands[active]&&<path d={bands[active].d} fill={bands[active].color} stroke={bands[active].color} strokeWidth="1"/>}
    </svg>
    <div>{counts.map((count,i)=><div key={i} style={{top:100*(gaps[i]+count*thickness/2)/166+'%'}}>
      <strong style={{color:colors[i]}}>{count}</strong>{labels[i]}
    </div>)}</div>
  </div>
}

export function CalendarDrops({drops,end}:{drops:number[];end:number}){
  const worst=drops.indexOf(Math.max(...drops))
  return <div className="vg-dips">
    <div className="vg-dip-chart" aria-hidden="true">
      {drops.map((r,i)=><i key={i} title={(end-drops.length+1+i)+' · −'+pct(r*100)}
        style={{height:(r*100/.75)+'%',background:r>=.3?'#912549':r>=.2?'#c45249':r>=.1?'#d28b51':'#94a8be'}}/>)}
    </div>
    <div className="vg-dip-key"><span>{end-drops.length+1}</span><b>Deepest · {end-drops.length+1+worst} · −{pct(drops[worst]*100)}</b><span>{end}</span></div>
  </div>
}

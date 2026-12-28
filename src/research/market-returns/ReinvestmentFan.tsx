import { useId, useMemo } from 'react'
import {pack} from './packBalances'
import {geometry,description,dollars,mark,rate,totalInk,priceInk,ink,muted,delayedBalance,multiple,type Point} from './compoundMath'

export function fanLayout(width:number,points:Point[],log:boolean){
  const g=geometry(width,points,log)
  const {compact,left,n,y}=g
  const labelSpace=compact?0:width<835?146:174
  const swarm=compact?Math.max(43,width*.154):Math.min(122,width*.128)
  const right=width-labelSpace-swarm-5
  const x=(i:number)=>left+i*(right-left)/n
  const ys=points.map((_,k)=>y(delayedBalance(points,k)))
  const {r,xs}=pack(ys,swarm-14,compact?2.8:4.7)
  const dots=ys.map((cy,i)=>({cx:right+9+xs[i],cy}))
  return {...g,x,right,dots,r,swarm,labelSpace}
}
type FanProps={points:Point[];log:boolean;delay:number;width:number;selected:number|null;print:boolean}
function color(i:number,n:number){
  const t=i/n
  return 'rgb('+[0,142,111].map((c,k)=>Math.round(c+([60,97,168][k]-c)*t)).join(',')+')'
}
function makeFan(width:number,points:Point[],log:boolean){
  const layout=fanLayout(width,points,log)
  const {n,x,y}=layout
  const coordinate=(i:number,v:number)=>x(i).toFixed(2)+','+y(v).toFixed(2)
  const lo=points.map((p,i)=>coordinate(i,p.price))
  const hi=points.map((p,i)=>coordinate(i,p.total))
  const paths=points.map((_,k)=>{
    if(k===0||k===n)return ''
    const values=[lo[k]]
    for(let i=k+1;i<=n;i++) values.push(coordinate(i,delayedBalance(points,k,i)))
    return 'M'+values.join('L')
  })
  return {...layout,lo,hi,paths}
}
export function ReinvestmentFan({points,log,width,delay,selected,print}:FanProps){
  const id='fan'+useId().replace(/\W/g,'')
  const {n,x,y,compact,tiny,H,h,left,top,right,swarm,labelSpace,values,labelSize,dots,r,lo,hi,paths}=
    useMemo(()=>makeFan(width,points,log),[points,width,log])
  const start=points[0], last=points[n]
  const segments=compact?(tiny?3:4):width<825?5:6
  const dates=Array.from({length:segments+1},(_,i)=>Math.round(n*i/segments))
  const chosen=delay>0&&delay<n
  const selectedD=chosen?'M'+lo.slice(0,delay).join('L')+'L'+paths[delay].slice(1):''

  const dot=dots[delay]
  const endpoint=(isTotal:boolean)=>{
    const key=isTotal?'total':'price',tone=isTotal?totalInk:priceInk
    const cy=y(last[key]),textX=width-labelSpace+5
    const high=Math.max(48,Math.min(y(last.total),h-137))
    const labelY=isTotal?high:Math.min(h-35,Math.max(cy,high+104))
    const endLabel=dollars(last[key])
    const fs=Math.min(labelSpace<150?23:28,(labelSpace-8)/(endLabel.length*.54))
    return <g>
      {!compact&&<>
        <path d={'M'+(right+swarm-9)+' '+cy+' L'+(textX-10)+' '+labelY+' h6'} fill="none" stroke={tone} strokeWidth="1.6"/>
        <g transform={'translate('+textX+','+labelY+')'} fill={tone}>
          <text y="-19" fontWeight="700" fontSize="16">{isTotal?'Reinvested':'Price only'}</text>
          <text y="11" fontWeight="750" fontSize={fs} letterSpacing="-.9">{endLabel}</text>
          <text y="34" fontSize="15" fill={muted} fontWeight="600">{rate(start.price,last[key],n)} / yr</text>
        </g>
      </>}
      <circle cx={right} cy={cy} r={compact?4.4:6} fill={tone} stroke="white" strokeWidth="2"/>
    </g>
  }
  const room=(w:number,depth:number)=>right-left>w&&points.every((p,i)=>x(i)>left+w||y(p.total)>top+depth)
  const showLabel=!compact&&selected===null&&room(print?277:width<835?301:353,102)
  const shortLabel=selected===null&&!showLabel&&room(116,86)
  const annotation=print?multiple(last.total/last.price):last.share!.toFixed(1)+'%'
  const cap1=print?'the price-only balance':'of the final balance'
  const cap2=print?'with dividends reinvested':'came from dividends and their growth'
  return <svg xmlns="http://www.w3.org/2000/svg" width={width} height={H} viewBox={'0 0 '+width+' '+H}
    fontFamily={print?'Arial,sans-serif':'Instrument Sans,Segoe UI,Arial,sans-serif'} role="img"
    aria-label={description(points,log)+' Each inner line represents a different first year of reinvestment.'}
    fill={ink} fontWeight="600">
    <defs>
      <linearGradient id={id+'field'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#edf8f4"/><stop offset="1" stopColor="#f7fafc"/>
      </linearGradient>
      <linearGradient id={id+'fan'} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#73dabe" stopOpacity=".26"/><stop offset="1" stopColor="#94bbec" stopOpacity=".12"/>
      </linearGradient>
    </defs>
    <rect width={width} height={H} fill="#fff"/>
    <rect x={left} y={top-8} width={right+swarm-left} height={h-top+8} fill={'url(#'+id+'field)'}/>
    {values.map(v=><g key={v} transform={'translate(0 '+y(v)+')'}>
      <line x1={left} x2={right+swarm} stroke="#c0d5de" strokeDasharray={v===0?'':'4 4'}/>
      <text x={left-7} y={labelSize*.34} fontSize={labelSize} textAnchor="end" fill={muted}>{mark(v)}</text>
    </g>)}
    {dates.map(i=><g key={i}>
      <line x1={x(i)} x2={x(i)} y1={top-8} y2={h} stroke={i===n?'#b3c7d4':'#d7e6ec'}/>
      <text x={x(i)} y={h+(compact?23:29)} textAnchor={i===0?'start':compact&&i===n?'end':'middle'} fontSize={labelSize} fill={muted}>
        {i===0?'Start':points[i].year}
      </text>
    </g>)}
    <text x={right+swarm*.57} y={h+(compact?23:29)} textAnchor="middle" fontSize={labelSize} fill={muted}>{compact?'Ends':'Balances'}</text>
    <polygon points={hi.concat([...lo].reverse()).join(' ')} fill={'url(#'+id+'fan)'}/>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {paths.map((d,i)=>d&&<path key={i} d={d} stroke={color(i,n)} strokeWidth={compact?.83:1.14}
        strokeOpacity={n>100?(compact?.195:.28):n>=50?.36:.51}/>)}
      <polyline points={lo.join(' ')} stroke={priceInk} strokeWidth={compact?2.2:3}/>
      <polyline points={hi.join(' ')} stroke={totalInk} strokeWidth={compact?2.5:3.5}/>
      {chosen&&<>
        <path d={selectedD} stroke="white" strokeWidth={compact?4.3:6}/>
        <path d={selectedD} stroke={ink} strokeWidth={compact?2.2:3.2}/>
        <circle cx={x(delay)} cy={y(points[delay].price)} r={compact?4:5.5} fill={ink} stroke="white" strokeWidth="1.8"/>
        <line x1={right} x2={dot.cx} y1={dot.cy} y2={dot.cy} stroke={ink} strokeDasharray="2 2"/>
      </>}
    </g>
    {dates.slice(1,-1).map(i=><g key={i}>
      {(['price','total'] as const).map(k=><circle key={k} cx={x(i)} cy={y(points[i][k])} r={compact?2.5:4} stroke="white" strokeWidth="1.4" fill={k==='price'?priceInk:totalInk}/>)}
    </g>)}
    <circle cx={left} cy={y(start.price)} r={compact?4.6:6} fill={ink} stroke="white" strokeWidth="1.8"/>
    {dots.map(({cx,cy},i)=><circle key={i} cx={cx} cy={cy} r={r} fill={color(i,n)} data-delay={i}/>)}
    {endpoint(false)}{endpoint(true)}
    <circle cx={dot.cx} cy={dot.cy} r={Math.max(r+1.7,compact?3.8:5.2)} stroke={ink} strokeWidth="1.6" fill="#fff"/>
    <circle cx={dot.cx} cy={dot.cy} r={Math.max(r-.6,compact?1.8:2.6)} fill={ink}/>
    {showLabel&&<g transform={'translate('+(left+(right-left)*.045)+' '+(top+49)+')'}>
      <text fontWeight="750" fontSize={width<835?37:46} fill={totalInk} letterSpacing="-1.7">{annotation}</text>
      <text y="26" fontSize={width<835?15:17} fontWeight="680">{cap1}</text>
      <text y="48" fontSize={width<835?15:17} fontWeight="570" fill={muted}>{cap2}</text>
    </g>}
    {shortLabel&&<g transform={'translate('+(left+10)+' '+(top+26)+')'}>
      <text fontSize="25" fontWeight="750" letterSpacing="-.8" fill={totalInk}>{last.share!.toFixed(1)}%</text>
      <text fontSize="12.5" y="18" fontWeight="660">of final wealth</text>
      <text fontSize="12.5" y="34" fill={muted}>from dividends</text>
      <text fontSize="12.5" y="50" fill={muted}>and their growth</text>
    </g>}
    {selected!==null&&<g>
      <path d={'M'+x(selected)+' '+(top-8)+'V'+h} stroke="#13374c" strokeWidth="1.5" strokeDasharray="4 4"/>
      {[0,n,...(chosen?[delay]:[])].map(k=><circle key={k} cx={x(selected)} cy={y(delayedBalance(points,k,selected))}
        fill={k===0?totalInk:k===n?priceInk:ink} stroke="white" strokeWidth="2" r={compact?5:6}/>)}
    </g>}
  </svg>
}

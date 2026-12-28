import {memo,useEffect,useId,useMemo,useRef,useState} from 'react'
import {dayLabel,dollar,scenarios,signedMove,studyText,type Focus,type Study} from './timing'

type Props={study:Study;focus:Focus;amount:number;log:boolean}
const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const edge=(w:number)=>w<670?w-12:w-(w<850?183:221)

// Spacing here is by event, not by date. When a column contains several
// events, keep the strongest move on each side of zero.
function stemData(s:Study,focus:Focus){
  const events=s.events.filter(d=>d.skip&focus)
  const peak=events.reduce((a,b)=>Math.abs(a.factor-1)>=Math.abs(b.factor-1)?a:b)
  return {events,peak}
}
function Stems({s,focus,active,w=364}:{s:Study;focus:Focus;active?:number;w?:number}){
  const {events,peak}=stemData(s,focus)
  const point=active===undefined?peak:events[active]??peak
  const both=focus===3
  const axis=both?61:focus===1?85:35
  const height=both?27:49
  const length=Math.min(Math.floor(w/5),events.length)
  const wide=length>1
  const stride=Math.min(46,(w-18)/length)
  const x=(i:number)=>w/2+stride*(i-(length-1)/2)
  const y=(d:typeof peak)=>axis-(d.factor-1)*height/Math.abs(peak.factor-1)
  const ix=Math.floor(events.indexOf(point)*length/events.length)
  const labelX=Math.max(86,Math.min(w-86,x(ix)))
  const groups=new Map<number,{d:typeof peak;col:number}>()
  events.forEach((d,i)=>{
    const col=Math.floor(i*length/events.length),key=col*2+d.skip
    const prev=groups.get(key)?.d
    if(!prev||Math.abs(prev.factor-1)<Math.abs(d.factor-1)) groups.set(key,{d,col})
  })
  const color=scenarios[focus].color
  return <g fontFamily="Arial,sans-serif">
    <line x1="0" y1={axis} x2={w-5} y2={axis} stroke="#8ca5b5" strokeWidth="1.25"/>
    <path d={'M'+(w-10)+' '+(axis-4)+'l6 4 -6 4'} stroke="#627f92" strokeWidth="1.6" fill="none"/>
    {Array.from(groups.values(),({d,col})=>
      <g key={d.date} stroke={d.skip===1?'#007967':'#b6314c'} fill={d.skip===1?'#007967':'#b6314c'}>
        <line x1={x(col)} x2={x(col)} y1={axis} y2={y(d)} strokeWidth={stride>8?2.5:1.5} opacity=".7"/>
        <circle cx={x(col)} cy={y(d)} r={stride>9?3.7:1.8} strokeWidth="0"/>
      </g>)}
    <path d={'M'+labelX+' 21 L'+x(ix)+' 28 V'+y(point)} stroke="#496277" fill="none" strokeDasharray="2 3"/>
    <circle cx={x(ix)} cy={y(point)} r="8.5" fill={color} opacity=".14"/>
    <circle cx={x(ix)} cy={y(point)} r="5.3" stroke="white" strokeWidth="1.7" fill={point.skip===1?'#006957':'#ae2246'}/>
    <text x={labelX} y="15" fontSize="14" fontWeight="700" textAnchor="middle" fill="#213d54">{dayLabel(point.date)} · <tspan fill={point.skip===1?'#006957':'#ae2246'}>{signedMove(point.factor)}</tspan></text>
    <text x={w/2} y="108" fontSize="13.5" textAnchor="middle" fontWeight="600" fill="#3a5369">
      {events.length>length?'Largest moves by group of skipped days':wide?'Missed daily returns in date order':'Missed daily return'}
    </text>
  </g>
}

export function MissedMoves({s,focus}:{s:Study;focus:Focus}){
  const [active,set]=useState<number>()
  const {events,peak}=useMemo(()=>stemData(s,focus),[s,focus])
  const ix=active??events.indexOf(peak)
  const item=events[ix]??peak
  function choose(e:React.PointerEvent<SVGSVGElement>){
    const box=e.currentTarget.getBoundingClientRect()
    const width=Math.min(346,events.length*46)
    const t=((e.clientX-box.left)/box.width-.5)*364/width+.5
    set(Math.min(events.length-1,Math.max(0,Math.floor(t*events.length))))
  }
  return <svg className="md-stems" viewBox="0 0 364 114" tabIndex={0} role="slider"
    aria-label="Inspect missed daily returns in date order" aria-valuemin={1}
    aria-valuemax={events.length} aria-valuenow={ix+1} aria-valuetext={dayLabel(item.date)+' '+signedMove(item.factor)}
    onPointerMove={choose} onPointerDown={choose}
    onPointerLeave={e=>{if(e.pointerType==='mouse')set(undefined)}} onBlur={()=>set(undefined)}
    onKeyDown={e=>{
      const next:Record<string,number>={ArrowLeft:ix-1,ArrowRight:ix+1,Home:0,End:events.length-1,Escape:events.indexOf(peak)}
      if(e.key in next){e.preventDefault();set(Math.min(events.length-1,Math.max(0,next[e.key])))}
    }}>
    <Stems s={s} focus={focus} active={ix}/>
  </svg>
}
// A pixel bucket keeps the high and low of every path in chronological order.
// The price extremes and the skipped days may occur at different times.
function geometry(s:Study,w:number,h:number,log:boolean){
  const left=w<400?62:80,right=edge(w),top=15,bottom=h-34
  const transform=log?Math.log:(v:number)=>v
  const lo=transform(s.min),hi=transform(s.max)
  const x=(i:number)=>left+i/s.days*(right-left)
  const y=(v:number)=>bottom-(bottom-top)*(transform(v)-lo)/(hi-lo||1)
  const step=Math.max(1,Math.ceil(s.days/(right-left)))
  const curves=scenarios.map((_,k)=>{
    const path:string[]=[]
    const add=(i:number)=>path.push(x(i).toFixed(1)+','+y(s.points[i].values[k]).toFixed(1))
    add(0)
    for(let i=1;i<s.days;i+=step){
      let low=i,high=i
      for(let j=i+1;j<Math.min(i+step,s.days);j++){
        const value=s.points[j].values[k]
        if(value<s.points[low].values[k])low=j
        if(value>s.points[high].values[k])high=j
      }
      add(Math.min(low,high))
      if(high!==low)add(Math.max(low,high))
    }
    add(s.days)
    return path
  })
  return {left,right,top,bottom,x,y,curves}
}
const Graphic=memo(function Graphic({study:s,amount,focus,log,w,h,paper=false}:{w:number;h:number;paper?:boolean}&Props){
  const id='time'+useId().replace(/[^a-z0-9]/ig,'')
  const {left,right,bottom,x,y,curves}=geometry(s,w,h,log)
  const color=scenarios[focus].color
  const targetTicks=w>600?5:4
  const ticks:number[]=[]
  const low=amount*s.min,high=amount*s.max
  const span=Math.log10(high/low)
  if(log&&span>1.5){
    const step=Math.ceil(span/targetTicks)
    for(let e=Math.ceil(Math.log10(low));e<=Math.log10(high);e+=step)ticks.push(10**e)
    if(ticks.length<3)for(const m of [.25,.75])ticks.push(low*10**(span*m))
  }else{
    const ideal=(high-low)/(targetTicks-1)
    const unit=10**Math.floor(Math.log10(ideal))
    const step=unit*([1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*unit>=ideal*.85)??10)
    for(let t=Math.ceil(low/step)*step;t<=high;t+=step)ticks.push(t)
  }
  if(ticks.every(t=>Math.abs(y(t/amount)-y(1))>32))ticks.unshift(amount)
  const tickLabels=ticks.filter((t,i)=>!ticks.slice(0,i).some(v=>Math.abs(y(t/amount)-y(v/amount))<25))
  const single=s.first===s.last
  const labels=Math.min(single?12:s.ends.length,w>600?7:4)
  const size=paper?16:w<500?12:14
  const order=[0,1,2,3].sort((a,b)=>s.values[b]-s.values[a])
  const rowHeight=Math.min(84,(bottom-40)/3)
  const centers=order.map((k,i)=>Math.min(bottom-22-rowHeight*(3-i),Math.max(31+i*rowHeight,y(s.values[k]))))
  for(let i=1;i<4;i++)centers[i]=Math.max(centers[i],centers[i-1]+rowHeight)
  return <g fontFamily={paper?'Arial,sans-serif':'inherit'} fontSize={size} fontWeight="600" fill="#354f63">
    <defs>
      <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
        <stop stopColor={color} stopOpacity=".03"/><stop offset="1" stopColor={color} stopOpacity=".22"/>
      </linearGradient>
    </defs>
    {tickLabels.map(value=>{
      const py=y(value/amount)
      const label=dollar(value,true)
      return <g key={value}><line x1={left} y1={py} x2={right} y2={py} stroke="#c6d8e1" strokeDasharray="3 4"/>
        <text x={left-8} y={py+5} textAnchor="end" fontSize={Math.min(size,(left-10)/(.6*label.length))}>{label}</text></g>
    })}
    {Array.from({length:labels},(_,i)=>{
      const offset=Math.round((single?11:s.ends.length-1)*i/(labels-1))
      const ix=single?s.points.findIndex((p,k)=>k>0&&Number(p.date.slice(5,7))===offset+1):
        s.ends[offset].index-s.points[0].index
      return <text key={offset} x={i===0?left:i===labels-1?right:x(ix)} y={bottom+24}
        textAnchor={i===0?'start':i===labels-1?'end':'middle'}>{single?monthNames[offset]:s.first+offset}</text>
    })}
    <path fill={'url(#'+id+')'} d={'M'+curves[focus].join('L')+'L'+curves[0].slice().reverse().join('L')+'Z'}/>
    <line x1={left} x2={right} y1={y(1)} y2={y(1)} stroke="#829aa8" strokeDasharray="3 5"/>
    {[...([1,2,3].filter(k=>k!==focus)),0,focus].map(k=>
      <g key={k} opacity={k===focus||k===0?1:.85}>
        <path d={'M'+curves[k].join('L')} stroke={scenarios[k].color} strokeWidth={k===focus?3.1:k===0?2.6:2.1}
          strokeLinejoin="round" strokeLinecap="round" strokeDasharray={scenarios[k].dash||undefined} fill="none"/>
        <circle cx={right} cy={y(s.values[k])} r={k===focus?5.5:4} fill={scenarios[k].color} stroke="white" strokeWidth="1.8"/>
      </g>)}
    {w>=670&&order.map((k,i)=>{
      const end=y(s.values[k]),cy=centers[i],v=dollar(amount*s.values[k])
      const room=w-right-39
      return <g key={k} fill={scenarios[k].color}>
        <path d={'M'+(right+5)+' '+end+' C'+(right+21)+' '+end+' '+(right+14)+' '+cy+' '+(right+30)+' '+cy} stroke={scenarios[k].color} strokeWidth="1.7" fill="none"/>
        <text x={right+36} y={cy-9} fontWeight="650" fontSize={w<850?15:17} fill="#254159">{scenarios[k].name}</text>
        <text x={right+36} y={cy+21} fontWeight="750" letterSpacing="-.034em" fontSize={Math.min(w<850?26:31,room/(v.length*.55))}>{v}</text>
      </g>
    })}
  </g>
})

export function TimingChart(props:Props){
  const {study:s,amount,focus,log}=props
  const ref=useRef<SVGSVGElement>(null)
  const [w,resize]=useState(960)
  const [hover,point]=useState<number|null>(null)
  const h=w<560?232:348
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width)resize(Math.max(305,Math.round(entry.contentRect.width)))
    })
    observer.observe(ref.current!)
    return ()=>observer.disconnect()
  },[])
  const ix=hover??s.days
  const current=s.points[ix]
  const readout=dayLabel(current.date)+' · '+scenarios[focus].name+' '+dollar(amount*current.values[focus])+' · Stayed invested '+dollar(amount*current.values[0])
  const left=w<400?62:80
  const px=left+(edge(w)-left)*ix/s.days
  function select(clientX:number){
    const box=ref.current!.getBoundingClientRect()
    const fraction=((clientX-box.left)*w/box.width-left)/(edge(w)-left)
    point(Math.max(0,Math.min(s.days,Math.round(fraction*s.days))))
  }
  return <>
    <svg ref={ref} className="md-chart" viewBox={'0 0 '+w+' '+h}
      role="slider" tabIndex={0} aria-label="Inspect investment balances by trading day"
      aria-valuemin={0} aria-valuemax={s.days} aria-valuenow={ix} aria-valuetext={readout}
      onPointerMove={e=>select(e.clientX)} onPointerDown={e=>select(e.clientX)}
      onPointerLeave={e=>{if(e.pointerType==='mouse')point(null)}} onBlur={()=>point(null)}
      onKeyDown={e=>{
        const jump=e.shiftKey?21:1
        const next:Record<string,number>={ArrowLeft:ix-jump,ArrowRight:ix+jump,ArrowUp:ix+jump,ArrowDown:ix-jump,
          Home:0,End:s.days,Escape:s.days}
        if(e.key in next){e.preventDefault();point(Math.max(0,Math.min(s.days,next[e.key])))}
      }}>
      <Graphic {...props} w={w} h={h}/>
      {hover!==null&&<g pointerEvents="none">
        <line x1={px} y1="10" x2={px} y2={h-34} stroke="#16334d" strokeDasharray="3 3"/>
        {[0,focus].map(k=>{
          const v=current.values[k]
          const t=log?Math.log(v/s.min)/Math.log(s.max/s.min):(v-s.min)/(s.max-s.min)
          return <circle key={k} cx={px} cy={h-34-t*(h-49)} r="5" fill={scenarios[k].color} stroke="white" strokeWidth="2"/>
        })}
      </g>}
    </svg>
    <div className="md-cursor">{hover===null?'Move along the chart to compare balances on any trading day.':readout}</div>
  </>
}

export const TimingPrint=memo(function TimingPrint(props:Props&{narrow?:boolean}){
  const {study:s,amount,narrow,focus}=props
  const text=studyText(s,amount,focus)
  const w=narrow?480:900,offset=narrow?386:148,columns=2
  const right=narrow?230:641
  const sub=narrow?15:17
  return <div hidden className={narrow?'md-email':'md-print'}>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 '+w+' '+(offset+354)} fontFamily="Arial,sans-serif">
      <rect width={w} height={narrow?226:130} rx="13" fill="#f3f8fa"/>
      <g fill="#13334d" fontWeight="700" transform={'translate(18 '+(narrow?0:20)+')'}>
        <text x="0" y="49" fontSize="43" letterSpacing="-2">{text.share}</text>
        <text x="0" y="75" fontSize={sub}>{text.countLabel} days</text>
        <text x={right} y="49" fill={scenarios[focus].color} fontSize={Math.min(40,(w-right-35)/(.55*text.change.length))} letterSpacing="-1">{text.change}</text>
        <text x={right} y="75" fontSize={sub}>in ending wealth</text>
      </g>
      <g transform={narrow?'translate(58 95)':'translate(243 5)'}><Stems s={s} focus={focus}/></g>
      {narrow&&scenarios.map((item,k)=>{
        const value=dollar(amount*s.values[k])
        return <g key={k} transform={'translate('+(k%columns*w/columns)+' '+(245+Math.floor(k/columns)*72)+')'}>
          <circle cx="6" cy="13" r="5" fill={item.color}/>
          <text x="18" y="19" fontWeight="600" fontSize="17" fill="#19344d">{item.name}</text>
          <text x="0" y="51" fontWeight="700" fontSize={value.length>15?20:26} fill={item.color}>{value}</text>
        </g>
      })}
      <g transform={'translate(0 '+offset+')'}><Graphic {...props} paper w={w} h={354}/></g>
    </svg>
  </div>
})

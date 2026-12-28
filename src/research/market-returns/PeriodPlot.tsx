import {useEffect,useRef,useState,useMemo,type MouseEvent} from 'react'
import {pct} from './report'
import {dollars,spoken} from './compoundMath'
import {amountLabel} from './amount'
import type {Horizon,WindowPoint} from './periodData'

const ink='#0b2136',sea='#006657',dim='#395269',blue='#4677ae',red='#ae2644',rule='#d6e4eb'
type Dot=WindowPoint&{x:number;y:number}
type Plot={rows:Horizon[];amount:number;real:boolean}
type Hot={i:number;dot:Dot}
const span=(r:WindowPoint)=>r.first+'–'+r.last

// Keep each exact return on the horizontal axis. Use only the vertical
// direction to separate observations that would otherwise overlap.
function pack(row:Horizon,x:(v:number)=>number,pitch:number,clearance:number){
  const placed:Dot[]=[]
  for(const dot of [row.selected,...row.dots.slice(0,-1).sort((a,b)=>a.rate-b.rate)]){
    const cx=x(dot.rate)
    const intervals=placed.flatMap(other=>{
      const d=other.last===row.selected.last?clearance+pitch*.5:pitch
      if(Math.abs(other.x-cx)>=d)return []
      const gap=Math.sqrt(Math.max(0,d*d-(other.x-cx)**2))
      return [[other.y-gap,other.y+gap]]
    }).sort((a,b)=>a[0]-b[0])
    let upper=0,lower=0
    for(const [lo,hi] of intervals)if(lo<=upper&&hi>upper)upper=hi
    for(let i=intervals.length-1;i>=0;i--){
      const [lo,hi]=intervals[i]
      if(hi>=lower&&lo<lower)lower=lo
    }
    const y=Math.abs(lower)<upper?lower:upper
    placed.push({...dot,x:cx,y})
  }
  return placed
}
function layout(rows:Horizon[],w:number){
  const small=w<735
  const a=small?15:w*.135,b=small?w-15:w*.642
  const rates=rows.flatMap(r=>r.dots.map(d=>d.rate))
  const min=Math.min(-.85,Math.min(...rates)-.65),max=Math.max(...rates)+.9
  const x=(v:number)=>a+(v-min)/(max-min)*(b-a)
  const ticks=Array.from({length:9},(_,k)=>(k-3)*5).filter(t=>t>=min&&t<=max)
  const h=small?Math.min(144,100+w*.1):Math.min(124,80+w*.037)
  const top=small?95:91
  const middle=small?h*.69:h*.5
  const room=small?h*.31-9:h*.5-10
  const groups=rows.map(r=>{
    let pitch=small?Math.min(7,w*.018):Math.min(10.4,w*.0101)
    let points=pack(r,x,pitch,small?8.9:10.75)
    while(pitch>2&&points.some(p=>Math.abs(p.y)+pitch*.5>room)){
      pitch*=.957
      points=pack(r,x,pitch,small?8.9:10.75)
    }
    return {points,radius:pitch*.435}
  })
  return {w,h,top,middle,groups,x,ticks,small,a,b,H:top+rows.length*h+4}
}
type Layout=ReturnType<typeof layout>
function focusDot(x:number,y:number,r:number){
  return <g transform={'translate('+x+','+y+')'}>
    <circle r={r+3.2} fill="#a8edd9" stroke="#fff" strokeWidth="1"/>
    <circle r={r} fill={sea} stroke="#fff" strokeWidth="1.5"/>
  </g>
}
function medianMark(x:number,y:number,z=5){
  return <path d={'M'+x+' '+(y-z*1.19)+'l'+z+' '+z*1.19+' -'+z+' '+z*1.19+' -'+z+' -'+z*1.19+'Z'} fill={ink} stroke="white" strokeWidth="1"/>
}
function Art({plot,box,hot,print=false}:{plot:Plot;box:Layout;hot?:Hot;print?:boolean}){
  const {rows,amount,real}=plot
  const {w,h,H,top,middle,groups,x,ticks,small,a,b}=box
  const last=rows[0].selected.last
  const key=small?Math.min(w*.038,16):Math.min(w*.017,17)
  const base=small?Math.min(18,w*.044):Math.min(17,w*.0164)
  const value=small?Math.min(23,w*.055):Math.min(26,w*.025)
  const accent=small?Math.min(24,w*.061):Math.min(27,w*.0265)
  const metricX=small?w*.51:w*.823,medX=w*.718
  const labelX=small?2:5
  return <svg width={w} height={H} viewBox={'0 0 '+w+' '+H} role="img" aria-label="Annualized returns by holding period" xmlns="http://www.w3.org/2000/svg"
    fill={ink} fontFamily={print?'Arial, sans-serif':'inherit'} fontWeight="650" style={{fontVariantNumeric:'tabular-nums'}}>
    <g fontSize={key} fill={dim}>
      {focusDot(10,17,6)}
      <text x="24" y={17+key*.34} fill={sea} fontWeight="700">{small?'End '+last:'Ending in '+last}</text>
      {medianMark(w*(small ? .314 : .212),17,6)}
      <text x={w*(small ? .32 : .212)+11} y={17+key*.34}>Median</text>
      <circle cx={w*(small ? .574 : .35)} cy="17" r="4.3" fill={blue}/>
      <text x={w*(small ? .575 : .35)+10} y={17+key*.34}>{'Earlier periods'}</text>
      {!small&&<><circle cx={w*.552} cy={17} r={4.3} fill={red}/><text x={w*.552+10} y={17+key*.34}>Loss</text></>}
      {!small&&<text x={w-3} textAnchor="end" y={17+key*.34}>{amountLabel(amount)+' invested'}</text>}
    </g>
    <path d={'M0 40H'+w} stroke={rule}/>
    <g fontSize={base} fill={dim} textAnchor="middle">
      {!small&&<>
        <text x={labelX} y="72" textAnchor="start">Held</text>
        <text x={medX} y="72">Median</text>
        <text x={metricX} y="72">Per year</text>
        <text x={w-3} textAnchor="end" y="72">{real?'Buying power':'End value'}</text>
      </>}
      {small&&<text x={2} y="63" textAnchor="start" fontSize={key}>{'Annualized · '+amountLabel(amount)+' invested'}</text>}
      {ticks.map(t=><g key={t}>
        <text x={x(t)} y={small?87:72} fontSize={small?key:base}>{t.toString().replace('-','−')+'%'}</text>
        <path d={'M'+x(t)+' '+(top-2)+'V'+(H-4)} stroke={t===0?'#91a9bb':'#d6e3ea'} strokeDasharray={t===0?'4 3':'2 5'} strokeWidth="1"/>
      </g>)}
    </g>
    {rows.map((row,i)=>{
      const {points,radius}=groups[i]
      const hi=hot?.i===i?hot.dot:null
      const point=hi??points[0], my=middle
      const title=small?25:middle-3,sub=small?45:middle+21
      const final=dollars(point.multiple*amount)
      const current=point.last===last
      const rateInk=point.rate<0?red:current?sea:'#1c5489'
      const half=small?h*.257:h*.417
      const xMid=x(row.median)
      return <g key={row.n} transform={'translate(0 '+(top+i*h)+')'} data-years={row.n}>
        {small&&<rect y="0" width={w} height="50" fill="white"/>}
        <path d={'M0 0H'+w} stroke={rule}/>
        <g fontSize={base} fill={dim}>
          <text x={labelX} y={title} fontSize={value} fontWeight="730" fill={ink} letterSpacing="-.6">{row.n} years</text>
          <text x={labelX} y={sub} fontSize={small?key:base*.93} fill={hi?'#154b86':dim}>{span(point)}</text>
          <text x={metricX} y={small?title:middle+accent*.34} fontSize={accent} fontWeight="740" textAnchor="middle" fill={rateInk} letterSpacing="-.6">{pct(point.rate)}</text>
          <text x={w-3} y={title} fontSize={Math.min(value,(small ? .311 : .125)*w/(final.length*.56))} textAnchor="end" fontWeight="720" fill={ink} letterSpacing="-.45">{final}</text>
          {small?<><text x={metricX} y={sub} fontSize={key} textAnchor="middle">Median {pct(row.median)}</text><text x={w-3} y={sub} fontSize={key} textAnchor="end">{real?'Buying power':'End value'}</text></>:<>
            <text x={medX} y={title} textAnchor="middle" fill={ink} fontSize={value*.86}>{pct(row.median)}</text>
            <text x={medX} y={sub} textAnchor="middle" fontSize={base*.87}>{points.length} {points.length===1?'period':'periods'}</text>
            <text x={w-3} y={sub} textAnchor="end" fontSize={base*.87}>{Number(point.multiple.toPrecision(4)).toLocaleString('en-US',{maximumFractionDigits:2})}×</text>
          </>}
        </g>
        <path d={'M'+a+' '+my+'H'+b} stroke="#e0eaf0"/>
        <path d={'M'+xMid+' '+(my-half)+'v'+(half*2)} stroke={ink} strokeWidth={1.4} strokeDasharray="3 3"/>
        {points.map(p=><circle data-first={p.first} data-last={p.last} data-rate={p.rate} key={p.last} cx={p.x} cy={my+p.y} fill={p.rate<0?red:blue} r={radius}/>)}
        {medianMark(xMid,my-half,small?4.5:6)}
        {focusDot(points[0].x,my,small?5.4:7.3)}
        {hi&&<circle cx={hi.x} cy={my+hi.y} r={radius+2.1} stroke={ink} strokeWidth={2} fill="white"/>}
      </g>
    })}
  </svg>
}
export function PeriodPlot(plot:Plot){
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(1000)
  const [hot,set]=useState<Hot>()
  const {rows,amount,real}=plot
  const box=useMemo(()=>layout(rows,width),[rows,width])
  const wide=useMemo(()=>layout(rows,1000),[rows])
  const email=useMemo(()=>layout(rows,480),[rows])
  const paper=useMemo(()=><>
    <div className="tp-print" aria-hidden="true" hidden><Art plot={{rows,amount,real}} box={wide} print/></div>
    <div className="tp-email" aria-hidden="true" hidden><Art plot={{rows,amount,real}} box={email} print/></div>
  </>,[wide,email,rows,amount,real])
  useEffect(()=>{
    const el=ref.current!
    const sync=()=>{if(el.clientWidth)resize(el.clientWidth);set(undefined)}
    sync()
    const obs=new ResizeObserver(sync)
    obs.observe(el)
    return ()=>obs.disconnect()
  },[])
  function inspect(e:MouseEvent<HTMLDivElement>){
    const rect=e.currentTarget.getBoundingClientRect()
    const x=e.clientX-rect.left,y=e.clientY-rect.top-box.top
    const i=Math.floor(y/box.h)
    if(i<0||i>=rows.length||x<box.a-12||x>box.b+12||(box.small&&y-i*box.h<48)){set(undefined);return}
    const distance=(p:Dot)=>(p.x-x)**2+(p.y+box.middle+i*box.h-y)**2
    const dot=box.groups[i].points.reduce((best,d)=>distance(d)<distance(best)?d:best)
    set(distance(dot)>625?undefined:{i,dot})
  }
  return <>
    <div ref={ref} className="tp-screen" tabIndex={0} role="group" aria-label="Inspect historical returns. Up and down change the holding period. Left and right change the end year. Escape resets."
      onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)inspect(e)}} onPointerDown={inspect} onClick={inspect}
      onPointerLeave={e=>{if(e.pointerType==='mouse')set(undefined)}} onPointerCancel={()=>set(undefined)} onBlur={()=>set(undefined)}
      onKeyDown={e=>{
        if(e.key==='Escape')set(undefined)
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return
        e.preventDefault()
        const i=Math.min(rows.length-1,Math.max(0,(hot?.i??0)+(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0)))
        const points=box.groups[i].points
        const target=(hot?.dot.last??points[0].last)+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)
        const dot=e.key==='Home'?points.reduce((a,b)=>a.last<b.last?a:b):e.key==='End'?points[0]:points.reduce((a,b)=>Math.abs(a.last-target)<Math.abs(b.last-target)?a:b)
        set({i,dot})
      }}>
      <Art plot={plot} box={box} hot={hot}/>
      <span aria-live="polite" className="mr-announce">{hot&&span(hot.dot)+', '+pct(hot.dot.rate)+' annualized, '+spoken(amount*hot.dot.multiple)}</span>
    </div>
    {paper}
  </>
}

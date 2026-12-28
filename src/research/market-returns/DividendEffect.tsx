import {memo, useLayoutEffect, useId, useRef, useState} from 'react'
import {amountLabel} from './amount'
import {dollars, spoken, type Point} from './compoundMath'
import {pct} from './report'
import {displayDollars} from './rollingGraphic'
import type {RollingChart} from './rollingChart'
import './DividendEffect.css'

const ink='#0a2237', muted='#334f63', teal='#006356', gold='#a15a08'
const shareOf=(p:Point)=>p.share===null?'—':pct(p.share)
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))

// Choose milestones from actual first crossings, allowing room for their dates.
// The dollar amount can be anything from $1 to $1B.
function milestones(points:Point[], width:number) {
  const smallest=Math.min(...points.map(p=>p.gap))
  const largest=Math.max(...points.map(p=>p.gap))
  const found:{i:number;label:string}[]=[]
  if(smallest<=0||largest/smallest<20)return found
  const targets=[.1,.47,.83]
  const choices=[]
  for(let e=Math.ceil(Math.log10(smallest));e<=Math.log10(largest);e++){
    const i=points.findIndex(p=>p.gap>=10**e)
    if(i<1||i>=points.length-1)continue
    const group=Math.max(0,Math.floor(e/3))
    const label='$'+10**(e-3*group)+['','K','M','B','T','Q'][group]
    choices.push({i,label,x:i/(points.length-1)})
  }
  for(const t of targets){
    const next=choices.filter(c=>c.x*width>9&&(1-c.x)*width>26&&
      found.every(v=>Math.abs(c.i-v.i)*width/(points.length-1)>70))
      .sort((a,b)=>Math.abs(t-a.x)-Math.abs(t-b.x))[0]
    if(next&&Math.abs(next.x-t)<.17)found.push(next)
  }
  return found.sort((a,b)=>a.i-b.i)
}

// A continuous inner arc preserves fractional percentages between the 100 ticks.
function ShareDial({point,id,size}:{point:Point;id:string;size:number}){
  const ratio=clamp((point.share??0)/100,0,1)
  const extent=ratio*100
  return <svg width={size} height={size} viewBox="-100 -100 200 200" aria-hidden="true">
    <defs>
      <linearGradient id={id+'dial'} x1="0" y1="0" x2="1" y2=".85">
        <stop stopColor="#00483f"/><stop offset=".43" stopColor="#007664"/><stop offset="1" stopColor="#1db29b"/>
      </linearGradient>
    </defs>
    <circle r="83" fill="#fff"/>
    <g transform="rotate(-90)" fill="none">
      <circle r="75" stroke="#e5ad62" strokeWidth="4"/>
      <circle r="75" stroke={teal} strokeWidth="4" pathLength="100" strokeDasharray={extent+' 100'}/>
      <circle r="88" stroke="#e8d8bc" strokeWidth="16" pathLength="100" strokeDasharray=".68 .32"/>
      <defs><mask id={id+'dialmask'}><circle r="88" pathLength="100" strokeDasharray={extent+' 100'} strokeWidth="19" fill="none" stroke="white"/></mask></defs>
      <circle r="88" stroke={'url(#'+id+'dial)'} mask={'url(#'+id+'dialmask)'} strokeWidth="16" pathLength="100" strokeDasharray=".68 .32"/>
      <circle cx="75" cy="0" r="5.8" fill={teal} stroke="#fff" strokeWidth="2" transform={'rotate('+360*ratio+')'}/>
    </g>
    <g textAnchor="middle">
      <text y="5" fontSize={shareOf(point).length>6?31:38} fontWeight="700" letterSpacing="-1.8" fill={ink}>{shareOf(point)}</text>
      <text y="31" fontSize="20" fontWeight="600" letterSpacing="-.6" fill={teal}>of balance</text>
    </g>
  </svg>
}

function Frame({point,width,height,id}:{point:Point;width:number;height:number;id:string}){
  const small=width<370, size=Math.min(Math.round(width*.385),height-12,180)
  const x=size+(small?9:18), right=width-x, title=displayDollars(point.gap)
  const figure=title.unit==='thousand'?dollars(point.gap):title.figure
  const unit=title.unit==='thousand'?'':title.unit
  const fs=Math.min(52,right/(.555*figure.length+.26*unit.length+.14))
  const label=Math.min(17,right/11.7)
  const lineSpace=small?22:27
  const whole=label+fs+lineSpace*2+(small?16:22)
  const y=(height-whole)/2+label
  const sep=y+fs+(small?13:18)
  return <g>
    <g transform={'translate(0 '+(height-size)/2+')'}>
      <ShareDial point={point} size={size} id={id}/>
    </g>
    <g transform={'translate('+x+' 0)'} fontWeight="700">
      <text y={y} fontSize={label} fill={ink} letterSpacing="-.35">Extra value by {point.year}</text>
      <text y={y+fs} fontSize={fs} fill={teal} letterSpacing={-.052*fs}>{figure}
        {unit&&<tspan dx={.13*fs} letterSpacing={-.021*fs} fontSize={fs*.54}>{unit}</tspan>}
      </text>
      <path d={'M0 '+sep+'H'+right} stroke="#c4ded8"/>
      {[point.price,point.total].map((v,i)=>{
        const value=dollars(v), ty=sep+lineSpace*(i+1)-2
        const f=Math.min(small?14:16,(right-14)/(6.2+value.length*.6))
        return <g key={i} fill={i?teal:gold} fontSize={f}>
          <circle cx="4" cy={ty-f*.36} r={f*.27}/>
          <text x="14" y={ty} fill={muted} letterSpacing="-.25" fontWeight="600">{i?'Reinvested':'Price only'}</text>
          <text x={right} y={ty} textAnchor="end">{value}</text>
        </g>
      })}
    </g>
  </g>
}

function Ridge({points,width,height,id,selected,log}:{points:Point[];width:number;height:number;id:string;selected:number|null;log:boolean}){
  const last=points.length-1, compact=width<380
  const transform=(n:number)=>log?Math.log(n):n
  const values=points.map(p=>transform(p.gap))
  const min=Math.min(...values,...(log?[]:[0])),max=Math.max(...values)
  const base=height-29, top=58
  const x=(i:number)=>9+(width-18)*i/last
  const pad=log?7:0
  const y=(i:number)=>base-pad-(values[i]-min)/(max-min||1)*(base-pad-top)
  const stride=(width-18)/last
  const path=values.map((_,i)=>x(i).toFixed(2)+','+y(i).toFixed(2)).join(' ')
  const pins=log?milestones(points,width-18):[]
  const labels=pins.length?pins:[...new Set([Math.round(last*.3),Math.round(last*.72)])]
    .filter(i=>i>0&&i<last&&x(i)>50&&width-x(i)>50)
    .map(i=>({i,label:dollars(points[i].gap)}))
  const focus=selected??last
  const tag=compact?13:14
  return <g>
    <defs>
      <linearGradient id={id+'bars'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={base}>
        <stop stopColor="#00665a"/><stop offset=".58" stopColor="#25ae91"/><stop offset="1" stopColor="#b4eade"/>
      </linearGradient>
      <linearGradient id={id+'edge'}><stop stopColor="#049481"/><stop offset=".74" stopColor="#006555"/><stop offset="1" stopColor="#024b43"/></linearGradient>
    </defs>
    <rect data-plot-size="" width={width} height={height} fill="transparent"/>
    {pins.length>0&&<text x="1" y="15" fontSize={tag} fontWeight="700" fill={muted}>Year-end milestones</text>}
    <polyline points={x(0)+','+base+' '+path+' '+x(last)+','+base} fill={'url(#'+id+'bars)'} opacity=".19"/>
    <path d={points.map((_,i)=>'M'+x(i).toFixed(2)+' '+base+'V'+y(i).toFixed(2)).join('')}
      stroke={'url(#'+id+'bars)'} strokeWidth={Math.min(14,stride*.68)} fill="none"/>
    <path d={'M1 '+base+'H'+(width-1)} stroke="#80b7ab"/>
    <polyline points={path} stroke={'url(#'+id+'edge)'} fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
    {labels.map(({i,label})=>{
      const cx=x(i),cy=y(i)
      const tx=clamp(cx,28,width-32)
      const ty=Math.max(pins.length&&tx<152?37:17,cy-49)
      return <g key={i} textAnchor="middle" fontWeight="700" data-pin={i}>
        <rect x={tx-27} y={ty-17} width="54" height="39" fill="transparent"/>
        <path d={'M'+cx+' '+(cy-4)+'L'+tx+' '+(ty+23)} stroke="#638c89" strokeWidth="1.25" strokeDasharray="2 2"/>
        <text x={tx} y={ty} fontSize={Math.min(compact?16:18,106/label.length)} fill={ink} letterSpacing="-.4">{label}</text>
        <text x={tx} y={ty+17} fontSize={tag} fill={teal} fontWeight="650">{points[i].year}</text>
        <circle cx={cx} cy={cy} r="5" fill="#fff" stroke="#006655" strokeWidth="2.5"/>
      </g>
    })}
    {[0,last].map(i=>
      <text key={i} x={i===0?1:i===last?width-1:x(i)} y={height-6} fill={muted} fontSize={tag}
        fontWeight="600" textAnchor={i===0?'start':i===last?'end':'middle'}>{points[i].year}</text>)}
    <text x={width/2} y={height-6} textAnchor="middle" fill={muted} fontSize={tag} fontWeight="600">
      {log?'Log':'Linear'} scale
    </text>
    {selected!==null&&<path d={'M'+x(focus)+' '+base+'V'+y(focus)} stroke="#093d38" strokeWidth="2"/>}
    <circle cx={x(focus)} cy={y(focus)} r="9" fill="#008e77" fillOpacity=".19"/>
    <circle cx={x(focus)} cy={y(focus)} r="6" fill="#005e50" stroke="white" strokeWidth="2"/>
  </g>
}

type Props={points:Point[];width:number;selected:number|null;print?:boolean}
function Art({points,width,selected,print}:Props){
  const id='de'+useId().replace(/\W/g,'')
  const stacked=width<810, single=points.length===1
  const wide=single?Math.min(width,490):stacked?Math.min(width,470):Math.min(462,width*.46)
  const top=wide<360?144:wide<420?166:196
  const area=stacked?Math.min(222,Math.max(164,width*.49)):top
  const height=top+(stacked&&!single?area+12:0)
  const left=stacked?0:wide+Math.round(width*.055)
  const point=points[selected??points.length-1]
  const log=needsLogScale(points)
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 '+width+' '+height} width={width} height={height}
    fontFamily={print?'Arial,sans-serif':'Instrument Sans,Segoe UI,Arial,sans-serif'} aria-hidden="true">
    <g transform={'translate('+(stacked||single?(width-wide)/2:0)+' 0)'}>
      <Frame point={point} width={wide} height={top} id={id}/>
    </g>
    {!single&&<svg data-ridge="" x={left} y={stacked?top+12:0} width={width-left} height={area}>
      <Ridge points={points} width={width-left} height={area} id={id} selected={selected} log={log}/>
    </svg>}
  </svg>
}

function needsLogScale(points:Point[]){
  const gaps=points.map(p=>p.gap)
  return Math.min(...gaps)>0&&Math.max(...gaps)/Math.min(...gaps)>=100
}

const Print=memo(function Print({points}:{points:Point[]}){
  return <>
    <div className="dp-print" hidden><Art points={points} width={902} selected={null} print/></div>
    <div className="dp-email" hidden><Art points={points} width={480} selected={null} print/></div>
  </>
})

export function DividendEffect({chart}:{chart:RollingChart}){
  const {dividends:points,amount}=chart
  const first=points[0],last=points.at(-1)!
  const [selected,select]=useState<number|null>(null)
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(900)
  useLayoutEffect(()=>{
    resize(ref.current!.clientWidth||900)
    const observer=new ResizeObserver(([entry])=>{if(entry.contentRect.width>0)resize(Math.floor(entry.contentRect.width))})
    observer.observe(ref.current!)
    return ()=>observer.disconnect()
  },[])
  const inspect=(e:React.PointerEvent<HTMLDivElement>)=>{
    const rect=ref.current!.querySelector('[data-plot-size]')?.getBoundingClientRect()
    if(!rect||e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom){
      if(e.pointerType==='mouse')select(null)
      return
    }
    const pin=(e.type==='pointerdown'||e.pointerType==='mouse')&&(e.target as Element).closest('[data-pin]')?.getAttribute('data-pin')
    const ratio=(e.clientX-rect.left)/rect.width
    const plot=ref.current!.querySelector<SVGSVGElement>('[data-ridge]')!.width.baseVal.value
    select(pin?Number(pin):clamp(Math.round((ratio*plot-9)/(plot-18)*(points.length-1)),0,points.length-1))
  }
  const point=points[selected??points.length-1]
  const period=first.year===last.year?String(first.year):first.year+'–'+last.year
  const read=(p:Point)=>p.year+', '+spoken(p.gap)+' more with dividends reinvested, '+shareOf(p)+' of '+spoken(p.total)+'. Price only, '+spoken(p.price)+'.'
  const summary=amountLabel(amount)+' became '+dollars(last.total)+' with reinvestment and '+dollars(last.price)+' from prices alone.'
  const note='Includes growth on dividends. Before inflation, taxes and fees.'+(first.year<1957?' Pre-1957 data is reconstructed.':'')
  const multi=points.length>1
  return <div className="mr-dividend-path dp-figure" data-period={period}
    data-title="What did reinvesting dividends add?" data-summary={summary} data-note={note}
    data-description={'U.S. stocks, '+period+'. '+summary+' '+read(last)} data-download={'TNI-Dividend-Effect-'+period.replace('–','-')}>
    {!chart.full&&<div className="dp-heading"><h3>Reinvesting dividends</h3><span>{amountLabel(amount)} invested in {first.year}</span></div>}
    <div className="dp-art" ref={ref} role={multi?'slider':'img'} tabIndex={multi?0:undefined}
      aria-label={multi?'Inspect dividend contribution by year':read(last)}
      aria-valuemin={multi?first.year:undefined} aria-valuemax={multi?last.year:undefined}
      aria-valuenow={multi?point.year:undefined} aria-valuetext={multi?read(point):undefined}
      onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)inspect(e)}}
      onPointerDown={inspect} onPointerLeave={e=>{if(e.pointerType==='mouse')select(null)}} onBlur={()=>select(null)}
      onKeyDown={e=>{
        if(!multi)return
        const i=selected??points.length-1
        const nav:Record<string,number>={ArrowLeft:i-1,ArrowDown:i-1,ArrowRight:i+1,ArrowUp:i+1,Home:0,End:points.length-1}
        if(e.key==='Escape')select(null)
        if(e.key in nav){e.preventDefault();select(clamp(nav[e.key],0,points.length-1))}
      }}>
      <Art width={width} points={points} selected={selected}/>
    </div>
    <Print points={points}/>
  </div>
}

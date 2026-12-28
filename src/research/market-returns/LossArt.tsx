import {useEffect,useMemo,useRef,useState,type MouseEvent} from 'react'
import {holdingResults as horizons} from './report'
import {amountLabel} from './amount'
import {dollars} from './compoundMath'
import {type LossStory,frequency,rate,tail,dates} from './lossData'

const ink='#0a2135',muted='#37526a',sea='#006457',blue='#205fa1',rose='#b42850',line='#d4e1e9'
const series=[
 {key:'nominalLosses',value:'total_return',color:blue,label:'Lost dollars',short:'Dollars'},
 {key:'realLosses',value:'real_total_return',color:rose,label:'Lost buying power',short:'Buying power'}
] as const
const peak=Math.max(...horizons.map(r=>frequency(Math.max(r.nominalLosses,r.realLosses),r.count)))
const high=Math.ceil(peak/10)*10
const axis=[1,5,10,15,20,25,30]
function geometry(w:number){
  const small=w<710
  const font=small?Math.min(16.5,Math.max(13,w*.04)):Math.min(17,Math.max(14,w*.018))
  const left=font*2.55,right=w-(small?15:22),step=(right-left)/29
  const top=small?96:103,base=top+(small?210:Math.min(337,w*.31))
  const x=(n:number)=>left+(n-1)*step
  const y=(v:number)=>base-v*(base-top)/(peak+1.6)
  const split=base+(small?62:72)
  const stripTop=split+(small?64:70)
  const stripLeft=small?17:font*7.3,stripRight=w-(small?3:font*8)
  const band=small?31:43
  const height=stripTop+band*2+(small?126:54)
  return {w,small,font,left,right,top,base,step,x,y,split,stripTop,stripLeft,stripRight,band,height}
}
type Box=ReturnType<typeof geometry>
function mark(x:number,y:number,red:boolean,r:number,stroke=1.5){
  return red?<path d={'M'+x+' '+(y-r*1.17)+'l'+r*1.17+' '+r*1.17+' -'+r*1.17+' '+r*1.17+' -'+r*1.17+' -'+r*1.17+'Z'} fill={rose} stroke="white" strokeWidth={stroke}/>:
    <circle cx={x} cy={y} r={r} fill={blue} stroke="white" strokeWidth={stroke}/>
}
function Lines({box,name}:{box:Box;name:string}){
  const {w,small,font,left,right,top,base,x,y,step}=box
  const boundary=tail.length?x(tail[0].years)-step*.5:w
  const mid=(boundary+w)/2
  return <>
    {tail.length>0&&<rect x={boundary} y={top-8} width={w-boundary} height={base-top+9} fill="#eef8f5" rx={9}/>}
    {Array.from({length:high/10+1},(_,i)=>i*10).filter(t=>t<=peak+1).map(t=>
      <g key={t}>
        <line x1={left-4} y1={y(t)} x2={right+4} y2={y(t)} stroke={t?line:'#99b1c0'} strokeDasharray={t?'4 4':undefined}/>
        <text x={left-8} y={y(t)+font*.34} fill={muted} fontSize={font} textAnchor="end">{t}%</text>
      </g>)}
    {series.slice().reverse().map(({key,color},j)=>{
      const coords=horizons.map(r=>[x(r.years),y(frequency(r[key],r.count))])
      const d='M'+coords.map(pair=>pair.join(' ')).join('L')
      const id='loss-'+name+'-'+j
      return <g key={key}>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".18"/><stop offset="100%" stopColor={color} stopOpacity=".018"/>
        </linearGradient></defs>
        <path d={d+'L'+right+' '+base+'H'+left+'Z'} fill={'url(#'+id+')'}/>
        <path d={d} stroke={color} strokeWidth={small?2.45:3.25} strokeLinejoin="round" strokeLinecap="round" fill="none"/>
      </g>
    })}
    {horizons.map(r=>{
      const bothZero=!r.nominalLosses&&!r.realLosses
      return <g key={r.years} data-years={r.years} data-cash={r.nominalLosses} data-real={r.realLosses} data-count={r.count}>
        {bothZero?<circle cx={x(r.years)} cy={base} r={small?2.65:4.55} fill={sea} stroke="#fff" strokeWidth="1.25"/>:
          series.map(({key},i)=><g key={key}>{mark(x(r.years),y(frequency(r[key],r.count)),!!i,small?3.1:5,small?1:1.5)}</g>)}
      </g>
    })}
    {tail.length>=9&&<g textAnchor="middle" fill={sea}>
      <rect x={boundary+3} y={top+(base-top)*.19} width={w-boundary-6} height={(base-top)*.46} fill="#eef8f5"/>
      <text x={mid} y={top+(base-top)*.32} fontSize={font} fontWeight="680">{tail[0].years}–30 years</text>
      <text x={mid} y={top+(base-top)*.32+(small?29:44)} fontWeight="740" letterSpacing="-.7" fontSize={small?font*1.54:font*2.15}>0 losses</text>
      <text x={mid} y={top+(base-top)*.32+(small?50:71)} fontSize={font*.94}>{small?'in this sample':'in dollars or buying power'}</text>
    </g>}
  </>
}
function Art({s,box,name}:{s:LossStory;box:Box;name:string}){
  const {row,p,amount}=s
  const {w,small,font,left,right,top,base,step,x,y,split,stripLeft,stripRight,stripTop,band,height}=box
  const isWorst=p.start===row.worstReal.start
  const n=row.years, pin=x(n)
  const unit=(stripRight-stripLeft)/row.count
  const pos=(i:number)=>stripLeft+unit*i
  const chosen=pos(p.start-row.periods[0].start)+unit/2
  const ticks=small?[0,Math.floor(row.count/3),Math.floor(row.count*2/3),row.count-1]:[0, ...row.periods.flatMap((r,i)=>r.start%20===0&&i>10&&i<row.count-11?[i]:[]),row.count-1]
  const sig=small?Math.min(32,w*.091):Math.min(37,w*.041)
  const title=small?font*1.15:font*1.26
  const tickY=base+(small?24:29)
  return <svg xmlns="http://www.w3.org/2000/svg" width={w} height={height} viewBox={'0 0 '+w+' '+height} fill={ink}
    fontWeight="640" fontFamily={name==='screen'?'inherit':'Arial, sans-serif'} style={{fontVariantNumeric:'tabular-nums'}}
    role="img" aria-label={s.desc}>
    <line x1={w/2} y1="4" x2={w/2} y2="69" stroke={line}/>
    {series.map(({key,label,color},i)=>{
      const start=i?w*.5+(small?12:32):3
      const val=rate(row[key],row.count)
      return <g key={key}>
        {mark(start+7,13,!!i,small?5.5:7,0)}
        <text x={start+21} y={13+font*.35} fontSize={small?font:font*1.1}>{label}</text>
        <text x={start} y="60" fill={color} fontSize={sig} fontWeight="740" letterSpacing="-1">{val}</text>
        <text x={start+(small?0:sig*3.94)} y={small?80:59} fill={muted} fontSize={small?font:font*1.08}>{row[key]} of {row.count} {small?'':'periods'}</text>
      </g>
    })}
    <Lines box={box} name={name}/>
    <line x1={pin} y1={tail.length&&n>=tail[0].years?top+(base-top)*.73:top-7} x2={pin} y2={base+4} stroke="#2a5062" strokeWidth={1.4} strokeDasharray="4 4"/>
    {series.map(({key,color},i)=>{
      const cy=y(frequency(row[key],row.count))
      if(i===1&&row.realLosses===row.nominalLosses)return null
      const both=!row.realLosses&&!row.nominalLosses
      return <g key={key}>
        <circle cx={pin} cy={cy} r={small?9:13} fill={both?sea:color} opacity=".15"/>
        {both?<circle cx={pin} cy={cy} r={small?5:7} fill={sea} stroke="white" strokeWidth="2"/>:mark(pin,cy,!!i,small?5.4:8,2)}
      </g>
    })}
    {axis.filter(t=>Math.abs(t-n)*step>(small?29:34)).map(t=>
      <text key={t} x={x(t)} y={tickY} fontSize={font} textAnchor="middle" fill={muted}>{t}</text>)}
    <rect x={pin-(small?14:19)} y={tickY-font-4} width={small?28:38} height={font+10} rx="6" fill={ink}/>
    <text x={pin} y={tickY} textAnchor="middle" fontSize={font} fill="white" fontWeight="700">{n}</text>
    <text x={(left+right)/2} textAnchor="middle" y={split-10} fill={muted} fontSize={font}>Years held</text>
    <path d={'M0 '+split+'H'+w} stroke={line}/>
    <text x="2" y={split+title+8} fontSize={title} fontWeight="720" letterSpacing="-.35">{n}-year periods</text>
    <text x={w-2} textAnchor="end" y={split+title+8} fill={sea} fontSize={title} fontWeight="710">{dates(p)}</text>
    <text x="2" y={stripTop-9} fontSize={font*.96} fill={muted}>By starting year</text>
    <text x={w-2} textAnchor="end" y={stripTop-9} fontSize={font*.96} fill={muted}>{isWorst?'Lowest buying power':'Selected period'}</text>
    {series.map(({value,short,color},j)=>{
      const yy=stripTop+band*j
      const final=j?s.buying:s.money
      const v=dollars(final)
      return <g key={value}>
        {small&&mark(6,yy+band*.5,!!j,4.4,0)}
        {row.periods.map((r,i)=><rect key={r.start} x={pos(i)} y={yy+2} width={Math.max(1,unit-(small ? .28 : .72))}
          height={band-5} rx={small ? .3 : 1.25} fill={r[value]<0?color:'#dfece9'} data-start={r.start} data-kind={value} data-loss={r[value]<0?'1':'0'}/>)}
        {!small?<g>
          <text x={2} y={yy+band*.62} fontSize={font} fill={color}>{short}</text>
          <text x={w-2} y={yy+band*.65} textAnchor="end" fontWeight="730" fontSize={Math.min(font*1.3,font*12.5/v.length)} fill={final<amount?rose:ink}>{v}</text>
        </g>:<g>
          <text x={j?w*.51:2} y={height-44} fontSize={font} fill={color} fontWeight="670">{short}</text>
          <text x={j?w*.51:2} y={height-15} fontSize={Math.min(font*1.57,w*.75/v.length)} fill={final<amount?rose:ink} fontWeight="735">{v}</text>
        </g>}
      </g>
    })}
    <rect x={chosen-Math.max(2.1,unit*.6)} y={stripTop} width={Math.max(4.2,unit*1.2)} height={band*2-1} fill="none" stroke={ink} strokeWidth={small?1.35:2} rx="2"/>
    {ticks.map(i=><text key={i} x={pos(i)+unit*.5} textAnchor={i===0?'start':i===row.count-1?'end':'middle'} y={stripTop+band*2+font+5} fontSize={font*.94} fill={muted}>{row.periods[i].start}</text>)}
    <text x={w-2} textAnchor="end" y={small?height-69:height-8} fontSize={font*.9} fill={muted}>{amountLabel(amount)} invested</text>
  </svg>
}
type Props={s:LossStory;hold:(n:number)=>void;choose:(year:number)=>void}
export function LossArt({s,hold,choose}:Props){
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(1000)
  useEffect(()=>{
    const node=ref.current!
    const sync=()=>{if(node.clientWidth)resize(node.clientWidth)}
    const obs=new ResizeObserver(sync)
    sync();obs.observe(node)
    return ()=>obs.disconnect()
  },[])
  const box=useMemo(()=>geometry(width),[width])
  const {row}=s
  function pick(e:MouseEvent<HTMLDivElement>){
    const rect=e.currentTarget.getBoundingClientRect(),dx=e.clientX-rect.x,dy=e.clientY-rect.y
    const {top,base,stripLeft,stripRight,stripTop,band}=box
    if(dy>top-9&&dy<base+35&&dx>=box.left-12&&dx<=box.right+12){
      const n=Math.min(30,Math.max(1,Math.round((dx-box.left)/box.step)+1))
      if(n!==row.years)hold(n)
    }else if(dx>=stripLeft&&dx<=stripRight&&dy>=stripTop-5&&dy<=stripTop+band*2+4){
      choose(row.periods[Math.min(row.count-1,Math.floor(row.count*(dx-stripLeft)/(stripRight-stripLeft)))].start)
    }
  }
  return <>
    <div ref={ref} className="ls-screen" onClick={pick} onPointerMove={e=>{if(e.buttons===1&&e.pointerType==='mouse')pick(e)}}>
      <Art s={s} box={box} name="screen"/>
    </div>
    <div className="ls-print" hidden aria-hidden="true"><Art s={s} box={geometry(1000)} name="wide"/></div>
    <div className="ls-email" hidden aria-hidden="true"><Art s={s} box={geometry(480)} name="email"/></div>
  </>
}

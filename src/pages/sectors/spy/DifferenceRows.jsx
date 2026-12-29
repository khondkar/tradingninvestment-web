import {useId,useMemo,useRef,useState,useLayoutEffect} from 'react'
import {date,ink,money,navy,rose,teal} from './study.mjs'
import {shortMoney,axisTicks} from './comparison.mjs'
import {inspector} from './Growth'

const fit=(text,size,width)=>Math.min(size,width/(text.length*.61))
const dollars=(v,digits)=>money(v,Math.abs(v)<100?2:digits)
function figures({gap,value},digits){
 const same=Math.abs(gap)<.005
 const sign=gap<0?'−':'+'
 const diff=same?'$0':sign+dollars(Math.abs(gap),digits)
 const balance=money(value,value<100000?2:digits)
 return {balance,tone:same?ink:gap<0?rose:teal,
  shortDiff:diff.length>10?sign+shortMoney(Math.abs(gap)):diff,
  shortBalance:balance.length>12&&value>=1e9&&value<1e10?money(value/1e6,2)+'M':balance.length>12?shortMoney(value):balance,
  description:same?'same as SPY':money(Math.abs(gap),2)+(gap>0?' more than SPY':' less than SPY')}
}

// Preserve every observation. Once marks would touch, trace the exact closes instead.
function history(points,x,y,step){
 if(step<2.1){
  const line='M'+points.map(({gap},i)=>x(i).toFixed(2)+' '+y(gap).toFixed(2)).join('L')
  return {line,area:line+'V'+y(0)+'H'+x(0)+'Z'}
 }
 const width=Math.min(10,step*.7),base=y(0)
 let above='',below=''
 points.forEach(({gap},i)=>{
  if(!gap)return
  const height=y(gap)-base
  const radius=Math.min(width/2,Math.abs(height)/2)
  const turn=Math.sign(height)*radius
  const bar='M'+(x(i)-width/2)+' '+base+'v'+(height-turn)+'q0 '+turn+' '+radius+' '+turn+'h'+(width-2*radius)+'q'+radius+' 0 '+radius+' '+(-turn)+'V'+base+'Z'
  if(gap>0)above+=bar
  else below+=bar
 })
 return {above,below}
}

function layout(series,sample,width){
 const small=width<680,top=small?34:45,pitch=small?71:98,reference=small?50:64
 const left=small?Math.max(54,Math.min(84,width*.16)):Math.min(140,width*.13)
 const right=width-(small?Math.max(93,Math.min(122,width*.28)):Math.min(375,width*.35))
 const last=sample.length-1,step=(right-left)/last,x=i=>left+i*step
 const peers=series.slice(1).sort((a,b)=>b.value-a.value)
 let high=0,low=0
 for(const fund of peers)for(const point of fund.points){
  high=Math.max(high,point.gap)
  low=Math.min(low,point.gap)
 }
 const margin=small?10:14
 const y=v=>high===low?pitch/2:margin+(high-v)/(high-low)*(pitch-2*margin)
 const bottom=top+peers.length*pitch+reference
 const rows=[...peers,series[0]].map((s,i)=>({
  ...s,offset:top+i*pitch,h:i===peers.length?reference:pitch,
  marks:i===peers.length?null:history(s.points,x,y,step)
 }))
 const ticks=axisTicks(sample,Math.min(5,Math.max(2,Math.floor((right-left)/72))))
 return {small,top,left,right,bottom,height:bottom+29,rows,ticks,x,y}
}

function Trace({marks,id,color,left,right,h,zero}){
 if(!marks)return <path d={'M'+left+' '+h/2+'H'+right} stroke={teal} strokeWidth="1.7" strokeDasharray="5 4"/>
 const split=zero/h
 return <>
  <defs>
   <linearGradient id={id} x1="0" x2="0" y1="0" y2={h} gradientUnits="userSpaceOnUse">
    <stop stopColor={color}/><stop offset={split} stopColor={color} stopOpacity=".6"/>
    <stop offset={split} stopColor={rose} stopOpacity=".7"/><stop offset="1" stopColor={rose}/>
   </linearGradient>
   {marks.line&&<linearGradient id={id+'-edge'} x1="0" x2="0" y1="0" y2={h} gradientUnits="userSpaceOnUse">
    <stop offset={split} stopColor={color}/><stop offset={split} stopColor={rose}/>
   </linearGradient>}
  </defs>
  <path d={'M'+(left-5)+' '+zero+'H'+(right+5)} stroke="#b6cbd0" strokeWidth="1"/>
  {marks.line?<><path fill={'url(#'+id+')'} d={marks.area} opacity=".38"/>
   <path stroke={'url(#'+id+'-edge)'} strokeWidth="1.65" d={marks.line} fill="none" strokeLinejoin="round"/></>
  :<><path d={marks.above} fill={'url(#'+id+')'}/><path d={marks.below} fill={rose}/></>}
 </>
}

function Marker({point,color,cx,cy,small}){
 return <g transform={'translate('+cx+' '+cy+')'} fill={point.gap<0?rose:color}>
  <circle r={small?6:9} opacity=".16"/><circle r={small?3.7:5.3} stroke="white" strokeWidth="1.6"/>
 </g>
}

export default function DifferenceRows({sample,series,compact,plot,digits=0,pinned,onPin}){
 const [cursor,move]=useState(null),[hot,hover]=useState(''),[local,setLocal]=useState('')
 const fixed=pinned??local,lock=onPin??setLocal,active=hot||fixed
 const box=useRef(null),uid='rows'+useId().replace(/[^a-z0-9]/gi,'')
 const [width,resize]=useState(compact?358:1120)
 useLayoutEffect(()=>{
  const observer=new ResizeObserver(([entry])=>resize(Math.max(288,Math.round(entry.contentRect.width))))
  observer.observe(box.current)
  return ()=>observer.disconnect()
 },[])
 const scene=useMemo(()=>layout(series,sample,width),[series,sample,width])
 const {small,top,left,right,bottom,height,rows,ticks,x,y}=scene
 const last=sample.length-1,at=cursor===null?last:Math.min(last,cursor)
 const viewBox='0 0 '+width+' '+height
 const keySize=small?Math.min(14,width/25):Math.min(17,width/46)
 const valueX=width-(width-right)*.49
 const labelSize=small?Math.min(17,left*.28):Math.min(24,left*.23)
 const labels=rows.map(s=>figures(s.points[at],digits))
 const summary=rows.map((s,i)=>s.ticker+' '+labels[i].balance+', '+labels[i].description).join(', ')
 function amounts(i,end){
  const {shortDiff,shortBalance,balance,tone}=end?figures(rows[i].points[last],digits):labels[i]
  const shown=small?shortBalance:balance
  const mid=rows[i].h/2
  return <>
   <text x={small?width-1:valueX} y={mid+(small?15:7)} fill={small?ink:navy}
    fontSize={fit(shown,small?13.5:22,(width-right)*(small ? .9 : .45))} fontWeight={small?540:620}>{shown}</text>
   <text x={width-1} y={mid+(small?-2:9)} fill={tone}
    fontSize={fit(shortDiff,small?20:28,(width-right)*(small ? .9 : .44))} fontWeight="740">{shortDiff}</text>
  </>
 }
 return <div className="sp-plot-ledger sp-differences">
  <div ref={box} className="sp-ledger sp-bands">
   <svg ref={plot} className="sr-plot" viewBox={viewBox}
    {...inspector(sample.length,at,move,move,left/width,right/width)}
    aria-label="Dollar difference from SPY on the same scale for every fund. Use arrow keys to compare dates."
    aria-valuetext={date(sample[at].date)+', '+summary}>
    <g fontSize={keySize} fontWeight="600" fill={navy}>
     {!small&&<><text x="1" y="26" fill={ink}>Fund</text>
      <text x={valueX} y="26" textAnchor="end" fill={ink}>Balance</text>
      <text x={width-1} y="26" textAnchor="end" fill={ink}>vs. SPY</text></>}
     <text x={small?0:left-4} y={small?21:26}><tspan fill={teal} fontWeight="760">+</tspan> More than SPY</text>
     <text x={small?width/2:(left+right)/2} y={small?21:26} textAnchor="middle"><tspan fill={teal} fontWeight="760">$0</tspan> Same as SPY</text>
     <text x={small?width:right+4} y={small?21:26} textAnchor="end"><tspan fill={rose} fontWeight="760">−</tspan> Less than SPY</text>
    </g>
    {ticks.map(({index,label})=><g key={index}>
     <path d={'M'+x(index)+' '+top+'V'+bottom} stroke="#e1ebee" strokeDasharray="2 4"/>
     <text x={x(index)} y={bottom+18} textAnchor="middle" fontSize={small?12:14} fill={ink}>{label}</text>
    </g>)}
    {rows.map(({ticker,color,points,offset,h,marks},i)=>{
     const point=points[at],cy=marks?y(point.gap):h/2
     return <g key={ticker} transform={'translate(0 '+offset+')'}>
      {active===ticker&&<rect width={width} height={h} rx="8" fill={color} opacity=".045"/>}
      <path d={'M0 0H'+width} stroke="#dfe8ec"/>
      <g opacity={!active||active===ticker||!marks?1:.38}>
       <Trace {...{marks,color,left,right,h}} id={uid+i} zero={y(0)}/>
       {cursor!==null&&<path data-cursor="" d={'M'+x(at)+' 0V'+h} stroke="#587383" strokeDasharray="3 3"/>}
       <g data-cursor=""><Marker {...{point,color,small,cy}} cx={x(at)}/></g>
      </g>
      <g data-cursor="" textAnchor="end">{amounts(i,false)}</g>
     </g>
    })}
    {cursor!==null&&<g data-cursor="">
     <rect y={bottom} width={width} height="29" fill="white"/>
     <g transform={'translate('+Math.max(0,Math.min(width-118,x(at)-59))+' '+bottom+')'}>
      <rect width="118" height="28" rx="7" fill={navy}/><text x="59" y="19" fontSize="13" textAnchor="middle" fontWeight="640" fill="white">{date(sample[at].date)}</text>
     </g>
    </g>}
    <g display="none" data-export-view={viewBox}>
     {rows.map(({ticker,color,offset,h,points,marks},i)=><g key={ticker} transform={'translate(0 '+offset+')'}>
      <Marker {...{color,small}} point={points[last]} cx={right} cy={marks?y(points[last].gap):h/2}/>
      <text fill={color} x="0" y={h/2+labelSize*.34} fontWeight="750" fontSize={fit(ticker,labelSize,left-9)}>{ticker}</text>
      <g textAnchor="end">{amounts(i,true)}</g>
     </g>)}
    </g>
   </svg>
   {rows.map(({ticker,color,offset,h},i)=><button key={ticker} type="button" className="sp-fund"
    style={{'--tone':color,top:offset/height*100+'%',height:h/height*100+'%',width:(left-9)/width*100+'%',fontSize:fit(ticker,labelSize,left-9)}}
    aria-label={'Highlight '+ticker+', '+labels[i].balance+', '+labels[i].description} aria-pressed={fixed===ticker}
    onPointerEnter={e=>{if(e.pointerType==='mouse')hover(ticker)}} onPointerLeave={()=>hover('')}
    onFocus={()=>hover(ticker)} onBlur={()=>hover('')}
    onClick={()=>{lock(fixed===ticker?'':ticker);hover('')}}
    onKeyDown={e=>{if(e.key==='Escape'){lock('');hover('')}}}><b>{ticker}</b></button>)}
  </div>
  {onPin&&<div className="sp-hint">{fixed?<button type="button" onClick={()=>lock('')}>Show all funds ×</button>:'Select a ticker to highlight it'}</div>}
 </div>
}

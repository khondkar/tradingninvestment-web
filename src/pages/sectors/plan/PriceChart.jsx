import {useState,useRef,useEffect} from 'react'
const fmt=(n)=>'$'+n.toFixed(2)
const date=(s,long=false)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:long?'numeric':undefined,timeZone:'UTC'}).format(new Date(s))
const colors=['#1663b8','#966326','#8157a5']
function chip(text,fill){const [name,num]=text.split(' $');return <span key={text}><i style={{background:fill}}/>{name} <b style={{fontWeight:650}}>{'$'+num}</b></span>}
export default function PriceChart({symbol,study,plan,weekly,setWeekly}){
 const ref=useRef(null)
 const [w,size]=useState(750),[pointer,hover]=useState(null)
 useEffect(()=>{const obs=new ResizeObserver(([e])=>{if(e.contentRect.width>0)size(Math.floor(e.contentRect.width))});obs.observe(ref.current);return()=>obs.disconnect()},[])
 const small=w<530, narrow=w<370, data=(weekly?study.weekly:study.daily).slice(-(small?33:weekly?52:65))
 const right=w-(small?82:96),pad=5,H=small?179:208,volH=small?33:40,top=11
 const step=(right-pad)/(data.length+1),x=i=>pad+(i+.55)*step
 const periods=weekly?[10,40]:[20,50,200]
 const levels=plan.error?[]:[{key:'Target',abbr:'T',v:plan.target,color:'#007960'},{key:'Entry',abbr:'E',v:plan.entry,color:'#155caa'},{key:'Stop',abbr:'S',v:plan.stop,color:'#bd3e49'}]
 let lo=Math.min(...data.flatMap(d=>[d.low,...d.ma])),hi=Math.max(...data.flatMap(d=>[d.high,...d.ma]))
 const range=hi-lo||1
 const visible=levels.filter(l=>l.v>=lo-range*.55&&l.v<=hi+range*.55)
 lo=Math.min(lo,...visible.map(m=>m.v));hi=Math.max(hi,...visible.map(m=>m.v))
 const y=v=>top+H*(hi-v)/(hi-lo||1)
 const volMax=Math.max(...data.map(d=>d.volume)),base=H+top+volH+12
 const active=pointer===null?data.length-1:Math.min(pointer,data.length-1),row=data[active]
 const labels=visible.map((l,i)=>Math.min(Math.max(y(l.v),top+i*24),H+top-24*(visible.length-1-i)))
 for(let i=1;i<labels.length;i++)labels[i]=Math.max(labels[i],labels[i-1]+24)
 const ticks=small?3:6
 const inspect=(e)=>{const dx=e.clientX-e.currentTarget.getBoundingClientRect().left;hover(Math.max(0,Math.min(data.length-1,Math.round((dx-pad)/step-.55))))}
 return <div className="td-cream">
   <div className="td-charthead"><strong>{symbol} price &amp; volume</strong><div className="tni-trade-horizon" role="group" aria-label="Chart interval">{['Daily','Weekly'].map((lab,i)=><button key={lab} aria-pressed={weekly===!!i} onClick={()=>{hover(null);setWeekly(!!i)}}>{lab}</button>)}</div></div>
   <div className="td-leg">{periods.map((n,i)=>chip(n+(weekly?'W':'D')+' SMA '+fmt(row.ma[i]),colors[i]))}</div>
   <div ref={ref} className="td-plot">
    <svg viewBox={'0 0 '+w+' '+(base+25)} width="100%" height={base+25} role="slider" tabIndex="0" aria-label={symbol+' chart, arrow keys inspect candles'} aria-valuemin={0} aria-valuemax={data.length-1} aria-valuenow={active} aria-valuetext={date(row.date,true)+' close '+fmt(row.close)} onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={()=>hover(null)} onBlur={()=>hover(null)} onKeyDown={e=>{const a={ArrowLeft:Math.max(0,active-1),ArrowRight:Math.min(data.length-1,active+1),Home:0,End:data.length-1,Escape:null};if(e.key in a){e.preventDefault();hover(a[e.key])}}}>
    {Array.from({length:ticks+1},(_,j)=>{
      const i=Math.round((data.length-1)*j/ticks)
      return <g key={i}><line x1={x(i)} x2={x(i)} y1={top} y2={base} stroke="#e5dfd1" strokeDasharray="2 3"/><text x={x(i)} y={base+17} textAnchor={j===0?'start':j===ticks?'end':'middle'}>{date(data[i].date)}</text></g>
    })}
    {[0,.25,.5,.75,1].map(t=>{
      const p=hi-t*(hi-lo),pos=y(p)
      return <g key={t}><line x1={pad} x2={right} y1={pos} y2={pos} stroke="#e2dbce"/>{labels.every(v=>Math.abs(v-pos)>20)&&<text x={w-4} textAnchor="end" y={pos+4}>{fmt(p)}</text>}</g>
    })}
    <line x1={pad} x2={right} y1={base-volH-5} y2={base-volH-5} stroke="#e0d7c3"/>
    {data.map((d,i)=>{
      const v=d.volume/volMax*volH,bw=Math.max(1,step*.67),color=d.close>=d.open?'#09826d':'#c54c53'
      return <g key={d.date} transform={'translate('+x(i)+',0)'} fill={color}>
       <line x1={0} x2={0} y1={y(d.high)} y2={y(d.low)} stroke={color} strokeWidth={small?1:1.3}/>
       <rect x={-bw/2} width={bw} y={y(Math.max(d.open,d.close))} height={Math.max(1,Math.abs(y(d.close)-y(d.open)))} rx={.7}/>
       <rect x={-bw/2} width={bw} y={base-v} height={v} opacity={.48} rx={.6}/>
      </g>
    })}
    {periods.map((n,j)=><polyline key={n} fill="none" points={data.map((d,i)=>x(i)+','+y(d.ma[j])).join(' ')} stroke={colors[j]} strokeWidth={small?1.55:2.1} strokeLinejoin="round"/>)}
    {visible.map((l,i)=><g key={l.key}>
      <path d={'M'+pad+' '+y(l.v)+' H'+right+' L'+(right+5)+' '+labels[i]} fill="none" stroke={l.color} strokeWidth="1.25" strokeDasharray="5 4"/>
      <rect x={right+3} y={labels[i]-10} width={w-right-3} height={20} rx={4} fill={l.color}/>
      <text x={(right+3+w)/2} textAnchor="middle" y={labels[i]+4} style={{fill:'#fff',fontWeight:650,fontSize:small?11:12}}>{l.key} {l.v.toFixed(2)}</text>
    </g>)}
    {pointer!==null&&<g><line x1={x(active)} x2={x(active)} y1={3} y2={base} stroke="#344c6d" strokeDasharray="3 3"/><circle cx={x(active)} cy={y(row.close)} r={4} fill="#173e68" stroke="white" strokeWidth={1.5}/></g>}
    </svg>
   </div>
   <div className="td-ohlc"><b>{date(row.date,true)}</b>{['Open','High','Low','Close'].map(n=><span key={n}>{small?n[0]:n} <b>{row[n.toLowerCase()].toFixed(2)}</b></span>)}<span>Vol <b>{(row.volume/1e6).toFixed(1)}M</b></span>{weekly&&active===data.length-1&&<span>Week to date</span>}</div>
   {levels.length>visible.length&&<div className="td-note">{levels.filter(l=>!visible.includes(l)).map(l=>l.key+' '+fmt(l.v)).join(' · ')} outside the displayed scale.</div>}
 </div>
}

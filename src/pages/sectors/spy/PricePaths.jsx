import {useMemo,useState,useEffect,useRef,useId} from 'react'
import {date,pc,navy,teal,ink,rose,money} from './study.mjs'
import {shortMoney,grid,separate,axisTicks,compareSeries,monthCloses} from './comparison.mjs'
import {inspector} from './Growth'
import DifferenceRows from './DifferenceRows'

const signed=(n,digits)=>Math.abs(n)<.005?'$0':(n<0?'−':'+')+money(Math.abs(n),digits)
export function PricePaths(props){
 return props.gap&&!props.overlay?<DifferenceRows {...props}/>:<LinePaths {...props}/>
}
function LinePaths({sample,series,loss,gap,compact,plot,digits=0,pinned,onPin}){
 const wash='wash'+useId().replace(/[^a-z0-9]/gi,'')
 const [cursor,move]=useState(null)
 const [hot,focus]=useState(''),[local,setLocal]=useState('')
 const fixed=pinned??local,lock=onPin??setLocal
 const active=hot||fixed
 const last=sample.length-1,at=cursor==null?last:Math.min(cursor,last)
 const type=loss?'loss':gap?'gap':'value'
 const width=compact?380:738,height=compact?255:348
 const top=18,bottom=height-37
 const scene=useMemo(()=>{
  const rows=series.map(f=>f.points.map(p=>p[type]))
  const all=rows.flat()
  const {low,high,ticks}=grid(Math.min(...all),Math.max(...all),compact?4:5)
  const label=v=>loss?(Math.abs(v)<.001?'0%':pc(v,Number.isInteger(v)?0:2)):(v<-.001?'−':v>.001&&gap?'+':'')+shortMoney(Math.abs(v))
  const font=compact?12.5:14
  const left=Math.max(compact?36:48,Math.max(...ticks.map(v=>label(v).length))*font*.58+7)
  const maxLen=Math.max(...series.map(s=>s.ticker.length))
  const tagged=maxLen<=(compact?5:9)
  const right=width-(tagged?Math.max(compact?52:70,24+maxLen*font*.77):10)
  const x=i=>left+i*(right-left)/last
  const y=n=>top+(high-n)/(high-low)*(bottom-top)
  const yEnd=rows.map(values=>y(values[last]))
  const names=separate(yEnd,top,bottom,compact?18:22)
  const paths=rows.map(values=>'M'+values.map((v,i)=>x(i).toFixed(1)+' '+y(v).toFixed(2)).join('L'))
  const dates=axisTicks(sample,compact?3:5)
  const baseline=loss?0:y(rows[0][0])
  const rank=series.slice().sort((a,b)=>loss?b.loss-a.loss:b.value-a.value)
  return {x,y,ticks,baseline,names,label,dates,tagged,paths,left,right,font,rank}
 },[series,type,sample,compact,gap,loss])
 const {x,y,ticks,baseline,names,label,dates,tagged,paths,left,right,font,rank}=scene
 const line=(s,index)=>{
  const muted=active&&active!==s.ticker,selected=active===s.ticker
  const end=y(s.points[last][type])
  const reference=gap&&index===0
  return <g key={s.ticker} opacity={muted&&!reference ? .22 : 1}>
   <path d={paths[index]} fill="none" stroke={s.color} strokeDasharray={reference?'6 4':undefined} strokeWidth={selected?3.4:index===0?2.65:2.05} strokeLinejoin="round" strokeLinecap="round"/>
   {tagged&&<><path d={'M'+right+' '+end+'L'+(right+11)+' '+names[index]+'h4'} stroke={s.color} strokeWidth="1.2" fill="none"/>
    <text x={right+18} y={names[index]+4.4} fill={s.color} fontWeight="720" fontSize={font}>{s.ticker}</text></>}
   <circle cx={right} cy={end} r={compact?6.5:9} fill={s.color} opacity=".14"/>
   <circle cx={right} cy={end} r={compact?3.7:4.7} fill={s.color} stroke="white" strokeWidth="1.6"/>
  </g>
 }
 const read=r=>loss?pc(r.loss):money(r.value,gap&&r.value<100000?2:digits)
 const tip=series.map((s,i)=>{
  const point=s.points[at]
  const relative=Math.abs(point.gap)<.005?'same as SPY':money(Math.abs(point.gap),2)+(point.gap>0?' more than SPY':' less than SPY')
  return s.ticker+' '+read(point)+(gap&&i?', '+relative:'')
 }).join(', ')
 const keyHeight=gap?(compact?31:38):0
 const highlight=Math.max(0,series.findIndex(s=>s.ticker===active))
 const baseY=loss||gap?y(0):bottom
 const header=[date(sample[last].date),loss?'From peak':'Value',loss?'Worst':gap?'vs. SPY':'Return']
 const rowHeight=compact?27:34
 return <div className="sp-plot-ledger">
  <svg ref={plot} className="sr-plot" viewBox={'0 '+(-keyHeight)+' '+width+' '+(height+keyHeight)}
    {...inspector(sample.length,at,move,move,left/width,right/width)}
    aria-label={loss?'Drawdowns since the previous high':gap?'Dollar difference from SPY. Zero means the investments are worth the same. Use arrow keys to inspect a date.':'Investment growth with distributions reinvested'}
    aria-valuetext={date(sample[at].date)+', '+tip}>
   {gap&&<g fontSize={compact?15:16} fontWeight="610" fill={navy}>
    <text x="1" y={-keyHeight/2+3}><tspan fill={teal} fontWeight="750">+</tspan> More than SPY</text>
    <text x={width/2} y={-keyHeight/2+3} textAnchor="middle"><tspan fill={series[0].color} fontWeight="750">$0</tspan> Same as SPY</text>
    <text x={width-1} y={-keyHeight/2+3} textAnchor="end"><tspan fill={rose} fontWeight="750">−</tspan> Less than SPY</text>
   </g>}
   {(!gap||highlight!==0)&&<>
    <defs>
     <linearGradient id={wash} x1="0" x2="0" y1={loss?'100%':'0%'} y2={loss?'0%':'100%'}>
      <stop stopColor={series[highlight].color} stopOpacity=".2"/>
      <stop offset="1" stopColor={series[highlight].color} stopOpacity=".015"/>
     </linearGradient>
    </defs>
    <path d={paths[highlight]+'V'+baseY+'H'+left+'Z'} fill={'url(#'+wash+')'}/>
   </>}
   {ticks.map(v=><g key={v}>
    {(!gap||v!==0)&&<path d={'M'+left+' '+y(v)+'H'+right} stroke={Math.abs(y(v)-baseline)<2?'#a5b7c5':'#d9e3e9'} strokeDasharray="3 4"/>}
    <text x={left-7} y={y(v)+4} fontSize={font} textAnchor="end" fontWeight={gap&&v===0?750:undefined} fill={gap&&v===0?series[0].color:ink}>{label(v)}</text>
   </g>)}
   {!loss&&!gap&&<path d={'M'+left+' '+baseline+'H'+right} stroke="#8ba0b2" strokeDasharray="4 4"/>}
   {dates.map(({index,label})=><text key={index} y={height-8} x={x(index)} textAnchor={index===0?'start':index===last?'end':'middle'} fontSize={font} fill={ink}>{label}</text>)}
   {series.map((s,i)=>s.ticker!==active?line(s,i):null)}
   {series.map((s,i)=>s.ticker===active?line(s,i):null)}
   <g display="none" data-export-view={'0 '+(-keyHeight)+' '+width+' '+(height+keyHeight+(rank.length+1)*rowHeight+10)}>
    { [null,...rank].map((s,i)=>{
     const point=s?.points[last],rate=s&&(loss?s.loss:gap?point.gap:point.change)
     const cols=s?[s.ticker,read(point),gap?signed(rate,Math.abs(rate)<100?2:digits):pc(rate)]:header
     return <g key={i} transform={'translate(0 '+(height+8+i*rowHeight)+')'} fontWeight={s?700:500} fontSize={s?rowHeight*.55:rowHeight*.48}>
      <path d={'M1 0H'+(width-1)} stroke="#deeaed"/>
      <text x="2" y={rowHeight*.71} fill={s?s.color:ink}>{cols[0]}</text>
      <text x={width*.6} y={rowHeight*.71} textAnchor="end" fill={s?navy:ink}>{cols[1]}</text>
      <text x={width-2} y={rowHeight*.71} textAnchor="end" fill={!s||rate===0?ink:rate<0?rose:teal}>{cols[2]}</text>
     </g>
    })}
   </g>
   {cursor!==null&&<g data-cursor="">
    <path d={'M'+x(at)+' '+top+'V'+bottom} stroke="#748b9b" strokeDasharray="4 3"/>
    {series.map(s=><circle key={s.ticker} cx={x(at)} cy={y(s.points[at][type])} r="4.5" fill={s.color} stroke="white" strokeWidth="1.5"/>)}
    <g transform={'translate('+Math.max(0,Math.min(right-115,x(at)-57))+','+(height-28)+')'}>
     <rect width="115" height="27" rx="6" fill={navy}/><text x="57" y="18" fill="white" textAnchor="middle" fontSize="13" fontWeight="650">{date(sample[at].date)}</text>
    </g>
   </g>}
  </svg>
  <div className="sp-ledger" aria-label="Select an investment to highlight its line">
   <div className="sp-fields"><span>{date(sample[at].date)}</span><span>{loss?'From peak':'Value'}</span><span>{loss?'Worst':gap?'vs. SPY':'Return'}</span></div>
   {rank.map(s=>{
    const point=s.points[at],rate=loss?s.loss:gap?point.gap:point.change
    const score=gap?signed(rate,Math.abs(rate)<100?2:digits):pc(rate)
    return <button type="button" key={s.ticker} aria-pressed={fixed===s.ticker}
      aria-label={'Highlight '+s.ticker+', '+read(point)+', '+(loss?'worst decline ':gap?'versus SPY ':'total return ')+score}
      data-active={active===s.ticker} style={{'--tone':s.color}}
      onPointerEnter={e=>{if(e.pointerType==='mouse')focus(s.ticker)}} onPointerLeave={()=>focus('')}
      onBlur={()=>focus('')} onFocus={()=>focus(s.ticker)}
      onClick={()=>{lock(fixed===s.ticker?'':s.ticker);focus('')}}
      onKeyDown={e=>{if(e.key==='Escape'){lock('');focus('')}}}>
     <b><i/>{s.ticker}</b>
     <strong title={read(point)} className={read(point).length>10?'sp-tight':undefined}>{!loss&&read(point).length>12?shortMoney(point.value):read(point)}</strong>
     <span title={score} className={score.length>8?'sp-tight':undefined} style={{color:rate<0?rose:rate===0?ink:teal}}>{gap&&score.length>9?(rate<0?'−':'+')+shortMoney(Math.abs(rate)):score}</span>
    </button>
   })}
   {onPin&&<div className="sp-hint">{fixed?<button type="button" onClick={()=>lock('')}>Show all lines ×</button>:'Select a ticker to focus on it'}</div>}
  </div>
 </div>
}

export function PeerFrame({chosen,rows,amount,loss,gap,monthly,overlay}){
 const wrap=useRef(null)
 const [compact,resize]=useState(true)
 useEffect(()=>{
  const ro=new ResizeObserver(([entry])=>resize(entry.contentRect.width<820))
  ro.observe(wrap.current)
  return ()=>ro.disconnect()
 },[])
 const series=useMemo(()=>compareSeries(rows,chosen,amount),[rows,chosen,amount])
 return <section ref={wrap} className="sp-frame">
  <h2>{loss?'Drawdown':gap?'Dollar difference from SPY':'Investment growth'} · {money(amount,amount%1?2:0)} each</h2>
  <p>{date(rows[0].date)} – {date(rows.at(-1).date)} · Dividends reinvested{monthly?' · Month ends and latest close':''}</p>
  <PricePaths {...{loss,gap,overlay,compact}} {...monthCloses(rows,series,monthly)} digits={amount%1?2:0}/>
 </section>
}

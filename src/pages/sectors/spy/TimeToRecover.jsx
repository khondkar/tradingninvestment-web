import {useRef,useState} from 'react'
import {ChartTools,Icon} from './ChartTools'
import {format,pc,teal,rose,navy,ink,date} from './study.mjs'

export default function TimeToRecover({series,compact,first,last}){
 const plot=useRef(null)
 const [pin,choose]=useState(''),[hover,focus]=useState('')
 const active=series.find(s=>s.ticker===(hover||pin))??series[0]
 const longest=Math.max(1,...series.map(s=>s.days))
 const W=compact?378:1080,left=compact?84:212,right=compact?300:960
 const h=compact?62:64,H=h*series.length+8
 const x=d=>left+d/longest*(right-left)
 const open=s=>s.loss<0&&!s.recovery
 const total=s=>!s.loss?'No dip':format(s.days)+(open(s)?'+':'')+(compact?'d':s.days===1?' day':' days')
 const rows=[['Ticker','Peak','Low','Drawdown (%)','First recovery','Days to low','Days from low to recovery','Days from peak through recovery or end','Through'],
  ...series.map(s=>[s.ticker,s.loss?s.peak:'',s.loss?s.low:'',s.loss.toFixed(4),s.recovery??'',s.fall,s.recovery?s.days-s.fall:'',s.days,last])]
 return <div className="sp-water">
  <div className="sr-kicker">Worst drawdowns <i/> {first.slice(0,4)}–{last.slice(0,4)}</div>
  <div className="sp-water-head">
   <h2>Time below the peak</h2>
   <div><span>Peak to low</span><span>Low to recovery</span>{series.some(open)&&<span>Still below peak</span>}</div>
  </div>
  <svg ref={plot} viewBox={'0 0 '+W+' '+H} className="sp-timeline" role="group" aria-label="Select a ticker to see the dates of its largest decline">
   {series.map((s,i)=>{
    const end=x(s.days),low=x(s.fall),lastColor=open(s)?ink:teal
    return <g key={s.ticker} transform={'translate(0 '+(i*h+4)+')'} role="button" tabIndex="0" aria-pressed={pin===s.ticker}
     aria-label={s.ticker+', '+pc(s.loss)+', '+total(s)+(open(s)?', still below peak':'')}
     onPointerEnter={e=>{if(e.pointerType==='mouse')focus(s.ticker)}} onPointerLeave={()=>focus('')}
     onFocus={()=>focus(s.ticker)} onBlur={()=>focus('')}
     onClick={()=>{choose(s.ticker);focus('')}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(s.ticker)}}}>
     <rect data-cursor="" x="0" y="1" height={h-2} width={W} rx="7" fill={active===s?'#f1f7f7':'transparent'}/>
     <text x="10" y={compact?25:39} fill={s.color} fontSize={compact?15:20} fontWeight="700" textLength={s.ticker.length>(compact?6:7)?(compact?66:90):undefined} lengthAdjust="spacingAndGlyphs">{s.ticker}</text>
     <text x={compact?10:left-27} textAnchor={compact?'start':'end'} y={compact?46:39} fill={rose} fontSize={compact?13:18} fontWeight="670">{pc(s.loss)}</text>
     <g transform={'translate(0 '+h/2+')'}>
      <path d={'M'+left+' 0H'+right} stroke="#dce6ec" strokeDasharray="3 4"/>
      {s.loss<0&&<>
       <path d={'M'+left+' 0H'+low} stroke="#cc5270" strokeWidth={compact?7:10} strokeLinecap="round"/>
       <path d={'M'+low+' 0H'+end} stroke={open(s)?'#90a5b3':'#159582'} strokeDasharray={open(s)?'5 6':undefined} strokeWidth={compact?7:10}/>
       <circle cx={left} r={compact?4:6} fill="#fff" stroke={rose} strokeWidth="2"/>
       <circle cx={low} r={compact?5:8} fill={rose} stroke="#fff" strokeWidth="2"/>
       <circle cx={end} r={compact?4:6} fill="#fff" stroke={lastColor} strokeWidth="3"/>
       {low-left>60&&<text x={(left+low)/2} y="-11" fill={rose} fontWeight="630" textAnchor="middle" fontSize={compact?12:14}>{format(s.fall)}d</text>}
       {end-low>58&&!open(s)&&<text x={(low+end)/2} y="-11" fill={teal} fontWeight="630" textAnchor="middle" fontSize={compact?12:14}>{format(s.days-s.fall)}d</text>}
      </>}
     </g>
     <text x={W-10} textAnchor="end" y={compact?37:39} fill={navy} fontSize={compact?16:20} fontWeight="720">{total(s)}</text>
    </g>
   })}
  </svg>
  <div className="sp-dates">
   <b style={{color:active.color}}>{active.ticker}</b>
   {active.loss<0?<><span>Peak <strong>{date(active.peak)}</strong></span><span>Low <strong>{date(active.low)}</strong></span>
    <span>{active.recovery?'Recovered':'Still down on'} <strong>{date(active.recovery||last)}</strong></span></>:<span>No decline over this period</span>}
  </div>
  <ChartTools plot={plot} title="Time to recover from the largest drawdown" source="Adjusted closes · Calendar days" rows={rows}
    file={'time-below-peak-'+first+'-'+last} note={first+' to '+last+' · Red to low · Green to recovery · Dashed if unrecovered'}>
   <details><summary><Icon name="info" size={16}/>How recovery is measured</summary>
    <p>Each line starts at the high before that investment’s largest decline during this window. Count calendar days to the low and then to the first adjusted close back at or above the high. A plus sign counts days through {date(last)} for an investment still below its peak.</p></details>
  </ChartTools>
 </div>
}

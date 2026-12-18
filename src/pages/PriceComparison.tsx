import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { axisScale,chartOptions,pricePath,type GraphRow } from './etfChartData'
import { archives,dateLabel } from './scannerUniverse'
import type { Annual } from './scannerReturns'
import { scannerResearchProfiles } from './scannerResearchProfiles'
import { getLeveragedEtfResearchData,loadResearchData } from '../performance/researchData'
import './PriceComparison.css'

const palette=['#1765d9','#d16017','#008374','#8347af']
const pct=(n:number|null)=>n==null?'Unavailable':(n>0?'+':'')+n.toFixed(2)+'%'
const axisNumber=(n:number)=>Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)+'%'
function displayTime(iso:string,length:number){
  if(iso.length===4)return iso
  const date=new Date(iso+'T12:00Z')
  return date.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',...(length<110?{day:'numeric'}:{year:'numeric'})})
}

function ReturnGraph({rows,tickers,annual}:{rows:GraphRow[];tickers:string[];annual:boolean}){
  const host=useRef<HTMLDivElement>(null)
  const id=useId().replace(/:/g,'')
  const [width,resize]=useState(720)
  const [point,inspect]=useState<number|null>(null)
  useEffect(()=>{
    const node=host.current!
    const observer=new ResizeObserver(entries=>{
      const measured=entries[0]?.contentRect.width
      if(measured>0)resize(Math.max(205,Math.round(measured)))
    })
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const small=width<535
  const height=small?248:Math.min(360,Math.round(width*.26)+80)
  const axis=useMemo(()=>axisScale(rows,small?4:5),[rows,small])
  const n=rows.length
  const left=Math.max(39,Math.max(...axis.ticks.map(v=>axisNumber(v).length))*6.6+9)
  const right=width-10,top=13,bottom=height-30,span=right-left
  const dx=span/Math.max(1,annual?n:n-1)
  const x=(i:number)=>left+(i+(annual ? 0.5 : 0))*dx
  const y=(v:number)=>bottom-(v-axis.lo)/(axis.hi-axis.lo)*(bottom-top)
  const paths=useMemo(()=>tickers.map((_,j)=>{
    let pen=false
    return rows.map((r,i)=>{
      const value=r.values[j]
      if(value==null){pen=false;return ''}
      const d=(pen?'L':'M')+x(i).toFixed(2)+' '+y(value).toFixed(2)
      pen=true
      return d
    }).join('')
  }),[rows,width,annual,tickers])
  const barWidth=Math.min(46,dx*.78/tickers.length)
  const row=point!=null?rows[point]:undefined
  const ticks=Math.min(n,Math.max(2,Math.min(8,Math.floor(span/(small?70:85)))))
  const timeLabels=Array.from({length:ticks},(_,i)=>Math.round((n-1)*i/Math.max(1,ticks-1)))
  const label=(r:GraphRow)=>(annual?r.date:dateLabel(r.date,true))+' · '+tickers.map((t,j)=>t+' '+pct(r.values[j])).join(', ')
  const place=(i:number)=>inspect(Math.max(0,Math.min(n-1,i)))
  const cursor=point==null?0:x(point)
  const tooltipWidth=Math.min(162,width-10)
  const pos=Math.max(0,Math.min(width-tooltipWidth,cursor<width/2?cursor+13:cursor-tooltipWidth-13))
  return <div ref={host} className="pc-plot" role="slider" aria-label={annual?'Inspect yearly price returns':'Inspect cumulative price returns'} tabIndex={0}
    aria-valuemin={0} aria-valuemax={n-1} aria-valuenow={point??n-1} aria-valuetext={label(row??rows[n-1])}
    onKeyDown={e=>{
      if(e.key==='Escape'&&point!==null){inspect(null);e.preventDefault();e.stopPropagation();return}
      const i=point??n-1
      const map:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,ArrowDown:i-1,ArrowUp:i+1,Home:0,End:n-1,PageDown:i-10,PageUp:i+10}
      if(Object.hasOwn(map,e.key)){e.preventDefault();place(map[e.key])}
    }}
    onBlur={()=>inspect(null)}
    onPointerLeave={e=>{if(e.pointerType==='mouse')inspect(null)}}
    onPointerCancel={()=>inspect(null)}
    onPointerDown={e=>{place(Math.round((e.clientX-e.currentTarget.getBoundingClientRect().left-left)/dx-(annual ? 0.5 : 0)))}}
    onPointerMove={e=>place(Math.round((e.clientX-e.currentTarget.getBoundingClientRect().left-left)/dx-(annual ? 0.5 : 0)))}>
    <svg aria-hidden="true" width="100%" height={height} viewBox={'0 0 '+width+' '+height}>
      <defs><linearGradient id={'shade'+id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={palette[0]} stopOpacity=".2"/><stop offset="100%" stopColor={palette[0]} stopOpacity=".015"/>
      </linearGradient></defs>
      {axis.ticks.map(v=><g key={v}>
        <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke={v===0?'#92a9b2':'#e1e8eb'} strokeDasharray={v===0?'4 3':undefined}/>
        <text x={left-8} y={y(v)+4} textAnchor="end">{axisNumber(v)}</text>
      </g>)}
      {timeLabels.map((i,k)=><text key={i} x={x(i)} y={height-6} textAnchor={annual&&dx>60?'middle':k===0?'start':k===ticks-1?'end':'middle'}>{displayTime(rows[i].date,n)}</text>)}
      {annual?rows.map((r,i)=><g key={r.date} opacity={point!=null&&point!==i ? 0.56 : 1}>
        {r.values.map((v,j)=>v==null?null:<rect key={j} x={x(i)+(j-tickers.length/2)*barWidth} y={Math.min(y(v),y(0))} width={Math.max(1,barWidth*.9)} height={Math.max(1,Math.abs(y(v)-y(0)))} rx={Math.min(3,barWidth*.1)} fill={palette[j]}/>)}
      </g>):<>
        {tickers.length===1&&paths[0].lastIndexOf('M')===0&&<path d={paths[0]+'L'+right+' '+bottom+'L'+left+' '+bottom+'Z'} fill={'url(#shade'+id+')'}/>}
        {paths.map((path,i)=><path key={i} className="pc-line" fill="none" stroke={palette[i]} strokeWidth={small?1.85:2.25} d={path} strokeLinejoin="round" strokeLinecap="round"/>)}
      </>}
      {point!=null&&<line x1={cursor} x2={cursor} y1={top} y2={bottom} stroke="#436474" strokeDasharray="3 3"/>}
      {!annual&&(row??rows[n-1]).values.map((v,j)=>v==null?null:<circle key={j} cx={point==null?right:cursor} cy={y(v)} r={point==null?3.7:4.6} fill={palette[j]} stroke="white" strokeWidth="1.5"/>)}
    </svg>
    {row&&<div className="pc-pop" style={{left:pos,width:tooltipWidth}}>
      <strong>{annual?row.date:dateLabel(row.date,true)}</strong>
      {tickers.map((t,i)=><div key={t}><i style={{background:palette[i]}}/>{t}<b>{pct(row.values[i])}</b></div>)}
    </div>}
  </div>
}

export function PriceComparison({tickers,initialPeriod='1Y'}:{tickers:string[];initialPeriod?:string}){
  const [period,select]=useState(initialPeriod)
  const [annual,mode]=useState(false)
  const [history,setHistory]=useState<Annual>({})
  const key=tickers.join(',')
  const {available,missing,ranges,yearly,years}=useMemo(()=>chartOptions(key.split(','),history),[key,history])
  useEffect(()=>{
    if(!annual)return
    let closed=false
    Promise.all(key.split(',').filter(t=>scannerResearchProfiles[t]).map(async t=>{
      try{
        await loadResearchData('leveraged',t)
        const a=getLeveragedEtfResearchData(t)?.annualReturns
        return [t,a?.data.filter(r=>r.year<=(a.summary?.end_year??0))??[]] as const
      }catch{return [t,[]] as const}
    })).then(entries=>{if(!closed)setHistory(Object.fromEntries(entries))})
    return ()=>{closed=true}
  },[annual,key])
  const active=[...ranges,...years].find(r=>r.name===period)??ranges.at(-1)
  const rows=useMemo(()=>annual?yearly:pricePath(available,active),[available,active,yearly,annual])
  if(available.length>1&&!ranges.length)return <div className="pc-separate">
    <p>These listings have no shared trading period in the saved history. Each graph uses its own dates and scale.</p>
    <div>{tickers.map(t=><PriceComparison key={t} tickers={[t]}/>)}</div>
  </div>
  if(!available.length||!rows.length)return <div className="pc-empty">No matching price history for {tickers.join(', ')}. See Overview for available quotes.</div>
  const first=rows[0].date,last=rows[rows.length-1].date
  return <section className="pc" aria-label="Performance chart">
    <div className="pc-head">
      <h3>Price return</h3>
      {!!yearly.length&&<div className="pc-switch" role="group" aria-label="Chart type">
        <button aria-pressed={!annual} onClick={()=>mode(false)}>Over time</button>
        <button aria-pressed={annual} onClick={()=>mode(true)}>By year</button>
      </div>}
    </div>
    {!annual&&<div className="pc-options" role="group" aria-label="Chart period">
      {ranges.map(r=><button key={r.name} aria-pressed={r.name===active?.name} onClick={()=>select(r.name)}>{r.name}</button>)}
      {!!years.length&&<select aria-label="Calendar year" value={years.some(r=>r.name===period)?period:''} onChange={e=>select(e.target.value||'1Y')}><option value="">Year</option>{years.map(r=><option key={r.name}>{r.name}</option>)}</select>}
    </div>}
    <div className="pc-key">
      <div>{available.map((t,i)=><span key={t}><i style={{background:palette[i]}}/>{t}</span>)}</div>
      <small>{annual?(first===last?first:first+' – '+last):dateLabel(first,true)+' – '+dateLabel(last,true)}</small>
    </div>
    <ReturnGraph key={key+(annual?'yearly':active?.name)} rows={rows} tickers={available} annual={annual}/>
    <div className="pc-note"><span>{annual?'Full calendar years':'From the first close'} · Dividends excluded</span><span>Hover or tap to inspect</span></div>
    {available.some(t=>archives[t])&&<div className="pc-archive">Archived prices · {available.filter(t=>archives[t]).map(t=><a key={t} href={archives[t].source} target="_blank" rel="noreferrer">{t} history ↗</a>)}{available.length>1&&<span>Shared dates only</span>}</div>}
    {!!missing.length&&<small>No matching history for {missing.join(', ')}.</small>}
  </section>
}

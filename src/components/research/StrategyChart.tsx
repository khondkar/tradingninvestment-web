import {isSectorFund} from '../../research/sectorSymbol'
import { useMemo, useState } from 'react'
import { sourceCsv } from '../../research/leveraged-etf/soxlDownloads'
import { money, type Mark } from '../../research/leveraged-etf/tqqqStrategies'
import { date } from './IndexRiskSections'

const short = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1})
const colors=['#006d63','#5279b3','#b45415','#647488']
const stamp=(s:string)=>/^\d{4}-/.test(s)?date(s):s

export function strategyCsv(points:Mark[],labels:string[],notes:string,symbol:string){
  const page = symbol === 'Nasdaq' || symbol === 'XCMP'
    ? 'nasdaq-historical-annual-returns'
    : isSectorFund(symbol)?symbol.toLowerCase()+'-stock-price-return-holdings-and-backtests':symbol.toLowerCase()+'-returns'
  return sourceCsv([
    ['Date or step',...labels,'Setup'],
    ...points.map((p,i)=>[p.label,...p.values.map(v=>Number(v.toFixed(6))),i===0?notes:''])
  ],page)
}

function download(points:Mark[],labels:string[],file:string,notes:string,symbol:string){
  const contents=strategyCsv(points,labels,notes,symbol)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}))
  link.download='TNI-'+symbol+'-'+file+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function geometry(points:Mark[],log:boolean) {
  const all=points.flatMap(p=>p.values)
  const top=Math.max(...all), low=Math.min(...all)
  const logScale=log && low>0
  const f=logScale?Math.log10:(n:number)=>n
  const bottom=logScale?Math.floor(f(low)):0
  const step=logScale?Math.max(1,Math.ceil((Math.ceil(f(top))-bottom)/5)):10**Math.floor(Math.log10(top/4))
  const gap=logScale?step:( [1,1.5,2,2.5,3,4,5,6,8,10].find(t=>t*step>=top/4)??10 )*step
  const count=Math.max(1,Math.ceil((f(top)-bottom)/gap))
  const y=(v:number)=>240-236*(f(v)-bottom)/(count*gap)
  const x=(i:number)=>960*i/(points.length-1)
  const ticks=Array.from({length:count+1},(_,i)=>{
    const value=bottom+(count-i)*gap
    const v=logScale?10**value:value
    return v<1 && v>0?'$'+v.toPrecision(1):short.format(v)
  })
  const paths=points[0].values.map((_,k)=>points.map((p,i)=>
    x(i).toFixed(2)+','+y(p.values[k]).toFixed(2)))
  return {paths,ticks,x,y,logScale}
}

type Props={symbol?:string,points:Mark[],labels:string[],file:string,notes:string,fan?:boolean,log?:boolean}
export default function StrategyChart({symbol='TQQQ',points,labels,file,notes,fan=false,log=false}:Props){
  const [at,setAt]=useState<number|null>(null)
  const [logarithmic,setLog]=useState(log)
  const {paths,ticks,x,y,logScale}=useMemo(()=>geometry(points,logarithmic),[points,logarithmic])
  const last=points.length-1, i=Math.min(at??last,last), point=points[i]
  const valueText=labels.map((name,k)=>name+' '+money(point.values[k]))
  return <figure className="tl-figure" data-tni-chart={(fan?'Monte Carlo portfolio paths':'Portfolio backtest')+(logScale?' · Log scale':'')}>
    <figcaption>
      <b>{stamp(point.label)}</b>
      <div>{labels.map((name,k)=><span key={name}>
        <i style={{background:colors[k]}}/>{name} <strong>{money(point.values[k])}</strong>
      </span>)}</div>
    </figcaption>
    <div className="tl-graph">
      <div aria-hidden="true">{ticks.map((tick,k)=><span key={k}>{tick}</span>)}</div>
      <div className="tl-traces" onPointerLeave={event=>{if(event.pointerType==='mouse')setAt(null)}}
        onPointerMove={event=>{
          if(event.pointerType!=='mouse')return
          const rect=event.currentTarget.getBoundingClientRect()
          setAt(Math.max(0,Math.min(last,Math.round((event.clientX-rect.left)/rect.width*last))))
        }}>
        <svg viewBox="0 0 960 244" preserveAspectRatio="none" aria-hidden="true">
          {ticks.map((_,k)=><path key={k} d={'M0 '+(4+236*k/(ticks.length-1))+'H960'} stroke="#dce5eb" vectorEffect="non-scaling-stroke"/>)}
          {fan&&<polygon points={paths[1].join(' ')+' '+[...paths[2]].reverse().join(' ')} fill="#0c9488" opacity=".11"/>}
          {paths.map((path,k)=><polyline key={k} points={path.join(' ')} stroke={colors[k]} fill="none"
            strokeWidth={k===0?2.4:fan?1.4:1.7} strokeDasharray={k===3?'5 4':undefined}
            strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>).reverse()}
          <line x1={x(i)} x2={x(i)} y1={0} y2={244} stroke="#73879b" strokeDasharray="4 3"/>
        </svg>
        {point.values.map((value,k)=><i key={k} style={{left:x(i)/9.6+'%',top:y(value)/2.44+'%',background:colors[k]}}/>)}
        <input aria-label="Inspect portfolio values" type="range" min={0} max={last} value={i}
          aria-valuetext={[stamp(point.label),...valueText].join(', ')}
          onChange={event=>setAt(Number(event.target.value))} />
      </div>
      <div className="tl-dates"><span>{stamp(points[0].label)}</span><span>{stamp(points[last].label)}</span></div>
    </div>
    <div className="tl-plot-actions">
      <button type="button" aria-pressed={logScale} onClick={()=>setLog(!logarithmic)}>
        {logScale?'✓ Log scale':'Log scale'}</button>
      <button type="button" onClick={()=>download(points,labels,file,notes,symbol)}>Download CSV ↓</button>
    </div>
  </figure>
}

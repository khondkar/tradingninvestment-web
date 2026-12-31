import {hasStudy} from '../../pages/sectors/study/registry'
import {isSectorFund} from '../../research/sectorSymbol'
import ChartEmbedAction from './ChartEmbedAction'
import { useId, useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { savedQuote, type ChartSeries } from '../../research/annual-returns/quoteSeries'
import { priceWindows, type WindowName } from '../../research/annual-returns/quoteWindows'
import css from './ArticlePrice.css?raw'

const dates=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const day=(iso:string)=>dates.format(new Date(iso+'T00:00:00Z'))
const num=(value:number)=>value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const sign=(n:number)=>n>0?'+':n<0?'−':''
const percent=(n:number)=>sign(n)+num(Math.abs(n))+'%'
const hue=(n:number)=>n>0?'ap-gain':n<0?'ap-loss':''
const label:Record<string,string>={'^IXIC':'Nasdaq Composite','^GSPC':'S&P 500','^DJI':'Dow Jones'}

type QuoteExtras = { throughDate?:string; source?: { url: string; label: string }; footer?: (from:string,through:string)=>ReactNode }

export default function ArticlePrice({throughDate,source,footer,symbol,series=savedQuote(symbol),children,detailed=false,showAll=false}:QuoteExtras & {
  symbol:string,series?:ChartSeries,children?:ReactNode,showAll?:boolean,detailed?:boolean
}){
  if(series && throughDate && series.through!==throughDate){
    if(series.closeOnly)return null
    const bar=series.recentBars?.[throughDate]
    const rows=series.rows.filter(([day])=>day<=throughDate)
    if(!bar||rows.at(-1)?.[0]!==throughDate||!priceWindows(rows).length)return null
    const [open,high,low,volume]=bar
    series={...series,through:throughDate,rows,open,high,low,volume}
  }
  return series?<PricePanel source={source} footer={footer} series={series} detailed={detailed} showAll={showAll}>{children}</PricePanel>:null
}

function PricePanel({source,footer,series,children,showAll,detailed}:QuoteExtras & {detailed:boolean,series:ChartSeries,children?:ReactNode,showAll:boolean}){
  const {rows,through,symbol}=series
  const [range,setRange]=useState<WindowName|'All'|'1D'>(showAll?'All':'1M')
  const [showStats,toggleStats]=useState(false)
  const statsId=useId()
  const [cursor,setCursor]=useState<number|null>(null)
  const gradient=useId().replace(/[^a-z0-9]/gi,'')+'price'
  const ranges=useMemo(()=>{
    const periods=priceWindows(rows)
    const initial=symbol==='SPCX'&&rows.length>1?[{label:'1D' as const,start:rows.length-2,percent:100*(rows.at(-1)![1]/rows.at(-2)![1]-1)}]:[]
    return showAll?[...initial,...periods,{label:'All' as const,start:0,percent:100*(rows.at(-1)![1]/rows[0][1]-1)}]:periods
  },[rows,showAll,symbol])
  const selected=ranges.find(r=>r.label===range)??ranges[0]
  const view=useMemo(()=>{
    const points=rows.slice(selected.start)
    const levels=points.map(row=>row[1])
    const min=Math.min(...levels),max=Math.max(...levels)
    const x=(i:number)=>4+i/(points.length-1)*792
    const y=(n:number)=>min===max?80:151-(n-min)/(max-min)*142
    const line=levels.map((n,i)=>x(i).toFixed(2)+','+y(n).toFixed(2)).join(' ')
    return {points,min,max,x,y,line}
  },[rows,selected])
  const currency=symbol.startsWith('^')?'':'$'
  const value=(n:number)=>currency+num(n)
  const close=rows.at(-1)![1],previous=rows.at(-2)![1]
  const change=(Math.round(close*100)-Math.round(previous*100))/100
  const {points,x,y,line,min,max}=view
  const at=Math.min(cursor??points.length-1,points.length-1)
  const [date,price]=points[at]
  const start=points[0][1],delta=100*(price/start-1)
  const name=label[symbol]??symbol
  function inspect(e:PointerEvent<SVGSVGElement>){
    const rect=e.currentTarget.getBoundingClientRect()
    setCursor(Math.max(0,Math.min(points.length-1,Math.round((e.clientX-rect.left)/rect.width*(points.length-1)))))
  }
  return <section className="ap" aria-label={name+' price history'} data-symbol={symbol}>
    <style>{css}</style>
    <div className="ap-top">
      <div><span>{name} · Close</span><strong>{value(close)}</strong>
        <b className={hue(change)}>{sign(change)}{value(Math.abs(change))} ({percent(100*change/previous)})</b>
      </div>
      <a href={source?.url??(isSectorFund(symbol)?'https://stockanalysis.com/etf/'+symbol.toLowerCase()+'/history/':'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol.replace('.','-'))+'/history/')}>
        <time dateTime={through}>{day(through)}</time> · {source?.label??(isSectorFund(symbol)?'Stock Analysis':'Yahoo Finance')} ↗
      </a>
    </div>
    <div className="ap-grid">
      <div className="ap-chart" data-tni-chart={symbol==='MMM'?'3M closing prices · '+day(points[0][0])+' to '+day(points[points.length-1][0]):undefined}>
        <div className="ap-caption">
          {detailed?<span>{cursor===null?(selected.label==='All'?'Price return since '+day(points[0][0]):selected.label+' price return'):day(date)}</span>:<span>{day(points[0][0])} – {day(date)}</span>}
          <b>{(!detailed||cursor!==null)&&value(price)} <span className={hue(delta)}>{percent(delta)}</span></b>
        </div>
        <div className="ap-plot">
          <svg viewBox="0 0 800 160" preserveAspectRatio="none" onPointerMove={inspect} onPointerDown={inspect}
            onPointerLeave={e=>{if(e.pointerType==='mouse')setCursor(null)}} onPointerUp={e=>{if(detailed&&e.pointerType!=='mouse'&&cursor===points.length-1)setCursor(null)}} onPointerCancel={()=>setCursor(null)}
            className={hue(selected.percent)} role="slider" tabIndex={0} aria-label={name+' daily closing price. Use the arrow keys or drag to inspect a close.'}
            aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={at+1} aria-valuetext={day(date)+' '+value(price)}
            onBlur={()=>setCursor(null)}
            onKeyDown={e=>{
              const keys:Record<string,number>={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at+1,ArrowDown:at-1,Home:0,End:points.length-1}
              if(e.key==='Escape')setCursor(null)
              if(!Object.hasOwn(keys,e.key))return
              e.preventDefault()
              setCursor(Math.max(0,Math.min(points.length-1,keys[e.key])))
            }}>
            <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity=".17"/>
              <stop offset="100%" stopColor="currentColor" stopOpacity=".01"/>
            </linearGradient></defs>
            {[9,80,151].map(level=><path key={level} d={'M0 '+level+'H800'} stroke="#dfebf0" strokeWidth="1"/>)}
            <path d={'M4 159 L'+line+' L796 159Z'} fill={'url(#'+gradient+')'}/>
            <line x1="0" x2="800" y1={y(start)} y2={y(start)} stroke="#94a7b6" strokeDasharray="4 5"/>
            <polyline points={line} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2.2" fill="none" strokeLinejoin="round"/>
            <line x1={x(at)} x2={x(at)} y1="2" y2="158" stroke="currentColor" opacity={cursor===null?0:.65}/>
          </svg>
          <i className={hue(selected.percent)} style={{left:x(at)/8+'%',top:y(price)/1.6+'%'}}/>
          <span>{num(max)}</span><span>{num(min)}</span>
        </div>
        <div className="ap-axis" aria-hidden="true">{[0,.5,1].map(pos=>
          <span key={pos}>{day(points[Math.round(pos*(points.length-1))][0])}</span>)}</div>
      </div>
      <dl id={statsId} className="ap-stats" data-expanded={showStats}>
        <div><dt>Previous close</dt><dd>{value(previous)}</dd></div>
        {series.closeOnly?<div><dt>Session data</dt><dd>Close only</dd></div>:<>
          <div><dt>Open</dt><dd>{value(series.open)}</dd></div>
          <div><dt>Day range</dt><dd>{value(series.low)} – {value(series.high)}</dd></div>
          {!symbol.startsWith('^')&&<div><dt>Volume{!source&&!detailed&&!isSectorFund(symbol)&&' (Yahoo)'}</dt><dd>{series.volume.toLocaleString('en-US')}</dd></div>}
        </>}
        {children}
      </dl>
    </div>
    {hasStudy(symbol)&&detailed&&<div className="nm-dates"><span>Annual returns from <b>{Number(rows[0][0].slice(0,4))+1}</b></span><span>Daily prices from <b>{rows[0][0].slice(0,4)}</b></span></div>}
    <div className="ap-periods" role="group" aria-label="Cumulative price returns">
      {ranges.map(item=><button type="button" key={item.label} aria-pressed={selected.label===item.label}
        onClick={()=>{setRange(item.label);setCursor(null)}}>
        <b>{item.label==="All"&&symbol==="SPCX"?"Debut":item.label==="All"&&hasStudy(symbol)&&detailed?"Since "+rows[0][0].slice(0,4):item.label}</b><span className={hue(item.percent)}>{percent(item.percent)}</span>
      </button>)}
    </div>
    {footer?footer(day(points[0][0]),day(through)):detailed?<div className="sf-price-foot">
       <button className="sf-stats" type="button" aria-controls={statsId} aria-expanded={showStats} onClick={()=>toggleStats(!showStats)}>{hasStudy(symbol)?<span><span className="sf-quote-word">Quote </span>details</span>:'Quote details'}<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.7" fill="none"/></svg></button>
       <span className="sf-basis">Price returns exclude dividends.</span>
    <ChartEmbedAction asset={symbol==='^IXIC'?'nasdaq':symbol==='^GSPC'?'sp500':symbol} chart="price"
      png={hasStudy(symbol)?{symbol,points,line,min,max}:undefined}/></div>:<>
    <small>Closing prices · Cumulative price returns exclude distributions. Move across the chart or use the arrow keys to inspect a close.</small>
    <ChartEmbedAction asset={symbol==='^IXIC'?'nasdaq':symbol==='^GSPC'?'sp500':symbol} chart="price"/>
    </>}
  </section>
}

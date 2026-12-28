import MarketTab from './MarketTab'
import { useState } from 'react'
import { percent as pct } from './overviewData'
import { direction, type HealthData, type Horizon } from './sectorData'
import { SectorTools } from './SectorTools'

type Stock=Horizon['stocks'][number]
type Selection={
  data:HealthData;period:number;setPeriod:(i:number)=>void;picked:string;setPicked:(s:string)=>void
}

function bucketTitle(n:number,step:number){
  if(n===0)return 'Unchanged'
  const label=n<0?'Down ':'Up '
  if(Math.abs(n)===17)return label+16*step+'% or more'
  return label+(Math.abs(n)-1)*step+'% to under '+Math.abs(n)*step+'%'
}

function StockList({stocks,sector,reset,filtered,range}:{
  stocks:Stock[];sector:string;filtered:boolean;reset:()=>void;range:string
}){
  const [query,setQuery]=useState('')
  const [showAll,expand]=useState(false)
  const q=query.trim().toUpperCase()
  const results=stocks.filter(s=>s.ticker.toUpperCase().includes(q)).reverse()
  const full=showAll||filtered||!!q||results.length<=10
  const visible=full?results:[...results.slice(0,5),...results.slice(-5)]
  return <div className="sh-underlying">
    <div className="sh-underheading">
      <strong>{sector||'S&P 500'} stocks <span>· {stocks.length}</span></strong>
      {filtered?<button type="button" onClick={reset}>Clear range ×</button>:
        <input type="search" aria-label="Find a stock ticker" placeholder="Find ticker" value={query}
          onChange={e=>setQuery(e.target.value)} />}
    </div>
    {!results.length?<p role="status">No matching ticker in this selection.</p>:
      <ul className="sh-tickers" aria-label={range+' returns, highest first'}>
        {visible.map(r=><li key={r.ticker} title={r.sector+' · '+range}>
          <b>{r.ticker}</b><span className={'sh-'+direction(r.change_pct)}>{pct(r.change_pct)}</span>
        </li>)}
      </ul>}
    {!filtered&&!q&&results.length>10&&<div className="sh-underbottom">
      <span>{full?'Highest to lowest return':'Five highest and five lowest returns'}</span>
      <button type="button" aria-expanded={showAll} onClick={()=>expand(!showAll)}>
        {showAll?'Show less ↑':'Show all '+results.length+' ↓'}
      </button>
    </div>}
  </div>
}

export function StockDistribution({data,period,setPeriod,picked,setPicked}:Selection){
  const g=data.groups[period]
  const heading=g.key==='ytd'?'Year-to-date moves':'Inside '+g.description+' move'
  const rows=picked?g.stocks.filter(r=>r.sector===picked):g.stocks
  return <section className="sh-figure sh-moves" id="daily-moves" aria-labelledby="sh-moves">
    <div className="sh-pickrow">
      <div className="sh-periods" role="group" aria-label="Stock return period">
        {data.groups.map((h,i)=><MarketTab key={h.key} disabled={!h.rows.length} active={period===i}
          onSelect={()=>setPeriod(i)}>{h.label}</MarketTab>)}
      </div>
      <div className="sh-control">
        <select value={picked} aria-label="Filter stock moves by sector" onChange={e=>setPicked(e.target.value)}>
          <option value="">All sectors</option>
          {[...data.names].sort().map(s=><option key={s}>{s}</option>)}
        </select>
      </div>
    </div>
    {rows.length?<DistributionPlot key={g.key+'-'+picked+'-'+g.time} rows={rows} g={g} picked={picked} heading={heading}/>:
      <div className="sh-no-data" role="status">
        <h2 id="sh-moves">{heading}</h2>
        <p>{g.range} stock returns {picked?'for '+picked+' ':''}are unavailable for this update.</p>
      </div>}
    {rows.length>0&&<SectorTools title={g.range+' moves · '+(picked||'S&P 500')} note={g.stamp} slug={g.key+'-distribution'+(picked?'-'+picked.replaceAll(' ','-'):'')}/>}
  </section>
}

function DistributionPlot({g,rows,picked,heading}:{g:Horizon;rows:Stock[];picked:string;heading:string}){
  const [pick,select]=useState<number|null>(null)
  const [hot,hover]=useState<number|null>(null)
  const [dot,setDot]=useState<Stock>()
  const step=g.bin
  const buckets=Array.from({length:35},()=>[] as Stock[])
  for(const s of rows){
    const v=s.change_pct
    const k=Math.sign(v)*Math.min(17,Math.floor(Math.abs(v)/step)+1)
    buckets[k+17].push(s)
  }
  const top=Math.max(...buckets.map(a=>a.length))
  const columns=Math.max(1,Math.ceil(Math.sqrt(top/12)))
  const stride=28
  const height=Math.max(190,Math.ceil(top/columns)*(stride-2)/columns+10)
  const cutoff=step*4
  const count=rows.filter(r=>Math.abs(r.change_pct)<cutoff).length
  const current=hot??pick
  const list=current===null?[]:buckets[current]
  const reset=()=>{select(null);hover(null)}
  const subset=pick===null?rows:buckets[pick]
  return <>
    <div className="sh-visual">
      <div className="sh-arthead">
        <div><h2 id="sh-moves">{heading}</h2>
          <p aria-live="polite"><b>{count} of {rows.length}</b> {picked||'S&P 500'} stocks moved less than {cutoff}% in either direction.</p>
        </div>
        <div className="sh-scope">{g.range} · {picked||'All sectors'}</div>
      </div>
      <div className="sh-hist">
        <div className="sh-extremes">
          {[rows[0],rows.at(-1)!].map((s,i)=><div key={i}><span>{i?'Highest':'Lowest'}</span>
            <b>{s.ticker} <em className={'sh-'+direction(s.change_pct)}>{pct(s.change_pct)}</em></b></div>)}
        </div>
        <div className="sh-cloud" onPointerLeave={()=>{hover(null);setDot(undefined)}}>
          <svg viewBox={'0 0 980 '+height} aria-hidden="true">
          {buckets.map((items,i)=>{
            const c=i<17?'#c03c54':i>17?'#007961':'#8394a3'
            const gap=(stride-2)/columns
            return <g key={i} opacity={current===null||current===i?1:.32}>
              {items.map((s,j)=>{
                const row=Math.floor(j/columns)
                const occupied=Math.min(columns,items.length-row*columns)
                return <circle key={s.ticker} fill={c} r={gap*.423}
                  cx={stride*i+1+gap*(j%columns+.5+(columns-occupied)/2)}
                  cy={height-(row+.5)*gap-1}/>
              })}
            </g>
          })}
          </svg>
          <div>{buckets.map((v,i)=><button key={i} type="button" disabled={!v.length} aria-pressed={pick===i}
            aria-label={bucketTitle(i-17,step)+', '+v.length+' stocks'} onPointerEnter={e=>{if(e.pointerType==='mouse')hover(i)}}
            onFocus={()=>hover(i)} onBlur={()=>{hover(null);setDot(undefined)}}
            onPointerMove={e=>{
              if(e.pointerType!=='mouse')return
              const box=e.currentTarget.getBoundingClientRect()
              const row=Math.floor((box.bottom-e.clientY)*height/box.height/((stride-2)/columns))
              const inRow=Math.min(columns,v.length-row*columns)
              const col=Math.floor((e.clientX-box.left)*columns/box.width-(columns-inRow)/2)
              setDot(inRow>0&&col>=0&&col<inRow?v[row*columns+col]:undefined)
              hover(i)
            }}
            onClick={()=>{select(i===pick?null:i);hover(null);setDot(undefined)}}/>)}</div>
          {hot!==null&&<span className="mb-pop sh-control" role="tooltip" style={{left:Math.min(82,Math.max(18,100*(hot+.5)/35))+'%'}}>
            {dot&&list.includes(dot)?<><b>{dot.ticker} · {pct(dot.change_pct)}</b> · {dot.sector}<br/></>:null}
            {bucketTitle(hot-17,step)} · {list.length} {list.length===1?'stock':'stocks'}
          </span>}
        </div>
        <div className="sh-ticks">{[-17,-9,-5,0,5,9,17].map(i=><span key={i} style={{left:(i+17.5)*100/35+'%'}}>
          {i===-17?'≤−':i===17?'≥+':i>0?'+':i<0?'−':''}{i===0?0:(Math.abs(i)-1)*step}%
        </span>)}</div>
      </div>
      <div className="sh-distribution-key" aria-live="polite">
        {current===null?
          <><strong className="sh-down">{rows.filter(r=>r.change_pct<=-cutoff).length} down {cutoff}% or more</strong>
            <strong>{count} within {cutoff}%</strong><strong className="sh-up">{rows.filter(r=>r.change_pct>=cutoff).length} up {cutoff}% or more</strong></>:
          <><strong>{bucketTitle(current-17,step)} · {list.length} stocks</strong>
            <span>{list.slice(0,5).map(r=>r.ticker).join(' · ')}{list.length>5?' +'+(list.length-5)+' more':''}</span></>}
      </div>
      <p className="sh-footnote">Each dot is one stock. Each group spans {step} {step===1?'percentage point':'percentage points'}, with moves of {step*16}% or more at the ends. <span className="sh-control">Select a group to see its tickers.</span></p>
    </div>
    <div className="mb-range sh-control">
      <select aria-label="Explore a return range" value={pick??''} onChange={e=>{reset();select(e.target.value===''?null:Number(e.target.value))}}>
        <option value="">All return ranges</option>
        {buckets.map((v,i)=>v.length?<option key={i} value={i}>{bucketTitle(i-17,step)} · {v.length}</option>:null)}
      </select>
    </div>
    <StockList key={pick??'full'} stocks={subset} sector={picked} range={g.range} reset={reset} filtered={pick!==null}/>
  </>
}

import MarketTab from './MarketTab'
import { useMemo, useState } from 'react'
import type { MarketTodaySnapshot } from '../../hooks/useMarketTodaySnapshot'
import { brief, direction, movement, pct, sectorData, share, wheel, type HealthData } from './sectorData'
import { SectorTools } from './SectorTools'
import { SectorRanks, SectorMatrix } from './SectorComparison'
import { StockDistribution } from './DailyDistribution'
import { MarketCoverage } from './MarketCoverage'
import './SectorHealthBoard.css'

function SectorFocus({data,period,setPeriod,picked,setPicked}:{
  data:HealthData;period:number;setPeriod:(i:number)=>void;picked:string;setPicked:(s:string)=>void
}){
  const [hover,setHover]=useState('')
  const g=data.groups[period]
  const {rows,breadth}=g
  const move=movement(g)
  const active=g.byName.get(hover||picked)
  const choose=(s:string)=>{setPicked(picked===s?'':s);setHover('')}
  const geometry=useMemo(()=>wheel(rows),[rows])
  const up=active?.advancing??breadth.up, stocks=active?.stocks??breadth.stocks
  const lo=rows.at(-1)
  return <section className="sh-lead sh-figure" id="sector-health" aria-labelledby="sh-pulse">
    <div className="sh-pickrow">
      <div className="sh-periods" role="group" aria-label="Sector ring period">
        {data.groups.map((h,i)=><MarketTab key={h.key} disabled={!h.rows.length} active={period===i}
          onSelect={()=>{setPeriod(i);setHover('')}}>{h.key==='ytd'?'YTD':h.label}</MarketTab>)}
      </div>

    </div>

    <div className="sh-visual">
      <div className="sh-arthead">
        <div>
          <h2 id="sh-pulse" aria-live="polite">
            {!rows.length?'Sector data unavailable':!g.winners&&!g.losers?'All sectors were flat':
              move.n===rows.length?<><em className={'sh-'+move.tone}>All {move.n}</em> sectors {move.word}</>:
              <><em className={'sh-'+move.tone}>{move.n} of {rows.length}</em> sectors {move.word}</>}
          </h2>
          {lo&&<p><strong>{rows[0].sector}</strong> led at <b className={'sh-'+direction(rows[0].average_change_pct)}>{pct(rows[0].average_change_pct)}</b>.
            {' '}<strong>{lo.sector}</strong> ranked last at <b className={'sh-'+direction(lo.average_change_pct)}>{pct(lo.average_change_pct)}</b>.</p>}
        </div>
        {!!rows.length&&<div className="sh-key">
          <span className="sh-up"><i/>{breadth.up} up</span><span className="sh-down"><i/>{breadth.down} down</span>
          {breadth.flat>0&&<span className="sh-flat"><i/>{breadth.flat} flat</span>}
        </div>}
      </div>
      {!!rows.length&&<div className="sh-orbit" onPointerLeave={()=>setHover('')} onKeyDown={e=>{if(e.key==='Escape')choose(picked)}}>
        <div className="sh-wheel">
          <svg viewBox="-60 -9 480 378" aria-hidden="true" onPointerLeave={()=>setHover('')}>
            {geometry.map(part=><g key={part.name} opacity={active&&active.sector!==part.name ? .20 : 1}>
              <g className="sh-connector" stroke={active?.sector===part.name?part.color:'#a5bbc3'} strokeWidth="1.15" fill="none">
                <path d={part.link}/><circle cx={part.x1} cy={part.y} r="2.6" fill={part.color} stroke="white" strokeWidth=".6"/>
              </g>
              <path d={part.ring} stroke={part.color} strokeWidth="3.7" strokeLinecap="round" fill="none"/>
              {part.dots.map((d,i)=><circle key={i} cx={d.x} cy={d.y} r={3.95} fill={d.fill}/>)}
              <path d={part.hit} stroke="transparent" fill="none" strokeWidth="83" style={{cursor:'pointer'}}
                onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(part.name)}} onClick={()=>choose(part.name)}/>
            </g>)}
          </svg>
          <div className="sh-core">
            <span>{active?brief(active.sector):'Market breadth'}</span>
            <b>{share(up,stocks)}</b>
            <strong>{up} of {stocks} up</strong>
            {active&&<small>Median {pct(active.median_change_pct)}</small>}
          </div>
        </div>
        <div className="sh-callouts" onPointerLeave={()=>setHover('')}>
          {geometry.map(({sector:r,left,y})=><button key={r.sector} type="button"
            className={'sh-call '+(left?'sh-west':'sh-east')+' sh-'+direction(r.average_change_pct)}
            aria-pressed={picked===r.sector} data-active={active?.sector===r.sector}
            style={{top:y/3.6+'%'}} onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(r.sector)}}
            aria-label={r.sector+', '+r.stocks+' stocks, average '+pct(r.average_change_pct)+', median '+pct(r.median_change_pct)+', '+r.advancing+' up, '+r.declining+' down, '+r.unchanged+' flat'}
            onClick={()=>choose(r.sector)}>
            <span className="sh-name"><span className="sh-long">{r.sector}</span><span className="sh-short">{brief(r.sector)}</span></span>
            <b>{pct(r.average_change_pct)}</b>
            <small><span>{r.advancing} up</span><span>{r.declining} down</span>{!!r.unchanged&&<span>{r.unchanged} flat</span>}</small>
            {picked===r.sector&&<span className="sh-mobile-info">{r.stocks} stocks · Median {pct(r.median_change_pct)}</span>}
          </button>)}
        </div>
        {picked&&<button type="button" className="sh-clear" onClick={()=>choose(picked)}>Show all sectors</button>}
      </div>}
      <p className="sh-footnote"><span>One dot per stock. The outer arcs show the direction of each sector’s average return.</span>
        <button type="button" className="sh-prompt" onClick={()=>document.getElementById('daily-moves')?.scrollIntoView()}>
          {picked?'See '+brief(picked)+' stocks':'See individual stocks'} ↓
        </button>
      </p>
    </div>
    {!!rows.length&&<SectorTools title={'S&P 500 sector health · '+g.label+(picked?' · '+brief(picked):'')} slug={g.key} note={g.stamp}/>}
  </section>
}

export default function SectorHealthBoard({snapshot}:{snapshot:MarketTodaySnapshot}){
  const data=useMemo(()=>sectorData(snapshot),[snapshot])
  const [period,setPeriod]=useState(()=>{
    const requested=typeof location==='undefined'?null:new URLSearchParams(location.search).get('period')
    const found=data.groups.findIndex(g=>g.key===requested&&g.rows.length>0)
    return found>=0?found:Math.max(0,data.groups.findIndex(g=>g.rows.length>0))
  })
  const [picked,setPicked]=useState('')
  // Shared Matrix links target #all-periods. All other visits open on the ring.
  const [ring,show]=useState(()=>typeof location==='undefined'||location.hash!=='#all-periods')
  const selection={data,period,setPeriod,picked,setPicked}
  function jump(id:string){requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}))}
  function inspect(sector:string,i:number){setPeriod(i);setPicked(sector);jump('daily-moves')}
  const link='/stock-market-today/heatmap/?period='+data.groups[period].key
  return <div className="mb-health" data-period={data.groups[period].key}>
    <nav className="mb-nav" aria-label="Sector views">
      <div className="sh-periods" role="group" aria-label="Sector view">
        <MarketTab active={ring} onSelect={()=>show(true)}>Ring</MarketTab>
        <MarketTab active={!ring} onSelect={()=>show(false)}>Matrix</MarketTab>
      </div>
      {data.complete.length>1&&<button type="button" onClick={()=>jump('sector-rotation')}>Leadership ↓</button>}
      <button type="button" onClick={()=>jump('daily-moves')}>Stock moves ↓</button>
    </nav>
    {ring?<SectorFocus {...selection}/>:data.names.length?
      <SectorMatrix data={data} initial={period} onChoose={inspect} onSort={setPeriod}/>:<p>Sector returns are unavailable for this snapshot.</p>}
    {data.complete.length>1&&<SectorRanks key={picked} data={data} initial={picked}/>}
    <StockDistribution {...selection}/>
    <MarketCoverage snapshot={snapshot}/>
    <nav className="mb-links" aria-label="More market views">
      <a href="/stock-market-today/?session=premarket">Premarket overview ↗</a>
      <a href={link}>Heatmap &amp; scanner ↗</a>
    </nav>
  </div>
}

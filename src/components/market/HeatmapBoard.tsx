import MarketTab from './MarketTab'
import {useEffect, useMemo, useRef, useState} from 'react'
import type {MarketTodaySnapshot} from '../../hooks/useMarketTodaySnapshot'
import {brief, direction, share, stamp} from './sectorData'
import {barTime, money, percent, summarize, type Inspect} from './overviewData'
import {heatPath, heatStyle, readMap, pairStocks, timeframes, type Interval, type HeatRow} from './heatData'
import {OverviewStocks} from './OverviewStocks'
import SP500DailyHeatmap from './SP500DailyHeatmap'
import MarketBenchmarkStrip from './MarketBenchmarkStrip'
import MarketSnapshotSharing,{fullHeatmapPng} from './MarketSnapshotSharing'
import {SectorTools} from './SectorTools'
import {MarketCoverage} from './MarketCoverage'
import {Scanner, Rotation} from './HeatScanner'
import {SinceUpdate} from './SinceUpdate'
import {chartMoves, compareUpdates, updateClock, type ChangeFilter} from './updateData'
import './SectorHealthBoard.css'
import './MarketOverview.css'
import './HeatmapBoard.css'

const params=()=>new URLSearchParams(typeof location==='undefined'?'':location.search)
function initial():Interval{
  if(typeof location!=='undefined'&&(location.hash==='#premarket'||params().get('session')==='premarket'))return 'premarket'
  return timeframes.find(p=>p.key===params().get('period'))?.key||'daily'
}
function jump(id:string){
  requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}))
}

export default function HeatmapBoard({snapshot}:{snapshot:MarketTodaySnapshot}){
  const [period,change]=useState<Interval>(initial)
  const [chosen,setSector]=useState(()=>params().get('sector')||'')
  const [full,setFull]=useState(()=>params().get('view')==='full')
  const [big,expand]=useState(false)
  const [focus,open]=useState<Parameters<Inspect>[0]>()
  const [filter,setFilter]=useState(-1)
  const [changeFilter,setChangeFilter]=useState<ChangeFilter>()
  const workspace=useRef<HTMLDivElement>(null)
  const [hover,show]=useState<{r:HeatRow;x:number;y:number}>()
  const d=useMemo(()=>readMap(snapshot,period),[snapshot,period])
  const {groups,v,date,label,pre}=d
  const active=groups.find(g=>g.name===chosen&&g.n)
  const sector=active?.name||''
  const rows=active?.rows||d.rows
  const sum=summarize(rows)
  const name=sector?brief(sector):'S&P 500'
  const official=snapshot.generated_at_et
  const early=snapshot.premarket?.updated_at_et
  const closed=snapshot.market_status==='closed'
  const updates=useMemo(()=>d.short?compareUpdates(snapshot,pre):undefined,[snapshot,pre,d.short])
  const {list,comparison}=useMemo(()=>chartMoves(
    !d.short?[]:sector?v.stocks.filter(s=>s.sector===sector):v.stocks,updates
  ),[d.short,sector,v.stocks,updates])
  const selection=changeFilter?.sinceUpdate===!!comparison?changeFilter:undefined
  const filteredMoves=selection?list.filter(selection.test).map(r=>({...r,change_pct:r.delta})):undefined
  const pairs=useMemo(()=>pairStocks(v,early,official).map(list=>list.filter(r=>!sector||r.sector===sector)),[v,early,official,sector])
  const paired=d.short&&pairs.some(list=>list.length)
  const matching=filter>=0&&paired?pairs[filter]:null
  const query=new URLSearchParams({period})
  if(sector)query.set('sector',sector)
  if(full)query.set('view','full')
  const url=heatPath+'?'+query
  const chartProps={sector:sector||'all',stocks:d.rows,period,periodLabel:label,timestamp:d.time,shareUrl:url,
    sectors:groups.filter(g=>g.n).map(g=>({sector:g.name,average_change_pct:g.avg}))}
  const regular=new Map(snapshot.constituents.map(r=>[r.ticker,r]))
  const latest=v.stocks.filter(s=>s.bar_start_et&&early&&Date.parse(early)-Date.parse(s.bar_start_et)<=30*60000&&(!sector||s.sector===sector)).length
  const key=period+'-'+sector
  const select=(r:HeatRow)=>{show(undefined);open({ticker:r.ticker})}
  const resetFilters=()=>{setFilter(-1);setChangeFilter(undefined)}
  const pick=(s:string)=>{setSector(s);resetFilters();show(undefined);if(big)workspace.current?.scrollTo(0,0)}
  const focusGroup=(s:string)=>{pick(sector===s?'':s);if(!big)jump('heatmap-view')}
  const setTime=(p:Interval)=>{change(p);resetFilters();show(undefined)}
  const scan=(i=-1,match?:ChangeFilter)=>{setFilter(i);setChangeFilter(match);expand(false);jump('scanner')}
  useEffect(()=>{if(location.hash==='#since-update')jump('since-update')},[])
  const info=(r:HeatRow)=>{
    const stock=regular.get(r.ticker),p=v.current.get(r.ticker)
    const movement=comparison?.moves.get(r.ticker)
    return <><b>{r.ticker} · {r.company}</b><small>{stock?.industry||r.sector}</small>
      <strong className={'sh-'+direction(r.change_pct)}>{label} {percent(r.change_pct)}</strong>
      {p&&<small>{pre?'Premarket':'Regular'} {money(p.price)} · {pre&&p.bar_start_et?barTime(p):stock?.price_timestamp?.slice(0,10)}</small>}
      {comparison&&movement&&<small>Since {updateClock(comparison.start)} ET · <b className={'sh-'+direction(movement.delta)}>{percent(movement.delta)}</b>{comparison.replay?' · Replay':''}</small>}
    </>
  }
  useEffect(()=>{
    if(!big)return
    const old=document.body.style.overflow
    document.body.style.overflow='hidden'
    function exit(e:KeyboardEvent){if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!e.defaultPrevented)expand(false)}
    window.addEventListener('keydown',exit)
    return ()=>{document.body.style.overflow=old;window.removeEventListener('keydown',exit)}
  },[big])
  useEffect(()=>{
    const clear=()=>show(undefined)
    window.addEventListener('scroll',clear,true)
    return ()=>window.removeEventListener('scroll',clear,true)
  },[])
  const detail=(ticker:string)=>{
    const r=regular.get(ticker),move=d.bySymbol.get(ticker)
    const recent=comparison?.moves.get(ticker)
    const asOf=r?.price_timestamp?.replace(/ 00:00:00$/, '')||stamp(official)
    return <div className="hm-extra">
      {r?.industry&&<span>{r.industry}</span>}
      {!d.short&&move&&<strong>{label} · {percent(move.change_pct)} · {date.split(',')[0]}</strong>}
      {r&&<span>Daily change {r.change>0?'+':''}{money(r.change)} · {asOf}</span>}
      {comparison&&<div className="up-quote">
        <b>{pre?'Premarket':'Regular session'} · Since last update{comparison.replay?' · Replay':''}</b>
        {recent?<><strong className={'sh-'+direction(recent.delta)}>{percent(recent.delta)} · {money(recent.prior)} → {money(recent.price)}</strong>
          <span>{updateClock(comparison.start)} ET → {closed&&!pre?'Close':updateClock(comparison.end)+' ET'}</span>
          {pre&&<small>Quote bars started at {updateClock(recent.fromBar)} and {updateClock(recent.toBar)} ET.</small>}
        </>:<span>{comparison.stale.has(ticker)?'No newer quote available.':'No matching price pair for this session.'}</span>}
      </div>}
    </div>
  }
  const headline=sum.up>=sum.down?'up':'down'
  const caption=full?'Full map':active?'All stocks':'5 biggest moves per sector'
  const selected=active?[active]:groups.filter(g=>g.n)

  return <main className="sh-page ov-page hm-page" data-no-chart-share="" data-source={v.source}>
    <header className="sh-title"><h1>S&amp;P 500 Heatmap</h1>
      <div><span>{pre?'Premarket cutoff':label+' returns as of'}</span><time dateTime={d.time}>{date}</time></div>
    </header>
    <div className={'hm-work'+(big?' hm-wide':'')} ref={workspace} id="heatmap-view">
      <div className="ov-switch">
        <div className="sh-periods" role="group" aria-label="Session or return period">
          {timeframes.map(p=><MarketTab key={p.key} active={period===p.key}
            disabled={p.key!=='daily'&&p.key!=='premarket'&&!snapshot.sector_horizons?.[p.key]?.returns_by_sector&&!snapshot.sector_horizons?.[p.key]?.listing_snapshot}
            onSelect={()=>setTime(p.key)}>{p.key==='ytd'?'YTD':p.label}</MarketTab>)}
        </div>
        <div className="ov-actions">
          {d.short&&!!rows.length&&<button type="button" className="hm-jumplink" onClick={()=>{expand(false);jump('since-update')}}>{comparison?'Since update':'Vs. close'}<span> ↓</span></button>}
          {paired&&<button type="button" className="hm-jumplink" onClick={()=>{expand(false);jump('reversals')}}>Reversals<span> ↓</span></button>}

          <button type="button" className="hm-jumplink" onClick={()=>scan()}>Scanner<span> ↓</span></button>
          <button type="button" onClick={()=>open({search:true})} aria-label="Find a stock">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/></svg>Find<span> a stock</span>
          </button>
        </div>
      </div>
      {!big&&period==='daily'&&<MarketBenchmarkStrip benchmarks={snapshot.benchmarks}/>}
      {rows.length?<section className="sh-figure hm-card" id="heatmap" data-share-base={url} data-metric={label+' price returns'}>
        <div className="sh-visual hm-visual">
          <div className="hm-maphead">
            <div className="hm-summary">
              <h2 className={'sh-'+headline}>{share(sum[headline],sum.n)} <span>{headline}</span></h2>
              <div className="hm-counts">
                <div><span className="sh-up">{sum.up} up</span><span>{sum.flat} flat</span><span className="sh-down">{sum.down} down</span></div>
                <div className="hm-gauge" aria-hidden="true">{!!sum.up&&<i style={{flex:sum.up,background:'#007961'}}/>}{!!sum.flat&&<i style={{flex:sum.flat,background:'#a0aeba'}}/>}{!!sum.down&&<i style={{flex:sum.down,background:'#c23d58'}}/>}</div>
              </div>
            </div>
            <div className="hm-options sh-control">
              <select value={sector} onChange={e=>pick(e.target.value)} aria-label="Filter by sector">
                <option value="">All sectors</option>
                {groups.map(g=><option key={g.name} value={g.name} disabled={!g.n}>{brief(g.name)}</option>)}
              </select>
              <button type="button" aria-pressed={full} onClick={()=>setFull(!full)}>{full?'Highlights':'Full map'}</button>
              <button type="button" className="hm-expand" aria-label={big?'Exit expanded view':'Expand heatmap'} title={big?'Exit':'Expand'} onClick={()=>expand(!big)}>
                <svg viewBox="0 0 20 20" width="19" height="19" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" fill="none"><path d={big?'M7 2v5H2m16 0h-5V2M2 13h5v5m6 0h-5v5':'M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5'}/></svg>
              </button>
            </div>
          </div>
          <div className="hm-sub"><span><b>{caption}</b> · {sum.n} of {active?.size??v.expected} {d.short?'quoted':'covered'}</span>
            <span className="hm-key">−{d.scale}%<i/>0%<i/>+{d.scale}%</span></div>
          {pre&&<p className="hm-fresh">{latest} of {sum.n} quotes came from the final 30 minutes before cutoff. <span>Older quotes are included.</span></p>}
          {full?<SP500DailyHeatmap stocks={d.rows} sector={sector||'all'} onSelect={select} tooltip={info} period={period}/>:
          <div className={'hm-sectors'+(sector?' hm-one':'')}>
            {selected.map(g=><div key={g.name} className="hm-group">
              <button className="hm-grouphead" type="button" onClick={()=>focusGroup(g.name)} aria-label={sector?'Show all sectors':'Show '+g.name+' stocks'}>
                <span><i style={{background:g.color}}/>{brief(g.name)}</span>
                <strong className={'sh-'+direction(g.avg)}>{percent(g.avg)}<span className="sh-control">{sector?' ×':' ›'}</span></strong>
              </button>
              <div className="hm-tiles">
                {(sector?g.rows:g.rows.slice(0,5)).map(r=>
                  <button type="button" style={heatStyle(r.change_pct,period)} key={r.ticker} data-ticker={r.ticker}
                    aria-label={r.ticker+' '+r.company+' '+percent(r.change_pct)} onClick={()=>select(r)}
                    onMouseEnter={e=>{if(matchMedia('(hover:hover)').matches)show({r,x:e.clientX,y:e.clientY})}} onMouseLeave={()=>show(undefined)}>
                    {g.rows[0]===r&&<i className="hm-gold" aria-label="Largest absolute move in this sector"/>}
                    <strong>{r.ticker}</strong><span>{percent(r.change_pct)}</span>
                  </button>)}
              </div>
            </div>)}
          </div>}
          <p className="hm-caption"><i/> Gold marks the biggest move in each sector. <span className="sh-control">{full?'':sector?'Select the sector name to return to all sectors.':'Select a sector name for all its stocks.'}</span> Sector averages use all available returns.</p>
        </div>
        <SectorTools title={name+' heatmap · '+label} slug={period+'-heatmap'} note={date} renderFile={full?()=>fullHeatmapPng(chartProps):undefined}/>
      </section>:<div className="sh-no-data"><h2>{label} quotes unavailable</h2><p>Choose another period to see available prices.</p>
        {big&&<button type="button" onClick={()=>expand(false)}>Exit expanded view</button>}</div>}
      {hover&&<div className="tni-hm-tooltip" role="tooltip" style={{left:Math.max(8,Math.min(hover.x+14,innerWidth-301)),top:Math.max(8,Math.min(hover.y+16,innerHeight-205))}}>{info(hover.r)}</div>}
    </div>
    {!!rows.length&&<>
      {d.short&&<SinceUpdate key={key+'-'+d.time+'-'+!!comparison} comparison={comparison} list={list} observed={d.time} rows={rows} pre={pre} sector={sector} url={url} closed={closed}
        select={select} inspect={match=>scan(-1,match)}/>}
      {paired&&<Rotation pairs={pairs} choose={scan} filter={filter} closed={closed} date={stamp(official)} sector={sector} url={url}/>}
      <Scanner key={key+'-'+filter+'-'+selection?.title} v={{...v,label:d.short?v.label:label}} rows={filteredMoves??(matching?matching.map(r=>d.bySymbol.get(r.ticker)!):rows)}
        changes={selection?{label:selection.title,from:comparison?updateClock(comparison.start):undefined,replay:!!comparison?.replay}:undefined}
        select={select} filter={matching?filter:-1} clear={resetFilters}/>
      <MarketCoverage snapshot={snapshot}/>
      <details className="hm-publish"><summary>Download and share combined charts</summary>
        <MarketSnapshotSharing {...chartProps}/>
      </details>
    </>}
    <nav className="ov-nav" aria-label="Explore the market">
      <a href={'/stock-market-today/'+(pre?'?session=premarket':'')}>Overview <span>Breadth &amp; top movers ↗</span></a>
      <a href={'/stock-market-today/sector-health/'+(!d.short?'?period='+period:'')}>Sector health <span>Compare all 11 sectors ↗</span></a>
      <a href="/stock-market-today/earnings-calendar/">Earnings calendar <span>Upcoming reports ↗</span></a>
    </nav>
    <section className="sh-guide">
      <h2>How to read the heatmap</h2>
      <details><summary>What do tile sizes and colors mean?</summary>
        <p>Green stocks rose, red stocks fell and gray stocks were flat. Darker shades mark larger moves, up to the limit shown in the key. Sector averages give every quoted stock equal weight.</p>
        <p>Highlights show the five biggest percentage moves in each sector, with the largest first. Full map sizes tiles by the magnitude of each move. A gold dot marks the largest absolute percentage move within each sector. Ties are broken alphabetically.</p></details>
      <details><summary>How are the periods and reversals calculated?</summary>
        <p>Since the last update compares the two saved observations shown. The interval can vary and may skip intervening quotes. We divide the change by the earlier price. Both observations must be from the same session. If there is no matched pair, the separate comparison uses the previous trading close.</p>
        <p>Each dot represents one stock. Bigger dots show larger percentage moves in either direction. A gold ring marks the ten largest moves in the selected session and sector. The ranking uses unrounded changes, breaks ties by ticker and excludes flat prices. Select a ranked ticker to see both prices.</p>
        <p>A repeated quote is excluded. A newer quote at the same price counts as flat. Times are update times in New York. Individual quotes can be older. Sectors are sorted by the share that rose, with flat stocks in gray beneath the sector name.</p>
        <p>Daily and premarket returns use the previous regular close. Premarket uses the latest available five-minute price before the cutoff. Weekly compares with the close on or before seven days ago. Monthly and YTD use the previous month-end and year-end closes.</p>
        <p>Reversals compare the last available premarket quote with the regular session for the same date and reference close. Only non-flat pairs qualify. Changes between those two observations are unknown.</p>
        <p>Source · {v.source}. Data may be delayed. The scanner shows available quotes and coverage varies by period. Price movements do not constitute investment recommendations.</p></details>
      <details><summary>Watch the heatmap walkthrough</summary>
        <iframe title="How to read an S&P 500 heatmap" src="https://www.youtube-nocookie.com/embed/gQyjYwVpELM" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>
      </details>
    </section>
    <aside className="hm-partner"><div><b>Advanced technical charts</b><small>We may earn a commission if you buy through this link.</small></div>
      <a href="https://www.tradingview.com/?aff_id=1172820" target="_blank" rel="sponsored noopener noreferrer">Analyze on TradingView ↗</a>
    </aside>
    {focus&&<OverviewStocks v={v} target={focus} close={()=>open(undefined)} extra={detail} origin="Heatmap" pmTime={early} dailyTime={official}/>}
  </main>
}

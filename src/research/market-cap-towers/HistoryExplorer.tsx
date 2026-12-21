import { CsvButton } from './CsvDownloads'
import { useEffect, useState } from 'react'
import { cutoff, dateLabel, daysLabel, historyLink, market, percent, ranking, years, type Leader, type Period } from './history'

type Metric = 'drawdown' | 'gain' | 'recovery'
const startRow = ranking(1999).find(row => row.symbol === 'CSCO')!

function HistoryChart({ period, metric, domain }: {
  period: Period
  metric: Metric
  domain: [number, number]
}) {
  const [cursor, setCursor] = useState<number | null>(null)
  const [min, max] = domain
  const width = 408, height = 118
  const recovery = metric === 'recovery'
  const series = recovery ? period.recovery : period.points
  const first = Date.parse(String(series[0][0]))
  const span = Math.max(1,Date.parse(String(series.at(-1)![0])) - first)
  const y = (n: number) => height * (max - n) / (max - min)
  const points = series.map(([d, gain, drawdown]) => {
    const value = Number(metric === 'drawdown' ? drawdown : gain)
    const date = String(d)
    return { date, value, x: (Date.parse(date) - first) * width / span, y: y(value) }
  })
  const last = points.length - 1
  const boundary = recovery && points[last].date > period.end ? points.find(p => p.date === period.end) : null
  const focus = metric === 'drawdown' ? points.findIndex(p => p.date === period.trough) : last
  const idx = cursor ?? focus
  const active = points[idx]
  const path = points.map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ')
  const label = dateLabel(active.date) + ' · ' + percent(active.value)
  const ticks = [max, (max + min) / 2, min]
  return <div className="mh-graph">
    <div className="mh-scale" aria-hidden="true">
      {ticks.map(tick => <span key={tick}>{tick.toLocaleString('en-US')}%</span>)}
    </div>
    <div className="mh-track" role="slider" aria-label={recovery ? 'Return relative to the prior peak' : metric === 'drawdown' ? 'Decline from running peak' : 'Cumulative return'}
      tabIndex={0} aria-valuemin={0} aria-valuemax={last} aria-valuenow={idx} aria-valuetext={label}
      onPointerMove={e => {
        const box = e.currentTarget.getBoundingClientRect()
        const x = (e.clientX - box.left) / box.width * width
        setCursor(points.reduce((nearest,p,i) => Math.abs(p.x-x) < Math.abs(points[nearest].x-x) ? i : nearest,0))
      }}
      onPointerLeave={() => setCursor(null)}
      onBlur={() => setCursor(null)}
      onKeyDown={e => {
        const target = {ArrowLeft:idx-1,ArrowRight:idx+1,Home:0,End:last,Escape:focus}[e.key]
        if (target === undefined) return
        e.preventDefault()
        setCursor(Math.max(0, Math.min(last,target)))
      }}>
      <svg viewBox="0 0 408 118" preserveAspectRatio="none" aria-hidden="true">
        {ticks.map(tick => <path key={tick} d={'M0 '+y(tick)+' H408'} stroke="#d4dcd9" vectorEffect="non-scaling-stroke"/>)}
        <path d={'M0 '+y(0)+' H408'} stroke={recovery ? '#00725d' : '#4d6270'} strokeDasharray={recovery ? undefined : '4 4'} vectorEffect="non-scaling-stroke"/>
        {boundary && <rect x={boundary.x} width={width-boundary.x} height={height} fill="#d59021" opacity=".10"/>}
        <polyline points={path} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        <path d={'M'+active.x+' 0 V118'} stroke="currentColor" opacity=".55" strokeDasharray="3 3"/>
      </svg>
      {boundary && <span className="mh-boundary" style={{left:boundary.x / width * 100 + '%'}}/>}
      <i style={{left: active.x / width * 100 + '%', top: active.y / height * 100 + '%'}}/>
    </div>
    <div className="mh-axis" aria-hidden="true">
      <span>{dateLabel(points[0].date)}</span><span>{dateLabel(points[last].date)}</span>
    </div>
    <div className="mh-readout"><span>{dateLabel(active.date)}</span><strong>{percent(active.value)}</strong></div>
  </div>
}

function PeriodCard({ period:w, side, metric, domain }: {
  period: Period
  side: 'Before' | 'After'
  metric: Metric
  domain: [number,number]
}) {
  const later = w.recovered && w.recovered > w.end
  return <section className={'mh-period mh-' + side.toLowerCase()} aria-label={'Five years ' + side.toLowerCase()}>
    <div className="mh-range"><strong>5 years {side.toLowerCase()}</strong>
      <span>{w.start.slice(0,4)} → {w.end.slice(0,4)}</span></div>
    <dl className="mh-numbers">
      <div><dt>Return</dt><dd className={w.gain < 0 ? 'mh-loss' : 'mh-positive'}>{percent(w.gain)}</dd></div>
      <div><dt>Max drawdown</dt><dd className="mh-loss">{percent(w.drawdown)}</dd></div>
      <div><dt>Recovery</dt><dd>{w.recoveryDays === null ? 'Pending' : daysLabel(w.recoveryDays)}</dd></div>
    </dl>
    <HistoryChart key={metric} period={w} metric={metric} domain={domain}/>
    <dl className="mh-dates">
      <div><dt>Peak</dt><dd>{dateLabel(w.peak)}</dd></div>
      <div><dt>Low</dt><dd>{dateLabel(w.trough)}</dd></div>
      <div><dt>Recovered</dt><dd>{w.recovered ? dateLabel(w.recovered) : 'Pending'}</dd></div>
    </dl>
    <p className="mh-timing">{w.recovered
      ? <><b>{daysLabel(w.underwaterDays)}</b> below peak · {later
        ? <strong>Recovered after year 5</strong> : 'Recovered within 5 years'}</>
      : <>No recovery by {dateLabel(cutoff)}</>}</p>
  </section>
}

export function HistoryExplorer() {
  const [active, setActive] = useState(startRow)
  const [metric, setMetric] = useState<Metric>('drawdown')
  const rows = ranking(active.year)
  const covered = rows.filter(row=>row.before)
  const dow = market(active.year)
  const options = [...covered, dow]
  const {before,after} = active
  const values = [before,after].flatMap(w => w ? w.points.map(p=>Number(p[1])) : [])
  const top = Math.max(...[before,after].map(w => Number(w?.recovery.at(-1)?.[1] ?? 0)))
  const domain: [number,number] = metric === 'drawdown' ? [-100,0] :
    metric === 'recovery' ? [-100,Math.max(10,Math.ceil(top/10)*10)] :
      [Math.floor(Math.min(...values,0)/10)*10, Math.max(10,Math.ceil(Math.max(...values)/10)*10)]
  useEffect(()=>{
    function sync() {
      const match = /^#history-(\d{4})-(\d+)$/.exec(window.location.hash)
      if (!match) return
      const year = Number(match[1]), rank = Number(match[2])
      const row = rank ? ranking(year).find(r => r.rank === rank) : market(year)
      if (!row?.before) return
      setActive(row)
      document.getElementById('five-year-returns')?.scrollIntoView({block:'start'})
    }
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[])
  function choose(row: Leader) {
    setActive(row)
    window.history.replaceState(null,'',historyLink(row))
  }
  function changeYear(next: number) {
    const list = ranking(next).filter(r => r.before)
    choose(list.find(r => r.symbol === active.symbol) ?? (next===1999 ? startRow : list[0]) ?? market(next))
  }
  if (!before) return null
  return <section className="mh-lab" id="five-year-returns" aria-label="Five-year stock history">
    <span id={historyLink(active).slice(1)} className="mh-anchor" />
    <div className="mh-years" role="group" aria-label="Ranking year">
      {years.map(year => <button key={year} type="button" aria-pressed={active.year===year}
        onClick={()=>changeYear(year)}>{year}</button>)}
    </div>
    <div className="mh-controls">
      <label className="mh-mobile-year">Ranking
        <select value={active.year} onChange={e=>changeYear(Number(e.target.value))}>
          {years.map(y=><option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <label className="mh-symbol">{covered.length ? 'Company or index' : 'Market context'}
        <select key={active.year} value={active.rank} onChange={e=>choose(options.find(r => r.rank === Number(e.target.value))!)}>
          {options.map(r=><option key={r.rank} value={r.rank}>{r.rank ? '#'+r.rank+'  '+r.name+' · '+r.symbol : 'Dow Jones · Price index'}</option>)}
        </select>
      </label>
      <div className="mh-toggle" role="group" aria-label="Chart metric">
        <span aria-hidden="true">Chart metric</span>
        <div>
          <button type="button" aria-pressed={metric==='drawdown'} onClick={()=>setMetric('drawdown')}>Drawdown</button>
          <button type="button" aria-pressed={metric==='gain'} onClick={()=>setMetric('gain')}>Return</button>
          <button type="button" aria-pressed={metric==='recovery'} onClick={()=>setMetric('recovery')}>Recovery</button>
        </div>
      </div>
    </div>
    <div className="mh-summary" aria-live="polite">
      {active.rank ? <><span><b>{active.name}</b> · {active.cap} in {active.year}</span>
        <span className="mh-coverage">{covered.length}/10 stocks covered</span></>
        : <span><b>Dow Jones price index</b> · Excludes dividends. {covered.length===0 && 'No verified company histories for this ranking.'}</span>}
      <a href={'#returns-'+active.year}>All 10 companies ↓</a>
    </div>
    {metric==='recovery' && <p className="mh-explain">Each line starts at the low. The green line marks the previous peak (0%). Gold shading shows time after year five.</p>}
    <div className="mh-pair" key={active.year+'-'+active.rank}>
      <PeriodCard period={before} side="Before" metric={metric} domain={domain}/>
      {after ? <PeriodCard period={after} side="After" metric={metric} domain={domain}/> :
        <section className="mh-period mh-pending">
          <strong>5 years after</strong><h3>Follow-up ends in December 2031</h3>
          <p>The December 4, 2026 ranking is interim. No future results are estimated.</p>
        </section>}
    </div>
    <div className="mh-meta">
      <p>{active.rank ? 'Dividend-adjusted closes.' : 'Index closes.'} Drawdowns reset at the start of each period. Recovery counts calendar days from the low back to the peak. Charts include month ends and key dates.</p>
      <div><a href={active.source}>Source ↗</a><a href="#return-method" onClick={()=>document.getElementById('return-method')?.setAttribute('open','')}>Method</a>
      <CsvButton file={active.year}>Download {active.year} CSV ↓</CsvButton></div>
    </div>
  </section>
}

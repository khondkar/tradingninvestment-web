import { WriterButtons } from './WriterTools'
import { useEffect, useMemo, useRef, useState } from 'react'
import { InvestmentField, useInvestment } from './Investment'
import { amountLabel, defaultAmount } from './amount'
import { holdingPeriods, rolling } from './math'
import { complete, coverage, date, decadeSeries, end, fullSeries, historyCsv, pct, quote, rollingFile, start } from './report'
import { colors, rollingChart, ytd, ytdYear, type Mode, type Selection, type Shortcut } from './rollingChart'
import EmbedReturns from './EmbedReturns'
import CopyChartLink from './CopyChartLink'
import { defaultPeriod, embedInfo, embedView, isReturnLink, type ChartView } from './rollingEmbed'
import DividendPath from './DividendPath'
import ReturnStory from './ReturnStory'
import { chartImage, downloadChart } from './rollingGraphic'
import { tniMark } from './tniMark'
import { PlotInk, PlotLabels } from './Plot'
import './Plot.css'

function placeAxisLabels(el: HTMLDivElement) {
  const box = el.getBoundingClientRect()
  const marker = el.querySelector<HTMLElement>('.mr-cross')
  const badge = el.parentElement?.querySelector<HTMLElement>('.mr-dates')
  if (!marker || !badge) return
  const center = marker.getBoundingClientRect().left
  el.parentElement?.style.setProperty('--probe', center - box.left + 'px')
  el.parentElement?.setAttribute('data-point-side', center - box.left > box.width/2 ? 'right' : 'left')
  const visible = center >= box.left && center <= box.right
  const leftEdge = Math.min(box.right - badge.offsetWidth, Math.max(box.left, center - badge.offsetWidth / 2))
  badge.style.left = leftEdge - box.left + 'px'
  badge.style.visibility = visible ? 'visible' : 'hidden'
  const rightEdge = leftEdge + badge.offsetWidth
  let nextTick = box.left - 1
  for (const tick of el.querySelectorAll<HTMLElement>('.mr-axis span')) {
    const { left, right } = tick.getBoundingClientRect()
    const clashes = visible && left < rightEdge + 6 && right > leftEdge - 6
    const fits = left >= nextTick && right <= box.right + 0.5 && !clashes
    tick.style.visibility = fits ? 'visible' : 'hidden'
    if (fits) nextTick = right + 12
  }
}

export default function RollingReturns({ embed, demo = false }: { embed?: ChartView; demo?: boolean } = {}) {
  const [initial] = useState(() => embed ?? (isReturnLink()
    ? embedView(window.location.search) : undefined))
  const investment = useInvestment(initial?.amount)
  const {amount, setAmount} = investment
  const principal = amountLabel(amount)
  const [barsView, setBarsView] = useState(initial?.barsView ?? false)
  const [period, setPeriod] = useState<number | 'all'>(initial?.period ?? defaultPeriod)
  const choices = typeof period === 'number' && !holdingPeriods.some(n => n === period)
    ? [...holdingPeriods, period].sort((a,b) => a-b) : holdingPeriods
  const [mode, setMode] = useState<Mode>(initial?.mode ?? 'all')
  const viewport = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<Selection>(initial?.pick ?? 'Latest')
  const [preview, setPreview] = useState<Selection | null>(null)
  const [inspect, setInspect] = useState(false)
  useEffect(()=>{
    if (!inspect) return
    const leave=(e:PointerEvent)=>{if (!viewport.current?.contains(e.target as Node)) setInspect(false)}
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape') {setInspect(false);setPreview(null)}}
    document.addEventListener('pointerdown',leave)
    document.addEventListener('keydown',escape)
    return ()=>{document.removeEventListener('pointerdown',leave);document.removeEventListener('keydown',escape)}
  },[inspect])
  const [playing, setPlaying] = useState(false)
  const [saving, setSaving] = useState<'share' | 'download' | null>(null)
  const [failed, setFailed] = useState(false)
  const series = useMemo(() => period === 'all' ? fullSeries :
    period === 10 ? decadeSeries : rolling(complete, period), [period])
  const options = useMemo(() => series.map(({ start: first, end: final }, i) =>
    <option key={i} value={i}>{first === final ? first : first + '–' + final}</option>).reverse(), [series])
  const chart = useMemo(() => rollingChart(series, mode, preview ?? picked, period === 'all', barsView, amount),
    [series,mode,preview,picked,period,barsView,amount])
  const { full, length, current, yearAt, positions, index, last, values, x, y, label, focus, highlight, active } = chart
  const axisName = full ? 'End year' : length === 1 ? 'Year' : 'Start year'
  const gridYears = barsView ? (mode==='all'?5:10) : 20
  const firstGrid = series.findIndex((_,i)=>yearAt(i) % gridYears === 0)
  const horizon = length === 1 ? '1 year' : length + ' years'
  const loss = mode === 'price_return' ? 'fell in price' :
    mode === 'real_total_return' ? 'lost purchasing power' : 'lost money'
  const defaultView = amount === defaultAmount && period === defaultPeriod && mode === 'all' && index === last && !playing && !barsView
  const csvUrl = useMemo(() => period === 'all'
    ? 'data:text/csv;charset=utf-8,' + encodeURIComponent(historyCsv(amount)) : rollingFile, [period, amount])
  // Preserve space for all three bars on small screens. Only pan when
  // the selected group is outside the visible part of the full history.
  useEffect(() => {
    const el = viewport.current
    if (!el) return
    function reveal() {
      if (!el) return
      const center = el.scrollWidth * (index + 0.5) / (last + 1)
      const halfGroup = el.scrollWidth / (last + 1) / 2
      if (barsView && !(inspect && preview !== null) && (center < el.scrollLeft + halfGroup - 1 || center > el.scrollLeft + el.clientWidth - halfGroup + 1)) {
        el.scrollLeft = center - el.clientWidth/2
      }
      placeAxisLabels(el)
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(el)
    return () => observer.disconnect()
  }, [index, last, mode, full, barsView, inspect, preview])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setPicked(Math.min(index + 1, last))
      if (index + 1 >= last) setPlaying(false)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [playing, index, last])

  function chartIndex(event: React.MouseEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.max(0, Math.min(last, Math.floor((event.clientX - box.left) * series.length / box.width)))
  }
  function select(pick: Selection) {
    setPlaying(false)
    setPreview(null)
    setPicked(pick)
  }
  function focusOn(key: Mode) {
    // A change of lens must keep the investment dates the user picked.
    select(index === last ? 'Latest' : index)
    setMode(key === mode ? 'all' : key)
  }
  function shortcut(name: Shortcut) {
    function show() {
      setPlaying(false)
      setPreview(name)
    }
    return {
      'aria-pressed': picked === name || picked === positions[name],
      'data-active': active === name,
      onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') show() },
      onPointerLeave: () => setPreview(null),
      onFocus: (e: React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) show() },
      onBlur: () => setPreview(null),
      onClick: () => select(name),
    }
  }
  async function save(share = false) {
    setPlaying(false)
    setFailed(false)
    setSaving(share ? 'share' : 'download')
    try {
      if (share) {
        const { sharePreview } = await import('../../chart-sharing/mount')
        const { title, article } = embedInfo(chart)
        const file = await chartImage(chart).catch(() => undefined)
        sharePreview({ title, url: article }, file)
      } else await downloadChart(chart)
    } catch {
      setFailed(true)
    } finally {
      setSaving(null)
    }
  }

  return <section className="mr-roll" data-no-chart-share="" data-bars={barsView} id="rolling-returns" aria-labelledby="mr-roll-heading">
    <div className="mr-brand">
      <span>U.S. stocks <i>·</i> {coverage}</span>
      <b>
        <svg className="mr-watermark" viewBox={`0 0 ${tniMark.width} ${tniMark.height}`} role="img" aria-label="TNI" focusable="false">
          {tniMark.paths.map(({ fill, d }) => <path key={d} fill={fill === '#fff' ? '#122e4a' : fill} d={d} />)}
        </svg>
        TradingNInvestment
      </b>
    </div>
    <div className="mr-intro">
      <h2 id="mr-roll-heading">What if you invested <span className="mr-principal">{principal}</span> <span className="mr-duration">{full && current.end !== start ? 'from ' + start + ' to ' + current.end : 'for ' + horizon}?</span></h2>
      <button className="mr-reset" type="button" disabled={defaultView}
        onClick={() => { setAmount(defaultAmount); setBarsView(false); setPeriod(defaultPeriod); setMode('all'); select('Latest') }}>
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4v5h5M3 9a7 7 0 1 1 1.6 5" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>Reset
      </button>
    </div>
    <div className="mr-choices">
      {!embed && <InvestmentField {...investment} />}
      <div className="mr-horizon">
        {!embed && <span className="mr-field-label">Holding period</span>}
        <div className="mr-segments" style={{gridTemplateColumns: `repeat(${choices.length+1}, minmax(0,1fr))`}} role="group" aria-label="How long would you stay invested?">
          {choices.map(n => <button type="button" key={n} aria-pressed={period === n} aria-label={n + (n === 1 ? ' year' : ' years')}
            onClick={() => {
              setPeriod(n)
              select(full ? 'Latest' : typeof picked === 'number' ? Math.min(complete.length-n, picked) : picked)
            }}>{n}<span className="mr-long"> {n === 1 ? 'year' : 'years'}</span><span className="mr-short">Y</span></button>)}
          <button type="button" aria-pressed={full} aria-label={'All ' + complete.length + ' years'} onClick={() => {
            setPeriod('all')
            select('Latest')
          }}>All<span className="mr-long"> {complete.length} years</span></button>
        </div>
      </div>
      <div className="mr-dates-field">
        {!embed && <span className="mr-field-label">Investment dates</span>}
        <div className="mr-stepper">
          <button type="button" aria-label="Previous year" disabled={index === 0} onClick={() => select(index - 1)}>‹</button>
          <label className="mr-period-picker">
            <b style={{color:highlight}}>{label(index)}</b>
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
            <select aria-label={full ? 'Choose an end year' : 'Choose an investment period'}
              value={index} onChange={e => select(+e.target.value === last ? 'Latest' : +e.target.value)}>
              {options}
            </select>
          </label>
          <button type="button" aria-label="Next year" disabled={index === last} onClick={() => select(index + 1)}>›</button>
        </div>
      </div>
    </div>
    <div className="mr-announce" aria-live={playing || preview !== null ? 'off' : 'polite'}>{label(index)}. {chart.comparison.map(m => m.title + ' ' + m.exact + ', ' + m.rate + ' per year').join('. ')}</div>
    {!embed ? <ReturnStory chart={chart} focusOn={focusOn}/> : <>
    <div className="mr-caption">
      <span><strong>{label(index)}</strong> <i>·</i> {full ? 'Held for ' + horizon : 'Ending value of ' + principal}</span>
      {mode === 'all' ? <span className="mr-tip">Select a return to see it on its own</span> :
        <button type="button" onClick={() => focusOn('all')}>Show all three</button>}
    </div>
    <div className="mr-metrics" role="group" aria-label={'Ending value of ' + principal + ' and compound annual return'}>
      {chart.comparison.map(m => <button type="button" key={m.key}
        aria-label={m.title} aria-description={m.exact + ', ' + m.rate + ' per year. Select to see ' + (mode === m.key ? 'all three returns.' : 'this return alone.')}
        title={m.title + ' · ' + m.exact} aria-pressed={mode === m.key}
        style={{'--accent':m.color} as React.CSSProperties} onClick={() => focusOn(m.key)}>
        <span>{m.title}</span>
        <strong>{m.balance}</strong>
        <b>{m.rate} <em>/ yr</em></b>
        <small>{m.detail}</small>
      </button>)}
    </div>
    </>}
    <div className="mr-compare">
      <p className="mr-guide" id="mr-guide">{full ? 'Annualized return since ' + start : length === 1 ? 'Return by calendar year' : 'Annualized returns by start year'}</p>
      <div role="group" className="mr-style" aria-label="Chart style">
        <button type="button" aria-pressed={!barsView} onClick={() => setBarsView(false)}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 13 6 6 10 9 15 2" stroke="currentColor" strokeWidth="1.8" fill="none"/></svg>Lines
        </button>
        <button type="button" aria-pressed={barsView} onClick={() => setBarsView(true)}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 14V9 M8 14V3 M13 14V6" stroke="currentColor" strokeWidth="3"/></svg>Bars
        </button>
      </div>
    </div>
    {(barsView || !full || mode!=='all') && <div className="mr-plot-key">
      {chart.comparison.filter(m=>mode==='all'||mode===m.key).map(m=>
        <span className="mr-legend-item" key={m.key} style={{color:m.color}}><i/>{m.title.split(' ')[0]}</span>)}
      {(barsView || !full) && <span>{barsView ? 'Scroll for more years' : series.length + ' ' + length + '-year periods'}</span>}
    </div>}
    <div className="mr-plot" data-inspecting={inspect} data-direct={!embed && full && mode==='all' && !barsView}
      data-near-high={!barsView && !full && y(values[positions.Best]) < .17}
      data-near-low={!barsView && !full && y(values[positions.Worst]) > .84}>
      <div className="mr-negative" aria-hidden="true" style={{top:100*y(0)+'%'}}/>
      {chart.ticks.map(tick => <div className="mr-tick" data-zero={tick === 0} key={tick} style={{ top: 100*y(tick) + '%' }}><span>{tick}%</span></div>)}
      <div className="mr-window" ref={viewport} onScroll={e => {placeAxisLabels(e.currentTarget); if (preview===null) setInspect(false)}}
        onTouchStart={() => setPlaying(false)} onScrollEnd={e => {
          if (!barsView) return
          const el = e.currentTarget
          const center = el.scrollWidth * x(index)
          if (center < el.scrollLeft || center > el.scrollLeft + el.clientWidth) {
            select(Math.max(0, Math.min(last, Math.floor((el.scrollLeft + el.clientWidth/2) * series.length / el.scrollWidth))))
          }
        }}>
        <div className="mr-strip" style={{'--groups':series.length, '--width':mode === 'all' ? '18px' : '10px'} as React.CSSProperties}>
          <div className="mr-grid" aria-hidden="true" style={{
            '--stride':100*gridYears/series.length+'%', '--first':100*x(firstGrid)+'%',
          } as React.CSSProperties}/>
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" role="img"
            aria-describedby="mr-guide" aria-label={full ? `Annualized returns on one investment from ${start} through each year ending in ${end}.` : `Annualized ${mode === 'all' ? 'price, total and real returns' : focus.title.toLowerCase()} for ${series.length} periods from ${label(0)} to ${label(last)}. ${focus.title} ranged from ${pct(values[positions.Worst])} to ${pct(values[positions.Best])}.`}
            onPointerMove={e => {
              if (e.pointerType !== 'mouse') return
              setPlaying(false)
              setInspect(true)
              setPreview(chartIndex(e))
            }}
            onPointerLeave={e => { if (e.pointerType==='mouse') { setInspect(false); setPreview(null) } }}
            onClick={e => { select(chartIndex(e)); setInspect(true) }}>
            <PlotInk chart={chart}/>
          </svg>
          <PlotLabels chart={chart} inspect={inspect} />
          <div className="mr-axis">{series.map((_,i) => (i===0 || i===last || (i>=4 && last-i>=4 && yearAt(i)%(barsView ? gridYears : 10)===0)) &&
            <span key={i} style={{left:100*x(i)+'%'}}>{yearAt(i)}</span>)}</div>
        </div>
      </div>
      {!embed && full && mode==='all' && !barsView && <div className="mr-end-labels" aria-hidden="true">
        {chart.lines.map(l=><span key={l.key} style={{top:l.vertices[last][1]+'%',color:l.color}}>{l.title.split(' ')[0]}</span>)}
      </div>}
      {inspect && <div className="mr-probe" aria-hidden="true">
        <strong>{label(index)}</strong>
        {chart.comparison.filter(m=>mode==='all'||m.key===mode).map(m=>
          <div key={m.key}><i style={{background:m.color}}/>{m.title}<b>{m.rate}</b></div>)}
      </div>}
      <span className="mr-dates" aria-hidden="true" style={{background:highlight}}>{label(index)}</span>
    </div>
    <div className="mr-scrub">
      <button type="button" className="mr-play" onClick={() => {
        if (!playing && index === last) setPicked(0)
        setPlaying(!playing)
      }}><span aria-hidden="true" className={playing ? 'is-paused' : 'is-playing'} /> {playing ? 'Pause' : 'Play'}</button>
      <span>{start}</span>
      <input type="range" aria-label={axisName} style={{'--progress':100*index/last+'%'} as React.CSSProperties}
        aria-valuetext={label(index) + ', ' + chart.comparison.map(m => m.title + ' ' + m.rate).join(', ')}
        min={start} max={yearAt(last)} value={yearAt(index)}
        onChange={e => select(Number(e.target.value) - start)} />
      <span>{yearAt(last)}</span>
    </div>
    <div className="mr-shortcuts" id={embed ? undefined : 'dividend-effect'} data-effect={full && !embed}>
      {full && !embed ? <div className="dp-heading">
        <h3>Reinvesting dividends</h3>
        <span>{principal} invested in {start}</span>
      </div> : full ? <p className="mr-highlight">One investment held since {start}</p> :
        <p className="mr-highlight">Median {focus.title.toLowerCase()} <strong>{pct(chart.median)}</strong><br />
          <b>{chart.lossCount} of {series.length}</b> periods {loss}</p>}
      <div className="mr-extremes">
        {full ? <button type="button" {...shortcut('Latest')} style={{'--accent': colors.Latest} as React.CSSProperties}>
          {!embed && <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4v5h5M3 9a7 7 0 1 1 1.6 5"/></svg>}
          Full {complete.length} years</button> :
          (['Worst','Best','Latest'] as const).map(name =>
            <button type="button" key={name} {...shortcut(name)} aria-label={name}
              aria-description={label(positions[name]) + ', ' + focus.title + ' ' + pct(values[positions[name]]) + ' per year'}
              style={{'--accent': colors[name]} as React.CSSProperties}>
              <span>{name}</span> <b>{pct(values[positions[name]])}</b> <small>{label(positions[name])}</small>
            </button>)}
      </div>
    </div>
    <DividendPath key={label(index)} chart={chart} compact={!!embed}/>
    {!embed&&<WriterButtons target=".mr-dividend-path"/>}
    <aside className="mr-current" aria-label="Year-to-date returns, separate from completed periods">
      <span className="mr-ytd-date"><b>{ytdYear} YTD</b>
        <span>Market close <time dateTime={quote.date}>{date(quote.date)}</time></span>
      </span>
      {ytd.map(item => <div key={item.title}><span>{item.title.split(' ')[0]}<span className="mr-long"> return</span></span><strong style={{color:item.color}}>{item.text}</strong>
        {item.through && <time dateTime={item.through}>{item.day}</time>}</div>)}
    </aside>
    <footer>
      <details className="mr-help">
        <summary>How it works</summary>
        {!embed && <p>Try <a href="?start=1970&amp;end=1985&amp;amount=50000#rolling-returns">$50,000 invested from 1970 through 1985</a>. Choose Copy link to share your dates, starting amount and chart settings.</p>}
        <p>Choose how long to stay invested, then pick the dates. {full ? <>All {complete.length} years follow a single hypothetical investment. Play moves the end year forward. Choose Full {complete.length} years to return to {end}.</> :
          <>Each point or bar group shows a different start year for the same holding period.{length > 1 && ' Neighboring periods overlap.'} Play moves through the starting years. Worst and Best use {focus.title.toLowerCase()}.</>}</p>
        {!embed && <p>Each {length<26?'segment':'dot'} represents one calendar year in your selected period. The ring runs clockwise from the highest return to the lowest. Darker shades indicate larger moves. Hover, tap or use the arrow keys to read a year. The multiple compares the ending value with dividends reinvested to the price-only balance before rounding.</p>}
        <p>Each period runs from January through December. The large dollar amounts show what {principal} became. In the comparison chart, gold tracks prices only. Green reinvests dividends. Blue adjusts that total for inflation and shows what the money could buy in {current.start} dollars.</p>
        <p>Lines show the whole history. In Bars, swipe across the chart to explore individual years. Select a return above the chart to see it on its own. The dividend chart subtracts the price-only balance from the balance with dividends reinvested. The difference includes growth on those dividends. We calculate it before rounding.</p>
        {!embed && <p>The ring shows that difference as a share of the reinvested balance. Each vertical stroke shows the difference at year-end. A log scale gives equal space to equal percentage changes. Dollar milestones mark the first year-end at or above each level.</p>}
        <p>Full calendar years only, {start}–{end}. YTD is separate. Early U.S. returns are reconstructed. Taxes and fees are excluded. Past returns do not predict future results.</p>
      </details>
      <div className="mr-export">
        <a aria-label="Download chart as PNG" download="TNI-US-stocks-history-all.png" href="/data/us-stock-market-rolling-returns.png" onClick={event => {
          event.preventDefault()
          if (!saving) void save()
        }}>{saving === 'download' ? 'Saving…' : 'PNG ↓'}</a>
        <a href={csvUrl} aria-label={full ? 'Download full history as CSV' : 'Download rolling returns as CSV'} download={full ? 'TNI-US-stocks-since-' + start + '.csv' : 'TNI-US-stock-rolling-returns.csv'}>CSV ↓</a>
        {!embed && <button type="button" disabled={!!saving} onClick={() => void save(true)} aria-haspopup="dialog">{saving === 'share' ? 'Opening…' : 'Share ↗'}</button>}
        {!embed && <CopyChartLink href={embedInfo(chart).article} />}
        {!embed && <EmbedReturns chart={chart} demo={demo} pause={() => setPlaying(false)} />}
      </div>
    </footer>
    {failed && <p role="alert">The selected chart could not be saved. Try again or <a download="TNI-US-stocks-history-all.png" href="/data/us-stock-market-rolling-returns.png">get the full-history chart</a>.</p>}
  </section>
}

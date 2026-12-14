import { useEffect, useMemo, useRef, useState } from 'react'
import { holdingPeriods, rolling } from './math'
import { complete, date, decadeSeries, end, fullSeries, historyCsv, pct, quote, rollingFile, start } from './report'
import { colors, rollingChart, ytd, ytdYear, type Mode, type Selection, type Shortcut } from './rollingChart'
import EmbedReturns from './EmbedReturns'
import type { ChartView } from './rollingEmbed'
import DividendPath from './DividendPath'
import { downloadChart } from './rollingGraphic'
import { markOnRight, tniMark } from './tniMark'

function placeAxisLabels(el: HTMLDivElement) {
  const box = el.getBoundingClientRect()
  const marker = el.querySelector<HTMLElement>('.mr-cross')
  const badge = el.parentElement?.querySelector<HTMLElement>('.mr-dates')
  if (!marker || !badge) return
  const center = marker.getBoundingClientRect().left
  const visible = center >= box.left && center <= box.right
  const leftEdge = Math.min(box.right - badge.offsetWidth, Math.max(box.left, center - badge.offsetWidth / 2))
  badge.style.left = leftEdge - box.left + 'px'
  badge.style.visibility = visible ? 'visible' : 'hidden'
  const rightEdge = leftEdge + badge.offsetWidth
  for (const tick of el.querySelectorAll<HTMLElement>('.mr-axis span')) {
    const { left, right } = tick.getBoundingClientRect()
    const clashes = visible && left < rightEdge + 6 && right > leftEdge - 6
    tick.style.visibility = left < box.left - 0.5 || right > box.right + 0.5 || clashes ? 'hidden' : 'visible'
  }
}

export default function RollingReturns({ embed, demo = false }: { embed?: ChartView; demo?: boolean } = {}) {
  const [period, setPeriod] = useState<number | 'all'>(embed?.period ?? 10)
  const [mode, setMode] = useState<Mode>(embed?.mode ?? 'all')
  const viewport = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<Selection>(embed?.pick ?? 'Latest')
  const [preview, setPreview] = useState<Selection | null>(null)
  const [playing, setPlaying] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const series = useMemo(() => period === 'all' ? fullSeries :
    period === 10 ? decadeSeries : rolling(complete, period), [period])
  const options = useMemo(() => series.map(({ start: first, end: final }, i) =>
    <option key={i} value={i}>{first === final ? first : first + '–' + final}</option>).reverse(), [series])
  const chart = rollingChart(series, mode, preview ?? picked, period === 'all')
  const { full, length, current, yearAt, positions, index, last, values, x, y, label, focus, highlight, active } = chart
  const axisName = full ? 'End year' : length === 1 ? 'Year' : 'Start year'
  const horizon = length === 1 ? '1 year' : length + ' years'
  const loss = mode === 'price_return' ? 'fell in price' :
    mode === 'real_total_return' ? 'lost purchasing power' : 'lost money'
  const defaultView = period === 10 && mode === 'all' && index === last && !playing
  const csvUrl = useMemo(() => period === 'all'
    ? 'data:text/csv;charset=utf-8,' + encodeURIComponent(historyCsv()) : rollingFile, [period])
  // Preserve space for all three bars on small screens. Only pan when
  // the selected group is outside the visible part of the full history.
  useEffect(() => {
    const el = viewport.current
    if (!el) return
    function reveal() {
      if (!el) return
      const center = el.scrollWidth * (index + 0.5) / (last + 1)
      const halfGroup = el.scrollWidth / (last + 1) / 2
      if (center < el.scrollLeft + halfGroup - 1 || center > el.scrollLeft + el.clientWidth - halfGroup + 1) {
        el.scrollLeft = center - el.clientWidth/2
      }
      placeAxisLabels(el)
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(el)
    return () => observer.disconnect()
  }, [index, last, mode, full])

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
  async function save() {
    setPlaying(false)
    setFailed(false)
    setSaving(true)
    try {
      await downloadChart(chart)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return <section className="mr-roll" id="rolling-returns" aria-labelledby="mr-roll-heading">
    <aside className="mr-current" aria-label="Year-to-date returns, separate from completed periods">
      <span className="mr-ytd-date"><b>{ytdYear} YTD</b>
        <span>Market close <time dateTime={quote.date}>{date(quote.date)}</time></span>
      </span>
      {ytd.map(item => <div key={item.title}><span>{item.title.split(' ')[0]}<span className="mr-long"> return</span></span><strong style={{color:item.color}}>{item.text}</strong>
        {item.through && <time dateTime={item.through}>{item.day}</time>}</div>)}
    </aside>
    <div className="mr-control">
      <h2 id="mr-roll-heading">What if you invested $10,000 <span>{full && current.end !== start ? 'from ' + start + ' to ' + current.end : 'for ' + horizon}?</span></h2>
      <div className="mr-segments" role="group" aria-label="How long would you stay invested?">
        {holdingPeriods.map(n => <button type="button" key={n} aria-pressed={period === n}
          onClick={() => {
            setPeriod(n)
            select(full ? 'Latest' : typeof picked === 'number' ? Math.min(complete.length-n, picked) : picked)
          }}>{n} {n === 1 ? 'year' : 'years'}</button>)}
        <button type="button" aria-pressed={full} onClick={() => {
          setPeriod('all')
          select('Latest')
        }}>All {complete.length} years</button>
      </div>
    </div>
    <div className="mr-readout">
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
      <span className="mr-duration">{full ? 'Held for ' + horizon : 'January ' + current.start + ' through December ' + current.end}</span>
      <button className="mr-reset" type="button" disabled={defaultView}
        onClick={() => { setPeriod(10); setMode('all'); select('Latest') }}>
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4v5h5M3 9a7 7 0 1 1 1.6 5" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>Reset
      </button>
    </div>
    <div className="mr-announce" aria-live={playing || preview !== null ? 'off' : 'polite'}>{label(index)}. {chart.comparison.map(m => m.title + ' ' + m.exact + ', ' + m.rate + ' per year').join('. ')}</div>
    <div className="mr-metrics" role="group" aria-label="Ending value of $10,000 and compound annual return">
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
    <div className="mr-compare">
      <p className="mr-guide" id="mr-guide">{full ? <>From <b>{start}</b> to each end year</> :
        length === 1 ? <>One group per <b>year</b></> :
        <><b>{length}-year</b> returns by start year</>}</p>
      {mode === 'all' ? <span>Tap a card to view it alone</span> :
        <button type="button" aria-label="Compare all three" onClick={() => focusOn('all')}>Show all three</button>}
    </div>
    <div className="mr-plot">
      {chart.ticks.map(tick => <div className="mr-tick" data-zero={tick === 0} key={tick} style={{ top: 100*y(tick) + '%' }}><span>{tick}%</span></div>)}
      <svg className="mr-watermark" data-right={markOnRight(chart)} viewBox={`0 0 ${tniMark.width} ${tniMark.height}`} role="img" aria-label="TNI" focusable="false">
        {tniMark.paths.map(({ fill, d }) => <path key={d} fill={fill} d={d} />)}
      </svg>
      <div className="mr-window" ref={viewport} onScroll={e => placeAxisLabels(e.currentTarget)}
        onTouchStart={() => setPlaying(false)} onScrollEnd={e => {
          const el = e.currentTarget
          const center = el.scrollWidth * x(index)
          if (center < el.scrollLeft || center > el.scrollLeft + el.clientWidth) {
            select(Math.max(0, Math.min(last, Math.floor((el.scrollLeft + el.clientWidth/2) * series.length / el.scrollWidth))))
          }
        }}>
        <div className="mr-strip" style={{'--groups':series.length, '--width':mode === 'all' ? '6.4px' : '4px'} as React.CSSProperties}>
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" role="img"
            aria-describedby="mr-guide" aria-label={full ? `Annualized returns on one investment from ${start} through each year ending in ${end}.` : `Annualized ${mode === 'all' ? 'price, total and real returns' : focus.title.toLowerCase()} for ${series.length} periods from ${label(0)} to ${label(last)}. ${focus.title} ranged from ${pct(values[positions.Worst])} to ${pct(values[positions.Best])}.`}
            onPointerMove={e => {
              if (e.pointerType !== 'mouse') return
              setPlaying(false)
              setPreview(chartIndex(e))
            }}
            onPointerLeave={() => setPreview(null)}
            onClick={e => select(chartIndex(e))}>
            {chart.bars.map(bar => <rect key={bar.year + bar.key} x={1000*bar.left} width={1000*bar.width}
              y={100*bar.top} height={100*bar.height} fill={bar.fill} />)}
          </svg>
          <div className="mr-cross" style={{left:100*x(index)+'%', color:highlight}}>
            <i style={{top:100*y(values[index])+'%'}} />
          </div>
          <div className="mr-axis">{series.map((_,i) => (i===0 || i===last || (i>=4 && last-i>=4 && yearAt(i)%5===0)) &&
            <span key={i} className={i===0 || i===last || (i>=10 && last-i>=10 && yearAt(i)%15===0) ? '' : 'mr-nearby'} style={{left:100*x(i)+'%'}}>{yearAt(i)}</span>)}</div>
        </div>
      </div>
      <span className="mr-dates" aria-hidden="true" style={{background:highlight}}>{label(index)}</span>
    </div>
    <div className="mr-scrub">
      <button type="button" className="mr-play" onClick={() => {
        if (!playing && index === last) setPicked(0)
        setPlaying(!playing)
      }}><span aria-hidden="true" className={playing ? 'is-paused' : 'is-playing'} /> {playing ? 'Pause' : 'Play'}</button>
      <span>{start}</span>
      <input type="range" aria-label={axisName}
        aria-valuetext={label(index) + ', ' + chart.comparison.map(m => m.title + ' ' + m.rate).join(', ')}
        min={start} max={yearAt(last)} value={yearAt(index)}
        onChange={e => select(Number(e.target.value) - start)} />
      <span>{yearAt(last)}</span>
    </div>
    <div className="mr-shortcuts">
      {full ? <p className="mr-highlight">One investment held since {start}</p> :
        <p className="mr-highlight"><strong>{focus.title}</strong> · Median {pct(chart.median)}<br />
          {chart.lossCount} of {series.length} periods {loss}</p>}
      <div className="mr-extremes">
        {full ? <button type="button" {...shortcut('Latest')} style={{'--accent': colors.Latest} as React.CSSProperties}>
          Full {complete.length} years</button> :
          (['Worst','Best','Latest'] as const).map(name =>
            <button type="button" key={name} {...shortcut(name)} aria-label={name}
              aria-description={label(positions[name]) + ', ' + focus.title + ' ' + pct(values[positions[name]]) + ' per year'}
              style={{'--accent': colors[name]} as React.CSSProperties}>
              <span>{name}</span> <b>{pct(values[positions[name]])}</b> <small>{label(positions[name])}</small>
            </button>)}
      </div>
    </div>
    <DividendPath key={label(index)} chart={chart} />
    <footer>
      <details className="mr-help">
        <summary>How it works</summary>
        <p>Choose how long to stay invested, then pick the dates. {full ? <>All {complete.length} years follow a single hypothetical investment. Play moves the end year forward. Choose Full {complete.length} years to return to {end}.</> :
          <>Each group shows a different start year for the same holding period.{length > 1 && ' Neighboring periods overlap.'} Play moves through the starting years. Worst and Best use {focus.title.toLowerCase()}.</>}</p>
        <p>Each period runs from January through December. The large dollar amounts show what $10,000 became. Gold tracks prices only. Green reinvests dividends. Purple adjusts that total for inflation and shows what the money could buy in {current.start} dollars.</p>
        <p>The bars show annual compound returns. The dividend line tracks how much more you had by reinvesting dividends, including the growth on those dividends. We calculate the gap before rounding.</p>
        <p>Full calendar years only, {start}–{end}. YTD is separate. Early U.S. returns are reconstructed. Taxes and fees are excluded. Past returns do not predict future results.</p>
      </details>
      <div className="mr-export">
        <a aria-label="Download chart as PNG" download="TNI-US-stocks-10y-all.png" href="/data/us-stock-market-rolling-returns.png" onClick={event => {
          if (defaultView) return
          event.preventDefault()
          if (!saving) void save()
        }}>{saving ? 'Preparing PNG…' : 'Save chart ↓'}</a>
        <a href={csvUrl} aria-label={full ? 'Download full history as CSV' : 'Download rolling returns as CSV'} download={full ? 'TNI-US-stocks-since-' + start + '.csv' : 'TNI-US-stock-rolling-returns.csv'}>CSV ↓</a>
        {!embed && <EmbedReturns chart={chart} demo={demo} pause={() => setPlaying(false)} />}
      </div>
    </footer>
    {failed && <p role="alert">The selected chart could not be saved. Try again or <a download="TNI-US-stocks-10y-all.png" href="/data/us-stock-market-rolling-returns.png">get the default ten-year chart</a>.</p>}
  </section>
}

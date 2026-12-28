import ChartEmbedAction from './ChartEmbedAction'
import { useRef, useState, type CSSProperties } from 'react'
import TableDisclosure from './TableDisclosure'
import { distribution, distributionColors, type Observation } from '../../research/annual-returns/nasdaqMeasures'
import { pct } from './IndexReturnControls'

type Props = { method: 'price' | 'total' | 'real', rows: Observation[], index?: 'nasdaq' | 'dow' | 'us-market' }
const labels = { price: 'price', total: 'total', real: 'real total' }
const edge = (n: number) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n) + '%'
const range = (b: {lo:number, hi:number}) => edge(b.lo) + ' to under ' + edge(b.hi)
const years = (n: number) => n === 1 ? '1 year' : n + ' years'

export function NasdaqDistribution({method, rows, index = 'nasdaq'}: Props) {
  const [width, setWidth] = useState(10)
  const [selection, setSelection] = useState<number | null>(null)
  const market = index === 'us-market'
  const yearsPanel = useRef<HTMLDetailsElement>(null)
  const [expanded, setExpanded] = useState(false)
  if (!rows.length) return <p>No completed years match the selected filters.</p>
  const sorted = [...rows].sort((a,b) => a.year - b.year)
  const bins = distribution(sorted, width)
  const max = Math.max(...bins.map(b => b.years.length))
  const modes = bins.filter(b => b.years.length === max)
  const active = bins.find(b => b.lo === selection && b.years.length) ?? modes[0]
  const low = sorted.reduce((a,b) => a.value < b.value ? a : b)
  const high = sorted.reduce((a,b) => a.value > b.value ? a : b)
  const id = index + '-' + method + '-distribution'
  const count = bins.length
  const column = Math.max(15, Math.min(30, 292 / max))
  // Keep one tile per year even for series with more than a century of observations.
  const cell = market ? 'min(' + (max > 32 ? 16 : 24) + 'px, var(--plot-height) / ' + max + ')' : column + 'px'
  const tick = market ? [1,2,4,5,10,15,20,25,50].find(v => v >= max / 6) ?? Math.ceil(max/6) : Math.max(1, Math.ceil(max / 5))
  const choose = (lo: number | null) => {
    setSelection(lo)
    setExpanded(false)
    if (lo !== null && yearsPanel.current) yearsPanel.current.open = true
  }
  const truncate = market && active.years.length > 12
  const limits = [...bins.map(b => b.lo), bins.at(-1)!.hi]
  const every = Math.max(1, Math.ceil(count / 14))
  const compact = Math.min(count, 5)
  const visible = (i: number, stride: number) => (i === count ||
    (i % stride === 0 && (count - i >= stride || i === 0)))
  const colors = { '--gain': distributionColors.gain, '--loss': distributionColors.loss, '--mode': distributionColors.mode }
  const plot = <>
    <div className="nas-dist-key"><b>Number of years</b>
      <span>Negative</span><span>Non-negative</span><span>Most frequent</span>
    </div>
    <div className="nas-dist-plot" style={{'--cell':cell, height: market ? 'calc(var(--cell) * ' + max + ')' : column * max,
      '--step':100 / count + '%'} as CSSProperties}>
      {Array.from({length:Math.floor(max/tick) + 1},(_,i) =>
        <div className="nas-dist-guide" key={i} style={{bottom: market ? 'calc(var(--cell) * ' + i*tick + ')' : i*tick*column}} aria-hidden="true"><span>{i*tick}</span></div>)}
      {bins.map(b => {
        const n = b.years.length
        const chosen = active.lo === b.lo
        return <button key={b.lo} type="button" disabled={!n}
          className={(b.lo < 0 ? 'loss' : 'gain') + (n === max ? ' mode' : '') + (chosen ? ' chosen' : '')}
          aria-label={range(b) + ', ' + years(n)} aria-pressed={chosen}
          aria-controls={id + '-years'} title={range(b) + ' · ' + years(n)}
          onClick={() => choose(b.lo)}>
          <strong>{n}</strong>
          {b.years.slice().reverse().map(r => <span key={r.year} aria-hidden="true"><i>{r.year}</i></span>)}
        </button>
      })}
      {limits.map((v,i) => <span key={v} aria-hidden="true" style={{left: (100*i/count) + '%'}}
        className={'nas-dist-tick' + (visible(i,every) ? ' wide' : '') + (Math.round(Math.round(i * compact / count) * count / compact) === i ? ' small' : '')}>{edge(v)}</span>)}
    </div>
    <div className="nas-dist-axis">Annual {labels[method]} return</div>
    <div className="nas-dist-extremes"><span>Lowest &nbsp; <b>{low.year} &nbsp;{pct(low.value)}</b></span>
      <span>Highest &nbsp; <b>{high.year} &nbsp;{pct(high.value)}</b></span></div>
  </>
  return <section id={id} className="nas-dist" data-dense={market && max > 36 ? true : undefined} data-interval={market ? width : undefined} style={colors as CSSProperties} aria-labelledby={id + '-heading'}>
    <header>
      <div>
        <span>{market ? 'U.S. STOCK MARKET' : index === 'dow' ? 'DOW JONES INDUSTRIAL AVERAGE' : 'NASDAQ COMPOSITE'} &nbsp; / &nbsp; {sorted[0].year}{sorted.length > 1 && '–' + sorted.at(-1)!.year}</span>
        <h2 id={id + '-heading'}>Annual {labels[method]} return distribution</h2>
      </div>
      <label>Interval
        <select aria-label={'Group ' + labels[method] + ' returns by percentage points'} value={width}
          onChange={e => {setWidth(Number(e.target.value));choose(null)}}>
          {[5,10,20].map(w => <option value={w} key={w}>{w} percentage points</option>)}
        </select>
      </label>
    </header>
    <p className="nas-dist-summary">{modes.length === 1
      ? <>The most frequent range was <b>{range(modes[0])}</b>, with <b>{max} of {rows.length}</b> completed years ({(100 * max / rows.length).toFixed(1)}%).</>
      : <>{modes.length} ranges tied for the highest count with <b>{years(max)}</b> each, out of {years(rows.length)}.</>}
    </p>
    {market ? <div className="mr-distribution-figure"
      data-tni-chart={'U.S. stock market annual price return distribution, ' + sorted[0].year + '–' + sorted.at(-1)!.year}>
      {plot}
    </div> : plot}
    <TableDisclosure detailsRef={yearsPanel} label={range(active)+' · '+years(active.years.length)}>
      <div id={id + '-years'} aria-live="polite" className="nas-dist-years">
        {!market && <div><strong>{range(active)} · {years(active.years.length)}</strong><span>Select a bar to see its years.</span></div>}
        {market && <label className="mr-range-choice">Range
          <select value={active.lo} onChange={e=>choose(Number(e.target.value))}>
            {bins.filter(b=>b.years.length).map(b=><option value={b.lo} key={b.lo}>{range(b)}</option>)}
          </select>
        </label>}
        <ul id={id + '-list'}>{active.years.map((row,i) =>
          <li key={row.year} hidden={truncate && !expanded && i>=12}>{row.year} <b>{pct(row.value)}</b></li>)}</ul>
        {truncate && <button type="button" className="mr-show-years" aria-controls={id + '-list'}
          aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
          {expanded ? 'Show fewer years' : 'Show all ' + active.years.length + ' years'}
        </button>}
      </div>
    </TableDisclosure>
    {market ? <small>Select a bar to see its years. Each block is one full calendar year. Price returns exclude dividends. Ranges include the lower limit and exclude the upper limit. <a href="#methodology-sources-verification">Data and methods</a></small>
      : <small>Each block represents one completed calendar year. Ranges include the lower limit and exclude the upper limit. Partial years are excluded.</small>}
    {index==='nasdaq'&&method==='price'&&<ChartEmbedAction asset="nasdaq" chart="distribution"/>}
  </section>
}

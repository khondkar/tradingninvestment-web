import { useMemo, useState } from 'react'
import { holdingPeriods, median, rolling } from './math'
import { complete, end, money, pct, rollingFile, start } from './report'

export default function RollingReturns() {
  const [length, setLength] = useState(10)
  const [adjust, setAdjust] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const series = useMemo(() => rolling(complete, length), [length])
  const key = adjust ? 'real_total_return' : 'total_return'
  const values = series.map(row => row[key])
  const max = Math.max(...values), min = Math.min(...values)
  const lossCount = values.filter(x => x < 0).length
  const worst = values.indexOf(min), best = values.indexOf(max), last = series.length - 1
  const index = picked ?? last
  const current = series[index]
  const title = length === 1 ? 'one-year' : length + '-year'
  const metric = adjust ? 'after inflation' : 'before inflation'
  const label = (i: number) => length === 1 ? String(series[i].start) : series[i].start + '–' + series[i].end
  const low = Math.min(0, Math.floor(min / 5) * 5), high = Math.ceil(max / 5) * 5
  const y = (v: number) => 100 * (high - v) / (high - low)
  const x = (i: number) => (i + 0.5) * 100 / series.length
  const ticks = [high, ...(low === 0 ? [high / 2] : []), 0, ...(low < 0 ? [low] : [])]
  return <section className="mr-roll" id="rolling-returns" aria-labelledby="mr-roll-heading">
    <div className="mr-control">
      <h2 id="mr-roll-heading">What if you invested for {length} {length === 1 ? 'year' : 'years'}?</h2>
      <div className="mr-segments" role="group" aria-label="Holding period">
        {holdingPeriods.map(n => <button type="button" key={n} aria-pressed={length === n}
          onClick={() => { setLength(n); setPicked(null) }}>{n}Y</button>)}
      </div>
    </div>
    <div className="mr-story">
      <div>
        <p className="mr-highlight"><strong>{lossCount}</strong> of {series.length}</p>
        <p>{title} periods ended in {adjust ? 'a loss of purchasing power' : 'a loss'} with dividends reinvested.</p>
        <label className="mr-check"><input type="checkbox" checked={adjust} onChange={e => setAdjust(e.target.checked)} /> Adjust for inflation</label>
        <dl>
          <div><dt>Worst <small>{label(worst)}</small></dt><dd>{pct(min)}</dd></div>
          <div><dt>Median</dt><dd>{pct(median(values))}</dd></div>
          <div><dt>Best <small>{label(best)}</small></dt><dd>{pct(max)}</dd></div>
        </dl>
      </div>
      <div className="mr-chart">
        <div className="mr-readout" aria-live="polite">
          <b>{label(index)}</b><strong>{pct(current[key])} a year</strong>
          <span>$10,000 → {money(10000 * (1 + current[key] / 100) ** length)} {metric}</span>
        </div>
        <div className="mr-plot">
          {ticks.map(tick => <div className="mr-tick" key={tick} style={{ top: y(tick) + '%' }}><span>{tick}%</span></div>)}
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" role="img"
            aria-label={`Annualized returns ${metric} across ${series.length} overlapping ${title} periods, from ${label(0)} to ${label(last)}. Worst ${pct(min)} in ${label(worst)}, best ${pct(max)} in ${label(best)}.`}>
            {values.map((v, i) => <rect key={i} x={10*x(i) - 396/series.length} width={792/series.length}
              y={y(Math.max(0, v))} height={Math.max(0.32, Math.abs(y(0)-y(v)))}
              fill={i === index ? '#fff' : v < 0 ? '#ff977e' : '#57d3bc'} />)}
          </svg>
          <div className="mr-cross" style={{left:x(index)+'%'}} />
          <input type="range" aria-label="Explore a starting year" aria-valuetext={label(index) + ', ' + pct(values[index]) + ' a year ' + metric}
            min={start} max={series[last].start} value={current.start}
            onChange={e => setPicked(Number(e.target.value) - start)}
            onPointerMove={e => {
              if (e.pointerType !== 'mouse') return
              const box = e.currentTarget.getBoundingClientRect()
              setPicked(Math.max(0, Math.min(last, Math.floor((e.clientX - box.left) * series.length / box.width))))
            }} />
          <div className="mr-axis">{[0, Math.round(last/3), Math.round(2*last/3), last].map(i => <span key={i}>{series[i].start}</span>)}</div>
        </div>
        <div className="mr-shortcuts"><small>Start year · drag or tap</small>
          <div>{([['Worst', worst], ['Best', best], ['Latest', last]] as const).map(([text, i]) =>
            <button type="button" key={text} aria-pressed={i === index} onClick={() => setPicked(i)}>{text}</button>)}</div>
        </div>
      </div>
    </div>
    <footer>Each bar starts one calendar year later. The periods span {start}–{end}{length > 1 ? ' and overlap' : ''}. These counts describe history and do not predict future odds.
      <a href={rollingFile} download>Download rolling returns (CSV) ↓</a>
    </footer>
  </section>
}

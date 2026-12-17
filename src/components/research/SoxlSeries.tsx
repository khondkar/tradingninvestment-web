import { useMemo, useState } from 'react'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import { pairRanges, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'

export type PeriodProps = {range:PairRange, setRange:(range:PairRange)=>void, ranges?:PairRange[]}
export function PeriodPicker({range, setRange, label, ranges=pairRanges}:PeriodProps & {label:string}) {
  return <div role="group" aria-label={label}>{ranges.map(item =>
    <button type="button" key={item} aria-pressed={range === item} onClick={() => setRange(item)}>{item === 'ALL' ? 'All' : item}</button>)}</div>
}

type Line = {key:string, label:string, color:string, values:number[]}
function chartData(series:Line[], last:number) {
  const low = Math.min(0,...series.map(s=>Math.min(...s.values)))
  const high = Math.max(0,...series.map(s=>Math.max(...s.values)))
  const scale = Math.pow(10, Math.floor(Math.log10(Math.max(1, high - low) / 4)))
  const step = [1, 2, 2.5, 5, 10].map(n => n * scale).find(n => n >= (high-low) / 4)!
  const min = Math.floor(low / step) * step
  const max = Math.max(min+step, Math.ceil(high / step) * step)
  const count = Math.max(1, Math.round((max - min) / step))
  const ticks = Array.from({length: count + 1}, (_, i) => max - i * step)
  const lines = series.map(fund => ({...fund, path:fund.values.map((v,i) =>
    (i ? 'L' : 'M') + (900*i/last).toFixed(2) + ' ' + (260*(max-v)/(count*step)).toFixed(2)).join('')}))
  return {lines, ticks}
}

type ChartProps = {rows:{date:string}[], label:string, series:Line[], unsigned?:boolean}
export default function SoxlSeries({rows, label, series, unsigned}: ChartProps) {
  const last = rows.length-1
  const {lines, ticks} = useMemo(()=>chartData(series, last),[series,last])
  const format = (n:number) => unsigned ? n.toFixed(2)+'%' : pct(n)
  const [cursor, setCursor] = useState(last)
  const selected = date(rows[cursor].date)
  return <figure className="soxl-series">
    <figcaption>
      <strong>{selected}</strong>
      {lines.map(line => <span key={line.key} style={{color:line.color}}>{line.label} <b>{format(line.values[cursor])}</b></span>)}
    </figcaption>
    <div className="soxl-plot">
      <div className="soxl-scale" aria-hidden="true">{ticks.map(tick => <span key={tick}>{tick.toLocaleString('en-US')}%</span>)}</div>
      <div className="soxl-traces" onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect()
        setCursor(Math.max(0, Math.min(last, Math.round((event.clientX - box.left) * last / box.width))))
      }} onPointerLeave={event => {if (event.pointerType === 'mouse') setCursor(last)}}>
        <svg viewBox="0 0 900 260" preserveAspectRatio="none" role="img" aria-label={label}>
          {ticks.map((tick,i) => <line key={tick} x1="0" x2="900" y1={260*i/(ticks.length-1)} y2={260*i/(ticks.length-1)} stroke={tick === 0 ? '#829eb4' : '#dae5ee'} />)}
          {unsigned && <path d={lines[0].path + 'L900 260H0Z'} fill={lines[0].color} opacity=".09" />}
          {lines.map(line => <path key={line.key} d={line.path} fill="none" stroke={line.color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />)}
          <line x1={900*cursor/last} x2={900*cursor/last} y1="0" y2="260" stroke="#637f96" strokeDasharray="4 3" />
        </svg>
        <input type="range" aria-label={unsigned ? "Inspect volatility date" : "Inspect trading date"} min={0} max={last} value={cursor} onChange={event => setCursor(+event.target.value)}
          aria-valuetext={[selected, ...lines.map(line => line.label + ' ' + format(line.values[cursor]))].join(', ')} />
      </div>
      <div className="soxl-axis"><span>{date(rows[0].date)}</span><span>{date(rows[last].date)}</span></div>
    </div>
  </figure>
}

import { useEffect, useRef, useState } from 'react'
import candles from './candles.json'

const periods = [20, 50, 100, 200]
const colors = ['#f2c064', '#79a9e1', '#c4abea', '#a1c1b9']
const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const shortDate = (date: string) => new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const last = candles.length - 1
const green = '#68dfb9', red = '#ff8b79'

export default function OpeningChart() {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(690)
  const [selected, setSelected] = useState(last)
  const [visible, setVisible] = useState(periods)
  useEffect(() => {
    if (!frame.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(250, Math.round(entry.contentRect.width))))
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [])
  const small = width < 510
  const height = small ? 267 : 305
  const bottom = height - 58, left = 4, right = width - (small ? 42 : 53), top = 22
  const step = (right - left - 12) / last
  const x = (i: number) => left + 6 + step * i
  const y = (v: number) => top + (28200 - v) / 6500 * (bottom - top)
  const current = candles[selected]
  function locate(clientX: number) {
    if (frame.current) setSelected(Math.max(0, Math.min(last, Math.round((clientX - frame.current.getBoundingClientRect().left - left - 6) / step))))
  }
  return <figure className="open-chart" aria-label="Interactive Nasdaq Composite candlestick chart">
    <figcaption><div><span className="chart-kicker">Nasdaq Composite</span><strong>Price and volume</strong></div><span className="chart-range">Oct 1 – Dec 7, 2026</span></figcaption>
    <div className="chart-readout" aria-live="off"><b>{shortDate(current.date)}{selected === last ? ' · 9:33 ET' : ''}</b><span>O {number(current.open)}</span><span>H {number(current.high)}</span><span>L {number(current.low)}</span><span>{selected === last ? 'Last' : 'C'} {number(current.close)}</span></div>
    <div ref={frame} className="chart-surface" role="slider" tabIndex={0} aria-label="Inspect the trading session" aria-valuemin={0} aria-valuemax={last} aria-valuenow={selected} aria-valuetext={shortDate(current.date) + ', ' + number(current.close)}
      onPointerMove={event => locate(event.clientX)} onPointerDown={event => locate(event.clientX)}
      onKeyDown={event => { const moves: Record<string, number> = {ArrowLeft:selected-1, ArrowRight:selected+1, Home:0, End:last}; if (event.key in moves) { event.preventDefault(); setSelected(Math.max(0,Math.min(last,moves[event.key]))) } }}>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {[22000,23000,24000,25000,26000,27000,28000].map(v => <g key={v}><line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="#31434c" strokeWidth=".7"/><text x={right+7} y={y(v)+4}>{v/1000}k</text></g>)}
        <line x1={left} x2={right} y1={y(24839.81)} y2={y(24839.81)} stroke="#d6ad6b" strokeDasharray="4 5" opacity=".65"/>
        {periods.map((p,j) => visible.includes(p) && <polyline key={p} points={candles.slice(0,last).map((v,i)=>x(i).toFixed(2)+','+y(v.sma[j]).toFixed(2)).join(' ')} stroke={colors[j]} strokeWidth="1.3" fill="none" opacity=".9"/>)}
        {candles.map((d,i) => {const col=d.close>=d.open?green:red;const vol=d.volume/15e9*29;return <g key={d.date}><line x1={x(i)} x2={x(i)} y1={y(d.high)} y2={y(d.low)} stroke={col}/><rect x={x(i)-step*.30} width={step*.60} y={Math.min(y(d.open),y(d.close))} height={Math.max(1.3,Math.abs(y(d.open)-y(d.close)))} fill={col}/><rect x={x(i)-step*.30} width={step*.60} y={height-24-vol} height={Math.max(1,vol)} fill={col} opacity=".63"/></g>})}
        <line x1={x(selected)} x2={x(selected)} y1={top} y2={height-24} stroke="#c6dcd5" opacity=".62" strokeDasharray="2 4"/>
        <circle cx={x(selected)} cy={y(current.close)} r="3.5" fill="#f8d9a7" stroke="#13242b"/>
        <text className="chart-note" x={x(3)+7} y={y(27722)-5}>Oct 6 peak</text><text className="chart-note" x={x(36)-3} y={y(22513)+15} textAnchor="end">Nov 20 low</text>
        <line x1={left} x2={right} y1={height-23} y2={height-23} stroke="#516369"/>
        {[[0,'Oct 1'],[11,'Oct 16'],[22,'Nov 2'],[32,'Nov 16'],[46,'Dec 7']].map(([i,label])=><text key={i} x={x(Number(i))} y={height-5} textAnchor={i===0?'start':i===46?'end':'middle'}>{label}</text>)}
      </svg>
    </div>
    <div className="ma-buttons"><span>Moving averages</span>{periods.map((p,i)=><button key={p} type="button" aria-pressed={visible.includes(p)} onClick={()=>setVisible(v=>v.includes(p)?v.filter(n=>n!==p):[...v,p])}><i style={{backgroundColor:colors[i]}}/>{p}D</button>)}</div>
    <p className="chart-foot">Monday’s candle and volume run through 9:33:14 a.m. ET. Moving averages use completed sessions through Friday.</p>
  </figure>
}

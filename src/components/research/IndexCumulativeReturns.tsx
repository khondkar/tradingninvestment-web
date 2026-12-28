import { shareIndexes as indexes, downloadReturnCard } from './indexReturnShareCard'
import { useState } from 'react'
import { line, scaleLinear } from 'd3'
import monthly from '../../data/charts/indexComparisonMonthlyCloses.json'
import { monthly as marketCloses } from 'virtual:market-comparison'

const yearOf = (date: string) => Number(date.slice(0, 4))
const percent = (n: number) => (n > 0 ? '+' : '') + n.toFixed(2) + '%'

export default function IndexCumulativeReturns({ market = false }: { market?: boolean }) {
  const closes = market ? marketCloses : monthly as [string, number, number, number][]
  const last = closes.at(-1)![0]
  const years = Array.from({ length: yearOf(last) - 1971 }, (_, i) => 1972 + i)
  const [exporting, setExporting] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const [start, setStart] = useState(2020)
  const [end, setEnd] = useState(yearOf(last))
  const [inspect, setInspect] = useState('')
  const base = closes.find(row => row[0].startsWith((start - 1) + '-12'))!
  const rows = closes.filter(row => row === base || (yearOf(row[0]) >= start && yearOf(row[0]) <= end))
  const returns = rows.map(row => indexes.map((_, i) => (Number(row[i + 1]) / Number(base[i + 1]) - 1) * 100))
  const found = rows.findIndex(row => row[0] === inspect)
  const active = found < 0 ? rows.length - 1 : found
  const y = scaleLinear([Math.min(0, ...returns.flat()) - 1, Math.max(0, ...returns.flat()) + 1], [223, 15]).nice()
  const ticks = y.ticks(5)
  const left = Math.max(65, ...ticks.map(n => (n.toLocaleString('en-US') + '%').length * (market ? 14 : 9) + 12))
  const x = scaleLinear([0, rows.length - 1], [left, 695])
  async function exportChart(share: boolean) {
    setExporting(true)
    setDownloadError(false)
    try {
      await downloadReturnCard(rows.map(row => row[0]), returns, market, share)
    } catch {
      setDownloadError(true)
    } finally {
      setExporting(false)
    }
  }
  function pointer(event: React.PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    setInspect(rows[Math.round(x.copy().clamp(true).invert(local.x))][0])
  }
  return <section id="index-cumulative-comparison" data-no-chart-share={market ? '' : undefined}>
    <h2>Cumulative returns of the S&amp;P 500, Dow and Nasdaq</h2>
    <p>Each line starts at 0% on the final trading day before your selected start year. The three comparison charts track prices without dividends.</p>
    <div className="tni-index-values">
      <label>From <select value={start} onChange={e => { setStart(+e.target.value); setInspect('') }}>{years.filter(k => k <= end).map(k => <option key={k}>{k}</option>)}</select></label>
      <label>Through <select value={end} onChange={e => { setEnd(+e.target.value); setInspect('') }}>{years.filter(k => k >= start).map(k => <option key={k} value={k}>{k === yearOf(last) ? k + ' YTD' : k}</option>)}</select></label>
    </div>
    <p className="mr-range-dates">Baseline <strong>{base[0]}</strong> · Latest close in range <strong>{rows.at(-1)![0]}</strong></p>
    <svg viewBox="0 0 720 255" role="img" aria-label="Cumulative index price returns by month" onPointerDown={pointer} onPointerMove={pointer} style={{touchAction:'pan-y'}}>
      {ticks.map(n => <g key={n}><line x1={left} x2={695} y1={y(n)} y2={y(n)} stroke={n === 0 ? '#465564' : '#cbd4dd'}/><text x={left - 8} y={y(n)+4} textAnchor="end">{n.toLocaleString('en-US')}%</text></g>)}
      {Array.from({length:4}, (_,i) => Math.round(i * (rows.length-1)/3)).map((k,i) => <text key={k} x={x(k)} y={247} textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}>{rows[k][0].slice(0,7)}</text>)}
      {indexes.map((s,i) => <path key={s.name} d={line<number[]>().x((_,k)=>x(k)).y(v=>y(v[i]))(returns) ?? ''} fill="none" stroke={s.color} strokeWidth={3}/>)}
      <line x1={x(active)} x2={x(active)} y1={15} y2={223} stroke="#485260" strokeDasharray="4 4"/>
      {indexes.map((s,i) => <circle key={s.name} cx={x(active)} cy={y(returns[active][i])} r={4} fill={s.color}/>)}
    </svg>
    <label>Inspect close <select value={rows[active][0]} onChange={e => setInspect(e.target.value)}>{rows.map(([date]) => <option key={date}>{date}</option>)}</select></label>
    <div className="tni-index-values" aria-live="polite">{indexes.map((s,i) => <strong key={s.name} style={{color:s.color}}>{s.name} {percent(returns[active][i])}</strong>)}</div>
    <div className="tni-index-legend">{!market && base[0] === '2019-12-31' && rows.at(-1)![0] === '2026-11-13'
      ? <a className="tni-index-png-link" href="/images/social/index-cumulative-returns-2026-11-13.png" download="TNI-index-cumulative-returns-2019-12-31-to-2026-11-13.png">Download chart PNG</a>
      : <button type="button" disabled={exporting} onClick={() => exportChart(false)}>{exporting ? 'Preparing PNG…' : 'Download chart PNG'}</button>}
      {market && <button type="button" disabled={exporting} onClick={() => exportChart(true)}>Share</button>}
      {market&&<button type="button" className="mp-trigger" onClick={e=>{
        const node=e.currentTarget.closest('#index-cumulative-comparison')
        if(node)document.dispatchEvent(new CustomEvent('tni:market-figure',{detail:{node,quick:false}}))
      }}>Customize &amp; embed</button>}
    </div>
    {downloadError && <p role="alert">The PNG could not be created. Please try again.</p>}
    <details><summary>Data and calculation</summary><p>For each month, we use the last trading date shared by all three indexes. We divide each closing level by its starting level, subtract one and express the result as a percentage.</p>
    {market && <p>The last month can be partial. The comparison and Crisis test use the same daily closes.</p>}
    <p><a href="https://finance.yahoo.com/quote/%5EGSPC/history/">S&amp;P 500</a> · <a href="https://svmiller.com/stevedata/reference/DJIA.html">Historical Dow</a> · <a href="https://finance.yahoo.com/quote/%5EDJI/history/">Dow Jones</a> · {market ? <a href="https://finance.yahoo.com/quote/%5EIXIC/history/">Nasdaq Composite</a> : <a href="https://fred.stlouisfed.org/series/NASDAQCOM">Nasdaq Composite via FRED</a>}</p></details>
  </section>
}

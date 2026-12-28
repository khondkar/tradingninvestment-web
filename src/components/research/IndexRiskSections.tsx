import ChartEmbedAction from './ChartEmbedAction'
import TableDisclosure from './TableDisclosure'
import { useState, type ReactNode } from 'react'
import { StatCard } from '../../research/annual-returns/pageShared'

type Point = [date: string, close: number, drawdown: number]
type Props = {
  risk: {
    through: string, firstDate: string, currentClose: number, currentDrawdown: number,
    peakClose: number, peakDate: string, windows: { years: number, firstDate: string }[],
    events: { peak: string, peakClose: number, trough: string, troughClose: number,
      recovery: string | null, recoveryClose: number | null, loss: number }[],
    points: (number | string)[][]
  }
  prefix: string
  name: string
  shortName: string
  basis: ReactNode
  downloads?: (points:Point[], base?:number) => ReactNode
}
const dayMs = 86400000
const days = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / dayMs
const formatDay = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
export const date = (iso: string) => formatDay.format(new Date(iso))
const number = (value: number) => Math.abs(value)>99.995 && Math.abs(value)<100 ? value.toFixed(5) : value.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const isIndex = (prefix: string) => ['dow', 'nasdaq', 'sp500'].includes(prefix)
const closingPrice = (prefix: string, value: number) =>
  isIndex(prefix) ? number(value) : '$' + value.toFixed(value < 1 ? 4 : 2)
const percent = (value: number) => number(value) + '%'
const duration = (count: number) => count.toLocaleString('en-US') + (count === 1 ? ' day' : ' days')

function RiskChart({ data, base, title, control, shareOfPeak }: {
  data: Point[], base?: number, title: string, control: ReactNode, shareOfPeak?: boolean
}) {
  const recovery = base !== undefined
  const values = data.map(([, close, loss]) => recovery ? 100 * close / base : loss)
  const top = recovery ? Math.ceil(Math.max(100, ...values) / 10) * 10 : 0
  const bottom = recovery ? 0 : Math.min(-10, Math.floor(Math.min(...values) / 10) * 10)
  const first = data[0][0]
  const last = data[data.length - 1][0]
  const span = Math.max(1, days(first, last))
  const x = (iso: string) => 1000 * days(first, iso) / span
  const y = (value: number) => 200 * (top - value) / (top - bottom)
  const path = data.map(([iso], i) => (i ? 'L' : 'M') + x(iso).toFixed(2) + ' ' + y(values[i]).toFixed(2)).join(' ')
  const label = (v: number) => recovery && !shareOfPeak ? "$" + v : v + "%"
  return <figure className="dow-adjust-chart dow-risk-chart">
    <figcaption><strong>{title}</strong>{control}</figcaption>
    <div className="dow-risk-plot">
      <div className="dow-risk-axis">{[top, (top + bottom) / 2, bottom].map(v => <span key={v}>{label(v)}</span>)}</div>
      <svg role="img" aria-label={title + ', ' + date(first) + ' to ' + date(last)} viewBox="0 0 1000 200" preserveAspectRatio="none">
        {[0, 100, 200].map(v => <line key={v} x1="0" x2="1000" y1={v} y2={v} stroke="#cdd8e1" />)}
        {recovery && <line x1="0" x2="1000" y1={y(100)} y2={y(100)} stroke="#407f77" strokeDasharray="6 5" />}
        <path d={path} fill="none" stroke={recovery ? '#087469' : '#a53139'} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
    <div className="dow-risk-dates"><span>{date(first)}</span><span>{date(last)}</span></div>
  </figure>
}

export function IndexDrawdown({risk, prefix, name, shortName, basis, downloads}: Props) {
  const since = risk.firstDate.slice(0,4)
  const points = risk.points as Point[]
  const ranked = [...risk.events].sort((a, b) => a.loss - b.loss)
  const worst = ranked[0]
  const [period, setPeriod] = useState('all')
  const cutoff = risk.windows.find(window => String(window.years) === period)?.firstDate ?? risk.firstDate
  const selected = points.filter(([iso]) => iso >= cutoff)
  const deepest = selected.reduce((low, point) => point[2] < low[2] ? point : low)
  return <section id={prefix + "-drawdown"} className="dow-adjust-panel" aria-labelledby={prefix + "-drawdown-title"}>
    <h2 id={prefix + "-drawdown-title"}>{name} drawdowns since {since}</h2>
    <p>{prefix !== 'dow' ? <>From {date(worst.peak)} to {date(worst.trough)}, {prefix === 'nasdaq' ? 'the Nasdaq Composite' : shortName} fell from {closingPrice(prefix, worst.peakClose)} to {closingPrice(prefix, worst.troughClose)}, a decline of <strong>{number(-worst.loss)}%</strong>.</> : <>How far did the Dow fall from its high? A $100 investment at the {date(worst.peak)} closing peak fell to <strong>${number(100 * worst.troughClose / worst.peakClose)}</strong> at the {date(worst.trough)} low, before dividends.</>}</p>
    <RiskChart data={selected} title={shortName + " closing price below its previous high"} control={
      <label>Chart period <select value={period} onChange={e => setPeriod(e.target.value)}>
        {risk.windows.map(({ years }) => <option key={years} value={years}>{years} {years === 1 ? 'year' : 'years'}</option>)}
        <option value="all">Since {since}</option>
      </select></label>} />
    {prefix === 'sp500' ? downloads?.(selected) : <ChartEmbedAction asset={prefix} chart="drawdown">
      {downloads?.(selected)}
    </ChartEmbedAction>}
    <div className="dow-adjust-stats">
      <StatCard label={period === 'all' ? 'Deepest drawdown since ' + since : `Deepest in ${period}-year view`} value={percent(deepest[2])} detail={date(deepest[0]) + ' close'} />
      <StatCard label="Current drawdown" value={percent(risk.currentDrawdown)} detail={'As of the ' + date(risk.through) + ' close'} />
      <StatCard label="Latest closing high" value={closingPrice(prefix, risk.peakClose)} detail={date(risk.peakDate)} />
    </div>
    <TableDisclosure label="Drawdown dates and losses">
      <h3>{ranked.length>=5?'Five deepest declines':'Declines of 10% or more and open declines'} since {since}</h3>
      <div className="dow-adjust-table"><table><caption>Ranked by the percentage lost between a closing peak and its lowest subsequent close.</caption>
        <thead><tr><th scope="col">Peak</th><th scope="col">Trough</th><th scope="col">Drawdown</th><th scope="col">Peak to trough</th></tr></thead>
        <tbody>{ranked.slice(0, 5).map(e => <tr key={e.peak}><th scope="row">{date(e.peak)}</th><td>{date(e.trough)}</td>
          <td>{percent(e.loss)}</td><td>{duration(days(e.peak, e.trough))}</td></tr>)}</tbody></table></div>
    </TableDisclosure>
    {basis}
  </section>
}

export function IndexRecovery({risk, prefix, shortName, basis, downloads}: Props) {
  const points = risk.points as Point[]
  const worst = risk.events.reduce((a,b) => a.loss < b.loss ? a : b)
  const [peak, setPeak] = useState(worst.peak)
  const e = risk.events.find(row => row.peak === peak)!
  const end = e.recovery ?? risk.through
  const data = points.filter(([iso]) => iso >= e.peak && iso <= end)
  return <section id={prefix + "-recovery"} className="dow-adjust-panel" aria-labelledby={prefix + "-recovery-title"}>
    <h2 id={prefix + "-recovery-title"}>How long did {isIndex(prefix) ? 'the ' : ''}{shortName} take to recover?</h2>
    <p>Recovery starts with a closing peak and ends on the first close back at or above that level. Select a decline to see how long the fall lasted and how much longer it took to regain the high. All durations use calendar days.</p>
    <RiskChart data={data} base={e.peakClose} shareOfPeak={prefix !== 'dow'}
      title={prefix !== 'dow' ? shortName + ' close as a percentage of its peak' : 'Value of $100 invested at the peak'} control={
      <label>Market peak <select value={peak} onChange={event => setPeak(event.target.value)}>
        {[...risk.events].reverse().map(row => <option key={row.peak} value={row.peak}>{date(row.peak)} · {percent(row.loss)}{row.recovery ? '' : ' · Ongoing'}</option>)}
      </select></label>} />
    <ChartEmbedAction asset={prefix} chart="recovery">
      {downloads?.(data, e.peakClose)}
    </ChartEmbedAction>
    <div className="dow-adjust-stats" aria-live="polite">
      <StatCard label="Peak to trough" value={duration(days(e.peak, e.trough))} detail={date(e.trough) + ' · ' + percent(e.loss)} />
      <StatCard label={e.recovery ? 'Trough to recovery' : 'Since the trough'} value={duration(days(e.trough, end))} detail={e.recovery ? 'Recovered ' + date(end) : 'Ongoing through ' + date(end)} />
      <StatCard label={e.recovery ? 'Total time to recover' : 'Time below peak so far'} value={duration(days(e.peak, end))} detail={date(e.peak) + ' to ' + date(end)} />
    </div>
    <TableDisclosure label="Recovery dates and closing levels">
      <div className="dow-adjust-table"><table><caption>{isIndex(prefix) ? 'Closing index levels' : 'Split-adjusted closing prices'} for the selected decline</caption>
        <thead><tr><th scope="col">Milestone</th><th scope="col">Date</th><th scope="col">{shortName} close</th></tr></thead>
        <tbody><tr><th scope="row">Peak</th><td>{date(e.peak)}</td><td>{closingPrice(prefix, e.peakClose)}</td></tr>
          <tr><th scope="row">Trough</th><td>{date(e.trough)}</td><td>{closingPrice(prefix, e.troughClose)}</td></tr>
          <tr><th scope="row">{e.recovery ? 'First recovery' : 'Latest close · ongoing'}</th><td>{date(end)}</td><td>{closingPrice(prefix, e.recoveryClose ?? risk.currentClose)}</td></tr></tbody>
      </table></div>
    </TableDisclosure>
    <p className="dow-adjust-note">The selector includes declines of at least 10% and any open decline. A rebound below the previous peak stays within the same episode.</p>
    {basis}
  </section>
}

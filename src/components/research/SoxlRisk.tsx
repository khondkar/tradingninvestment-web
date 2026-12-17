import { useMemo, useState } from 'react'
import type { SoxlStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import { annualRisk, riskMetrics, riskSeries, riskValue, rollingVolatility, type RiskMetrics } from '../../research/leveraged-etf/fundRisk'
import { selectPairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import SoxlDownloads from './SoxlDownloads'
import SoxlSeries, { PeriodPicker, type PeriodProps } from './SoxlSeries'
import './SoxlRisk.css'

const measures = [
  {key:'sharpe', label:'Sharpe ratio', title:'Sharpe', detail:'Excess return per unit of risk'},
  {key:'sortino', label:'Sortino ratio', title:'Sortino', detail:'Excess return per unit of downside risk'},
  {key:'volatility', label:'Annualized volatility', title:'Volatility', detail:'Size of fluctuations in daily returns'},
  {key:'downside', label:'Downside deviation', title:'Downside', detail:'Shortfalls below the Treasury rate'},
  {key:'calmar', label:'Calmar ratio', title:'Calmar', detail:'Annualized return divided by the largest drawdown'},
] as const
const percent = (key:string) => key === 'volatility' || key === 'downside'
function values(metrics:RiskMetrics) {
  return measures.map(({key})=>riskValue(metrics[key],percent(key)))
}
const csvValue = (n:number | null) => n == null ? '' : +n.toFixed(8)

type Props = PeriodProps & {study:SoxlStudy, ytd:boolean}
export default function SoxlRisk({study, range, setRange, ytd}:Props) {
  const [window, setWindow] = useState(63)
  const points = useMemo(()=>riskSeries([...study.earlyCloses, ...study.comparison], 'soxl', study.treasury),[study])
  const history = useMemo(()=>annualRisk(points, ytd),[points,ytd])
  const rows = useMemo(()=>selectPairRange(points, range),[points,range])
  const metrics = useMemo(()=>riskMetrics(rows, range !== 'YTD' || !ytd),[rows,range,ytd])
  const start = rows[0].date, end = rows.at(-1)!.date
  const rolling = useMemo(()=>rollingVolatility(points,window,start),[points,window,start])
  const series = useMemo(()=>[{key:'soxl', label:window+'-day volatility', color:'#08715b',
    values:rolling.map(p=>p.volatility)}],[rolling,window])
  const figures = values(metrics)
  const period = range === 'ALL' ? 'Since launch' : range
  const summary = [{label:period,start,end,metrics}, ...history.filter(r=>r.start !== start || r.end !== end)]
  return <section className="dow-adjust-panel soxl-risk" id="soxl-risk" aria-labelledby="soxl-risk-title">
    <h2 id="soxl-risk-title">SOXL volatility and risk-adjusted returns</h2>
    <div className="soxl-choices">
      <strong>{date(start)} – {date(end)}</strong>
      <PeriodPicker label="Risk period" range={range} setRange={setRange} />
    </div>
    <p aria-live="polite">SOXL returned <strong>{pct(metrics.total)}</strong> with distributions reinvested. Its maximum drawdown over the same period was <strong>{pct(metrics.drawdown)}</strong>.</p>
    <dl className="soxl-risk-cards">{measures.map(({key,label,detail},i)=>
      <div key={key}><dt>{label}</dt><dd>{figures[i]}<small>{detail}</small></dd></div>)}</dl>
    {metrics.downside == null && <p className="dow-adjust-note">There are too few daily returns or Treasury observations for the rate-based measures.</p>}
    {range === 'YTD' && ytd && <p className="dow-adjust-note">Calmar is available after the year closes.</p>}
    {metrics.total < 0 && metrics.sharpe != null && metrics.sharpe > 0 &&
      <p className="dow-adjust-note"><strong>Why is the Sharpe ratio positive when SOXL lost money?</strong> It uses the average daily excess return. Large swings can leave that average positive while compounding produces a loss.</p>}
    <div className="soxl-chart-box">
      <div className="soxl-choices">
        <h3>Rolling annualized volatility</h3>
        <div role="group" aria-label="Rolling trading days">{[21,63,252].map(n=>
          <button key={n} type="button" aria-pressed={n === window} onClick={()=>setWindow(n)}>{n} days</button>)}</div>
      </div>
      <SoxlSeries key={range+window} rows={rolling} unsigned series={series} label={'SOXL annualized volatility over the trailing '+window+' trading days'} />
      <p className="dow-adjust-note">Each point uses the previous {window} trading days through that close. Higher values mean larger swings in either direction.</p>
    </div>
    <SoxlDownloads filename={'SOXL-risk-'+start+'-'+end+'-'+window+'d'} report={()=>({
      title:'SOXL   /   Risk and rolling volatility',
      subtitle:date(start)+' – '+date(end)+'   /   '+window+' trading days per point   /   Distributions reinvested',
      chart:{dates:rolling.map(p=>p.date), lines:series},
      table:[['Period','Sharpe','Sortino','Ann. volatility','Downside dev.','Calmar'],...summary.map(r=>[r.label,...values(r.metrics)])],
      widths:[.18,.14,.14,.2,.2,.14],
      note:'Annualized measures use 252 trading days. Calmar excludes partial years. Sources include Yahoo Finance and FRED (DGS3MO).',
    })} data={()=>[
      ['Date','SOXL adjusted close','Daily total return (%)','Treasury return for interval (%)',window+'-day annualized volatility (%)'],
      ...rolling.map(p=>[p.date,p.close,csvValue(p.daily*100),csvValue(p.cash == null ? null : p.cash*100),csvValue(p.volatility)]),
    ]} tableCsv={()=>[
      ['Period','Start close','End close',...measures.map(m=>m.label+(percent(m.key) ? ' (%)' : '')),'Total return (%)','Maximum drawdown (%)'],
      ...summary.map(r=>[r.label,r.start,r.end,...measures.map(m=>csvValue(r.metrics[m.key])),csvValue(r.metrics.total),csvValue(r.metrics.drawdown)]),
    ]} />
    <h3>SOXL risk by year</h3>
    <p className="dow-adjust-note">The table starts in 2011, SOXL’s first full calendar year. Each row uses the prior year’s final close as its starting point. Volatility and downside deviation are annualized.</p>
    <table aria-label="Annual SOXL risk statistics">
      <thead><tr><th scope="col">Year</th>{measures.map(m=><th scope="col" key={m.key} title={m.label}>{m.title}</th>)}</tr></thead>
      <tbody>{history.map(r=><tr key={r.label}><th scope="row">{r.label}</th>
        {values(r.metrics).map((v,i)=><td key={measures[i].key}>{v}</td>)}
      </tr>)}</tbody>
    </table>
    <p className="dow-adjust-note">A dash marks insufficient data, a zero denominator or a partial year for Calmar.</p>
    <details>
      <summary>How TNI calculates SOXL risk</summary>
      <p>We use daily total returns from <a href="https://finance.yahoo.com/quote/SOXL/history/">Yahoo Finance adjusted closes</a>. For each interval we subtract the most recent <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month U.S. Treasury yield</a> on or before the starting close, prorated by calendar days over 365. We carry yields forward for up to seven days. The latest observation is from {date(study.treasury.at(-1)![0])}.</p>
      <p><strong>Sharpe</strong> divides average daily excess return by its sample standard deviation. <strong>Sortino</strong> uses the root mean square of daily shortfalls below the Treasury rate, counting other days as zero. We multiply both ratios by √252.</p>
      <p><strong>Volatility</strong> measures the sample standard deviation of daily total returns. <strong>Downside deviation</strong> measures the shortfalls used for Sortino. We annualize both with √252. The rolling chart uses earlier trading days when available to complete the first window.</p>
      <p><strong>Calmar</strong> divides the compound annual growth rate by the magnitude of the largest drawdown within the period. We use adjusted closes here. The <a href="#soxl-drawdown">Drawdown tab</a> tracks price alone.</p>
    </details>
    <p>Choose <strong>All</strong> to see SOXL from {date(points[0].date)}. You can <a href="#soxl-compare">compare SOXL with SMH and USD</a> from their first shared close on {date(study.comparison[0].date)}.</p>
    <a className="dow-adjust-back" href="#soxl-return-measures">Back to return measures ↑</a>
  </section>
}

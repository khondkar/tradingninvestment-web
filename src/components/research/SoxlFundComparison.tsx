import { useMemo, useState } from 'react'
import type { SemiconductorPoint } from '../../research/annual-returns/leveragedEtfDataRegistry'
import { compactShares, expenseRatios, expenseReviewDate, type FundVolumes } from '../../research/leveraged-etf/semiconductorFunds'
import SoxlSeries, { PeriodPicker, type PeriodProps } from './SoxlSeries'
import { riskSeries, riskMetrics, riskValue, type TreasuryPoint } from '../../research/leveraged-etf/fundRisk'
import { pairStats, selectPairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import SoxlDownloads from './SoxlDownloads'
import './SoxlFundComparison.css'

const funds = [
  {key:'smh', label:'SMH', color:'#155794', target:'1×', name:'VanEck Semiconductor ETF',
    index:'MVIS US Listed Semiconductor 25 Index', url:'https://www.vaneck.com/us/en/investments/semiconductor-etf-smh/'},
  {key:'soxl', label:'SOXL', color:'#b44927', target:'3×', name:'Direxion Daily Semiconductor Bull 3X Shares',
    index:'NYSE Semiconductor Index', url:'https://www.direxion.com/product/daily-semiconductor-bull-bear-3x-etfs'},
  {key:'usd', label:'USD', color:'#08715b', target:'2×', name:'ProShares Ultra Semiconductors',
    index:'Dow Jones U.S. Semiconductors Index', url:'https://www.proshares.com/our-etfs/leveraged-and-inverse/usd'},
] as const
type Mode = 'Total return' | 'Drawdown'
const modes: Mode[] = ['Total return', 'Drawdown']
const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0})

function chartData(rows: SemiconductorPoint[], mode: Mode) {
  return funds.map(fund => {
    let basis = rows[0][fund.key]
    const values = rows.map(row => {
      if (mode === 'Drawdown') basis = Math.max(basis, row[fund.key])
      return (row[fund.key] / basis - 1) * 100
    })
    return {...fund, values}
  })
}

type Props = PeriodProps & {history:SemiconductorPoint[], volume50:FundVolumes, treasury:TreasuryPoint[]}
export default function SoxlFundComparison({history, volume50, treasury, range, setRange}:Props) {
  const [mode, setMode] = useState<Mode>('Total return')
  const rows = useMemo(() => selectPairRange(history, range), [history, range])
  const results = useMemo(()=>funds.map(fund => ({...fund, ...pairStats(rows, fund.key)!,
    risk:riskMetrics(riskSeries(rows, fund.key, treasury), range !== 'YTD')})), [rows, treasury, range])
  const chart = useMemo(() => chartData(rows, mode), [rows, mode])
  const start=rows[0].date, end=rows[rows.length-1].date
  const measures = [
    ['Daily target', ...results.map(f=>f.target)],
    ['Expense ratio', ...results.map(f=>expenseRatios[f.key])],
    ['50-day avg. volume', ...results.map(f=>volume50[f.key].toLocaleString('en-US'))],
    ['Total return', ...results.map(f=>pct(f.total))],
    ...(['1Y','YTD'].includes(range) ? [] : [['Annualized return', ...results.map(f=>pct(f.cagr))]]),
    ['$10,000 ending value', ...results.map(f=>dollars.format(f.ending))],
    ['Sharpe ratio', ...results.map(f=>riskValue(f.risk.sharpe))],
    ['Sortino ratio', ...results.map(f=>riskValue(f.risk.sortino))],
    ['Annualized volatility', ...results.map(f=>riskValue(f.risk.volatility,true))],
    ['Worst drawdown', ...results.map(f=>pct(f.drawdown))],
    ['Low date', ...results.map(f=>f.drawdown ? date(f.troughDate) : '—')],
    ['Recovered by', ...results.map(f=>!f.drawdown ? '—' : f.recoveryDate ? date(f.recoveryDate) : 'Open')],
    ['Latest drawdown', ...results.map(f=>pct(f.currentDrawdown))],
  ]
  const columns = ['Measure', ...funds.map(f=>f.label)]
  return <section id="soxl-compare" className="dow-adjust-panel soxl-compare" aria-labelledby="soxl-compare-title">
    <h2 id="soxl-compare-title">SMH vs. SOXL vs. USD</h2>
    <p>SMH holds semiconductor stocks without leverage. SOXL targets 3× and USD targets 2× the daily moves of different indexes. Daily resets can widen or narrow the gap over longer periods.</p>
    <div className="soxl-chart-box">
      <div className="soxl-choices">
        <div role="group" aria-label="Chart measure">{modes.map(item =>
          <button type="button" key={item} aria-pressed={mode === item} onClick={() => setMode(item)}>{item}</button>)}</div>
        <PeriodPicker label="Comparison period" range={range} setRange={setRange} />
      </div>
      <SoxlSeries key={range + mode} rows={rows} series={chart} label={mode + ' for SMH, SOXL and USD by trading day'} />
    </div>
    <SoxlDownloads filename={'SMH-SOXL-USD-' + (mode === 'Drawdown' ? 'drawdown' : 'total-return') + '-' + start + '-' + end}
      report={()=>({
        title:'SMH vs. SOXL vs. USD   /   ' + mode,
        subtitle:date(start) + ' – ' + date(end) + '   /   Distributions reinvested',
        chart:{lines:chart,dates:rows.map(r=>r.date)},
        table:[columns,...measures],
        note:'Volume averages the latest 50 sessions. Ratios use 3-month Treasury yields. Sources include Yahoo Finance, FRED and fund issuers.',
      })}
      data={()=>[
        ['Date',...chart.map(line=>line.label+' '+mode+' (%)')],
        ...rows.map((r,i)=>[r.date,...chart.map(line=>+line.values[i].toFixed(6))]),
      ]}
      tableCsv={()=>[
        ['Period start','Period end',...columns],
        ...measures.map(row=>[start,end,...row]),
      ]} />
    <table>
      <caption>{date(rows[0].date)} – {date(rows[rows.length-1].date)} · Distributions reinvested</caption>
      <thead><tr><th scope="col">Measure</th>{results.map(f => <th scope="col" key={f.key} style={{color:f.color}}>{f.label}</th>)}</tr></thead>
      <tbody>
        {measures.map(([metric,...values])=><tr key={metric}>
          <th scope="row">{metric}</th>
          {values.map((value,i)=><td key={funds[i].key}>
            {metric === '50-day avg. volume' ? <>
              <span className="soxl-shares-full">{value}</span>
              <span className="soxl-shares-short" title={value + ' shares per day'}>{compactShares(volume50[funds[i].key])}</span>
            </> : value}
          </td>)}
        </tr>)}
      </tbody>
    </table>
    <p className="dow-adjust-note">Sharpe and Sortino use the three-month Treasury yield. <a href="#soxl-risk">Explore SOXL risk by year and see the formulas →</a></p>
    <p className="dow-adjust-note">Average volume is shares traded per day over the 50 sessions from {date(history[history.length-50].date)} through {date(history[history.length-1].date)}. This window stays the same when you change the chart period.</p>
    <p className="dow-adjust-note">Drawdowns use the highest adjusted close reached so far in the selected period. An open drawdown means the fund had yet to regain that peak by the end date. The full comparison starts on {date(history[0].date)}, when VanEck’s SMH launched.</p>
    <details>
      <summary>Expense ratios, benchmarks and data sources</summary>
      <p>We checked annual expenses with each issuer on {date(expenseReviewDate)}. SMH reports its total expense ratio. SOXL and USD show net expenses after waivers. SOXL’s gross expense ratio is 0.91%.</p>
      {funds.map(f => <p key={f.key}><a href={f.url}>{f.name}</a> · {f.index} · <a href={'https://finance.yahoo.com/quote/' + f.label + '/history/'}>{f.label} prices and volume</a></p>)}
      <p>All three funds use the same trading dates and Yahoo Finance adjusted closing prices. A non-trading start date uses the preceding close. Price drawdowns in the Drawdown tab exclude distributions.</p>
    </details>
    <a className="dow-adjust-back" href="#soxl-return-measures">Back to return measures ↑</a>
  </section>
}

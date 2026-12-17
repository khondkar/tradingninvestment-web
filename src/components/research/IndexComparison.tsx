import { useMemo, useState } from 'react'
import { riskMetrics, riskSeries, riskValue, type TreasuryPoint } from '../../research/leveraged-etf/fundRisk'
import { pairStats, selectPairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import type { IndexPoint } from '../../research/annual-returns/nasdaqStudy'
import SoxlDownloads from './SoxlDownloads'
import SoxlSeries, { PeriodPicker, type PeriodProps } from './SoxlSeries'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import './SoxlFundComparison.css'

const nasdaqFirst = [
  {key:'nasdaq',label:'Nasdaq',color:'#155794'},
  {key:'dow',label:'Dow',color:'#b44927'},
  {key:'sp500',label:'S&P 500',color:'#08715b'},
] as const
const dowFirst = [nasdaqFirst[1],nasdaqFirst[0],nasdaqFirst[2]] as const
const modes = ['Price return','Drawdown'] as const
type ComparisonProps = PeriodProps & {
  market:'dow' | 'nasdaq', page:string, prices:IndexPoint[], rates:TreasuryPoint[]
}
export default function IndexComparison({range,setRange,market,page,prices,rates}:ComparisonProps) {
  const dow = market === 'dow'
  const indexes = dow ? dowFirst : nasdaqFirst
  const [mode,setMode] = useState<typeof modes[number]>('Price return')
  const rows = useMemo(()=>selectPairRange(prices,range),[prices,range])
  const results = useMemo(()=>indexes.map(index=>({...index,...pairStats(rows,index.key)!,
    risk:riskMetrics(riskSeries(rows,index.key,rates),range !== 'YTD')})),[rows,range,indexes,rates])
  const lines = useMemo(()=>indexes.map(index=>{
    let base = rows[0][index.key]
    return {...index, values:rows.map(row=>{
      if (mode === 'Drawdown') base = Math.max(base,row[index.key])
      return (row[index.key]/base-1)*100
    })}
  }),[rows,mode,indexes])
  const start=rows[0].date, end=rows.at(-1)!.date
  const title=dow ? 'Dow Jones vs. Nasdaq Composite vs. S&P 500' : 'Nasdaq Composite vs. Dow Jones vs. S&P 500'
  const columns = ['Measure',...indexes.map(index=>index.label)]
  const measures = [
    ['Price return', ...results.map(r=>pct(r.total))],
    ...(['1Y','YTD'].includes(range) ? [] : [['Annualized return',...results.map(r=>pct(r.cagr))]]),
    ['Sharpe ratio',...results.map(r=>riskValue(r.risk.sharpe))],
    ['Sortino ratio',...results.map(r=>riskValue(r.risk.sortino))],
    ['Annualized volatility',...results.map(r=>riskValue(r.risk.volatility,true))],
    ['Worst drawdown', ...results.map(r=>pct(r.drawdown))],
    ['Peak date', ...results.map(r=>r.drawdown ? date(r.peakDate) : '—')],
    ['Low date', ...results.map(r=>r.drawdown ? date(r.troughDate) : '—')],
    ['Recovered by', ...results.map(r=>!r.drawdown ? '—' : r.recoveryDate ? date(r.recoveryDate) : 'Open')],
    ['Latest drawdown', ...results.map(r=>pct(r.currentDrawdown))],
  ]
  return <section id={market+'-compare'} className="dow-adjust-panel soxl-compare" aria-labelledby={market+'-comparison-title'}>
    <h2 id={market+'-comparison-title'}>{title}</h2>
    <p>Compare the three indexes from the same starting close. Price returns exclude dividends. Drawdown tracks the decline from each index’s highest close in the selected period.</p>
    <div className="soxl-chart-box">
      <div className="soxl-choices">
        <div role="group" aria-label="Chart measure">{modes.map(item=>
          <button type="button" key={item} aria-pressed={mode===item} onClick={()=>setMode(item)}>{item}</button>)}</div>
        <PeriodPicker label="Comparison period" range={range} setRange={setRange} />
      </div>
      <SoxlSeries key={mode+range} label={title+' · '+mode} series={lines} rows={rows} />
    </div>
    <SoxlDownloads page={page} filename={(dow?'Dow-Nasdaq-SP500-':'Nasdaq-Dow-SP500-')+(mode==='Drawdown'?'drawdown':'price-return')+'-'+start+'-'+end}
      report={()=>({
        title, subtitle:mode+'   /   '+date(start)+' – '+date(end)+'   /   Excludes dividends',
        chart:{lines,dates:rows.map(row=>row.date)}, table:[columns,...measures],
        note:'Prices from TNI historical records and Yahoo Finance. Sharpe and Sortino use three-month Treasury rates from FRED.',
      })}
      data={()=>[['Date',...indexes.map(i=>i.label+' close'),...indexes.map(i=>i.label+' '+mode+' (%)')],
        ...rows.map((row,i)=>[row.date,...indexes.map(index=>row[index.key]),...lines.map(line=>+line.values[i].toFixed(6))])]}
      tableCsv={()=>[['Period start','Period end',...columns],...measures.map(row=>[start,end,...row])]} />
    <table>
      <caption>{date(start)} – {date(end)} · Price returns</caption>
      <thead><tr><th scope="col">Measure</th>{indexes.map(i=><th scope="col" key={i.key} style={{color:i.color}}>{i.label}</th>)}</tr></thead>
      <tbody>{measures.map(([metric,...values])=><tr key={metric}><th scope="row">{metric}</th>
        {values.map((value,i)=><td key={indexes[i].key}>{value}</td>)}</tr>)}</tbody>
    </table>
    <p className="dow-adjust-note">Open means the index had yet to recover from its largest drawdown at the end of the period. Sharpe and Sortino use three-month Treasury yields. <a href={'#'+market+'-risk'}>See the risk formulas and annual results →</a></p>
    <p className="dow-adjust-note">The “All” range starts on {date(prices[0].date)}, the first date with closing prices for all three indexes. If the start date falls on a non-trading day, we use the previous close.</p>
    <a className="dow-adjust-back" href={'#'+market+'-return-measures'}>Back to return measures ↑</a>
  </section>
}

import { useMemo, useState } from 'react'
import { comparisonWindow, peers, type Histories } from '../../research/annual-returns/qqqmStudy'
import { comparisonWindow as inverseWindow, peers as inversePeers, type History } from '../../research/annual-returns/sqqqStudy'
import type { SqqqStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import type { QqqmData } from '../../research/annual-returns/etfDataRegistry'
import { pairStats, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { riskMetrics, riskSeries, riskValue, type TreasuryPoint } from '../../research/leveraged-etf/fundRisk'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import SoxlSeries, { PeriodPicker } from './SoxlSeries'
import SoxlDownloads from './SoxlDownloads'
import './SoxlFundComparison.css'

const modes = ['Total return','Price return','Drawdown'] as const
const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2, minimumFractionDigits:2})
type Props = {treasury:TreasuryPoint[], ranges:PairRange[]} & (
  | {inverse?:false,history:Histories,volume:QqqmData['snapshot']['volume50']}
  | {inverse:true,history:History,volume:SqqqStudy['snapshot']['volume50'],fee:number}
)

export default function FundComparison(props:Props) {
  const {treasury,ranges,inverse,history}=props
  const volume:Record<string,number>=props.volume
  const prefix=inverse?'sqqq':'qqqm'
  const ticker=inverse?'SQQQ':'QQQM'
  const fee=inverse?props.fee:undefined
  const [range,setRange] = useState<PairRange>('1Y')
  const [mode,setMode] = useState<typeof modes[number]>('Total return')
  const {anchor,funds} = useMemo(()=>inverse?inverseWindow(history,range):comparisonWindow(history,range),[history,range,inverse])
  const start=anchor[0].date, end=anchor.at(-1)!.date
  const results=useMemo(()=>funds.map(fund=>({
    ...fund, ...pairStats(fund.rows,'total')!,
    price:pairStats(fund.rows,'price')!.total,
    risk:riskMetrics(riskSeries(fund.rows,'total',treasury),range!=='YTD'),
  })),[funds,treasury,range])
  const chart=useMemo(()=>funds.map(({rows,ticker,color})=>{
    const key=mode==='Price return'?'price':'total'
    let base=rows[0][key]
    return {key:ticker,label:ticker,color,values:rows.map(row=>{
      if(mode==='Drawdown')base=Math.max(base,row.total)
      return 100*(row[key]/base-1)
    })}
  }),[funds,mode])
  const columns=['Measure',...results.map(f=>f.ticker)]
  const table=[
    ['Expense ratio',...results.map(f=>(f.ticker==='SQQQ' && fee ? fee : f.fee).toFixed(2)+'%')],
    ['50-day avg. volume',...results.map(f=>volume[f.ticker].toLocaleString('en-US'))],
    ['Total return',...results.map(f=>pct(f.total))],
    ['Price return',...results.map(f=>pct(f.price))],
    ...(['YTD','1Y'].includes(range)?[]:[['Annualized total return',...results.map(f=>pct(f.cagr))]]),
    ['$10,000 with dividends',...results.map(f=>dollars.format(f.ending))],
    ['Sharpe ratio',...results.map(f=>riskValue(f.risk.sharpe))],
    ['Sortino ratio',...results.map(f=>riskValue(f.risk.sortino))],
    ['Annualized volatility',...results.map(f=>riskValue(f.risk.volatility,true))],
    ['Worst drawdown',...results.map(f=>pct(f.drawdown))],
    ['Low date',...results.map(f=>f.troughDate)],
    ['Recovered by',...results.map(f=>!f.drawdown?'—':f.recoveryDate??'Open')],
    ['Latest drawdown',...results.map(f=>pct(f.currentDrawdown))],
  ]
  const labels=results.map(f=>f.ticker).join(' · ')
  const endingCents=(ticker:string)=>Math.round(results.find(r=>r.ticker===ticker)!.ending*100)
  const gap=(endingCents(ticker)-endingCents('QQQ'))/100
  return <section id={prefix+'-compare'} className="dow-adjust-panel soxl-compare" aria-labelledby={prefix+'-compare-title'}>
    <h2 id={prefix+'-compare-title'}>{inverse?'SQQQ vs. PSQ, QID, QQQ and TQQQ':'QQQ vs. QQQM vs. IQQQ vs. VUG vs. SCHG'}</h2>
    {inverse?<p>PSQ, QID and SQQQ target −1×, −2× and −3× the daily Nasdaq-100 move. QQQ tracks the index and TQQQ targets 3× its daily move.</p>:<p>QQQ and QQQM track the Nasdaq-100. IQQQ adds an options strategy to generate income. VUG and SCHG hold broader portfolios of U.S. growth stocks.</p>}
    <div className="soxl-chart-box">
      <div className="soxl-choices">
        <div role="group" aria-label="Chart measure">{modes.map(m=>
          <button type="button" key={m} aria-pressed={m===mode} onClick={()=>setMode(m)}>{m}</button>)}</div>
        <PeriodPicker label="Comparison period" ranges={ranges} range={range} setRange={setRange} />
      </div>
      {!inverse && funds.length<peers.length && <p className="qqqm-missing" role="status">IQQQ’s first available close was {date(history.IQQQ[0].date)}. <button type="button" onClick={()=>setRange('ALL')}>Compare all five from that date</button>.</p>}
      <SoxlSeries key={mode+range} label={labels+' · '+mode} series={chart} rows={anchor} />
    </div>
    <p aria-live="polite">From {date(start)} to {date(end)}, a $10,000 investment in {ticker} ended with <strong>{dollars.format(Math.abs(gap))} {gap>=0?'more':'less'} than QQQ</strong> with distributions reinvested.</p>
    <SoxlDownloads page={inverse?'sqqq-etf':'qqqm-stock'} filename={ticker+'-comparison-'+mode.replace(' ','-')+'-'+start+'-'+end}
      report={()=>({
        title:labels, subtitle:mode+'   /   '+date(start)+' – '+date(end),
        chart:{dates:anchor.map(r=>r.date),lines:chart},table:[columns,...table],
        note:'Risk and drawdowns use total returns. Volume covers the last 50 sessions. Sources include Yahoo Finance, fund issuers and FRED.',
      })}
      data={()=>[['Date',...chart.map(f=>f.label+' '+mode+' (%)')], ...anchor.map((row,i)=>[row.date,...chart.map(f=>Number(f.values[i].toFixed(6)))])]}
      tableCsv={()=>[['Start','End',...columns],...table.map(row=>[start,end,...row])]} />
    <span className="qqqm-swipe">Scroll sideways to see every fund →</span>
    <div className="qqqm-grid" role="region" aria-label="ETF comparison table" tabIndex={0}>
      <table>
        <caption>{date(start)} – {date(end)}</caption>
        <thead><tr><th scope="col">Measure</th>{results.map(f=><th key={f.ticker} scope="col" style={{color:f.color}}>{f.ticker}</th>)}</tr></thead>
        <tbody>{table.map(([metric,...values])=><tr key={metric}><th scope="row">{metric}</th>
          {values.map((v,i)=><td key={results[i].ticker}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p className="dow-adjust-note">Total returns reinvest distributions. Price returns exclude them. Drawdown and risk use total returns, and “Open” means the fund had yet to recover by the last close. Volume is the average daily share count over the latest 50 sessions.</p>
    {inverse?<p className="dow-adjust-note">All five funds share the same trading dates from {date(history.observations[0].date)}. <a href="#sqqq-risk">Explore SQQQ risk</a>.</p>:<p className="dow-adjust-note">All five share a history from {date(history.IQQQ[0].date)}. Each longer period includes only funds with a full record. <a href="#qqqm-risk">Explore QQQM risk since 2020</a>.</p>}
    <details><summary>Fund names, fees and data sources</summary>
      <ul>{(inverse?inversePeers:peers).map(f=><li key={f.ticker}><a href={f.url}>{f.name} ({f.ticker})</a> · {(f.ticker==='SQQQ' && fee ? fee : f.fee).toFixed(2)}% · {'target' in f?f.target+' daily':f.approach} · <a href={'https://finance.yahoo.com/quote/'+f.ticker+'/history/'}>Historical prices</a></li>)}</ul>
      <p>Expense ratios were checked on {inverse?'December 18':'December 17'}, 2026. Fund costs are already reflected in reported prices. We use daily adjusted closes for total returns and <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yields</a> for excess returns.</p>
    </details>
    <a className="dow-adjust-back" href={'#'+prefix+'-return-measures'}>Back to return measures ↑</a>
  </section>
}

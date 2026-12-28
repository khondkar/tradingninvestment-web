import {hasStudy} from '../../pages/sectors/study/registry'
import { useMemo, useState, type ReactNode } from 'react'
import TableDisclosure from './TableDisclosure'
import { annualRisk, riskMetrics, type RiskPoint, riskValue, rollingVolatility, type RiskMetrics } from '../../research/leveraged-etf/fundRisk'
import { selectPairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { pct } from './IndexReturnControls'
import { date } from './IndexRiskSections'
import SoxlDownloads from './SoxlDownloads'
import SoxlSeries, { PeriodPicker, type PeriodProps } from './SoxlSeries'
import './SoxlFundComparison.css'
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

type Props = PeriodProps & {
  comparisonTools?:{
    controls:ReactNode
    lines:{ticker:string,color:string,points:RiskPoint[]}[]
    render:(items:{ticker:string,color:string,metrics:RiskMetrics}[])=>ReactNode
  }
  investment?:{begin:string,through:string,partial:boolean}
  points:RiskPoint[], ytd:boolean, asset:string, prefix:string, page?:string,
  treasuryThrough:string, source:ReactNode, comparison:ReactNode, children?:ReactNode,
  basis:'price'|'total', note:string
  sinceListing?:boolean, overview?:ReactNode, heading?:string, rollingNote?:(days:number)=>ReactNode
}
export default function MarketRiskPanel({investment,points,range,setRange,ranges,ytd,asset,prefix,page,treasuryThrough,source,comparison,children,basis,note,overview,heading,rollingNote,sinceListing=false,comparisonTools}:Props) {
  const [window, setWindow] = useState(sinceListing ? 5 : 63)
  const price = basis === 'price'
  const [useDates,selectDates]=useState(Boolean(investment))
  const selected=useDates?investment:undefined
  const clipped=useMemo(()=>selected?points.filter(p=>p.date<=selected.through):points,[points,selected])
  const sourceRows=useMemo(()=>selected?clipped.filter(p=>p.date>=selected.begin):points,[points,clipped,selected])
  const history = useMemo(()=>{
    const years=annualRisk(sourceRows,selected?selected.partial:ytd)
    if (sinceListing) {
      const year=points[0].date.slice(0,4)
      const first=points.filter(p=>p.date.startsWith(year))
      years.push({label:year+' since listing',start:first[0].date,end:first.at(-1)!.date,metrics:riskMetrics(first,false)})
    }
    return years
  },[points,sourceRows,selected,ytd,sinceListing])
  const rows = useMemo(()=>selected?sourceRows:selectPairRange(points,range),[selected,sourceRows,points,range])
  const full = selected ? !selected.partial||selected.through.slice(0,4)!==rows[1].date.slice(0,4) : sinceListing||comparisonTools&&range==='ALL' ? Date.parse(rows.at(-1)!.date)-Date.parse(rows[0].date)>=365*86400000 : range !== 'YTD' || !ytd
  const metrics = useMemo(()=>riskMetrics(rows,full),[rows,full])
  const start = rows[0].date, end = rows.at(-1)!.date
  const rolling = useMemo(()=>rollingVolatility(clipped,window,start),[clipped,window,start])
  const lines=comparisonTools?.lines
  const items=useMemo(()=>lines?.map(({ticker,color,points:prices},i)=>({
    ticker,color,metrics:i===0?metrics:riskMetrics(prices.filter(p=>p.date>=start&&p.date<=end),full)
  })),[lines,metrics,start,end,full])
  const series = useMemo(()=>lines?lines.map(({ticker,color,points:prices},i)=>({
    key:ticker,label:ticker,color,values:(i===0?rolling:rollingVolatility(prices.filter(p=>p.date<=end),window,start)).map(p=>p.volatility)
  })):[{key:prefix, label:window+'-day volatility', color:'#08715b',
    values:rolling.map(p=>p.volatility)}],[rolling,window,prefix,lines,start,end])
  const tickers=lines?.map(l=>l.ticker).join(' vs. ')??asset
  const figures = values(metrics)
  const period = selected?'Calculator':range === 'ALL' ? 'All' : range
  const summary = [{label:period,start,end,metrics}, ...history.filter(r=>r.start !== start || r.end !== end)]
  return <section className="dow-adjust-panel soxl-risk" id={prefix+'-risk'} aria-labelledby={prefix+'-risk-title'}>
    <h2 id={prefix+'-risk-title'}>{heading??(asset+' volatility and risk-adjusted returns')}</h2>
    {comparisonTools?.controls}
    {(!investment||selected)&&children}
    <div className="soxl-choices">
      <strong>{date(start)} – {date(end)}</strong>
      {investment?<div role="group" aria-label="Risk period">
        <button type="button" onClick={()=>selectDates(true)} aria-pressed={Boolean(selected)}>Calculator dates</button>
        {ranges?.map(r=><button key={r} type="button" aria-pressed={!selected&&range===r} onClick={()=>{selectDates(false);setRange(r)}}>{r==='ALL'?'All':r}</button>)}
      </div>:<PeriodPicker label="Risk period" range={range} setRange={setRange} ranges={ranges} />}
    </div>
    {overview??<><p aria-live="polite">{asset} returned <strong>{pct(metrics.total)}</strong> {price ? 'excluding dividends' : 'with distributions reinvested'}. Its maximum drawdown over the same period was <strong>{pct(metrics.drawdown)}</strong>.</p>
    {comparisonTools&&items?comparisonTools.render(items):<dl className="soxl-risk-cards">{measures.map(({key,label,detail},i)=>
      <div key={key}><dt>{label}</dt><dd>{figures[i]}<small>{detail}</small></dd></div>)}</dl>}</>}
    {metrics.downside == null && <p className="dow-adjust-note">There are too few daily returns or Treasury observations for the rate-based measures.</p>}
    {!full && <p className="dow-adjust-note">Calmar requires a full year of returns.</p>}
    {metrics.total < 0 && metrics.sharpe != null && metrics.sharpe > 0 &&
      <p className="dow-adjust-note"><strong>Why is the Sharpe ratio positive when {asset} lost money?</strong> It uses the average daily excess return. Large swings can leave that average positive while compounding produces a loss.</p>}
    <div className="soxl-chart-box">
      <div className="soxl-choices">
        <h3>Rolling annualized volatility</h3>
        <div className={sinceListing?'ar-windows':undefined} role="group" aria-label="Rolling trading days">{(sinceListing?[5,10,21,63,252]:[21,63,252]).map(n=>
          <button key={n} type="button" aria-pressed={n === window}
            disabled={Boolean((sinceListing||comparisonTools)&&clipped.length<n+2)}
            title={sinceListing&&points.length<n+2?`A ${n}-day chart needs at least ${n+2} closes`:undefined} onClick={()=>setWindow(n)}>{n} days</button>)}</div>
      </div>
      {rollingNote?.(window)}
      {rolling.length>=2?<SoxlSeries key={tickers+basis+range+window+start+end} rows={rolling} unsigned series={series} label={tickers+' annualized volatility over the trailing '+window+' trading days'} />:
        <p className="dow-adjust-note">Too few shared closes for a {window}-day chart. Choose a shorter window or remove a ticker.</p>}
      <p className="dow-adjust-note">Each point uses the previous {window} trading days through that close. {sinceListing&&points.length<254?'Longer windows become available as trading history grows.':'Higher values mean larger swings in either direction.'}</p>
    </div>
    <SoxlDownloads logo={hasStudy(asset)} page={page} filename={(items?.map(i=>i.ticker).join('-')??asset)+(page ? '-'+basis : '')+'-risk-'+start+'-'+end+'-'+window+'d'} report={()=>({
      title:items?'Risk and rolling volatility':asset+'   /   Risk and rolling volatility',
      subtitle:date(start)+' – '+date(end)+'   /   '+window+' trading days per point   /   '+(price ? 'Price returns' : 'Distributions reinvested'),
      chart:rolling.length>=2?{dates:rolling.map(p=>p.date), lines:series}:undefined,
      table:[[items?'Ticker':'Period','Sharpe','Sortino','Ann. volatility','Downside dev.','Calmar'],...(items?items.map(r=>[r.ticker,...values(r.metrics)]):summary.map(r=>[r.label,...values(r.metrics)]))],
      widths:[.18,.14,.14,.2,.2,.14],
      note,
    })} data={()=>[
      ['Date',asset+(price ? ' close' : ' total return level'),'Daily '+basis+' return (%)','Treasury return for interval (%)',...series.map(s=>s.key+' '+window+'-day annualized volatility (%)')],
      ...rolling.map((p,i)=>[p.date,p.close,csvValue(p.daily*100),csvValue(p.cash == null ? null : p.cash*100),...series.map(s=>csvValue(s.values[i]))]),
    ]} tableCsv={()=>[
      [...(items?['Ticker']:[]),'Period','Start close','End close',...measures.map(m=>m.label+(percent(m.key) ? ' (%)' : '')),'Total return (%)','Maximum drawdown (%)'],
      ...(items??[]).map(r=>[r.ticker,period,start,end,...measures.map(m=>csvValue(r.metrics[m.key])),csvValue(r.metrics.total),csvValue(r.metrics.drawdown)]),
      ...(items?summary.slice(1):summary).map(r=>[...(items?[asset]:[]),r.label,r.start,r.end,...measures.map(m=>csvValue(r.metrics[m.key])),csvValue(r.metrics.total),csvValue(r.metrics.drawdown)]),
    ]} />
    {history.length===0?<p>Yearly risk requires a prior year-end close.</p>:<TableDisclosure label="Annual risk statistics">
      <h3>{asset} risk by year</h3>
      <p className="dow-adjust-note">{sinceListing?<>The {history.at(-1)?.label} row covers the first close on {date(points[0].date)} through {date(history.at(-1)!.end)}. This is a partial year.</>:<>The table starts in {history.at(-1)?.label}, the first full year in this series. Each row uses the prior year’s final close as its starting point.</>} Volatility and downside deviation are annualized.</p>
      <div className={sinceListing?'ar-year':undefined}><table aria-label={'Annual '+asset+' risk statistics'}>
        <thead><tr><th scope="col">Year</th>{measures.map(m=><th scope="col" key={m.key} title={m.label}>{m.title}</th>)}</tr></thead>
        <tbody>{history.map(r=><tr key={r.label}><th scope="row">{r.label}</th>
          {values(r.metrics).map((v,i)=><td key={measures[i].key}>{v}</td>)}
        </tr>)}</tbody>
      </table></div>
      <p className="dow-adjust-note">A dash marks insufficient data, a zero denominator or a partial year for Calmar.</p>
    </TableDisclosure>}
    <details>
      <summary>How TNI calculates {asset} risk</summary>
      {source}
      <p>For each interval we subtract the most recent <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month U.S. Treasury yield</a> on or before the starting close, prorated by calendar days over 365. We carry yields forward for up to seven days. The latest observation is from {date(treasuryThrough)}.</p>
      <p><strong>Sharpe</strong> divides average daily excess return by its sample standard deviation. <strong>Sortino</strong> uses the root mean square of daily shortfalls below the Treasury rate, counting other days as zero. We multiply both ratios by √252.</p>
      <p><strong>Volatility</strong> measures the sample standard deviation of daily {price ? 'price' : 'total'} returns. <strong>Downside deviation</strong> measures the shortfalls used for Sortino. We annualize both with √252. The rolling chart uses earlier trading days when available to complete the first window.</p>
      <p><strong>Calmar</strong> divides the compound annual growth rate by the magnitude of the largest drawdown within the period. The <a href={'#'+prefix+'-drawdown'}>Drawdown tab</a> tracks price alone.</p>
    </details>
    <p>Choose <strong>All</strong> to see {asset} from {date(points[0].date)}. {comparison}</p>
    <a className="dow-adjust-back" href={'#'+prefix+'-return-measures'}>Back to return measures ↑</a>
  </section>
}

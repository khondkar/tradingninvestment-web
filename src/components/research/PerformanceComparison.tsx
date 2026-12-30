import ChartEmbedAction, {embeddedChart} from './ChartEmbedAction'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { periodPairs, type ComparisonFrequency } from '../../research/leveraged-etf/tqqqQldQqqComparison'
import type {ChartAsset,Compared,PeerKey} from '../../research/compareTickers'
import {ComparePicker,CompareStats} from './ComparePicker'
import {useCompareTickers} from './useCompareTickers'
import './TqqqNasdaqComparison.css'

const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
}).format(value)
const percent = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
const rangeLabel = (range: PairRange) => range === 'ALL' ? 'Common history' : range
const frequencies: ComparisonFrequency[] = ['Yearly', 'Monthly', 'Weekly', 'Daily']
const compactMoney = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1})
type ChartProps<K extends string>={rows:Compared<{date:string}&Record<K,number>>[],assets:ChartAsset<K|PeerKey>[],mode:'drawdown'|'growth'}

function ComparisonChart<K extends string>({ rows, assets, mode }: ChartProps<K>) {
  const [selected, setSelected] = useState<number | null>(null)
  const chart=useRef<HTMLDivElement>(null)
  const [width,setWidth]=useState(960)
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width>0)setWidth(Math.max(180,Math.round(entry.contentRect.width)))
    })
    observer.observe(chart.current!)
    return ()=>observer.disconnect()
  },[])
  const narrow=width<550, height=narrow?265:360, left=narrow?52:102, right=10, top=16, bottom=36
  const points = useMemo(() => {
    const peaks = assets.map(a=>Number(rows[0][a.key]))
    return rows.map(row => {
      const values = assets.map((fund,i) => {
        peaks[i] = Math.max(peaks[i], Number(row[fund.key]))
        return mode === 'drawdown'
          ? 100 * (Number(row[fund.key]) / peaks[i] - 1)
          : 10000 * Number(row[fund.key]) / Number(rows[0][fund.key])
      })
      return { date: row.date, values }
    })
  }, [rows, assets, mode])
  const start = rows[0], end = rows[rows.length - 1]
  const active = Math.min(selected ?? rows.length - 1, rows.length - 1)
  const {stamps,paths,ticks,x,y}=useMemo(()=>{
    const stamps=points.map(p=>Date.parse(p.date))
    const x=(i:number)=>left+(stamps[i]-stamps[0])/(stamps.at(-1)!-stamps[0])*(width-left-right)
    const allValues=points.flatMap(point=>point.values)
    const floor=mode==='drawdown'?Math.min(-10,Math.floor(Math.min(...allValues)/10)*10):Math.floor(Math.log10(Math.min(...allValues)))
    const ceiling=mode==='drawdown'?0:Math.max(floor+1,Math.ceil(Math.log10(Math.max(...allValues))))
    const y=(v:number)=>top+(ceiling-(mode==='growth'?Math.log10(v):v))/(ceiling-floor)*(height-top-bottom)
    const ticks=mode==='drawdown'?Array.from({length:6},(_,i)=>floor*i/5)
      :Array.from({length:ceiling-floor+1},(_,i)=>10**(floor+i))
    const paths=assets.map((_,index)=>points.map((p,i)=>x(i).toFixed(2)+','+y(p.values[index]).toFixed(2)).join(' '))
    return {stamps,paths,ticks,x,y}
  },[points,assets,mode,width,height,left])

  return <>
    <div className="tni-comparison-figure">
    <div className={assets.length>3?'cp-legend':'tni-nasdaq-legend'}>
      {assets.map((fund, index) => <span key={fund.key} style={{ color: fund.color }}>
        {fund.ticker} <strong>{mode === 'growth' ? money(points[active].values[index]) : percent(points[active].values[index])}</strong>
      </span>)}
      <strong>{points[active].date}</strong>
    </div>
    <p className="tni-nasdaq-note">{mode === 'growth' ? 'Logarithmic scale. Equal vertical distances represent equal proportional changes.' : 'Each line measures the decline from its own prior peak within the selected period.'}</p>
    <div className="tni-nasdaq-chart cp-chart" ref={chart}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img"
        aria-label={`${mode === 'growth' ? 'Growth of $10,000' : 'Running-peak drawdowns'} for ${assets.map(a=>a.ticker).join(', ')} from ${start.date} to ${end.date}`}
        onPointerMove={event => {
          const bounds = event.currentTarget.getBoundingClientRect()
          const position = (event.clientX - bounds.left) / bounds.width * width
          const ratio = Math.max(0, Math.min(1, (position - left) / (width - left - right)))
          const stamp = stamps[0] + ratio * (stamps.at(-1)! - stamps[0])
          let nearest = 0
          for (let index = 1; index < rows.length; index++) {
            if (Math.abs(stamps[index] - stamp) < Math.abs(stamps[nearest] - stamp)) nearest = index
          }
          setSelected(nearest)
        }} onPointerLeave={() => setSelected(null)}>
        {ticks.map(value => <g key={value}>
          <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} stroke="#b5c5d6" />
          <text x={left - 5} y={y(value) + 5} textAnchor="end">{mode === 'growth' ? (narrow?compactMoney.format(value):money(value)) : `${value.toFixed(0)}%`}</text>
        </g>)}
        {(narrow?[0,4]:[0, 1, 2, 3, 4]).map(value => {
          const index = Math.round(value * (rows.length - 1) / 4)
          return <text key={value} x={x(index)} y={height - 16} textAnchor={value === 0 ? 'start' : value === 4 ? 'end' : 'middle'}>{rows[index].date.slice(0, 7)}</text>
        })}
        {assets.map((fund, index) => <polyline key={fund.key} points={paths[index]}
          fill="none" stroke={fund.color} strokeWidth={narrow?1.5:2} strokeLinejoin="round" />)}
        <line x1={x(active)} x2={x(active)} y1={top} y2={height - bottom} stroke="#10233f" strokeDasharray="5 4" />
      </svg>
    </div>
    </div>
    <label className="tni-nasdaq-slider">Explore date — {points[active].date}
      <input type="range" min={0} max={rows.length - 1} value={active} onChange={event => setSelected(Number(event.target.value))} />
    </label>

  </>
}

type Props<K extends string>={
  dataset:{data:({date:string}&Record<K,number>)[],next_session:string,first_date:string,through:string,daily_observations:number,latest_close:Record<K,number>},
  defaults:readonly ChartAsset<K>[],symbol:string,id:string,prefix:string,growthId?:string,title:string,
  introduction:string,growthNote:string,downloads:(custom:boolean,through:string)=>ReactNode
}
export default function PerformanceComparison<K extends string>({dataset,defaults,symbol,id,prefix,growthId=prefix+"-growth",title,introduction,growthNote,downloads}:Props<K>) {
  const [focus,setFocus]=useState('All')
  const main=defaults[0]
  const options=useMemo(()=>focus==='All'?defaults:defaults.filter(f=>f===main||f.ticker===focus),[defaults,focus,main])
  const [range, setRange] = useState<PairRange>('ALL')
  const [frequency, setFrequency] = useState<ComparisonFrequency>('Yearly')
  const [visiblePeriods, setVisiblePeriods] = useState(20)
  const {common,rows,available,active,assets,stats,picker,custom,selection}=useCompareTickers(dataset.data,options,range)
  const periods=useMemo(()=>{
    const last=common.at(-1)!.date
    const next=dataset.data.find(row=>row.date>last)?.date??dataset.next_session
    return periodPairs(common,frequency,next)
  },[common,frequency,dataset])
  const start = rows[0], end = rows[rows.length - 1]

  return <div className={'tni-nasdaq-comparison'+(custom||assets.length>3?' cp-extended':'')} id={id} aria-labelledby={id+'-heading'}>
    <h2 id={id+'-heading'}>{custom?symbol+' performance comparison':title}</h2>
    {defaults.length>3&&<div className="tni-nasdaq-controls" role="group" aria-label="Isolate a benchmark">
      {['All',...defaults.slice(1).map(f=>f.ticker)].map(key=><button type="button" key={key} aria-pressed={focus===key}
        onClick={()=>{picker.remove();setFocus(key)}}>{key==='All'?'All':key}</button>)}
    </div>}
    {!embeddedChart&&<>
    <ComparePicker picker={picker}/>
    {!custom&&<p>{introduction}{' '}The data covers <strong>{dataset.first_date} through {dataset.through}</strong> on {dataset.daily_observations.toLocaleString('en-US')} matching trading dates.</p>}
    <nav className="tni-nasdaq-sections" aria-label={defaults.map(f=>f.ticker).join(', ')+' comparison sections'}>
      <a href={'#'+prefix+'-drawdown-recovery'}>Drawdown &amp; recovery</a>
      <a href={'#'+growthId}>Growth &amp; total returns</a>
      <a href={'#'+prefix+'-period-returns'}>Yearly, monthly, weekly &amp; daily</a>
    </nav></>}
    <div className="tni-nasdaq-controls" aria-label="Comparison period">
      {available.map(value => <button type="button" key={value} aria-pressed={active === value}
        onClick={() => setRange(value)}>{rangeLabel(value)}</button>)}
    </div>
    <p className="tni-nasdaq-note">Selected chart and recovery period — <strong>{start.date} through {end.date}</strong>.</p>

    {embeddedChart!=='growth'&&<section className="tni-nasdaq-section" id={prefix+'-drawdown-recovery'} aria-labelledby={prefix+'-drawdown-heading'}>
      <h3 id={prefix+'-drawdown-heading'}>Drawdown &amp; recovery</h3>
      {!custom&&assets.length<=3&&<div className="tni-nasdaq-summary">
        {stats.map(fund => <article key={fund.key}>
          <h4 style={{ color: fund.color }}>{fund.ticker}</h4>
          <strong style={{ color: fund.color }}>{percent(fund.drawdown)}</strong>
          <span>Maximum drawdown</span>
          <p>{fund.peakDate} → {fund.troughDate}</p>
          <p>Low to recovery <b>{fund.lowToRecovery === null ? 'Ongoing' : `${fund.lowToRecovery.toLocaleString()} calendar days`}</b></p>
        </article>)}
      </div>}
      <ComparisonChart<K> key={`drawdown-${active}-${selection}`} rows={rows} assets={assets} mode="drawdown" />
      {!embeddedChart&&<>
      {(custom||assets.length>3)&&<CompareStats stats={stats}/>}
      <h4 className="tni-nasdaq-table-heading">{rangeLabel(active)} recovery comparison</h4>
    <div className="tni-nasdaq-table"><table>
      <caption>Each maximum drawdown uses that ticker’s own peak and trough. Recovery dates may differ.</caption>
      <thead><tr><th scope="col">Metric</th>{stats.map(fund => <th scope="col" key={fund.key}>{fund.ticker}<br />{fund.label}</th>)}</tr></thead>
      <tbody>
        <tr><th scope="row">Maximum drawdown</th>{stats.map(fund => <td key={fund.key}>{percent(fund.drawdown)}</td>)}</tr>
        <tr><th scope="row">Drawdown at latest close</th>{stats.map(fund => <td key={fund.key}>{percent(fund.currentDrawdown)}</td>)}</tr>
        <tr><th scope="row">Peak before deepest decline</th>{stats.map(fund => <td key={fund.key}>{fund.peakDate}</td>)}</tr>
        <tr><th scope="row">Deepest drawdown low</th>{stats.map(fund => <td key={fund.key}>{fund.troughDate}</td>)}</tr>
        <tr><th scope="row">Previous peak regained</th>{stats.map(fund => <td key={fund.key}>{fund.recoveryDate ?? 'Still below peak'}</td>)}</tr>
        <tr><th scope="row">Peak to low · calendar days</th>{stats.map(fund => <td key={fund.key}>{fund.peakToTrough.toLocaleString()}</td>)}</tr>
        <tr><th scope="row">Low to recovery · calendar days</th>{stats.map(fund => <td key={fund.key}>{fund.lowToRecovery?.toLocaleString() ?? 'Ongoing'}</td>)}</tr>
        <tr><th scope="row">Peak to recovery · calendar days</th>{stats.map(fund => <td key={fund.key}>{fund.underwater?.toLocaleString() ?? 'Ongoing'}</td>)}</tr>
        <tr><th scope="row">Gain required from deepest low</th>{stats.map(fund => <td key={fund.key}>{percent(100 * (1 / (1 + fund.drawdown / 100) - 1))}</td>)}</tr>
      </tbody>
    </table></div>
    <p className="tni-nasdaq-note">Recovery is the first subsequent adjusted close at or above the prior peak. Calendar days include weekends and holidays. Changing the period resets each running peak at the selected starting close. Total return uses adjusted closes as a distribution-reinvested return proxy. YTD is unannualized.</p>

    </>}
    </section>}

    <section className="tni-nasdaq-section" id={growthId} aria-labelledby={prefix+'-growth-heading'}>
      <h3 id={prefix+'-growth-heading'}>Growth of $10,000 &amp; total returns</h3>
      <p>Each investment starts with $10,000 at the selected starting close. {growthNote}</p>
      <ComparisonChart<K> key={`growth-${active}-${selection}`} rows={rows} assets={assets} mode="growth" />
      <ChartEmbedAction asset={symbol} chart="growth"/>
      {!embeddedChart&&<>
      <div className="tni-nasdaq-table"><table>
        <caption>Distribution-adjusted returns over {start.date} through {end.date}.</caption>
        <thead><tr><th scope="col">Metric</th>{stats.map(fund => <th scope="col" key={fund.key}>{fund.ticker}</th>)}</tr></thead>
        <tbody>
        <tr><th scope="row">Total return</th>{stats.map(fund => <td key={fund.key}>{percent(fund.total)}</td>)}</tr>
        <tr><th scope="row">Annualized return</th>{stats.map(fund => <td key={fund.key}>{active==='YTD'||Date.parse(end.date)-Date.parse(start.date)<365*86400000 ? '—' : percent(fund.cagr)}</td>)}</tr>
        <tr><th scope="row">Ending value of $10,000</th>{stats.map(fund => <td key={fund.key}>{money(fund.ending)}</td>)}</tr>
        </tbody>
      </table></div>
    </>}
    </section>

    {!embeddedChart&&<>
    <section className="tni-nasdaq-section" id={prefix+'-period-returns'} aria-labelledby={prefix+'-period-heading'}>
    <h3 id={prefix+'-period-heading'}>Yearly, monthly, weekly and daily returns</h3>
    {!custom&&<div className="tni-nasdaq-close">
      <span>Closing prices · <time dateTime={dataset.through}>{dataset.through}</time></span>
      {options.map(fund => <span key={fund.key}>
        <strong style={{ color: fund.color }}>{fund.ticker}</strong> ${dataset.latest_close[fund.key].toFixed(2)}
      </span>)}
    </div>}
    <div className="tni-nasdaq-controls" aria-label="Return frequency">
      {frequencies.map(value => <button type="button" key={value} aria-pressed={frequency === value}
        onClick={() => { setFrequency(value); setVisiblePeriods(20) }}>{value}</button>)}
    </div>
    <div className="tni-nasdaq-table"><table>
      <caption>{frequency} total returns over the full common history, {common[0].date} through {end.date}. Most recent periods first.</caption>
      <thead><tr><th scope="col">Period ending</th>{assets.map(fund => <th scope="col" key={fund.key}>{fund.ticker}</th>)}<th scope="col">Period</th></tr></thead>
      <tbody>{!periods.length&&<tr><td colSpan={assets.length+2}>No complete baseline for this frequency. Try a shorter interval.</td></tr>}
      {periods.slice(0, visiblePeriods).map(({point,previous,partial}) => <tr key={point.date}>
        <th scope="row">
          {point.date}
          {partial && <span className="tni-nasdaq-partial">In progress</span>}
        </th>{assets.map(fund => <td key={fund.key}>{percent(100*(Number(point[fund.key])/Number(previous[fund.key])-1))}</td>)}
        <td>{partial ? 'In progress' : 'Complete'}</td>
      </tr>)}</tbody>
    </table></div>
    {visiblePeriods < periods.length && <button type="button" className="tni-nasdaq-more" onClick={() => setVisiblePeriods(value => value + 20)}>Show 20 more periods</button>}
    <p className="tni-nasdaq-note">Daily returns compare consecutive closes. Other frequencies compare the last available closes of adjacent calendar years, months or Friday-ending weeks. The first bucket is used as the return baseline. The current unfinished period is labeled “In progress”.</p>
    </section>
    {downloads(custom,end.date)}
    </>}
  </div>
}

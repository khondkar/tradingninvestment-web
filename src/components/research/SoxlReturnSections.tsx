import { useEffect, useState, type ReactNode } from 'react'
import type { SoxlStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import { compactShares, expenseRatios } from '../../research/leveraged-etf/semiconductorFunds'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { IndexNavigation, pct } from './IndexReturnControls'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { AdjustedSection } from './StockReturnSections'
import SoxlHoldings from './SoxlHoldings'
import SoxlRecoveryComparison from './SoxlRecoveryComparison'
import SoxlFundComparison from './SoxlFundComparison'
import SoxlRisk from './SoxlRisk'
import type { PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import SoxlDownloads from './SoxlDownloads'

type Props = {
  config: AnnualReturnsAssetConfig
  study: SoxlStudy
  methods: (ReturnMethodRow & {data_through?: string})[]
  children?: ReactNode
}

function riskDownloads(points:[string, number, number][], base?:number) {
  const first = points[0], last = points[points.length-1]
  const title = base ? 'Recovery' : 'Drawdown'
  const measure = base ? 'Share of selected peak' : 'Drawdown'
  const value = (row:typeof first) => base ? row[1]/base*100 : row[2]
  const low = points.reduce((a,b)=>value(b)<value(a) ? b : a)
  const summary = [['Milestone','Date','Close',measure],
    ...[first,low,last].map((row,i)=>[['Start','Low','End'][i],date(row[0]),'$'+row[1].toFixed(2),value(row).toFixed(2)+'%'])]
  return <SoxlDownloads filename={'SOXL-'+title+'-'+first[0]+'-'+last[0]} report={()=>({
    title:'SOXL   /   ' + title,
    subtitle:date(first[0])+' – '+date(last[0])+'   /   '+measure,
    chart:{dates:points.map(p=>p[0]),lines:[{label:'SOXL',color:base ? '#08715b' : '#ab372d',values:points.map(value)}]},
    table:summary,
    note:'Split-adjusted prices exclude distributions. Source · Yahoo Finance.',
  })} data={()=>[
    ['Date','SOXL close ($)',measure+' (%)'],
    ...points.map(row=>[row[0],row[1],+value(row).toFixed(6)]),
  ]} />
}

export default function SoxlReturnSections({config, study, methods, children}: Props) {
  const [videoOpen, setVideoOpen] = useState(true)
  const [range, setRange] = useState<PairRange>('1Y')
  useEffect(() => {
    const update = () => setVideoOpen(window.location.hash === '#soxl-video')
    update()
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  const {risk} = study
  const windows = risk.windows.filter(w => w.firstDate > risk.firstDate)
  const shared = {prefix: 'soxl', name: 'SOXL', shortName: 'SOXL', risk: {...risk, windows}, downloads:riskDownloads}
  const annual = methods.map(row => ({...row, adjusted:study.real.find(real => real.year === row.year)}))
  const year = (row:typeof annual[number]) => String(row.year) + (row.is_ytd ? ' YTD' : '')
  const annualDownloads = <SoxlDownloads filename={'SOXL-annual-returns-' + risk.through}
    report={()=>({
      title:'SOXL   /   Annual returns',
      subtitle:'All years   /   Prices through ' + date(risk.through) + '   /   Inflation through ' + date(study.real.at(-1)!.date),
      table:[['Year','Price return','Total return','Inflation','Real total return'], ...annual.slice().reverse().map(row=>
        [year(row),pct(row.price_return),pct(row.total_return),pct(row.adjusted?.inflation),pct(row.adjusted?.real)])],
      widths:[.17,.19,.2,.19,.25],
      note:'Total returns reinvest distributions. Real returns use U.S. CPI-U. Sources include Yahoo Finance and FRED.',
    })}
    data={()=>[
      ['Year','Close date','Price return (%)','Total return (%)','CPI matched date','Inflation (%)','Real total return (%)'],
      ...annual.map(row=>[year(row),row.data_through ?? '',row.price_return ?? '',row.total_return ?? '',row.adjusted?.date ?? '',row.adjusted?.inflation ?? '',row.adjusted?.real ?? '']),
    ]} />
  const history = <a href="https://finance.yahoo.com/quote/SOXL/history/">SOXL daily closes</a>
  const basis = <p className="dow-adjust-note">Based on split-adjusted {history} from {date(risk.firstDate)} through {date(risk.through)}, excluding distributions.</p>
  const crisis = risk.events.find(e => e.trough === '2022-10-14')
  const back = <a className="dow-adjust-back" href="#soxl-return-measures">Back to return measures ↑</a>
  return <>
    <nav className="soxl-tools" aria-label="TNI market tools">
      <a href="https://app.tradingninvestment.com/prediction-lab?ticker=SOXL">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4v16h18M6 15l5-6 4 3 6-8m-5 0h5v5" /></svg>
        Prediction Lab
      </a>
      <a href="https://app.tradingninvestment.com/live/news">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 20h14a2 2 0 0 0 2-2V8h-4M5 20a2 2 0 0 1-2-2V4h14v14a2 2 0 0 0 2 2M7 8h6M7 12h6M7 16h3" /></svg>
        News Agent
      </a>
    </nav>
    <div className="dow-adjust dow-holdings-first">
    <IndexNavigation prefix="soxl" name="SOXL" holdings risk video="Watch · 8:12" compare="SMH · SOXL · USD" />
    <aside className="dow-price-snapshot" aria-label="SOXL closing price">
      <strong>SOXL close · ${risk.currentClose.toFixed(2)} · {pct(methods.at(-1)!.price_return)} YTD</strong>
      <small className="soxl-facts">
        <span>Net expense ratio {expenseRatios.soxl}</span>
        <span title={study.volume50.soxl.toLocaleString('en-US') + ' shares per day'}>50-day avg. volume {compactShares(study.volume50.soxl)} shares</span>
      </small>
      <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href="https://finance.yahoo.com/quote/SOXL/">Yahoo Finance</a></span>
    </aside>
    <SoxlHoldings />
    <section id="soxl-price-return" aria-label="Price return">
      {annualDownloads}
      {children}
    </section>
    <AdjustedSection config={config} study={study} methods={methods} method="total" downloads={annualDownloads} />
    <AdjustedSection config={config} study={study} methods={methods} method="real" downloads={annualDownloads} />
    <SoxlRisk study={study} ytd={!!methods.at(-1)?.is_ytd} range={range} setRange={setRange} />
    <IndexDrawdown {...shared} basis={<>{basis}
      <p><a href="#soxl-recovery">Compare recovery times with SMH and the Nasdaq Composite →</a></p>{back}</>} />
    <IndexRecovery {...shared} basis={<>
      {basis}
      {crisis?.recovery && <p>After the October 2022 low, SOXL recovered on <strong>February 25, 2026</strong> with distributions reinvested.
        The share price alone regained its high on <strong>{date(crisis.recovery)}</strong>.</p>}
      <SoxlRecoveryComparison />
      {back}
    </>} />
      <section className="dow-adjust-panel" id="soxl-video" aria-labelledby="soxl-video-title">
        <h2 id="soxl-video-title">Why the 2023 rebound left SOXL below its peak</h2>
        {videoOpen && <iframe title="SOXL returns, drawdowns and recovery compared with SMH and the Nasdaq"
          src="https://www.youtube-nocookie.com/embed/-L0TU7_usDY"
          loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen
          style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', height: 'auto', border: 0 }} />}
        <p><a href="https://youtu.be/-L0TU7_usDY">Watch on YouTube (8:12)</a></p>
        {back}
      </section>
    <SoxlFundComparison history={study.comparison} volume50={study.volume50} treasury={study.treasury} range={range} setRange={setRange} />
    </div>
    <nav className="soxl-related" aria-label="Related market research">
      <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
      <a href="/stock-market-historical-returns/">Dow Jones returns by year</a>
      <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 years of Dow Jones history</a>
    </nav>
  </>
}

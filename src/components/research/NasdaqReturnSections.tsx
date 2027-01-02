import { lazy, Suspense, useState, type ReactNode } from 'react'
import series from 'virtual:nasdaq-history'
import archive from '../../data/charts/nasdaqAdjustments.json'
import priceData from '../../data/charts/nasdaqAnnualReturns.json'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import { adjustedReturns } from '../../research/annual-returns/nasdaqMeasures'
import { IndexNavigation, ReturnChart, ReturnStatistics, ReturnTable, sectionIds, pct, type Method } from './IndexReturnControls'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { NasdaqDistribution } from './NasdaqDistribution'
import StockHoldings from './StockHoldings'
import snapshot from '../../data/market/nasdaq/holdings.json'
import type { PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { NasdaqComparison, NasdaqRiskStats } from './NasdaqIndexStudy'
import SoxlDownloads from './SoxlDownloads'
import { declineDownloads, MarketTools } from './MarketTools'
import styles from './NasdaqDistribution.css?raw'

const NasdaqStrategyLab = lazy(() => import('./NasdaqStrategyLab').catch(() => ({
  default: () => <p role="alert">Strategy Lab could not load. <button type="button" onClick={() => window.location.reload()}>Reload to retry</button>.</p>,
})))
const NasdaqRisk = lazy(() => import('./NasdaqRisk'))
const ids = sectionIds('nasdaq')
const {risk} = series
const rows = adjustedReturns(archive.years)
const latest = rows[0]
const last = rows.find(row => !row.partial)!
const through = new Date(archive.throughMonth + '-01').toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', timeZone: 'UTC',
})
const historyUrl = 'https://finance.yahoo.com/quote/%5EIXIC/history/'
const page = 'nasdaq-historical-annual-returns'
const downloads = declineDownloads('Nasdaq', page)
const prices: AnnualReturnsPageData = priceData
const annual = [...prices.data.filter(row => row.year <= prices.summary.end_year).map(row=>({year:row.year, label:String(row.year), value:row.value})),
  ...(prices.current_year ? [{year:prices.current_year.year,label:prices.current_year.label,value:prices.current_year.return_pct}] : [])]
  .reverse().map(r=>({...r, adjusted:rows.find(a=>a.year===r.year), adjustedDate:archive.years.find(a=>a.date.startsWith(String(r.year)))?.date}))

function AnnualDownloads() {
  return <SoxlDownloads page={page} filename={'Nasdaq-annual-returns-'+risk.through}
    report={()=>({
      title:'Nasdaq Composite   /   Annual returns',
      subtitle:'Prices through '+date(risk.through)+'   /   Dividend and inflation data through '+through,
      table:[['Year','Price return','Total return','Inflation','Real price','Real total'], ...annual.map(r=>
        [r.label,pct(r.value),pct(r.adjusted?.total),pct(r.adjusted?.inflation),pct(r.adjusted?.realPrice),pct(r.adjusted?.real)])],
      widths:[.16,.17,.17,.16,.17,.17],
      note:'A dash means unavailable. Real returns use CPI-U. Sources include Yahoo Finance and Nasdaq via FRED.',
    })} data={()=>[
      ['Year','Price return (%) through '+risk.through,'Adjusted period end','Matched price return (%)','Total return (%)','Inflation (%)','Real price return (%)','Real total return (%)'],
      ...annual.map(r=>[r.label,r.value,r.adjustedDate ?? '',r.adjusted?.price ?? '',r.adjusted?.total ?? '',r.adjusted?.inflation ?? '',r.adjusted?.realPrice ?? '',r.adjusted?.real ?? '']),
    ]} />
}

function AdjustedSection({method}: {method: Method}) {
  const real = method === 'real'
  const history = real ? rows : rows.filter(row => row.total != null)
  const completed = history.flatMap(r => r.partial || r[method] == null ? [] : [{year: r.year, value: r[method]}])
  const recent = history.filter(r => r.year > last.year - 10)
  const older = history.slice(recent.length)
  const heading = ids[method] + '-title'
  return <section id={ids[method]} className="dow-adjust-panel" aria-labelledby={heading}>
    <h2 id={heading}>{real ? 'Inflation-adjusted Nasdaq return (real return)' : 'Dividend-adjusted Nasdaq return (total return)'}</h2>
    <p>{real
      ? <>How much purchasing power did investors gain? In {last.year}, the Nasdaq returned <strong>{pct(last.total)}</strong> with dividends reinvested. Consumer prices changed by {pct(last.inflation)}, leaving a <strong>{pct(last.real)} real total return</strong>.</>
      : <>What did dividends add? In {last.year}, the Nasdaq Composite returned <strong>{pct(last.price)}</strong> on price alone and <strong>{pct(last.total)}</strong> with dividends reinvested, before fees and taxes.</>}</p>
    <ReturnStatistics method={method} rows={history} through={through} />
    <ReturnChart method={method} history={history} showYearOptions />
    <NasdaqDistribution method={method} rows={completed} />
    <AnnualDownloads />
    <h3>{real ? 'Purchasing power by year' : 'Price and dividend-adjusted returns by year'}</h3>
    <p>{real ? 'Real price returns adjust the index level for inflation. Real total returns also include reinvested dividends. The distribution uses years with both dividend and inflation data.' :
      'The price and total return columns cover the same trading dates. The difference reflects the contribution of reinvested dividends.'}</p>
    <ReturnTable method={method} history={recent} caption={'Recent years through ' + through} />
    {!!older.length && <details><summary>Show earlier years, {older.at(-1)!.year}–{older[0].year}</summary>
      <ReturnTable method={method} history={older} caption="Earlier calendar years" /></details>}
    <p className="dow-adjust-note">¹ The <a href={historyUrl}>Nasdaq Composite closing series</a> starts in February 1971. The adjusted views use the last trading day of {through} to match the latest inflation observation in this study. The price view uses the latest market close.</p>
    <h3>Sources and calculation</h3>
    <p>Nasdaq’s <a href="https://fred.stlouisfed.org/series/NASDAQXCMP">Composite Total Return Index (XCMP)</a> includes reinvested dividends. Its series on FRED begins in September 2003, making 2004 the first full year. We divide the ending index level by the previous December close and subtract one.{real && ' A dash marks years without total return data.'}</p>
    {real && <p>We divide the growth factor by the change in the <a href="https://fred.stlouisfed.org/series/CPIAUCNS">U.S. Bureau of Labor Statistics all-items CPI-U</a> and subtract one. We use the unadjusted December index relative to the previous December{latest.partial && ' and compare ' + through + ' with December ' + last.year + ' for the partial year'}.</p>}
    <a className="dow-adjust-back" href="#nasdaq-return-measures">Back to return measures ↑</a>
  </section>
}

function Basis({view}: {view: 'drawdown' | 'recovery'}) {
  const [open, setOpen] = useState(false)
  return <>
    <p className="dow-adjust-note">We use <a href={historyUrl}>daily Nasdaq Composite closes</a> from {date(risk.firstDate)} through {date(risk.through)}, excluding dividends and inflation. Calculations use every trading day. The chart shows daily closes for the latest 20 years and monthly drawdown extremes and turning points earlier.</p>
    <details onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>Compare the Nasdaq with the S&amp;P 500 over common trading dates</summary>
      {open && <Suspense fallback={<p>Loading the comparison…</p>}><NasdaqRisk view={view} /></Suspense>}
    </details>
    <a className="dow-adjust-back" href="#nasdaq-return-measures">Back to return measures ↑</a>
  </>
}

const shared = {risk, prefix:'nasdaq', name:'Nasdaq Composite', shortName:'Nasdaq', downloads} as const
export default function NasdaqReturnSections({children}: {children?:ReactNode}) {
  const [labOpened, setLabOpened] = useState(false)
  const ytd = prices.current_year
  const [range,setRange] = useState<PairRange>('1Y')
  return <>
    <MarketTools />
    <div className="dow-adjust dow-holdings-first dow-nasdaq-tabs">
    <style>{styles}</style>
    <IndexNavigation prefix="nasdaq" name="Nasdaq Composite" holdings risk compare="Dow · S&amp;P 500"
      onSection={id => { if (id === 'nasdaq-strategy-lab') setLabOpened(true) }} />
      <aside className="dow-price-snapshot" aria-label="Nasdaq Composite closing price">
        <strong>Nasdaq close · {risk.currentClose.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} · {ytd ? pct(ytd.return_pct)+' YTD' : pct(prices.data.at(-1)?.value)+' in '+prices.summary.end_year}</strong>
        <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href={historyUrl}>Yahoo Finance</a></span>
        <nav className="nas-yearly-links" aria-label="Other index returns by year">
          <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
          <a href="/stock-market-historical-returns/">Dow Jones yearly returns</a>
        </nav>
      </aside>
    <StockHoldings snapshot={snapshot} market="nasdaq" />
    <section id={ids.price} aria-label="Price return">
      <AnnualDownloads />
      {children}
    </section>
    <AdjustedSection method="total" />
    <AdjustedSection method="real" />
    <NasdaqRiskStats range={range} setRange={setRange} />
    <IndexDrawdown {...shared} basis={<Basis view="drawdown" />} />
    <IndexRecovery {...shared} basis={<Basis view="recovery" />} />
    <NasdaqComparison range={range} setRange={setRange} />
    <section id="nasdaq-strategy-lab" className="dow-adjust-panel" aria-label="Nasdaq Strategy Lab">
      <span id="nasdaq-custom-backtest" />
      {labOpened ? <Suspense fallback={<span role="status">Loading Nasdaq strategies…</span>}>
        <NasdaqStrategyLab />
      </Suspense> : <p>Nasdaq Strategy Lab uses JavaScript to explore pre-2010 history, backtest index allocations or up to 10 custom tickers, run Monte Carlo simulations and optimize portfolio weights.</p>}
    </section>
    </div>
  </>
}

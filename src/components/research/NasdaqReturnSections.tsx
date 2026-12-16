import { lazy, Suspense, useState, type ReactNode } from 'react'
import series from 'virtual:nasdaq-history'
import archive from '../../data/charts/nasdaqAdjustments.json'
import prices from '../../data/charts/nasdaqAnnualReturns.json'
import { adjustedReturns } from '../../research/annual-returns/nasdaqMeasures'
import { IndexNavigation, ReturnChart, ReturnStatistics, ReturnTable, sectionIds, pct, type Method } from './IndexReturnControls'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { NasdaqDistribution } from './NasdaqDistribution'
import styles from './NasdaqDistribution.css?raw'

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

const shared = {risk, prefix:'nasdaq', name:'Nasdaq Composite', shortName:'Nasdaq'} as const
export default function NasdaqReturnSections({children}: {children?:ReactNode}) {
  const ytd = prices.current_year
  return <div className="dow-adjust">
    <style>{styles}</style>
    <IndexNavigation prefix="nasdaq" name="Nasdaq Composite" />
    <section id={ids.price} aria-label="Price return">
      <aside className="dow-price-snapshot" aria-label="Nasdaq Composite closing price">
        <strong>Nasdaq close · {risk.currentClose.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} · {pct(ytd.return_pct)} YTD</strong>
        <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href={historyUrl}>Yahoo Finance</a></span>
      </aside>
      {children}
    </section>
    <AdjustedSection method="total" />
    <AdjustedSection method="real" />
    <IndexDrawdown {...shared} basis={<Basis view="drawdown" />} />
    <IndexRecovery {...shared} basis={<Basis view="recovery" />} />
  </div>
}

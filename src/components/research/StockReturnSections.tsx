import { lazy, Suspense, useState, type ReactNode } from 'react'
import type { StockStudy } from '../../research/annual-returns/stockDataRegistry'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { IndexNavigation, ReturnChart, ReturnStatistics, ReturnTable, sectionIds, pct, type Method } from './IndexReturnControls'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'

type Props = { config: AnnualReturnsAssetConfig, study: StockStudy }
type Measures = Props & { methods: ReturnMethodRow[] }
const Comparison = lazy(() => import('./StockRiskComparison'))
const source = (ticker: string) => 'https://finance.yahoo.com/quote/' + ticker + '/history/'

export function StockIntro({ config, study }: Props) {
  const prefix = config.symbol.toLowerCase()
  const worst = study.risk.events.reduce((a, b) => a.loss < b.loss ? a : b)
  return <div className="tni-sp500-article-intro">
    <p><strong>How long did {config.shortName} take to recover from its deepest decline?</strong>{' '}
      {config.symbol} fell {(-worst.loss).toFixed(2)}% from its {date(worst.peak)} closing high to the low on {date(worst.trough)}.
      {' '}{worst.recovery ? <>The stock regained that high on <a href={'#' + prefix + '-recovery'}>{date(worst.recovery)}</a>.</>
        : <>It was still below that high on {date(study.risk.through)}.</>}</p>
    <p>Compare <a href={'#' + prefix + '-price-return'}>annual returns since {config.startYear}</a>, reinvested dividends
      and purchasing power. Explore <a href={'#' + prefix + '-drawdown'}>drawdowns</a> from daily closing prices.
      {config.symbol === 'NVDA' && <> For comparison, see <a href="/aapl-stock-yearly-return/">Apple (AAPL) returns, drawdowns and recoveries</a>.</>}
    </p>
  </div>
}

function AdjustedSection({ config, methods, study, method }: Measures & {method: Method}) {
  const prefix = config.symbol.toLowerCase()
  const id = sectionIds(prefix)[method]
  const real = method === 'real'
  const history = real ? [...study.real].reverse() : methods.slice().reverse().map(row => ({
    year: row.year, partial: row.is_ytd, price: row.price_return, total: row.total_return,
  }))
  const through = date(real ? study.real.at(-1)!.date : study.risk.through)
  const full = history.filter(row => !row.partial)
  const recent = history.filter(row => row.year > full[0].year - 10)
  const older = history.slice(recent.length)
  const last = methods.find(row => row.year === full[0].year)!
  const latestReal = study.real.find(row => row.year === full[0].year)
  return <section id={id} className="dow-adjust-panel" aria-labelledby={id + '-title'}>
    <h2 id={id + '-title'}>{config.shortName} {real ? 'returns after inflation (real return)' : 'returns with dividends reinvested (total return)'}</h2>
    <p>In {last.year}, {config.symbol} returned {pct(last.price_return)} on price alone and <strong>{pct(last.total_return)}</strong> with dividends reinvested.
      {real && latestReal && <> Consumer prices changed by {pct(latestReal.inflation)}, leaving a <strong>{pct(latestReal.real)} real total return</strong>.</>}</p>
    <ReturnStatistics method={method} rows={history} through={through} />
    <ReturnChart method={method} history={history} showYearOptions />
    <h3>{real ? 'Purchasing power by year' : 'Price and total returns by year'}</h3>
    <ReturnTable method={method} history={recent} caption={'Recent years through ' + through} />
    {older.length > 0 && <details><summary>Show earlier years, {older.at(-1)!.year}–{older[0].year}</summary>
      <ReturnTable method={method} history={older} caption="Earlier calendar years" /></details>}
    <p className="dow-adjust-note">¹ Price returns account for share splits and exclude dividends. Total returns use
      {' '}<a href={source(config.symbol)}>Yahoo Finance adjusted closes</a> to include reinvested dividends before fees and taxes.</p>
    {real && <p>We divide each growth factor by the change in the <a href="https://fred.stlouisfed.org/series/CPIAUCNS">U.S. CPI-U</a> and subtract one.
      We match each month’s last trading close with that month’s unadjusted CPI, using the previous December as the starting point.</p>}
    <a className="dow-adjust-back" href={'#' + prefix + '-return-measures'}>Back to return measures ↑</a>
  </section>
}

function Basis({config, study, view}: Props & {view: 'drawdown' | 'recovery'}) {
  const [open, setOpen] = useState(false)
  return <>
    <p className="dow-adjust-note">Calculated from every <a href={source(config.symbol)}>{config.symbol} daily close</a> from {date(study.risk.firstDate)} through {date(study.risk.through)}.
      Prices reflect splits and exclude dividends. The chart keeps daily closes for the last 20 years and earlier monthly extremes and turning points.</p>
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Compare {config.symbol} with the S&amp;P 500 on common trading dates</summary>
      {open && <Suspense fallback={<p>Loading the comparison…</p>}><Comparison ticker={config.symbol} view={view} /></Suspense>}
    </details>
    <a className="dow-adjust-back" href={'#' + config.symbol.toLowerCase() + '-return-measures'}>Back to return measures ↑</a>
  </>
}

export function StockReturnSections({config, methods, study, children}: Measures & {children?: ReactNode}) {
  const { risk } = study
  const prefix = config.symbol.toLowerCase()
  const shared = { prefix, name: config.shortName + ' (' + config.symbol + ')', shortName: config.shortName, risk }
  return <div className="dow-adjust">
    <IndexNavigation name={shared.name} prefix={prefix} />
    <section id={sectionIds(prefix).price} aria-label="Price return">
      <aside className="dow-price-snapshot" aria-label={config.symbol + ' closing price'}>
        <strong>{config.symbol} close · ${risk.currentClose.toFixed(2)} · {pct(methods.at(-1)!.price_return)} YTD</strong>
        <span>Market close on <time dateTime={risk.through}>{date(risk.through)}</time> · <a href={source(config.symbol)}>Yahoo Finance</a></span>
      </aside>
      {children}
    </section>
    <AdjustedSection config={config} study={study} methods={methods} method="total" />
    <AdjustedSection config={config} study={study} methods={methods} method="real" />
    <IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown" />} />
    <IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery" />} />
    <p><a href="/#prediction-lab">Prediction Lab</a> · <a href="https://app.tradingninvestment.com/live/news">News Agent</a> · <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a></p>
  </div>
}

import {hasStudy} from '../../pages/sectors/study/registry'
import ChartEmbedAction from './ChartEmbedAction'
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
  if (config.symbol === 'GS') return <div className="tni-sp500-article-intro">
    <p><strong>Goldman Sachs gained 100.07% in 2009. Why were investors still down?</strong>{' '}
      After falling 60.76% in 2008, from $215.05 to $84.39, GS needed a 154.83% gain to break even.
      It ended 2009 at $168.84, still <strong>21.49% below</strong> its 2007 year-end close.</p>
    <p>From its October 2007 peak of $247.92, GS <a href="#gs-drawdown">fell 79.03% to $52.00</a>.
      The stock <a href="#gs-recovery">regained that peak on February 14, 2017</a>.
      Investors who <a href="#gs-dividend-adjusted-return">reinvested dividends</a> broke even 75 days earlier.</p>
  </div>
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

export function GoldmanSachsReturnsStudy({ study, methods }: Pick<Measures, 'study' | 'methods'>) {
  // End all three series on the same completed December, even before the next CPI release.
  const realReturns = new Map(study.real.filter(r => !r.partial).map(r => [r.year, r.real]))
  const years = methods.filter(m => !m.is_ytd && realReturns.has(m.year))
  const lastYear = years.at(-1)!.year
  const growth = (values: number[]) => values.reduce((acc, v) => acc * (1 + v / 100), 1)
  const cumulativePrice = (n: number) => pct(100 * (growth(years.slice(-n).map(row => row.price_return)) - 1))
  const periods = [1, 3, 5, 10, 20, years.length].map(n => {
    const rows = years.slice(-n)
    const compound = (values: number[]) => 100 * (growth(values) ** (1 / n) - 1)
    return {
      n, from: rows[0].year,
      price: compound(rows.map(r => r.price_return)),
      total: compound(rows.map(r => r.total_return)),
      real: compound(rows.map(r => realReturns.get(r.year)!)),
    }
  })
  const full = periods.at(-1)!
  return <section aria-labelledby="gs-compound-title" style={{marginBottom: 40, lineHeight: 1.65}}>
    <h2 id="gs-compound-title">How much did dividends add?</h2>
    <p>From {full.from} through {lastYear}, reinvesting dividends added <strong>{(full.total - full.price).toFixed(2)} percentage points</strong> to GS’s annualized return.</p>
    <div className="dow-adjust-table">
      <table>
        <caption>Annualized GS returns through December {lastYear}</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">Price</th><th scope="col">Total</th><th scope="col">Real total</th></tr></thead>
        <tbody>{periods.map(row => <tr key={row.n}>
          <th scope="row">{row.n === 1 ? '1 year' : row.n + ' years'}</th>
          <td>{pct(row.price)}</td><td>{pct(row.total)}</td><td>{pct(row.real)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p>Through December {lastYear}, the cumulative price return was {cumulativePrice(5)} over five years and {cumulativePrice(10)} over ten.
      {' '}Compare <a href="/jpm-stock-returns/">JPMorgan stock returns</a>.</p>
  </section>
}

export function AdjustedSection({ config, methods, study, method, downloads, children }: Measures & {method: Method, downloads?: ReactNode, children?: ReactNode}) {
  const prefix = config.symbol.toLowerCase()
  const id = sectionIds(prefix)[method]
  const real = method === 'real'
  const exportTotal = hasStudy(config.symbol) && !real && !!downloads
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
    {config.symbol === 'GS' ? real && latestReal && (
      <p>In {last.year}, inflation was {pct(latestReal.inflation)}. After inflation, GS shareholders who reinvested dividends
        earned <strong>{pct(latestReal.real)}</strong>.</p>
    ) : (
      <p>In {last.year}, {config.symbol} returned {pct(last.price_return)} on price alone and <strong>{pct(last.total_return)}</strong> with dividends reinvested.
        {real && latestReal && <> Consumer prices changed by {pct(latestReal.inflation)}, leaving a <strong>{pct(latestReal.real)} real total return</strong>.</>}</p>
    )}
    {config.symbol === 'GS' && !real && <p>
      <strong>When did reinvested dividends make up the loss?</strong> An investment at the October 31, 2007
      close first regained its starting value on December 1, 2016, before taxes and fees. GS closed at $226.63
      that day, still below $247.92. The <a href="#gs-recovery">price alone</a> first cleared that peak
      on February 14, 2017, at $249.46.
    </p>}
    <ReturnStatistics compact={(config.symbol==='SPY'||hasStudy(config.symbol))&&!!downloads} method={method} rows={history} through={through} />
    <ReturnChart method={method} history={history} showYearOptions
      exportActions={exportTotal?(rows,limit)=><ChartEmbedAction asset={prefix} chart="dividends" png={{
        symbol:config.symbol,slug:config.slug,kind:'total',limits:[-limit,limit],
        rows:rows.map(r=>({year:r.year,value:r.total!}))
      }}/>:undefined}/>
    {!exportTotal&&<ChartEmbedAction asset={prefix} chart={real?'real':'dividends'}/>}
    {downloads}
    {children}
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

export function Basis({config, study, view}: Props & {view: 'drawdown' | 'recovery'}) {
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
        <span>{config.symbol !== 'GS' && <>Market close on <time dateTime={risk.through}>{date(risk.through)}</time> · </>}<a href={source(config.symbol)}>Yahoo Finance</a></span>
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

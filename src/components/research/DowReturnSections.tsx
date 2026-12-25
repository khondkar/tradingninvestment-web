import { Fragment, useState, type ReactNode } from 'react'
import { calculateCompletedPeriodReturn } from '../../research/annual-returns/calculations'
import { calculateAnnualReturnsArticleStatistics, summarizeCompletedAnnualReturns } from '../../research/annual-returns/articleCalculations'
import { IndexNavigation, ReturnChart, ReturnStatistics, ReturnTable, sectionIds, pct, type Method } from './IndexReturnControls'
import archive from '../../data/charts/dowReturnAdjustments.json'
import { DowDrawdown, DowRecovery } from './DowRiskSections'
import prices from '../../data/charts/dowAnnualReturns.json'
import snapshot from '../../data/market/dow/holdings.json'
import type { PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { NasdaqDistribution } from './NasdaqDistribution'
import { MarketTools } from './MarketTools'
import { DowComparison, DowRiskStats } from './DowIndexStudy'
import StockHoldings from './StockHoldings'
import SoxlDownloads from './SoxlDownloads'
import styles from './NasdaqDistribution.css?raw'


const priceByYear = new Map(prices.data.map(({ year, value }) => [year, value]))
const month = new Date(archive.throughMonth + '-01T00:00:00Z')
const through = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const partialYear = month.getUTCMonth() === 11 ? undefined : month.getUTCFullYear()

const rows = archive.years.map((point, index) => {
  const previous = archive.years[index - 1]
  const cpiRatio = point.cpi / (previous?.cpi ?? archive.baseCpi)
  const estimated = point.cashDividends != null
  let total = point.totalReturnPct
  if (estimated && point.close != null && previous?.close != null) {
    total = 100 * ((point.close + point.cashDividends) / previous.close - 1)
  }
  // The old price archive and the adjusted benchmark have different YTD cutoffs.
  const price = point.year === partialYear ? undefined : priceByYear.get(point.year)
  const purchasingPower = (pct?: number) => pct == null ? undefined : 100 * ((1 + pct / 100) / cpiRatio - 1)
  return {
    year: point.year, partial: point.year === partialYear, total, estimated, price,
    inflation: (cpiRatio - 1) * 100, real: purchasingPower(total), realPrice: purchasingPower(price),
  }
}).reverse()

const sections = sectionIds('dow')
const lastFull = rows.find(row => row.year !== partialYear)!
const latest = rows[0]

const fullHistory = calculateAnnualReturnsArticleStatistics(prices)
const periods = [3, 5, 10, 20].flatMap(years => {
  const period = calculateCompletedPeriodReturn(prices, years)
  if (!period) return []
  const sample = fullHistory.completedYears.filter(row => row.year >= period.startYear && row.year <= period.endYear)
  return [{ ...period, ...summarizeCompletedAnnualReturns(sample) }]
})
const totalYears = rows.filter(row => !row.partial && row.total != null)
const gains = totalYears.filter(row => row.total! > 0)
const erased = gains.filter(row => row.real != null && row.real < 0)

export function DowReturnsAnalysis() {
  const [expanded, setExpanded] = useState<number | null>(null)
  const { bestYear, worstYear, negativeAverageReturnPct, nonNegativeAverageReturnPct } = fullHistory
  const recovery = 100 * (1 / (1 + worstYear.value / 100) - 1)
  return (
    <section className="dow-study" aria-labelledby="dow-period-title">
      <h2 id="dow-period-title">Dow returns over 3, 5, 10 and 20 years</h2>
      <p>Each period ends in December {prices.summary.end_year}. The mean averages the annual price returns.
        The compound annual growth rate (CAGR) shows the steady yearly rate that would produce the same cumulative gain or loss.</p>
      <div className="dow-adjust-table">
        <table aria-labelledby="dow-period-title">
          <caption>Select a period to see its median, best and worst years.</caption>
          <thead><tr>
            <th scope="col">Period</th><th scope="col">Mean</th>
            <th scope="col">CAGR</th><th scope="col">Cumulative</th>
          </tr></thead>
          <tbody>
            {periods.map(period => {
              const open = expanded === period.years
              const id = 'dow-window-' + period.years
              return <Fragment key={period.years}>
                <tr>
                  <th scope="row">
                    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setExpanded(open ? null : period.years)}>
                      <span aria-hidden="true">{open ? '−' : '+'}</span> {period.years} years
                      <small>{period.startYear}–{period.endYear}</small>
                    </button>
                  </th>
                  <td>{pct(period.arithmeticMeanPct)}</td>
                  <td><strong>{pct(period.annualizedReturnPct)}</strong></td>
                  <td>{pct(period.cumulativeReturnPct)}</td>
                </tr>
                <tr hidden={!open} id={id}>
                  <td colSpan={4}>
                    Median <strong>{pct(period.medianReturnPct)}</strong> · Best {period.bestYear.year} ({pct(period.bestYear.value)}) · Worst {period.worstYear.year} ({pct(period.worstYear.value)}) · {period.negativeCount} down {period.negativeCount === 1 ? 'year' : 'years'}
                  </td>
                </tr>
              </Fragment>
            })}
          </tbody>
        </table>
      </div>
      <h3>What would it take to recover from the worst year?</h3>
      <p>In {worstYear.year}, the Dow fell {Math.abs(worstYear.value).toFixed(2)}%.
        Getting back to that year’s starting level required a <strong>{recovery.toFixed(2)}% gain</strong> from its year-end close.
        Even the strongest calendar year in the series, {bestYear.year} ({pct(bestYear.value)}), would have covered only part of that loss.</p>
      <p>Across {fullHistory.completedYearCount} completed years, the Dow averaged {pct(nonNegativeAverageReturnPct ?? undefined)} in years it finished flat or higher
        and {pct(negativeAverageReturnPct ?? undefined)} in years it fell. The <a href="#dow-recovery">recovery chart</a> tracks how long it took to regain each previous high.</p>
      <h3>How often did inflation erase a gain?</h3>
      <p>From {totalYears.at(-1)?.year} through {lastFull.year}, the Dow earned a positive total return in {gains.length} calendar years.
        In <strong>{erased.length} of those years</strong>, investors lost purchasing power even with dividends reinvested.
        See the <a href="#dow-inflation-adjusted-return">real returns</a> for {erased.map(row => row.year).reverse().join(', ')}.</p>
    </section>
  )
}

const annual = prices.data.slice().reverse().map(row => ({
  ...row, adjusted:rows.find(entry => entry.year === row.year),
}))

function AnnualDownloads() {
  return <SoxlDownloads page="stock-market-historical-returns" filename={'Dow-annual-returns-'+prices.current_year.through_date}
    report={()=>({
      title:'Dow Jones Industrial Average   /   Annual returns',
      subtitle:'Prices through '+prices.current_year.through_date+'   /   Dividend and inflation data through '+through,
      table:[['Year','Price return','Total return','Inflation','Real price','Real total'], ...annual.map(r=>
        [r.label,pct(r.value),pct(r.adjusted?.total),pct(r.adjusted?.inflation),pct(r.adjusted?.realPrice),pct(r.adjusted?.real)])],
      widths:[.16,.17,.17,.16,.17,.17],
      note:'A dash means unavailable. Total returns for 1929–1971 are estimates. Sources · TNI, Yahoo Finance, DIA, First Trust and BLS.',
    })} data={()=>[
      ['Year','Price return (%) through '+prices.current_year.through_date,'Adjusted period end','Matched price return (%)','Total return (%)','Inflation (%)','Real price return (%)','Real total return (%)','Dividend basis'],
      ...annual.map(r=>[r.label,r.value,r.adjusted ? (r.adjusted.partial ? archive.throughMonth : r.year+'-12') : '',
        r.adjusted?.price ?? '', r.adjusted?.total ?? '', r.adjusted?.inflation ?? '', r.adjusted?.realPrice ?? '',r.adjusted?.real ?? '',
        r.adjusted?.total == null ? '' : r.adjusted.estimated ? 'Year-end estimate' : 'Monthly reinvestment']),
    ]} />
}

function AdjustedSection({ method }: { method: Method }) {
  const real = method === 'real'
  const history = real ? rows : rows.filter(row => row.total != null)
  const completed = history.flatMap(row => row.partial || row[method] == null ? [] : [{year:row.year, value:row[method]}])
  const recent = history.filter(row => row.year >= lastFull.year - 9)
  const older = history.slice(recent.length)
  return (
    <section id={sections[method]} className="dow-adjust-panel" aria-labelledby={sections[method] + '-title'}>
      <h2 id={sections[method] + '-title'}>{real ? 'Inflation-adjusted Dow Jones return (real return)' : 'Dividend-adjusted Dow Jones return (total return)'}</h2>
      <p>{real
        ? <>How much more could a Dow investment buy? In {lastFull.year}, reinvested dividends brought the return to <strong>{pct(lastFull.total)}</strong>. Consumer prices changed by {pct(lastFull.inflation)}, leaving a <strong>{pct(lastFull.real)} real total return</strong>.</>
        : <>What did dividends add? In {lastFull.year}, the Dow gained <strong>{pct(lastFull.price)}</strong> on price alone. With dividends reinvested, the gain reached <strong>{pct(lastFull.total)}</strong> before fees and taxes.</>}
      </p>
      <ReturnStatistics method={method} rows={rows} through={through} note="Returns for 1929–1971 assume dividends were reinvested at year-end." />
      <ReturnChart method={method} history={history} showYearOptions />
      <NasdaqDistribution index="dow" method={method} rows={completed} />
      <AnnualDownloads />
      <h3>{real ? 'Purchasing power by year' : 'Price and dividend-adjusted returns by year'}</h3>
      <p>{real
        ? 'Real price return measures the change in the index after inflation. Real total return also includes reinvested dividends. Before 1929, the available records support only the real price calculation.'
        : 'The price column uses the original TNI historical series. The dividend column starts in 1929, the first year with dividend points in the historical source.'}</p>
      <ReturnTable method={method} history={recent} caption={`Recent years through ${through}`} />
      <details><summary>Show earlier years, {older[older.length - 1].year}–{older[0].year}</summary>
        <ReturnTable method={method} history={older} caption="Earlier calendar years" />
      </details>
      <p className="dow-adjust-note">¹ Price figures come from the original article. The adjusted series has a different YTD cutoff, so the YTD price comparison is left blank. An asterisk marks the 1929–1971 year-end reinvestment estimates.</p>
      <h3>Sources and calculation</h3>
      <p>For 1929–1971, we add the year’s cash dividend points to the December closing index level, divide by the previous year’s closing level, and subtract one. This estimates a single reinvestment at year-end. Both closing levels and dividends come from the DJIA history in the <a href="https://www.sec.gov/Archives/edgar/data/1041130/000119312526067870/d35140d497.htm">State Street DIA prospectus</a>.</p>
      <p>From 1972, we use the DJIA benchmark column in the <a href="https://www.sec.gov/Archives/edgar/data/2150638/000144554626008580/s487.htm">First Trust prospectus</a>. It assumes monthly dividend reinvestment. The two historical sources use different reinvestment schedules, and the original price series uses its own historical closes.</p>
      {real && <p>We divide one plus the nominal return by the change in the CPI index level (ending CPI divided by starting CPI), then subtract one. Full years compare December with the previous December. The YTD row compares {through} with December {latest.year - 1}. We use the national, all-items, unadjusted <a href="https://data.bls.gov/timeseries/CUUR0000SA0">U.S. Bureau of Labor Statistics CPI-U</a>.</p>}
      <a className="dow-adjust-back" href="#dow-return-measures">Back to return measures ↑</a>
    </section>
  )
}

export default function DowReturnSections({ children }: { children?: ReactNode }) {
  const [range,setRange] = useState<PairRange>('1Y')
  const quote = prices.intraday_quote
  const lastClose = prices.current_year
  const quoteYtd = 100 * (quote.price / lastClose.prior_year_close - 1)
  const indexLevel = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const quoteTime = new Date(quote.as_of).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    second: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short',
  })
  const intraday = quote.as_of.slice(0, 10) > lastClose.through_date
  return <>
    <MarketTools showMiniLab />
    <div className="dow-adjust dow-holdings-first dow-nasdaq-tabs">
    <style>{styles}</style>
    <IndexNavigation prefix="dow" name="Dow Jones" holdings risk compare="Nasdaq · S&amp;P 500" />
    <aside className="dow-price-snapshot" aria-label="Dow Jones market update">
      {intraday ? <>
        <strong>Dow intraday · {indexLevel.format(quote.price)} · {pct(quoteYtd)} YTD</strong>
        <span><time dateTime={quote.as_of}>{quoteTime}</time> · <a href={quote.source}>Yahoo Finance</a></span>
        <span>Last close on {lastClose.through_date}: {indexLevel.format(lastClose.close)} ({pct(lastClose.return_pct)} YTD). The annual chart and table use closing prices.</span>
      </> : <>
        <strong>Dow close · {indexLevel.format(lastClose.close)} · {pct(lastClose.return_pct)} YTD</strong>
        <span>Market close on <time dateTime={lastClose.through_date}>{lastClose.through_date}</time> · <a href={quote.source}>Yahoo Finance</a></span>
      </>}
      <nav className="nas-yearly-links" aria-label="Related index and ETF returns">
        <a href="/nasdaq-historical-annual-returns/">Nasdaq yearly returns</a>
        <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
        <a href="/spy-return-drawdown-recovery/">SPY returns and investment calculator</a>
        <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 years of Dow history</a>
      </nav>
    </aside>
    <StockHoldings snapshot={snapshot} market="dow" />
    <section id={sections.price} aria-label="Price return">
      <AnnualDownloads />
      {children}
    </section>
    <AdjustedSection method="total" />
    <AdjustedSection method="real" />
    <DowRiskStats range={range} setRange={setRange} />
    <DowDrawdown />
    <DowRecovery />
    <DowComparison range={range} setRange={setRange} />
    </div>
  </>
}

import { useEffect, useState, type ReactNode } from 'react'
import archive from '../../data/charts/dowReturnAdjustments.json'
import { DowDrawdown, DowRecovery } from './DowRiskSections'
import prices from '../../data/charts/dowAnnualReturns.json'
import { summarizeCompletedAnnualReturns } from '../../research/annual-returns/articleCalculations'
import { StatCard } from '../../research/annual-returns/pageShared'
import styles from './DowReturnSections.css?raw'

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
    year: point.year, total, estimated, price,
    inflation: (cpiRatio - 1) * 100, real: purchasingPower(total), realPrice: purchasingPower(price),
  }
}).reverse()

type Row = typeof rows[number]
type Method = 'total' | 'real'

const sections = {
  drawdown: 'dow-drawdown',
  recovery: 'dow-recovery',
  price: 'dow-price-return',
  total: 'dow-dividend-adjusted-return',
  real: 'dow-inflation-adjusted-return',
}
const tabs = [
  { key: 'price', title: 'Price return', detail: 'No dividends' },
  { key: 'total', title: 'Total return', detail: 'With dividends' },
  { key: 'real', title: 'Real return', detail: 'After inflation' },
  { key: 'drawdown', title: 'Drawdown', detail: 'Loss from peak' },
  { key: 'recovery', title: 'Recovery', detail: 'Time to regain peak' },
] as const
const lastFull = rows.find(row => row.year !== partialYear)!
const latest = rows[0]
const pct = (n?: number) => n == null ? '—' : new Intl.NumberFormat('en-US', {
  style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(n / 100)
const periodLabel = (row: Row) => row.year === partialYear ? row.year + ' YTD' : String(row.year)

function ReturnStatistics({ method }: { method: Method }) {
  const observations = rows.flatMap(row => {
    const value = row[method]
    return value == null || row.year === partialYear ? [] : [{ year: row.year, value }]
  })
  const stats = summarizeCompletedAnnualReturns(observations)
  const firstYear = stats.completedYears[0].year
  const completed = `${stats.completedYearCount} completed calendar years`
  const currentValue = latest[method]
  const heading = method === 'total' ? 'Historical total return statistics' : 'Historical real return statistics'

  return <section aria-label={heading}>
    <h3>{heading}</h3>
    <p>The historical statistics cover {completed} ({firstYear}–{lastFull.year}). Returns for 1929–1971 assume dividends were reinvested at year-end.</p>
    <div className="dow-adjust-stats">
      <StatCard label="Historical Coverage" value={`${firstYear}–${latest.year}`} detail={`Through ${through}`} />
      <StatCard label="Average Annual Return" value={pct(stats.averageReturnPct)} detail={`Arithmetic mean of ${stats.completedYearCount} years`} />
      <StatCard label="Median Annual Return" value={pct(stats.medianReturnPct)} detail={completed} />
      <StatCard label="Positive / Non-Negative Years" value={String(stats.nonNegativeCount)} detail={`${stats.nonNegativeRatePct.toFixed(2)}% of completed years`} />
      <StatCard label="Negative Years" value={String(stats.negativeCount)} detail={`${stats.negativeRatePct.toFixed(2)}% of completed years`} />
      <StatCard label="Best Year" value={pct(stats.bestYear.value)} detail={String(stats.bestYear.year)} />
      <StatCard label="Worst Year" value={pct(stats.worstYear.value)} detail={String(stats.worstYear.year)} />
      <StatCard label="Current Year Return" value={pct(currentValue)} detail={`${periodLabel(latest)} · Through ${through}`}
        valueColor={currentValue == null ? undefined : currentValue >= 0 ? '#15803d' : '#b91c1c'} detailColor="#123b73" />
    </div>
  </section>
}

function ReturnChart({ method, history }: { method: Method; history: Row[] }) {
  const full = history.filter(row => row.year !== partialYear && row[method] != null)
  const decades = [...new Set(full.map(row => Math.floor(row.year / 10) * 10))]
  const [range, setRange] = useState('recent')
  const selected = range === 'recent'
    ? full.slice(0, 10)
    : full.filter(row => Math.floor(row.year / 10) * 10 === Number(range))
  const limit = Math.max(10, Math.ceil(Math.max(...selected.map(row => Math.abs(row[method]!))) / 10) * 10)

  return (
    <figure className="dow-adjust-chart">
      <figcaption>
        <strong>{method === 'total' ? 'Returns with dividends reinvested' : 'Returns after dividends and inflation'}</strong>
        <label>Chart period <select value={range} onChange={event => setRange(event.target.value)}>
          <option value="recent">Last 10 complete years</option>
          {decades.map(decade => <option key={decade} value={decade}>{decade}s</option>)}
        </select></label>
      </figcaption>
      <div className="dow-adjust-scale" aria-hidden="true"><span>−{limit}%</span><span>0%</span><span>+{limit}%</span></div>
      <ol aria-label="Annual returns, oldest first">
        {selected.slice().reverse().map(row => {
          const value = row[method]!
          return <li key={row.year}>
            <span>{row.year}{row.estimated ? '*' : ''}</span>
            <span className="dow-adjust-track" aria-hidden="true">
              <i className={value < 0 ? 'loss' : 'gain'} style={{ width: Math.abs(value) / limit * 50 + '%' }} />
            </span>
            <b>{pct(value)}</b>
          </li>
        })}
      </ol>
      {selected.some(row => row.estimated) && <small>* Estimated using year-end dividend reinvestment.</small>}
    </figure>
  )
}

function ReturnTable({ method, history, caption }: { method: Method; history: Row[]; caption: string }) {
  return (
    <div className="dow-adjust-table" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Year</th>
          {method === 'total'
            ? <><th scope="col">Price return¹</th><th scope="col">With dividends</th></>
            : <><th scope="col">Inflation</th><th scope="col">Real price return¹</th><th scope="col">Real total return</th></>}
        </tr></thead>
        <tbody>{history.map(row => <tr key={row.year}>
          <th scope="row">{periodLabel(row)}{row.estimated ? '*' : ''}</th>
          {method === 'total'
            ? <><td>{pct(row.price)}</td><td><b>{pct(row.total)}</b></td></>
            : <><td>{pct(row.inflation)}</td><td>{pct(row.realPrice)}</td><td><b>{pct(row.real)}</b></td></>}
        </tr>)}</tbody>
      </table>
    </div>
  )
}

function AdjustedSection({ method }: { method: Method }) {
  const real = method === 'real'
  const history = real ? rows : rows.filter(row => row.total != null)
  const recent = history.filter(row => row.year >= lastFull.year - 9)
  const older = history.slice(recent.length)
  return (
    <section id={sections[method]} className="dow-adjust-panel" aria-labelledby={sections[method] + '-title'}>
      <h2 id={sections[method] + '-title'}>{real ? 'Inflation-adjusted Dow Jones return (real return)' : 'Dividend-adjusted Dow Jones return (total return)'}</h2>
      <p>{real
        ? <>How much more could a Dow investment buy? In {lastFull.year}, reinvested dividends brought the return to <strong>{pct(lastFull.total)}</strong>. Consumer prices changed by {pct(lastFull.inflation)}, leaving a <strong>{pct(lastFull.real)} real total return</strong>.</>
        : <>What did dividends add? In {lastFull.year}, the Dow gained <strong>{pct(lastFull.price)}</strong> on price alone. With dividends reinvested, the gain reached <strong>{pct(lastFull.total)}</strong> before fees and taxes.</>}
      </p>
      <ReturnStatistics method={method} />
      <ReturnChart method={method} history={history} />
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
  const [activeId, setActiveId] = useState(sections.price)
  useEffect(() => {
    const syncHash = () => {
      const id = window.location.hash.slice(1)
      setActiveId(tabs.some(tab => sections[tab.key] === id) ? id : sections.price)
    }
    syncHash()
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])
  const quote = prices.intraday_quote
  const lastClose = prices.current_year
  const quoteYtd = 100 * (quote.price / lastClose.prior_year_close - 1)
  const indexLevel = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const quoteTime = new Date(quote.as_of).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    second: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short',
  })
  return <div className="dow-adjust">
    <style>{styles}</style>
    <nav id="dow-return-measures" aria-label="Dow Jones return measures">
      {tabs.map(({ key, title, detail }) => <a key={key} href={'#' + sections[key]} aria-current={activeId === sections[key] ? 'location' : undefined}>
        <strong>{title}</strong><span>{detail}</span>
      </a>)}
    </nav>
    <section id={sections.price} aria-label="Price return">
      {quote.as_of.slice(0, 10) > lastClose.through_date ? <aside className="dow-price-snapshot" aria-label="Dow Jones intraday price">
        <strong>Dow intraday · {indexLevel.format(quote.price)} · {pct(quoteYtd)} YTD</strong>
        <span><time dateTime={quote.as_of}>{quoteTime}</time> · <a href={quote.source}>Yahoo Finance</a></span>
        <span>Last close on {lastClose.through_date}: {indexLevel.format(lastClose.close)} ({pct(lastClose.return_pct)} YTD). The annual chart and table use closing prices.</span>
      </aside> : <aside className="dow-price-snapshot" aria-label="Dow Jones closing price">
        <strong>Dow close · {indexLevel.format(lastClose.close)} · {pct(lastClose.return_pct)} YTD</strong>
        <span>Market close on <time dateTime={lastClose.through_date}>{lastClose.through_date}</time> · <a href={quote.source}>Yahoo Finance</a></span>
      </aside>}
      {children}
    </section>
    <AdjustedSection method="total" />
    <AdjustedSection method="real" />
    <DowDrawdown />
    <DowRecovery />
  </div>
}

import { annualThrough } from '../../research/annual-returns/calculations'
import { useState } from 'react'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import { formatReturn } from '../../research/annual-returns/pageShared'
import { sp500AnnualReturnsConfig } from '../../research/annual-returns/sp500'
import ArticlePrice from './ArticlePrice'
import './Sp500ReturnsOpening.css'

const date = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

export default function Sp500ReturnsOpening({ dataset }: { dataset: AnnualReturnsPageData }) {
  const [allYears, setAllYears] = useState(false)
  const { current_year: current, data, summary } = dataset
  const through = annualThrough(dataset)
  const years = data.filter(row => row.year <= summary.end_year).sort((a, b) => b.year - a.year)
  const rows = [
    ...(current ? [{ year: current.year, value: current.return_pct }] : []),
    ...(allYears ? years : years.slice(0, 5)),
  ]
  // Each bar uses the same percentage scale on both sides of zero.
  const limit = Math.max(1, ...rows.map(row => Math.abs(row.value)))

  return <div className="sp-opening">
    <header>
      <h1>{sp500AnnualReturnsConfig.seo.h1}</h1>
      {through && <time dateTime={through}>
        Market close · {date.format(new Date(through))}
      </time>}
    </header>
    <div className="sp-overview">
      <div className="sp-history">
        <div id="sp500-returns-by-year" className="sp-year-list" tabIndex={allYears ? 0 : undefined}
          role="region" aria-label="S&P 500 return history">
          <table aria-label="S&P 500 price returns by calendar year, excluding dividends">
            <thead><tr>
              <th scope="col">Year</th>
              <th scope="col">Price return</th>
            </tr></thead>
            <tbody>
              {rows.map(({ year, value }) => {
                const ytd = year === current?.year
                const size = Math.abs(value) * 50 / limit
                return <tr key={year} className={ytd ? 'sp-ytd' : undefined}>
                  <th scope="row">{year}{ytd && <> <span>YTD</span></>}</th>
                  <td className={value < 0 ? 'loss' : value > 0 ? 'gain' : undefined}>
                    <span className="sp-bar" aria-hidden="true">
                      <i style={{ left: (value < 0 ? 50 - size : 50) + '%', width: size + '%' }} />
                    </span>
                    {formatReturn(value)}
                  </td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        <small>Price returns exclude dividends.{allYears && ' Years before 1957 use predecessor indexes.'}</small>
        <nav aria-label="S&P 500 return research">
          <button type="button" aria-expanded={allYears} aria-controls="sp500-returns-by-year"
            onClick={() => setAllYears(value => !value)}>
            <span>{allYears ? 'Recent years' : <>All years<span className="sp-wide"> since {summary.start_year}</span></>}</span>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
          <a href="/sp-500-monthly-returns/">Monthly<span className="sp-wide">&nbsp;returns</span></a>
          <details onKeyDown={event => {
            if (event.key === 'Escape') {
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }
          }} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
          }}>
            <summary>More</summary>
            <div onClick={event => {
              if (event.target instanceof HTMLAnchorElement) event.currentTarget.closest('details')!.open = false
            }}>
              <a href="#sp500-annual-chart">Annual chart</a>
              <a href="#sp500-annual-returns">Price return table</a>
              <a href="#index-cumulative-comparison">Compare indexes</a>
              <a href="#sp500-dow-drawdown">Drawdowns</a>
              <a href="/average-stock-market-return/">Returns with dividends</a>
              <a href="/stock-market-correction-myth-and-reality/">Corrections</a>
            </div>
          </details>
        </nav>
      </div>
      <ArticlePrice symbol={sp500AnnualReturnsConfig.symbol} throughDate={through} />
    </div>
  </div>
}

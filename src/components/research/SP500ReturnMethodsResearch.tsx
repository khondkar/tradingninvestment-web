import { useEffect } from 'react'
import { CompactTables } from './TableDisclosure'
import { isReturnLink } from '../../research/market-returns/rollingEmbed'
import { InvestmentProvider } from '../../research/market-returns/Investment'
import MarketBoard from '../../research/market-returns/MarketBoard'
import { ArticleAuthorBio } from './AuthorBiography'
import ResearchShareButton from './ResearchShareButton'
import AnnualExplorer from '../../research/market-returns/AnnualExplorer'
import RollingReturns from '../../research/market-returns/RollingReturns'
import InflationStudy from '../../research/market-returns/InflationStudy'
import {
  annualFile, complete, date, end, headline, hook, nominal, pageUrl, pct, priceYtd, quote, real,
  reportMetadata, rollingFile,
} from '../../research/market-returns/report'
import './SP500ReturnMethodsResearch.css'
import WriterTools from '../../research/market-returns/WriterTools'
import VisualQuestions from '../../research/market-returns/VisualQuestions'
import { NasdaqDistribution } from './NasdaqDistribution'
import './NasdaqDistribution.css'
import '../../research/market-returns/Distribution.css'
import DowCharts from '../../research/market-returns/DowCharts'
import ChartArchive from '../../research/market-returns/ChartArchive'
import { MarketTools } from './MarketTools'
import Sections from '../../research/market-returns/Sections'
import '../../research/market-returns/Reading.css'
import '../../research/market-returns/Archive.css'
import '../../research/market-returns/Tables.css'

import HoldingResults from '../../research/market-returns/LossStudy'
import LostDecades from '../../research/market-returns/LostDecades'
import DividendStudy from '../../research/market-returns/DividendStudy'
import MissedDays from '../../research/market-returns/MissedDays'
import PeriodStudy from '../../research/market-returns/PeriodStudy'
import {trailingTable} from '../../research/market-returns/periodData'
const periods=trailingTable()
const annualPrices = complete.map(({year, price_return}) => ({year, value:price_return}))




const points = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const signed = (n: number, value: string) => (n > 0 ? '+' : n < 0 ? '−' : '') + value
const movement = (n: number) => n < 0 ? 'mr-minus' : n > 0 ? 'mr-up' : ''

function MarketClose() {
  const change = quote.close - quote.previous_close
  const percent = 100 * change / quote.previous_close
  return <aside id="sp-500-close" className="mr-close" aria-label="Latest S&P 500 close">
    <div>
      <a href="/sp-500-returns/">S&amp;P 500 close<svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16">
        <path d="M3 13 13 3M4 3h9v9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg></a>
      <time dateTime={quote.date}>{date(quote.date)}</time>
    </div>
    <div className="mr-close-level"><span>Index level</span><strong>{points(quote.close)}</strong></div>
    <div className="mr-close-prior">
      <span>Previous close</span>
      <strong title={date(quote.previous_date)}>{points(quote.previous_close)}</strong>
    </div>
    <div><span>Daily change</span>
      <strong className={movement(change)} title={'Previous close on ' + date(quote.previous_date) + ' · ' + points(quote.previous_close)}>
        {signed(change, points(Math.abs(change)))} <span className="mr-daily-pct">({signed(percent, pct(Math.abs(percent)))})</span>
      </strong>
    </div>
    {priceYtd != null && <div><span>YTD price return</span>
      <strong className={movement(priceYtd)}>{signed(priceYtd, pct(Math.abs(priceYtd)))}</strong>
    </div>}
  </aside>
}

function Methods() {
  return <section className="mr-section" id="methodology-sources-verification">
    <div className="mr-tag">Methodology and sources</div>
    <h2>What does the U.S. market series measure?</h2>
    <p>The <a href="https://www.spglobal.com/spdji/en/indices/equity/sp-500/">S&amp;P 500 launched on March 4, 1957</a>. TNI joins earlier U.S. equity reconstructions and large-company benchmarks to the modern index. Investors could not have bought today’s S&amp;P 500 in 1872. Small-company stocks and individual portfolios can produce different results.</p>
    <dl className="mr-sources">
      <div><dt>1872–1927</dt><dd>From <a href="https://shillerdata.com/">Robert Shiller’s monthly data</a>, TNI divides the annual dividend estimate by 12, adds it to each month’s average price and divides by the previous month’s average price. Multiplying those monthly factors gives the annual growth factor. Shiller’s historical consumer price series supplies inflation.</dd></div>
      <div><dt>1928–2022</dt><dd>TNI combines its annual large-cap price history with <a href="https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html">Aswath Damodaran’s NYU Stern series</a> for dividend-inclusive returns and inflation. The pre-launch segment uses predecessor data. Different inputs make the dividend comparison an estimate.</dd></div>
      <div><dt>2023–present</dt><dd>Yahoo Finance supplies closing levels for the S&amp;P 500 <a href="https://finance.yahoo.com/quote/%5EGSPC/">price index</a> and <a href="https://finance.yahoo.com/quote/%5ESP500TR/">total return index</a>. The daily change compares the two most recent closing levels of the price index. YTD price return uses the previous year’s final close. The <a href="https://fred.stlouisfed.org/series/CPIAUCNS">BLS CPI-U series via FRED</a> measures consumer prices without seasonal adjustment.</dd></div>
    </dl>
    <p>For complete years, the real return equals (1 + total return) ÷ (1 + inflation) − 1, with rates expressed as decimals. For a partial year, TNI matches the market close at the end of the latest available CPI month to that month’s inflation reading. Both start from the prior December.</p>
    <p>TNI compounds the published annual rates before rounding results for display. Rolling periods advance one year at a time and exclude YTD. The rolling return figures assume a single investment, full reinvestment for total returns and no fees, taxes or subsequent contributions. The savings, fee and retirement scenarios apply the cash flows shown on each chart. The historical ranges are not forecasts.</p>
    <p>Timing charts use daily <a href="https://finance.yahoo.com/quote/%5EGSPC/history/">S&amp;P 500 and predecessor index closes</a> from the TNI price archive. Monthly purchases use the last available trading close of each month. These price comparisons exclude dividends, taxes and trading costs. Other investor charts use the annual series above and explicitly label fees and withdrawals.</p>
    <div className="mr-downloads"><a download href={annualFile}>Annual data (CSV) ↓</a>
      <a download href={rollingFile}>Rolling returns (CSV) ↓</a>
      <a href="/research-license/">Research and data license</a></div>
  </section>
}

export default function SP500ReturnMethodsResearch() {
  useEffect(() => {
    // The site mounts a fresh React tree over the static article on first load.
    const target = location.hash.slice(1) || (isReturnLink() ? 'rolling-returns' : '')
    if (target) document.getElementById(target)?.scrollIntoView()
  }, [])
  return <InvestmentProvider><CompactTables.Provider value={true}><article className="mr-study">
    <Sections />
    <header className="mr-head">
      <div className="mr-tag mr-asof">Market data through <time dateTime={quote.date}>{date(quote.date)}</time></div>
      <h1>{headline} <span>— {hook}</span></h1>
      <div className="mr-byline">
        <span>By <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a></span>
        <span>Page updated <time dateTime={reportMetadata.updated}>{date(reportMetadata.updated)}</time></span>
        <ResearchShareButton title={reportMetadata.title} text={reportMetadata.description} url={pageUrl} />
      </div>
      <p>U.S. stocks averaged <strong>{pct(nominal.mean)} a year</strong> from {complete[0].year} to {end}. With dividends reinvested, they compounded at <strong>{pct(nominal.cagr)}</strong> a year, or <strong>{pct(real.cagr)} after inflation</strong>.</p>
      <MarketClose />
    </header>
    <RollingReturns />
    <div className="mr-app-links" data-no-chart-share="">
      <MarketTools ticker="SPY" detailed />
    </div>
    <MarketBoard />
    <PeriodStudy />
    <NasdaqDistribution index="us-market" method="price" rows={annualPrices} />
    <InflationStudy />
    <HoldingResults />
    <LostDecades />
    <AnnualExplorer />
    <DividendStudy periods={periods} />
    <MissedDays />
    <VisualQuestions />
    <ChartArchive />
    <DowCharts />
    <WriterTools />
    <Methods />
    <section className="mr-section" aria-labelledby="related-historical-research">
      <h2 id="related-historical-research">Compare the major U.S. indexes</h2>
      <div className="mr-links">
        <a href="/sp-500-returns/">S&amp;P 500 returns and drawdowns →</a>
        <a href="/stock-market-historical-returns/">Dow returns since 1921 →</a>
        <a href="/nasdaq-historical-annual-returns/">Nasdaq returns by year →</a>
        <a href="/sp-500-monthly-returns/">S&amp;P 500 monthly returns →</a>
        <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 years of Dow Jones history →</a>
        <a href="/stock-market-crash-of-1929/#dow-crash-chart">1929 Dow Jones crash chart →</a>
      </div>
    </section>
    <ArticleAuthorBio />
  </article></CompactTables.Provider></InvestmentProvider>
}

import { lazy, Suspense, useEffect } from 'react'
import MarketBoard from '../../research/market-returns/MarketBoard'
import { ArticleAuthorBio } from './AuthorBiography'
import ResearchShareButton from './ResearchShareButton'
import AnnualExplorer, { CurrentYear } from '../../research/market-returns/AnnualExplorer'
import RollingReturns from '../../research/market-returns/RollingReturns'
import { median, summarize } from '../../research/market-returns/math'
import {
  annualFile, complete, date, decadeSeries as tens, end, headline, hook, money, nominal, pageUrl, pct, price, priceYtd, quote, real,
  coverage, holdingResults, reportMetadata, returnQuestions, rollingFile, rows,
} from '../../research/market-returns/report'
import './SP500ReturnMethodsResearch.css'

const Dividends = lazy(() => import('../charts/DividendCompoundingExplorer'))
const periods = [...new Set([1, 2, 3, 5, 10, 15, 20, 30, 50, 100, 150, complete.length])]
  .filter(n => n <= complete.length)
  .map(n => {
    const data = complete.slice(-n)
    return {
      n, first: data[0].year, price: summarize(data, 'price_return'),
      total: summarize(data, 'total_return'), real: summarize(data, 'real_total_return'),
    }
  })
const lost = tens.filter(t => t.total_return < 0)
const realLosses = tens.filter(t => t.real_total_return < 0)
const positive = complete.filter(r => r.total_return > 0).length
const example = complete.find(r => r.year === 1994)!
const recent = periods.find(r => r.n === 10)!
const decades = [1911, 1929, 1965, 2000, recent.first].map(first => {
  const data = complete.filter(r => r.year >= first && r.year < first + 10)
  return { first, dollars: summarize(data,'total_return').multiple * 10000, real: summarize(data,'real_total_return').multiple * 10000 }
})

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

function PeriodTable() {
  return <section id="historical-return-summary" className="mr-section">
    <div id="sp500-chart-data" className="mr-period-title">
      <div className="mr-tag">Trailing returns</div>
      <a href={annualFile} download>Annual data (CSV) ↓</a>
    </div>
    <h2>Average stock market returns over the last 10, 20, 30 and 100 years</h2>
    <p>The {recent.first}–{end} period delivered <strong>{pct(recent.total.cagr)} a year</strong> with dividends reinvested. The median across all {tens.length} ten-year periods was <strong>{pct(median(tens.map(r => r.total_return)))}</strong> a year. The most recent decade is only one of the periods you could have held.</p>
    <p className="mr-note" id="period-key">All periods end in {end}, the last complete calendar year. The average is the arithmetic mean of yearly total returns. The other three columns are annual compound rates (CAGR).</p>
    <table className="mr-table mr-periods" aria-describedby="period-key">
      <thead><tr><th>Period</th><th>Average<small>with dividends</small></th><th>Price<small>only</small></th><th>Total<small>with dividends</small></th><th>Real<small>after inflation</small></th></tr></thead>
      <tbody>{periods.map(r => <tr key={r.n}>
        <th scope="row">{r.n === 1 ? '1 year' : r.n + ' years'}<small>{r.n === 1 ? end : r.first + '–' + end}</small></th>
        <td>{pct(r.total.mean)}</td><td>{pct(r.price.cagr)}</td>
        <td>{pct(r.total.cagr)}</td><td>{pct(r.real.cagr)}</td>
      </tr>)}</tbody>
    </table>
    <CurrentYear />
  </section>
}

function HoldingResults() {
  return <section className="mr-section" id="rolling-loss-history" aria-labelledby="holding-title">
    <div className="mr-tag">Holding periods · {coverage}</div>
    <h2 id="holding-title">How often did stocks lose money over 1 to 30 years?</h2>
    <p>A higher ending balance can still buy less. The first loss column counts periods when the balance fell. The second counts periods when it lost purchasing power. Both include reinvested dividends.</p>
    <table className="mr-table mr-periods mr-holding" aria-describedby="holding-method">
      <caption>U.S. stock returns across every complete holding period</caption>
      <thead><tr>
        <th scope="col">Years<small>held</small></th>
        <th scope="col">Median<small>total / year</small></th>
        <th scope="col">Losses<small>in dollars</small></th>
        <th scope="col">Losses<small>after inflation</small></th>
        <th scope="col">Worst real<small>per year</small></th>
      </tr></thead>
      <tbody>{holdingResults.map(r => <tr key={r.years}>
        <th scope="row">{r.years}</th>
        <td>{pct(r.medianTotal)}</td>
        <td>{r.nominalLosses} of {r.count}</td>
        <td>{r.realLosses} of {r.count}</td>
        <td>{pct(r.worstReal.real_total_return)}<small>{r.years === 1 ? r.worstReal.start : r.worstReal.start + '–' + r.worstReal.end}</small></td>
      </tr>)}</tbody>
    </table>
    <p className="mr-note" id="holding-method">Each period starts one January later than the previous one. Two consecutive ten-year periods share nine years, so the counts overlap. These historical frequencies cannot predict the next period.</p>
    <div className="mr-downloads"><a href="#rolling-returns">Explore the rolling returns chart ↑</a><a download href={rollingFile}>Download every period (CSV) ↓</a></div>
  </section>
}

function Decades() {
  return <section className="mr-section" id="lost-decades">
    <div className="mr-tag">The starting year matters</div>
    <h2>Which decades actually lost money?</h2>
    <p>Of the {tens.length} ten-year periods, <strong>{lost.length} lost money</strong> in dollars and <strong>{realLosses.length} lost purchasing power</strong>. Only {lost.filter(t => t.real_total_return < 0).length} lost on both measures. The distinction is clearest in two periods that started just 18 years apart.</p>
    <p>Invest $10,000 at the start of 1911 and the balance rises to {money(decades[0].dollars)} by the end of 1920. Yet consumer prices more than doubled. That larger balance could buy only <strong>{money(decades[0].real)}</strong> worth of goods at 1911 prices.</p>
    <p>Start in 1929 and the result flips. By the end of 1938, the balance had fallen to <strong>{money(decades[1].dollars)}</strong>. Prices for goods and services had fallen even further, so the account still bought slightly more than it did at the start.</p>
    <figure className="mr-examples">
      <figcaption>What $10,000 bought after ten years</figcaption>
      <div className="mr-legend"><span>Ending balance</span><span>In starting-year dollars</span></div>
      {decades.map(r => <div className="mr-pair" key={r.first}>
        <b>{r.first}–{r.first+9}</b>
        <div>{[r.dollars,r.real].map((v,i) => <div key={i}><i style={{width: (v / Math.max(...decades.flatMap(d => [d.dollars,d.real]))) * 100 + '%'}} />
          <span>{money(v)}</span></div>)}</div>
      </div>)}
      <small>All five examples include reinvested dividends. Each real balance uses the purchasing power of its own start year.</small>
    </figure>
    <details><summary>See every ten-year loss in dollars or purchasing power</summary>
      <table className="mr-table">
        <thead><tr><th>Years</th><th>Total CAGR</th><th>Real CAGR</th></tr></thead>
        <tbody>{tens.filter(t => t.total_return < 0 || t.real_total_return < 0).map(t =>
          <tr key={t.start}><th scope="row">{t.start}–{t.end}</th><td className={t.total_return < 0 ? 'mr-minus' : ''}>{pct(t.total_return)}</td>
            <td className={t.real_total_return < 0 ? 'mr-minus' : ''}>{pct(t.real_total_return)}</td></tr>)}</tbody>
      </table>
    </details>
    <p className="mr-note">A ten-year loss can span two calendar decades. Each period runs from January of the first year through December of the tenth. Consecutive starting years share nine years of data. A gain at the end can still hide a severe <a href="/sp-500-returns/">drawdown along the way</a>.</p>
  </section>
}

function DividendStudy() {
  return <section className="mr-section" id="dividends-and-compounding">
    <div className="mr-tag">Dividends and compounding</div>
    <h2>How much did reinvesting dividends change $10,000?</h2>
    <p>Over {recent.first}–{end}, price gains alone turned $10,000 into <strong>{money(recent.price.multiple*10000)}</strong>. Reinvesting dividends brought the ending balance to <strong>{money(recent.total.multiple*10000)}</strong>. The difference includes the returns on shares bought with earlier dividends.</p>
    <p>Across the full {complete.length}-year reconstruction, the same starting amount grew to {money(price.multiple*10000)} from prices alone and {money(nominal.multiple*10000)} with dividends reinvested. The gap represents {((1-price.multiple/nominal.multiple)*100).toFixed(1)}% of final wealth, including compounding. This is a historical model before taxes, costs and withdrawals.</p>
    <div className="mr-dividend">
      <Suspense fallback={<div className="mr-loading">Loading the compound growth chart…</div>}><Dividends data={rows} studyLayout /></Suspense>
    </div>
    <details><summary>Compare ending balances across all holding periods</summary>
      <p className="mr-note" id="dividend-return-table-description">Starting investment of $10,000. The gap equals the total-return balance minus the price-only balance. All periods end in {end}.</p>
      <div className="mr-wealth" role="region" aria-label="Dividend comparison" tabIndex={0}>
        <table className="mr-table" aria-describedby="dividend-return-table-description">
          <thead><tr><th>Years</th><th>Price only</th><th>With dividends</th><th>Gap</th><th>Share of balance</th></tr></thead>
          <tbody>{periods.map(r => <tr key={r.n}>
            <th scope="row">{r.n}</th><td>{money(10000*r.price.multiple)}</td><td>{money(10000*r.total.multiple)}</td>
            <td>{money(10000*(r.total.multiple-r.price.multiple))}</td><td>{pct(100*(1-r.price.multiple/r.total.multiple))}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
    <a className="mr-action" download href="/images/social/sp500-150-year-compounding.png">Download the long-term growth chart (PNG) ↓</a>
  </section>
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
    <p>TNI compounds the published annual rates before rounding results for display. Rolling periods advance one year at a time and exclude YTD. The calculations assume a single starting investment, full reinvestment for total returns and no fees, taxes or subsequent contributions. The historical ranges are not forecasts.</p>
    <div className="mr-downloads"><a download href={annualFile}>Annual data (CSV) ↓</a>
      <a download href={rollingFile}>Rolling returns (CSV) ↓</a>
      <a href="/research-license/">Research and data license</a></div>
  </section>
}

export default function SP500ReturnMethodsResearch() {
  useEffect(() => {
    // The site mounts a fresh React tree over the static article on first load.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  return <article className="mr-study">
    <header className="mr-head">
      <div className="mr-tag mr-asof">Market data through <time dateTime={quote.date}>{date(quote.date)}</time></div>
      <h1>{headline} <span>— {hook}</span></h1>
      <div className="mr-byline">
        <span>By <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a></span>
        <span>Page updated <time dateTime={reportMetadata.updated}>{date(reportMetadata.updated)}</time></span>
        <ResearchShareButton title={reportMetadata.title} text={reportMetadata.description} url={pageUrl} />
      </div>
      <p><strong>{pct(nominal.cagr)} a year</strong>, or <strong>{pct(real.cagr)} after inflation</strong>. That’s how fast U.S. stocks compounded with dividends reinvested over the last 150+ years ({coverage}). The arithmetic average was <strong>{pct(nominal.mean)} a year</strong>. All three figures use {complete.length} complete calendar years. Year-to-date returns are shown separately.</p>
      <MarketClose />
    </header>
    <RollingReturns />
    <MarketBoard />
    <PeriodTable />
    <section id="understanding-average-stock-market-return" className="mr-section">
      <div className="mr-tag">Reading the numbers</div>
      <h2>Why did {pct(nominal.mean)} average returns compound at {pct(nominal.cagr)}?</h2>
      <p>The arithmetic average gives each year equal weight. Compound annual growth rate (CAGR) measures the constant rate that would turn the starting balance into the ending balance. The difference matters because each year’s gain or loss acts on a different balance.</p>
      <p>Take $100. A 50% gain makes it $150. A 50% loss then leaves $75. The two returns average zero, yet the investment has lost a quarter of its value. The compound rate over those two years is −13.40% per year.</p>
      <p>In TNI’s series, {positive} of {complete.length} years were positive with dividends reinvested. The median year returned {pct(median(complete.map(r => r.total_return)))}. Prices alone compounded at {pct(price.cagr)} a year. These figures include reconstructed U.S. history before the S&amp;P 500 launched in 1957.</p>
      <aside className="mr-example"><h3>Was 1994 a good year for stocks?</h3>
        <p>Prices fell {pct(-example.price_return)}. Dividends turned that loss into a {pct(example.total_return)} gain. With inflation at {pct(example.inflation)}, the same investor lost {pct(-example.real_total_return)} in purchasing power.</p>
      </aside>
    </section>
    <HoldingResults />
    <Decades />
    <AnnualExplorer />
    <DividendStudy />
    <section className="mr-section" id="stock-return-questions" aria-labelledby="return-faq-heading">
      <div className="mr-tag">Questions and answers</div>
      <h2 id="return-faq-heading">U.S. stock market returns, dividends and inflation</h2>
      {returnQuestions.map(({ question, answer }) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}
    </section>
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
  </article>
}

import { useEffect } from 'react'
import { kamalResearchAuthor as author } from '../research/author'
import { januaryMedia as media, januaryPublication as publication, januaryImageAlt, januaryVideo, chapters } from '../research/january-2027/publication'
import monthlyCss from '../templates/MonthlyReturns.css?raw'
import articleCss from '../research/january-2027/article.css?raw'

const monthly = '/sp-500-monthly-returns/'
const lab = 'https://app.tradingninvestment.com/prediction-lab?ticker=SPY'
const news = 'https://app.tradingninvestment.com/live/news'

function Stat({ label, value, note, wide = false }: {label: string, value: string, note?: string, wide?: boolean}) {
  const color = value.startsWith('−') ? 'tni-value-negative' : value.startsWith('+') ? 'tni-value-positive' : undefined
  return <div className={wide ? 'tni-monthly-context-wide' : undefined}><span>{label}</span><strong className={color}>{value}</strong>{note && <small>{note}</small>}</div>
}

export default function January2027Outlook() {
  useEffect(() => {
    document.title = publication.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', publication.description)
  }, [])
  return <main className="tni-monthly-page jan-study"><style>{monthlyCss + articleCss}</style>
    <nav className="tni-monthly-breadcrumb" aria-label="Breadcrumb"><a href="/research/archive/">The Research Library</a><span>→</span><a href="/research/indexes/sp-500/">S&amp;P 500</a><span>→</span><strong>January outlook</strong></nav>
    <article><header className="tni-monthly-hero">
      <div className="tni-monthly-eyebrow">S&amp;P 500 RESEARCH · MONTHLY OUTLOOK</div>
      <h1>{publication.title}</h1>
      <p className="tni-monthly-lead">Your $100 grew to $102.76. Good call? That December, the fund you passed up would have left you with $111.07. You’d bought January’s winner. We compared the S&amp;P 500 ETF (SPY) and QQQ, which tracks the Nasdaq-100, across ten years with a setup like 2027’s. How often did the January lead hold?</p>
      <p className="jan-byline">By <a href={author.url} rel="author">{author.name}</a> · Published <time dateTime={publication.publishedAt}>December 3, 2026</time> · Forecast recorded December 2</p>
      <nav className="tni-monthly-research-nav" aria-label="Research tools"><a href={lab}>TNI Prediction Lab</a><a href={news}>TNI News Agent</a><a href="#watch-outlook">Watch the study</a><a href="#january-call">Our January SPY call</a></nav>
    </header>
    <section className="body-section jan-first"><h2>What happened if you bought January’s winner?</h2>
      <p>Each column starts with a year like the one heading into 2027. By the prior November close, U.S. small-cap value stocks had outperformed small-cap growth stocks for the year to date. The upper row shows which fund won the following January. Read down to see which one won the remaining eleven months.</p>
      <figure><picture><source media="(max-width: 650px)" srcSet={media+'january-leaders-mobile.png'} /><img src={publication.image} width="1200" height="630" alt={januaryImageAlt} /></picture><figcaption>Green is SPY. Purple is QQQ. Each cell names the fund with the higher price return over that window. <a href={media+'spy-qqq-january.csv'} download>Get the returns for all ten years (CSV)</a>.</figcaption></figure>
      <p><strong>In 2006, QQQ gained 3.93% in January to SPY’s 2.40%.</strong> Buy QQQ at the January close and your $100 would have grown to $102.76 by December. Buy SPY at the same close and you would have finished with $111.07. The early lead pointed you toward the fund that earned $8.31 less.</p>
      <p>January’s winner finished first for the <strong>full calendar year in 8 of 10 cases</strong>. But someone buying at January’s close couldn’t collect January’s gains. Starting both funds at $100 at that close, the January winner beat the other fund over <strong>February through December in 7 of 10</strong>.</p>
      <p>Look at 2005. SPY beat QQQ in January and still won the full year. Yet someone who bought at January’s close would have ended December with $105.37 in SPY or $108.05 in QQQ. That one year explains why the two counts differ.</p>
      <div className="table-wrap"><table><caption>When the January leader lost the next eleven months</caption><thead><tr><th>Year</th><th>January leader</th><th>$100 in SPY at the January close</th><th>$100 in QQQ at the January close</th></tr></thead><tbody>
        <tr><th>2005</th><td>SPY</td><td>$105.37</td><td>$108.05</td></tr>
        <tr><th>2006</th><td>QQQ</td><td>$111.07</td><td>$102.76</td></tr>
        <tr><th>2013</th><td>SPY</td><td>$123.37</td><td>$131.54</td></tr>
      </tbody></table></div>
    </section>
    <section className="body-section" id="watch-outlook"><h2>Watch the original SPY vs. XLK test</h2>
      <p>The video compares SPY with XLK, the S&amp;P 500 technology sector fund. Its January leader also won the next eleven months in nine of the ten years. The article tests QQQ over the same dates. QQQ tracks the Nasdaq-100, which includes companies outside technology. <a href="https://www.invesco.com/qqq-etf/en/about.html">What QQQ holds</a> · <a href={media+'january-leadership.csv'} download>Original XLK results (CSV)</a>.</p>
      <iframe className="jan-player" title={januaryVideo.title} name="january-study-player" src={januaryVideo.embed} width="960" height="540" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      <p className="jan-video-links"><a href={januaryVideo.watch}>Watch the full 8:05 video</a> · <a href="https://www.youtube.com/@TNIMarketIntelligence">Subscribe to TNI Market Intelligence</a></p>
      <details className="jan-chapters"><summary>Jump to a chapter</summary>
        <ol>{chapters.map(([start, title]) => <li key={start}><a target="january-study-player" href={januaryVideo.embed+'?start='+start+'&autoplay=1'} onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          document.getElementById('watch-outlook')?.scrollIntoView({ block: 'start' })
        }}><time>{Math.floor(start / 60)}:{String(start % 60).padStart(2, '0')}</time>{title}</a></li>)}</ol>
      </details>
    </section>
    <section className="body-section"><h2>How did $105.89 turn into $97.26 in the same January?</h2>
      <p>January 2003 was one of just two losing post-midterm Januaries in our S&amp;P 500 sample. Halfway through it, you might have guessed it would be one of the winners. A $100 investment at the December close reached $105.89 on January 14. The index had gained 5.89% in two weeks.</p>
      <figure><img src={media+'january-2003-path.png'} width="1100" height="590" loading="lazy" alt="One hundred dollars rose to $105.89 on January 14, dropped below $100 on January 22 and closed at $97.26 on January 31."/><figcaption>Daily S&amp;P 500 closing prices indexed to $100 on December 31, 2002. <a href={media+'january-2003-closes.csv'} download>Download the daily values (CSV)</a>.</figcaption></figure>
      <p>On January 22 the investment slipped below $100. At its January 30 low it was worth $96.00, a 9.34% drop from the midmonth peak. It closed the month at $97.26. The investor who bought in December saw a 2.74% monthly loss. The investor who bought on January 14 lived through a much steeper fall.</p>
      <p>Across all 99 Januaries, the S&amp;P 500 averaged a 1.21% gain by month-end. During those same months, the deepest drop from a closing high averaged 4.09%. Both measures describe what it felt like to hold the index. <a href={monthly}>Explore the S&amp;P 500 monthly return history</a>.</p>
    </section>
    <section className="tni-current-month-card" aria-label="January return card">
      <div><span className="tni-card-label">FORECAST MONTH</span><h2>January 2027 return</h2><p>First scheduled session January 4 · Last scheduled session January 29</p></div>
      <strong>MTD pending</strong>
      <div className="tni-current-month-history">
        <Stat label="Historical January average" value="+1.21%"/><Stat label="Historically positive" value="62.63%" note="62 up"/>
        <Stat label="Historically negative" value="37.37%" note="37 down"/><Stat label="Completed Januaries" value="99" note="1928–2026"/>
      </div>
    </section>
    <section className="tni-monthly-context-grid" aria-label="January return and risk context">
      <section className="tni-monthly-context-card"><header className="tni-monthly-context-header"><div><span className="tni-card-label">RETURN CONTEXT</span><h2>January vs. history</h2><p>Price return from the December close to the January close.</p></div></header>
        <div className="tni-monthly-context-stats">
          <Stat label="Historical median" value="+1.55%"/><Stat label="January 2027 percentile" value="Pending"/>
          <Stat label="Best January" value="+13.18%" note="1987"/><Stat label="Worst January" value="−8.57%" note="2009"/>
          <Stat label="Typical historical range" value="−5.06% to +6.61%" note="10th to 90th percentile across 99 Januaries" wide/>
        </div>
        <div className="tni-monthly-context-action"><a href={media+'return-card.png'} download>Download January return card</a></div>
      </section>
      <section className="tni-monthly-context-card"><header className="tni-monthly-context-header"><div><span className="tni-card-label">RISK CONTEXT</span><h2>January downside risk</h2><p>How far the index fell inside the month.</p></div></header>
        <div className="tni-monthly-context-stats">
          <Stat label="2027 max closing drawdown" value="Pending"/><Stat label="2027 intraday adverse excursion" value="Pending"/>
          <Stat label="Historical median drawdown" value="−3.37%"/><Stat label="Historical average drawdown" value="−4.09%"/>
          <Stat label="Worst January closing drawdown" value="−13.85%" note="2009 · closing peak to subsequent closing low" wide/>
          <Stat label="Median intraday adverse excursion" value="−1.84%"/><Stat label="Worst intraday adverse excursion" value="−13.51%" note="2008 · measured from the prior December close"/>
        </div>
        <div className="tni-monthly-context-action"><a href={media+'risk-card.png'} download>Download January risk card</a></div>
      </section>
    </section>
    <section className="body-section"><h2>Which January follows the midterms?</h2>
      <p>January 2027 is the first January after the 2026 midterm elections. The S&amp;P 500 rose in 17 of the 19 comparable Januaries since 1950. The two exceptions were 2003 (−2.74%) and 2015 (−3.10%). The sample for January 2028 belongs to a different column of the presidential cycle.</p>
      <div className="table-wrap"><table><thead><tr><th>January sample since 1950</th><th>Up / down</th><th>Up rate</th><th>Average</th><th>Median</th></tr></thead><tbody>
        <tr><th>All Januaries</th><td>47 / 30</td><td>61.0%</td><td>+1.08%</td><td>+1.56%</td></tr>
        <tr><th>Entering year three · 2027 setup</th><td>17 / 2</td><td>89.5%</td><td>+4.23%</td><td>+4.05%</td></tr>
        <tr><th>All other cycle years</th><td>30 / 28</td><td>51.7%</td><td>+0.05%</td><td>+0.36%</td></tr>
        <tr><th>Entering year four · 2028 setup</th><td>10 / 9</td><td>52.6%</td><td>+0.22%</td><td>+1.56%</td></tr>
      </tbody></table></div>
      <figure><img loading="lazy" src={media+'january-year-three-returns.png'} alt="The 19 third-year January returns, with losses in 2003 and 2015 and the strongest gains in 1975 and 1987."/><figcaption>Each bar is one January. Year four is included in the “all other cycle years” row. The table has a 1950 start date. The return and risk cards above use the longer 1928 history.</figcaption></figure>
      <p>The first ten third-year Januaries all rose. Seven of the next nine rose. The average gain across all 19 was +4.23%, helped by rallies of 12.28% in 1975 and 13.18% in 1987. Even with those two removed, the other 17 averaged +3.23%. Nineteen observations leave considerable uncertainty about the next one.</p>
    </section>
    <section className="body-section"><h2>Who led the bounce, and who held up through the selloff?</h2>
      <p>Put $100 in each market at the November 20 close. By December 1, Nasdaq Composite price exposure was worth $109.65, IWM was worth $107.37, and SPY was worth $107.14. Move the starting line to October 30 and all three finished below $100. Small caps held up best.</p>
      <div className="table-wrap"><table><thead><tr><th>Market</th><th>Nov 20–Dec 1</th><th>Oct 30–Dec 1</th><th>Oct 30–Dec 1 ratio change vs. SPY</th></tr></thead><tbody>
        <tr><th>SPY · S&amp;P 500 ETF</th><td>+7.14%</td><td>−2.21%</td><td>0.00% (baseline)</td></tr>
        <tr><th>Nasdaq Composite</th><td>+9.65%</td><td>−2.50%</td><td>−0.30%</td></tr>
        <tr><th>IWM · Russell 2000 ETF</th><td>+7.37%</td><td>−1.36%</td><td>+0.86%</td></tr>
      </tbody></table></div>
      <p>Relative strength here means the change in each market’s closing-price ratio to SPY. All three use identical trading dates and exclude dividends. For comparison, the S&amp;P 500 price index itself gained 7.15% in the rebound and lost 2.32% over the longer window.</p>
      <p>What about January itself? Across the same 55 Januaries from 1972 through 2026, the Nasdaq rose in 37 and averaged +2.47%. The S&amp;P 500 rose in 33 and averaged +1.19%. The longer 99-January S&amp;P average on the return card is +1.21%. <a href="/nasdaq-monthly-returns/">Explore Nasdaq Composite monthly returns.</a></p>
    </section>
    <section className="body-section"><h2>Russell 2000 value led by six points. Did it also lead the bounce?</h2>
      <p>Start both Russell 2000 funds at $100 on December 1, 2025. At the June 30 close, $100 in value was worth $122.19. Growth was worth $122.24. Seven months of holding two different portfolios had separated the investors by a nickel. By December 1, 2026, the iShares Russell 2000 Value ETF (IWN) had reached $115.24 while the iShares Russell 2000 Growth ETF (IWO) finished at $109.12. Value won the full year by 6.11 percentage points using unrounded returns.</p>
      <figure><img loading="lazy" src={media+'russell-value-growth.png'} alt="A $100 start on December 1, 2025 ended a year later at $115.24 for Russell 2000 Value and $109.12 for Russell 2000 Growth. In June they were five cents apart."/><figcaption>Both lines use the same scale and all 252 shared closing prices. Price returns exclude distributions. The calendar-year-to-date comparison in the table starts one month later.</figcaption></figure>
      <div className="table-wrap"><table><thead><tr><th>Closing-price window</th><th>IWN · value</th><th>IWO · growth</th><th>Value minus growth</th></tr></thead><tbody>
        <tr><th>Dec 1, 2025–Dec 1, 2026</th><td>+15.24%</td><td>+9.12%</td><td>+6.11 pp</td></tr>
        <tr><th>2026 through Dec 1</th><td>+15.12%</td><td>+8.88%</td><td>+6.24 pp</td></tr>
        <tr><th>October 30–December 1</th><td>−2.78%</td><td>−0.02%</td><td>−2.76 pp</td></tr>
        <tr><th>November 20–December 1</th><td>+4.83%</td><td>+9.75%</td><td>−4.92 pp</td></tr>
      </tbody></table></div>
      <p>Did a six-point win for small-cap value translate into a big win for SPY over QQQ? A $100 investment in SPY grew to $108.64 over those same twelve months. QQQ finished at $108.56. Eight cents separated them.</p>
      <h3>Did small-cap value leadership favor SPY or QQQ?</h3>
      <p>We compared IWN and IWO from the previous December close through the final November close. When IWN led, we recorded which fund, SPY or QQQ, performed better the following January and over the full calendar year. November 2026 qualified with a 7.18-point value lead. The January 2027 outcome is still open.</p>
      <div className="table-wrap"><table><thead><tr><th>When did SPY beat QQQ?</th><th>After value led through November</th><th>All available years</th></tr></thead><tbody>
        <tr><th>Following January</th><td>4 of 10</td><td>10 of 25</td></tr>
        <tr><th>Following full calendar year</th><td>4 of 10</td><td>7 of 24</td></tr>
      </tbody></table></div>
      <p>The first qualifying signal was in November 2001. We have 25 completed January comparisons and 24 completed full calendar years across all signals. In the ten qualifying full years, QQQ beat SPY six times. That comparison asks which fund won overall. The seven-of-ten result above asks what happened <em>after</em> an investor could see January’s winner.</p>
      <p><a href={media+'russell-full-year.csv'} download>Daily fund closes, including SPY and QQQ (CSV)</a> · <a href={media+'russell-comparison.csv'} download>Returns by window (CSV)</a> · <a href={media+'spy-qqq-all-signals.csv'} download>All SPY–QQQ January signals, closing prices and outcomes (CSV)</a>.</p>
    </section>
    <section className="body-section"><h2>Does the TNI model see the same strength?</h2>
      <p>At 1:59 p.m. Eastern on December 2, the Prediction Lab rated SPY a BUY. The quant and news readings agreed, and the Risk Agent rated the signal low risk. The Nasdaq and small-cap funds drew less support.</p>
      <div className="table-wrap"><table><thead><tr><th>ETF</th><th>Quant</th><th>Risk</th><th>News</th><th>Final call</th></tr></thead><tbody>
        <tr><th>SPY</th><td>BUY</td><td>Low</td><td>Positive</td><td><b>BUY</b></td></tr>
        <tr><th>QQQ</th><td>BUY</td><td>Moderate</td><td>Neutral</td><td>HOLD</td></tr>
        <tr><th>IWM</th><td>HOLD</td><td>Moderate</td><td>Neutral</td><td>HOLD</td></tr>
      </tbody></table></div>
      <p>The signals cover 15 trading days in December. They describe how the market is entering the forecast period. A fresh reading near year-end will tell us whether that support lasted. <a href={lab}>Open the TNI Prediction Lab.</a></p>
    </section>
    <section className="body-section"><h2>SPY recovered two moving averages. What was still overhead?</h2>
      <figure><img src={media+'spy-december-candles.png'} width="1200" height="430" loading="lazy" alt="Daily SPY candles ending December 1, 2026. The ETF closed at $739.05 with the 50-day moving average still above it at $755.94."/><figcaption>The SPY chart from the video. On December 1 the ETF needed a $16.89 gain, about 2.29%, to reach its 50-day average.</figcaption></figure>
      <p>The S&amp;P 500 closed December 1 at 7,404.20, up 7.15% from its November 20 close. It reclaimed the 20-day average at 7,383.34 and the 200-day average at 7,359.67. The 50-day average at 7,582.40 still stood 2.41% above the index.</p>
      <figure><img src={media+'sp500-technical-levels.png'} loading="lazy" alt="The S&P 500 closed above its 20- and 200-day moving averages on December 1 and below its 50-day average."/><figcaption>The index stood only 0.61% above its 200-day average. Moving averages change with each new close.</figcaption></figure>
      <p>Twenty-day realized volatility was 32.2% annualized. That measures the size of recent market swings. The Lab’s “low risk” label rates its particular SPY signal. Both observations can hold on the same day.</p>
    </section>
    <section className="body-section" id="january-call"><h2>What would change our January SPY call?</h2>
      <p>A sustained move above the 50-day average would strengthen the case for a positive January, particularly if QQQ or IWM also earns a BUY. A close below both the 200-day average and November’s closing level of 7,344.73 would weaken it.</p>
      <p>The ETF in the video has its own price scale. SPY closed December 1 at $739.05, above its 20-day average of $736.48 and 200-day average of $733.89, with the 50-day overhead at $755.94. SPY uses its own December 31 closing price as the benchmark.</p>
      <p className="call"><strong>We expect SPY to finish January higher, with modest conviction.</strong> The calendar supports that call. QQQ beat SPY in six of the ten qualifying full years. That ranking alone tells us little about whether SPY itself will rise this January. Compare SPY’s December 31, 2026 close with its January 29, 2027 close. A higher January finish counts as a win, a lower finish a miss, and an unchanged close is flat.</p>
    </section>
    <section className="body-section method"><h2>Sources and method</h2>
      <p>The January return and drawdown series comes from <a href={monthly}>TNI’s S&amp;P 500 Monthly Returns</a>. Each observation runs from the previous December’s final close to January’s final close and excludes dividends. The series uses predecessor-index history before 1957. Election-cycle years follow the regular four-year calendar, including presidential successions.</p>
      <p>For each January, we track the highest close so far, starting with December’s final close, and measure the deepest fall from that running high. Intraday adverse excursion compares the lowest available daily low with the December close. Historical daily low coverage varies in the early years. The forecast and cards are dated December 2, 2026. January 2027 had yet to trade.</p>
      <p>For SPY and QQQ, we used the daily closing price on the final trading session of each December and January. Returns are split-adjusted and exclude dividends, trading costs and taxes. We divided the ending close by the opening close for each holding period. <a href="https://finance.yahoo.com/quote/QQQ/history/">QQQ price history</a> · <a href="https://finance.yahoo.com/quote/SPY/history/">SPY price history</a>. Each $100 example assumes a fractional investment at the closing price. We selected the ten years by the prior November’s small-cap returns. They are one historical sample, and several observations occurred in adjacent years. <a href="https://www.statmuse.com/money/ask/s-and-p-500-value-in-january-2003">January 2003 daily index closes</a>.</p>
      <p>Moving averages use daily closes. Realized volatility uses the sample standard deviation of the latest 20 daily log returns multiplied by the square root of 252. <a href="https://finance.yahoo.com/quote/%5EGSPC/history/">Daily index history</a> · <a href={media+'january-history.csv'} download>Download all 99 January observations (CSV)</a> · <a href="/sp-500-2027-bull-case/">Read the separate full-year 2027 study</a>.</p>
    </section>
  </article></main>
}

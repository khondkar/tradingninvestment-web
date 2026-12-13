import { useEffect } from 'react'
import { paydayPublication } from '../research/tqqq-payday/publication'
import { kamalResearchAuthor } from '../research/author'
import { backtestPublication, backtestSearchTitle, backtestVideo } from '../research/qqq-qld-tqqq/publication'
import { Chart, Finish, CrashComparison, RiskTable, SummaryBars, media, years } from '../research/qqq-qld-tqqq/Charts'
import css from '../research/qqq-qld-tqqq/article.css?raw'

const lab = 'https://app.tradingninvestment.com/prediction-lab'
const news = 'https://app.tradingninvestment.com/live/news'

export default function QqqQldTqqqBacktestPage() {
  useEffect(() => {
    document.title = backtestSearchTitle
    const tags = document.head.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]')
    tags.forEach(tag => tag.setAttribute('content', backtestPublication.description))
    if (import.meta.env.DEV) {
      document.head.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach(tag => tag.setAttribute('content', backtestSearchTitle))
      const image = new URL(backtestPublication.image, window.location.origin).href
      document.head.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach(tag => tag.setAttribute('content', image))
    }
  }, [])
  return <main className="bt-study"><style>{css}</style><article>
    <header className="bt-head">
      <a href="/research/archive/">The Research Library</a><span> / ETF backtests</span>
      <h1>{backtestPublication.title}</h1>
      <p className="bt-dek">A $12,000 investment in TQQQ reached $438,719, then slipped to $285,705 by the final close. Start five years later and the same buy-and-hold strategy finishes eighth out of eight. What changed?</p>
      <p>See the <a href="/qqq-returns/">QQQ yearly returns</a> and <a href="/tqqq-returns/">TQQQ yearly returns</a> for the fund performance behind these account balances.</p>
      <p className="bt-byline">By <a href={kamalResearchAuthor.url} rel="author">{kamalResearchAuthor.name}</a> · <time dateTime="2026-12-01">December 1, 2026</time> · Market data through November 10, 2026</p>
    </header>
    <figure className="bt-cover"><a href={media+'/scorecard.svg'} aria-label="Open the full-size 40-backtest chart"><img src={backtestPublication.image} width="1200" height="630" alt="Eight strategies across five holding periods. QQQ buy and hold won one year. TQQQ buy and hold won two, three and ten years. Monthly TQQQ won five years."/></a><figcaption>Read down a column to compare equal starting budgets. Each highlighted cell is that period’s winner. <a href={media+'/scorecard.svg'}>Open full-size chart</a>.</figcaption></figure>
    <figure className="bt-video" id="study-video">
      <iframe
        src={backtestVideo.embedUrl}
        title={backtestVideo.name}
        width="960" height="540" loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <figcaption><a href={backtestVideo.url}>Watch the 40-backtest study on YouTube ↗</a></figcaption>
    </figure>
    <p>Our <a href="/qqq-vs-tqqq-dca-vs-buy-and-hold/">original QQQ versus TQQQ study</a> left a question open. Could QLD, with twice the daily Nasdaq-100 exposure, beat the triple-leveraged fund over several years? At five years, buying QLD once beat buying TQQQ once. Yet the investor who finished first still owned TQQQ. The difference was when the money went in.</p>
    <p className="bt-links"><a href={paydayPublication.path}>Part 2 · Monthly vs 20% dip vs 200-day SMA →</a><a href={lab}>TNI Prediction Lab ↗</a><a href={news}>TNI News Agent ↗</a></p>
    <Chart id="year-10" title="Follow the orange line from $12,000" caption="Ten years of daily closing balances. Solid lines bought once. Dashed lines bought monthly. Select the June peak, then the final close to see how much of the gain disappeared." moments={[['2021-11-19','Pre-crash high'],['2022-12-28','Crash low'],['2026-06-02','June peak'],['2026-11-10','Final close']]}/>
    <section id="method"><h2>What did each investor buy?</h2>
      <p>Start each account with the full budget in cash. One investor buys at the first November trading close and holds. The other invests $100 at the close of the first trading day of each month. Whatever is still in cash counts toward the account balance and earns zero here.</p>
      <p>Give each investor four choices: QQQ, QLD, TQQQ or an equal split between QQQ and QLD. For the split, each $100 purchase buys $50 of each fund. We leave those shares alone afterwards, so the weights can drift. Four portfolios, two schedules and five starting dates give us 40 outcomes.</p>
      <p>The one-year budget is $1,200. For two, three, five and ten years it is $2,400, $3,600, $6,000 and $12,000. Every account ends at the November 10, 2026 close. The investor who bought monthly used the last $100 in October 2026.</p>
    </section>
    <nav className="bt-jump" aria-label="Backtest sections">{years.map(n=><a key={n} href={'#year-'+n}>{n} {n===1?'year':'years'}</a>)}<a href="#scorecard">Final scorecard</a></nav>
    <section id="year-1"><h2>One year. Would you keep the June leader?</h2>
      <p>Imagine opening your account on June 2. The $1,200 you put into TQQQ on November 3, 2025 is worth $1,775. QQQ has reached just $1,420. If you had to pick one for the remaining five months, which line would you follow?</p>
      <Chart id="year-1" title="The June leader finished seventh" caption="The dot follows TQQQ bought once. From June 2 to the final close it lost about 35%. QQQ bought once gave back about 9% over those same dates." moments={[['2026-06-02','Freeze at the June high'],['2026-11-10','Reveal the finish']]}/>
      <p>TQQQ ended at $1,156, below the original deposit. QQQ held on to enough of its gain to finish first. Splitting the purchase between QQQ and QLD came within $20 of the winner.</p><Finish n={1}/>
    </section>
    <section id="year-2"><h2>Two years. Does the first one back to even win?</h2>
      <p>Start with $2,400 in November 2024. At the April 8, 2025 close, the TQQQ lump sum was down to $1,325. The monthly account still held $2,123, including cash. Watch those two accounts approach their starting line again.</p>
      <Chart id="break-even" title="The race back to $2,400" caption="On May 14 the monthly TQQQ account cleared its starting budget by $7. The lump sum was $4 short. On May 15 both accounts were above $2,400." moments={[['2025-04-08','April selloff'],['2025-05-14','May 14'],['2025-05-15','One session later']]}/>
      <Chart id="year-2" title="What happened after the recovery?" caption="Extend the view through November 2026. Monthly TQQQ, the earlier of the two to recover in May, finished fifth. The solid TQQQ line carried the full budget through the subsequent rally."/>
      <Finish n={2}/>
    </section>
    <section id="year-3"><h2>Three years. Could monthly TQQQ protect a $366 lead?</h2>
      <p>Skip ahead to October 6, 2026. The monthly TQQQ buyer had $8,158. The investor who bought ordinary QQQ once had $7,792. With only five weeks left, the leveraged fund looked like the easy pick in this two-account race.</p>
      <Chart id="last-month" title="Five weeks to reverse the result" caption="QQQ finished at $6,921 against $5,476 for monthly TQQQ. A $366 deficit became a $1,445 advantage for QQQ." moments={[['2026-10-06','October lead'],['2026-11-10','November finish']]}/>
      <Chart id="year-3" title="Who won when all eight accounts counted?" caption="The head-to-head reversal decided fourth and fifth place. Meanwhile a $3,600 TQQQ lump sum finished at $12,204, first overall."/>
      <Finish n={3}/>
      <h3>Could you build your own QLD with half QQQ and half TQQQ?</h3>
      <p>For this separate experiment, put $1,800 in QQQ and $1,800 in TQQQ. Compare that with putting all $3,600 in QLD. Both start with roughly twice the daily index exposure. As the faster-growing TQQQ leg takes up more of the mix, that exposure changes.</p>
      <Chart id="alternative-mix" title="Three ways to start near twice the exposure" caption="QLD finished at $9,711. The untouched QQQ/TQQQ mix finished at $9,563, about $149 behind before rounding. Resetting to 50/50 each November produced $9,477. The regular QQQ/QLD split in the main study finished at $8,316."/>
    </section>
    <aside className="bt-reading"><h3>What kind of market did these investors enter?</h3><p>Use the <a href="/sp-500-monthly-returns/">S&amp;P 500 monthly returns</a> as a broad-market benchmark. For a historical stress test, see the <a href="/ai-chip-stocks-vs-dot-com-crash/">Nasdaq-100 and semiconductor drawdowns during the dot-com crash</a>.</p></aside>
    <section id="year-5"><h2>Five years. How much of that $5,286 was actually in TQQQ?</h2>
      <p>Start this test on November 1, 2021, just before the bear market. By December 30, 2022 the $6,000 lump sum was worth $1,332. The monthly account showed $5,286. Open the account and only <strong>$686</strong> was in TQQQ shares. The other <strong>$4,600</strong> was still cash.</p>
      <Chart id="cash" title="Open the monthly account and follow the cash" caption="Fourteen purchases had used $1,400 by the end of 2022. Those shares had fallen to $686. The remaining cash funded later purchases as the fund recovered." moments={[['2022-12-30','Open the account'],['2026-10-01','Last monthly buy']]}/>
      <Chart id="year-5" title="One fund took first and last place" caption="Monthly TQQQ ended at $14,206. Buying TQQQ once ended at $9,109. QLD monthly was the runner-up. For unleveraged QQQ, buying once still came out ahead."/>
      <Finish n={5}/>
    </section>
    <section id="year-10"><div className="bt-chapter"><span>Part 2</span><h2>Ten years. Could you have held through the crash?</h2></div>
      <p>Return to the $12,000 TQQQ account from the opening chart. It had grown to $212,759 by November 19, 2021. On December 28, 2022 it was worth $39,020. An investor looking at that statement had just seen roughly $174,000 disappear. The eventual $285,705 finish was still nearly four years away.</p>
      <Chart id="recovery" title="Start with $100 at the November 2021 peak" caption="QLD and TQQQ shared a November 19 peak. Near the 2022 low, $100 had become about $36 in QLD and $18 in TQQQ. When QLD recovered on May 24, 2024, TQQQ was still at $75.70. TQQQ recovered on December 4." moments={[['2022-12-28','At the bottom'],['2024-05-24','When QLD recovered'],['2024-12-04','When TQQQ recovered']]}/>
      <h3>Would the split have saved half your peak balance?</h3>
      <p>It came close. A $100 slice of the QQQ/QLD buy-and-hold account’s peak fell to $44.54. That called for a 125% gain to get back to even. For the TQQQ lump sum, the required gain was 445%. That difference helps explain why the split recovered in March 2024 and TQQQ took until December.</p>
      <Chart id="drawdown" title="How far underwater was each account?" caption="Zero marks an account’s own previous high. At the final close, the QQQ/QLD lump sum was still 19.5% below its record. TQQQ was 34.9% below its record and still led the decade." moments={[['2022-12-28','2022 trough'],['2024-03-01','Split recovery'],['2026-11-10','Final drawdown']]}/>
      <CrashComparison/>
      <RiskTable/>
      <p>The split bought monthly fell 42.2% and recovered on January 23, 2024. Cash awaiting investment cushioned that decline. Among the three funds bought outright, QQQ had the shallowest worst drawdown at 35.1%, followed by QLD at 63.7% and TQQQ at 81.7%.</p>
      <p>At the finish, QQQ bought once was worth $74,624, QLD $184,478 and TQQQ $285,705. The ten-year result rewards the investor who held through 1,111 calendar days from TQQQ’s pre-crash peak to recovery.</p><Finish n={10}/>
    </section>
    <section><h2>When did monthly buying help the 50/50 investor?</h2>
      <p>Buying the QQQ/QLD split once beat buying it monthly in four of the five windows. The November 2021 entry was the exception. Monthly buying finished at $11,076 against $10,966 for buying once, a difference of $109 before rounding. That was a much narrower decision than the $5,098 gap between the two TQQQ schedules.</p>
      <SummaryBars split/>
    </section>
    <section id="scorecard"><h2>The final scorecard</h2>
      <SummaryBars/>
      <p><strong>QQQ buy and hold won one year. TQQQ buy and hold won two, three and ten years. TQQQ monthly won five years.</strong> QLD placed second in every multi-year window, and the QQQ/QLD lump sum came second in the one-year test. Buying monthly made the biggest difference when the full TQQQ purchase landed just before the 2022 selloff.</p>
      <p>So was TQQQ a short-term trade? Its objective is three times the Nasdaq-100’s <em>daily</em> move, before fees and expenses. Over longer stretches, daily gains and losses compound from a changing base. This decade produced an extraordinary gain and an 82% drawdown along the way. Which figure would have determined how long you actually held?</p>
      <p className="bt-links"><a href={media+'/40-backtest-results.csv'} download>Download all 40 results (CSV)</a><a href={backtestVideo.url}>Watch the study ↗</a></p>
    </section>
    <section className="bt-notes"><h2>Data and calculation notes</h2>
      <p>We use <a href="/data/tqqq-qld-qqq-comparison.csv">daily adjusted closing prices</a> from the site’s Yahoo Finance snapshot, which account for splits and distributions. Purchases use fractional shares at the adjusted close. The simulation excludes taxes, commissions, slippage and interest on cash. Fund-level fees are reflected in historical prices. The separate QQQ/TQQQ rebalancing experiment falls outside the 40 results.</p>
      <p>Return equals ending account value divided by the original budget, minus one. Percentages are cumulative. A drawdown is the fall from an account’s own previous closing high. Recovery is the first subsequent close at or above that high. Dollar balances and margins are rounded independently. The five overlapping windows share one finish date, so they cannot establish how often a strategy wins across different market cycles. Staging money already available also differs from investing each new paycheck.</p>
      <p>Fund objectives: <a href="https://www.invesco.com/qqq-etf/en/home.html">Invesco QQQ</a>, <a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/qld">ProShares QLD</a> and <a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq">ProShares TQQQ</a>. This historical study is for educational purposes only and does not provide investment advice.</p>
    </section>
    <aside className="bt-reading"><h3>Read more</h3><p>Explore <a href="/nasdaq-historical-annual-returns/">Nasdaq Composite returns by year</a> and trace a century of market events in <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 Years of Dow Jones History</a>.</p></aside>
    <footer className="bt-foot"><a href={lab}>Explore TNI Prediction Lab</a><a href={news}>Read TNI News Agent</a><a href="https://www.youtube.com/@TNIMarketIntelligence">Subscribe to TNI Market Intelligence on YouTube ↗</a></footer>
  </article></main>
}

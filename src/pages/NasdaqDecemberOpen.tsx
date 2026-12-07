import { useEffect } from 'react'
import { kamalResearchAuthor as author } from '../research/author'
import { nasdaqOpenPublication as article, nasdaqOpenVideo as video, chartAlt } from '../research/nasdaq-dec7/publication'
import monthlyCss from '../templates/MonthlyReturns.css?raw'
import pageCss from '../research/nasdaq-dec7/article.css?raw'

const lab = 'https://app.tradingninvestment.com/prediction-lab?ticker=QQQ'
const news = 'https://app.tradingninvestment.com/live/news'

export default function NasdaqDecemberOpen() {
  useEffect(() => { document.title = article.title }, [])
  return <main className="tni-monthly-page nasdaq-dec7">
    <style>{monthlyCss + pageCss}</style>
    <nav className="tni-monthly-breadcrumb" aria-label="Breadcrumb">
      <a href="/research/archive/">Research</a><span>/</span><a href="/research/indexes/nasdaq/">Nasdaq</a><span>/</span><span>December 7 market open</span>
    </nav>
    <article>
      <header className="tni-monthly-hero">
        <div className="tni-monthly-eyebrow">Nasdaq Composite · Market open</div>
        <h1>{article.title}</h1>
        <p className="tni-monthly-lead">The Nasdaq recovered 9.65% from its November closing low. Then Monday’s first print came in at <strong>23,920.16</strong>, already 143 points below Friday’s low. Buyers had a clear test for the rest of the session. Could they reclaim 24,063 before the closing bell?</p>
        <p className="dec7-byline">By <a href={author.url} rel="author">{author.name}</a> · <time dateTime={article.publishedAt}>December 7, 2026</time> · New York</p>
        <nav className="tni-monthly-research-nav" aria-label="Article and research tools"><a href="#three-levels">The three levels</a><a href="#market-video">Watch the analysis</a><a href={lab}>QQQ Prediction Lab</a><a href={news}>News Agent</a></nav>
      </header>
      <section className="dec7-section" id="three-levels">
        <h2>Three Nasdaq levels to watch into the close</h2>
        <p>Friday’s 586-point drop left the Composite at 24,186.78. Monday opened 266.62 points lower, and by 9:33:14 a.m. Eastern the index was trading at 23,820.85. That put the first support level behind sellers early. A recovery by the close would tell a different story from a session that finished below it.</p>
        <table><caption>Nasdaq Composite downside levels, in index points</caption><thead><tr><th scope="col">Level</th><th scope="col">What a trader can test</th></tr></thead><tbody>
          <tr><th scope="row">24,063.13</th><td><strong>Friday’s low.</strong> A close back above it would recover the level lost at Monday’s open. A close below it keeps the next support test in play.</td></tr>
          <tr><th scope="row">23,585.80</th><td><strong>November 25 close.</strong> Buyers lifted the Nasdaq off its lows that day. A return here would test how much of that buying demand remains.</td></tr>
          <tr><th scope="row">22,513–22,618</th><td><strong>November 20 low zone.</strong> The session traded down to 22,513.01 and closed at 22,617.73. A close beneath the lower edge would erase the rebound and set a fresh closing low for this sell-off.</td></tr>
        </tbody></table>
      </section>
      <section className="dec7-section" id="market-video">
        <h2>Watch the gap, the rebound and the closing tests</h2>
        <iframe src={video.embedUrl} width="960" height="540" title={video.name} loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        <nav className="dec7-chapters" aria-label="Video chapters"><a href={video.url}>Watch the full video · 9:33</a><a href={video.url + '&t=225s'}>3:45 · Downside levels</a><a href={video.url + '&t=262s'}>4:22 · Bear-market threshold</a><a href={video.url + '&t=440s'}>7:20 · AI stock drawdowns</a></nav>
      </section>
      <section className="dec7-section">
        <h2>Why a 9.65% rally still left the Nasdaq in correction</h2>
        <p>From its October 6 closing high of 27,599.79, the Nasdaq fell to 22,617.73 on November 20, an 18.05% drawdown. The rally carried it to 24,800.05 on December 1. Even after gaining more than 2,180 points, the index finished about 40 points short of the 10% correction line at 24,839.81.</p>
        <figure><img src={article.image} alt={chartAlt} width="1440" height="780" loading="lazy"/><figcaption>Each candle shows one completed session. The gold circle marks Monday’s open. The dashed lines sit 10% and 20% below the October closing high.</figcaption></figure>
        <p>December 3 supplied the upside test. The Nasdaq reached 24,865.43 intraday but closed at 24,773.02. A daily close above <strong>24,865.43</strong> would clear the rebound high and bring the index back within 10% of its record close. That would give buyers their clearest evidence yet that the November rally had another leg.</p>
      </section>
      <section className="dec7-section">
        <h2>How far away was a Nasdaq bear market?</h2>
        <p>A 20% closing decline from 27,599.79 puts the bear-market threshold at <strong>22,079.83</strong>. From Monday’s open, reaching it required another 1,840 points, or <strong>7.69%</strong>. Even a return to November’s intraday low of 22,513.01 would leave roughly 433 points before that threshold. Breaking November support and closing in bear territory are two separate events.</p>
      </section>
      <section className="dec7-section">
        <h2>Moving averages and the gap versus other indexes</h2>
        <p>Friday’s close sat below all four simple moving averages. The nearest was the 20-day at 24,455, followed by the 200-day at 25,222, the 50-day at 25,696 and the 100-day at 25,921. Reclaiming the 20-day would be an early improvement, while the December rebound high remained the next price test.</p>
        <p>Over the 50 sessions through Friday, the Composite lost <strong>10.22%</strong>. SPY lost 5.10%, IWM lost 2.08% and DIA lost 1.00%. The Nasdaq also ranked last over 100 sessions. The time window matters, though. Over 20 sessions it ranked second, and over 200 sessions it still led the four.</p>
        <p>QQQ tracks the Nasdaq-100, a different index. At 10:52 a.m. Eastern on December 7, QQQ traded at $644.53, <strong>15.16% below</strong> its own October 6 record close of $759.66. The 24,063 and 22,080 levels in this analysis apply to the broader Nasdaq Composite.</p>
      </section>
      <section className="dec7-section">
        <h2>What the dot-com comparison adds</h2>
        <p>At 42 trading sessions after their respective peaks, the dot-com Nasdaq had fallen about 33%. The 2026 Composite had fallen 12.37%. Beneath the index, five of the ten AI and semiconductor companies in the video had lost more than half their value from their own 12-month closing highs by December 4.</p>
        <p>Those ten names show how concentrated the damage can be. For the broader index, the next piece of evidence is simpler. Watch whether buyers recover Friday’s low by the close, then whether they can carry the Composite through 24,865.</p>
        <p className="dec7-related"><a href="/nasdaq-ai-selloff-vs-dot-com-crash/">Read the original AI sell-off and dot-com comparison</a> · <a href="/nasdaq-monthly-returns/">Explore Nasdaq monthly returns</a></p>
      </section>
      <footer className="dec7-sources"><h2>Data and timing</h2><p>Regular-session OHLC prices and closing highs use daily price data. Moving averages and ETF comparisons use completed sessions through December 4 and exclude dividends. Monday’s observations are timestamped intraday snapshots. The watch levels are conditional.</p><p><a href="https://fred.stlouisfed.org/series/NASDAQCOM">Nasdaq Composite daily closes via FRED</a> · <a href="https://finance.yahoo.com/quote/%5EIXIC/history/">Daily candles</a> · <a href="https://www.cnbc.com/quotes/.IXIC">Composite quote</a> · <a href="https://finance.yahoo.com/quote/QQQ/history/">QQQ price history</a></p></footer>
    </article>
  </main>
}

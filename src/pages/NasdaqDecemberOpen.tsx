import { useEffect } from 'react'
import { kamalResearchAuthor as author } from '../research/author'
import { nasdaqOpenPublication as article, nasdaqOpenVideo as video } from '../research/nasdaq-dec7/publication'
import OpeningChart from '../research/nasdaq-dec7/OpeningChart'
import VideoFigure from '../research/nasdaq-dec7/VideoFigure'
import type { MediaMap } from '../research/nasdaq-dec7/VideoFigure'
import pageCss from '../research/nasdaq-dec7/article.css?raw'

const topics = [
  ['opening-gap','Monday’s gap'],['rebound','The November rebound'],['trend','Trend and relative strength'],
  ['three-levels','Downside and upside levels'],['two-cycles','The dot-com comparison'],
  ['stocks','Inside the index'],['closing-tests','The closing tests'],['market-video','Watch the full video'],
]

export default function NasdaqDecemberOpen({media}: {media?: MediaMap}) {
  useEffect(() => { document.title = article.title }, [])
  return <main className="nasdaq-dec7">
    <style>{pageCss}</style>
    <article className="dec7-shell">
      <div className="dec7-dateline">
        <nav aria-label="Article collections">
          <a href="/research/indexes/nasdaq/">Nasdaq Research</a>
          <a href="/trading/strategies/">Trading Strategies</a>
        </nav>
        <span>Market open · December 7, 2026</span>
      </div>
      <header className="dec7-cover">
        <div className="cover-copy">
          <h1>{article.title}</h1>
          <p className="dec7-deck">The Nasdaq bounced <strong>9.65%</strong> off its November low. On Monday it opened below Friday’s low. Can buyers win back <strong>24,063</strong> by the close?</p>
          <p className="cover-author">By <a href={author.url} rel="author">{author.name}</a><br/><span>TNI Market Intelligence</span></p>
        </div>
        <OpeningChart/>
      </header>
      <dl className="open-strip"><div><dt>Monday’s open</dt><dd>23,920.16</dd></div><div><dt>Gap from Friday’s close</dt><dd className="down">−1.10%</dd></div><div><dt>November rebound to Dec 1</dt><dd className="up">+9.65%</dd></div><div><dt>Further fall to bear territory¹</dt><dd className="down">7.69%</dd></div></dl>
      <p className="strip-note">¹ Measured from the December 7 open to a close 20% below the October record.</p>
      <div className="reading-layout">
        <aside className="article-index"><nav aria-label="In this article"><strong>In this article</strong>{topics.map(([id,label])=><a href={'#'+id} key={id}>{label}</a>)}</nav></aside>
        <div className="article-flow">
          <section id="opening-gap"><h2>Monday opened on the wrong side of Friday’s low</h2>
            <p>The first trade answered one question immediately. The Nasdaq Composite opened at <strong>23,920.16</strong>, already 143 points below Friday’s low of 24,063.13. Three minutes later it was at 23,820.85. Buyers who had defended Friday’s low now had to push the index back above it.</p>
            <VideoFigure title="Where Monday’s first trades landed" ids={[1,0]} media={media}/>
          </section>
          <section id="rebound"><h2>What the November rebound actually recovered</h2>
            <p>From the October 6 record close of 27,599.79 to the November 20 close of 22,617.73, the Nasdaq lost 4,982 points. The rebound to December 1 won back 2,182 of them, about <strong>44% of the loss</strong>. Even at its best close, the rally was 40 points short of leaving correction territory.</p>
            <VideoFigure title="From the October peak to Friday’s reversal" ids={[4,2,3]} media={media}/>
            <p>The most revealing candle came on November 25. The index traded within 120 points of the November 20 low, then closed 953 points above its own low. Buyers showed up there twice. That makes the November zone worth watching if the December rebound unwinds.</p>
            <VideoFigure title="Two defenses of the November low" ids={[6,5,7]} media={media}/>
          </section>
          <section id="trend"><h2>The bounce ran into four moving averages</h2>
            <p>Friday’s close of <strong>24,186.78</strong> sat below the 20-, 50-, 100- and 200-day averages. The nearest was the 20-day at 24,455, just 268 points overhead. The December rebound had briefly cleared it. By Friday, sellers had taken that short-term gain away.</p>
            <VideoFigure title="Friday’s close against all four averages" ids={[8]} media={media}/>
            <p>Was this just a weak market? Over the 50 sessions through Friday, the Composite fell <strong>10.22%</strong>. SPY lost 5.10%, IWM lost 2.08% and DIA lost 1.00%. The Nasdaq fell roughly twice as far as SPY even though all four started the comparison on the same day.</p>
            <VideoFigure title="Four markets from the same starting value" ids={[9]} media={media}/>
            <p>Changing the window changes the conclusion. The Composite ranked last over 50 and 100 sessions, second over 20 and first over 200. Sellers had the clearest advantage in the intermediate trend. Small caps led the shorter rebound.</p>
            <VideoFigure title="How the ranking changes with the lookback" ids={[10]} media={media}/>
            <aside className="ticker-note"><b>Where QQQ stood</b><p>QQQ tracks the Nasdaq-100. At 10:52 a.m. ET on December 7 it traded at $644.53, <strong>15.16% below</strong> its own October 6 closing high of $759.66. The index levels in this article refer to the Nasdaq Composite.</p></aside>
          </section>
          <section id="three-levels"><h2>Three Nasdaq levels to watch into the close</h2>
            <p>Opening below support gave sellers the first move. The close would show whether they could keep it. These prices have identifiable buyers or sellers behind them.</p>
            <table className="levels-table"><caption>Nasdaq Composite · index points</caption><thead><tr><th>Price level</th><th>What happened there</th></tr></thead><tbody>
              <tr><th scope="row">24,063.13</th><td>Friday’s low. Recovering it by the close would reverse Monday’s opening break.</td></tr>
              <tr><th scope="row">23,585.80</th><td>The November 25 close. A loss here would give back the finish of the second defense.</td></tr>
              <tr><th scope="row">22,513–22,618</th><td>The November 20 low and close. A close beneath the lower edge would put both November defenses behind sellers.</td></tr>
            </tbody></table>
            <VideoFigure title="The first checkpoint and the November support zone" ids={[11,12]} media={media}/>
            <p>A break of November’s low would still leave <strong>433 points</strong> to the bear-market threshold. Twenty percent below the October closing high is <strong>22,079.83</strong>. From Friday’s finish that required another 8.71% decline. From Monday’s lower open it required 7.69%.</p>
            <VideoFigure title="The distance between a new low and a bear market" ids={[13]} media={media}/>
            <p>Buyers had an upside test of their own. December 3 reached <strong>24,865.43</strong> intraday. A close above it would clear the rebound high and bring the Composite back within 10% of its October record.</p>
            <VideoFigure title="The price that would strengthen the bounce" ids={[14]} media={media}/>
          </section>
          <section id="two-cycles"><h2>Was the dot-com Nasdaq already this weak?</h2>
            <p>Start the dot-com expansion in December 1996 and the AI expansion in December 2022, both at 100. Each more than doubled. The historical line keeps going because its full cycle is known. To compare crashes, give each sell-off the same number of trading sessions after its peak.</p>
            <VideoFigure title="Two technology booms, indexed to 100" ids={[16,15]} media={media}/>
            <p>By session 25, the 2000 Nasdaq had fallen 34.2%, against 9.2% in 2026. At session 42, the gap was still <strong>20.6 percentage points</strong>. Dot-com was down 33.0% and the current cycle was down 12.4%. Similar-looking rallies had produced very different losses by the same point on the clock.</p>
            <VideoFigure title="The first 42 sessions after each peak" ids={[19,17,18]} media={media}/>
            <p>The 2000 decline eventually reached <strong>77.9%</strong>. Getting there took 647 trading sessions, ending October 9, 2002. Using that trough as a target for December 2026 would skip over more than 600 trading sessions of the historical path.</p>
            <VideoFigure title="How long the full dot-com decline took" ids={[20]} media={media}/>
          </section>
          <section id="stocks"><h2>Five of ten AI stocks had already lost half their value</h2>
            <p>CoreWeave, SanDisk and Nebius each finished December 4 roughly 65% below their own trailing closing highs. Intel and Marvell also lost more than half. Nvidia was down 42.0% and AMD 30.5%. Those differences disappear when the only number on screen is the Composite’s 12.4% drawdown.</p>
            <VideoFigure title="Ten AI and semiconductor stocks ranked by drawdown" ids={[21,22,23]} media={media}/>
            <p>In the historical group, Yahoo was down 88%, Cisco 66% and Microsoft 43% by March 5, 2001. That snapshot came more than a year and a half before the Nasdaq reached its own trough.</p>
            <VideoFigure title="Ten dot-com leaders by first-year decline" ids={[24]} media={media}/>
            <p>The middle loss was <strong>47% for the ten AI-era stocks and 55% for the ten dot-com leaders</strong>. Each modern stock is measured from its own peak in the trailing year. The historical group uses the original study’s first-year window. Both samples show how much damage an index can conceal.</p>
            <VideoFigure title="The median loss in each group of ten" ids={[25]} media={media}/>
          </section>
          <section id="closing-tests"><h2>What would change the reading?</h2>
            <p>Watch 24,063 first. A close back above Friday’s low would reverse the opening break. Below it, 23,586 is the next place buyers previously held. A close above 24,865 would do more than fill the gap. It would take out the December rebound high.</p>
            <VideoFigure title="The downside and upside tests on one chart" ids={[26,27]} media={media}/>
          </section>
          <section id="market-video"><h2>Watch the full market-open analysis</h2>
            <iframe src={video.embedUrl} width="960" height="540" title={video.name} loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
            <p className="source-links"><a href={video.url}>Watch the original video · 9:33 ↗</a></p>
          </section>
          <footer className="dec7-sources"><h2>Data and timing</h2><p>Monday’s opening print and 9:33:14 a.m. snapshot are from the December 7 regular session. Prices, daily volume, moving averages and cross-market rankings use completed sessions through December 4, unless an intraday time is shown. Returns exclude dividends. The charts replay the original video’s data.</p><div className="source-links"><a href="https://fred.stlouisfed.org/series/NASDAQCOM">FRED daily closes ↗</a><a href="https://finance.yahoo.com/quote/%5EIXIC/history/">Daily OHLC and volume ↗</a><a href="https://www.cnbc.com/quotes/.IXIC">Composite quote ↗</a><a href="https://finance.yahoo.com/quote/QQQ/history/">QQQ price history ↗</a></div>
          <p className="source-links"><a href="/nasdaq-ai-selloff-vs-dot-com-crash/">Read TNI’s original dot-com comparison →</a><a href="/nasdaq-monthly-returns/">Nasdaq monthly returns →</a><a href="https://app.tradingninvestment.com/prediction-lab?ticker=QQQ">QQQ Prediction Lab →</a><a href="https://app.tradingninvestment.com/live/news">News Agent →</a></p></footer>
        </div>
      </div>
    </article>
  </main>
}

import { useEffect } from 'react'
import { kamalResearchAuthor as author } from '../research/author'
import { marketCapPublication as article, marketCapVideoUrl, marketCapEmbedUrl } from '../research/market-cap-towers/publication'
import { baseline, snapshots, type Snapshot } from '../research/market-cap-towers/snapshots'
import { ChartEmbed } from '../research/market-cap-towers/ChartEmbed'
import styles from '../research/market-cap-towers/article.css?raw'

function TowerFigure({ snapshot }: { snapshot: Snapshot }) {
  const { year, companies } = snapshot
  const image = '/research-media/market-cap-towers/' + year + '.webp?v=tni'
  const downloadName = 'TNI-Top-10-US-Companies-' + year + '.png'
  const downloadUrl = '/research-media/market-cap-towers/' + downloadName
  const date = year === 2026 ? 'December 4, 2026' : 'December ' + year
  return <div className="tower-data">
    <figure>
      <a href={image} aria-label={'Open the full-size ' + year + ' tower chart'}>
        <img src={image} width="1536" height="720" loading={year === 1929 ? 'eager' : 'lazy'}
          alt={date + ' U.S. market-cap ranking. Ten towers rise from ' + companies[9][0] + ' (' + companies[9][1] + ') at left to ' + companies[0][0] + ' (' + companies[0][1] + ') at right.'}/>
      </a>
      <figcaption>
        <span>{date} · U.S. equity market value</span>
        <div className="tower-chart-actions">
          <a href={image}>Enlarge chart</a>
          <a className="tower-download" href={downloadUrl} download={downloadName}
            aria-label={'Download the ' + year + ' chart as a PNG'}>Download PNG</a>
          <ChartEmbed year={year} date={date} image={image} />
        </div>
      </figcaption>
    </figure>
    <details>
      <summary>See all 10 companies and market caps</summary>
      <table>
        <caption>Top ten U.S. companies by market cap · {date}</caption>
        <thead><tr><th scope="col">Rank</th><th scope="col">Company</th><th scope="col">Market cap</th></tr></thead>
        <tbody>{companies.map(([name, value], index) => <tr key={name}>
          <td>{index + 1}</td><th scope="row">{name}</th><td>{value}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </div>
}

export default function MarketCapTowers() {
  useEffect(() => { document.title = article.title }, [])
  return <main className="tower-story"><style>{styles}</style><article className="tower-shell">
    <header className="tower-head">
      <a className="tower-category" href="/research/market-history/topics/history/">Market History</a>
      <h1>{article.title}</h1>
      <p className="tower-deck">What would it take to knock a trillion-dollar company out of the top ten? By December 2026, Apple’s entire 2019 valuation would have landed below tenth place. In 1920, the United States had 13.3 million telephones. By 1929, it had 20.1 million, and AT&amp;T led our first market-cap ranking.</p>
      <p className="tower-byline">By <a href={author.url} rel="author">{author.name}</a> <span>·</span> <time dateTime={article.publishedAt}>December 8, 2026</time></p>
      <nav className="tower-tools" aria-label="TNI market tools">
        <a href="https://app.tradingninvestment.com/prediction-lab">TNI Prediction Lab</a>
        <a href="https://app.tradingninvestment.com/live/news">TNI News Agent</a>
      </nav>
    </header>
    <figure className="tower-video">
      <iframe src={marketCapEmbedUrl} title="Watch the most valuable U.S. companies by decade, 1920–2026"
        width="960" height="540" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      <figcaption><a href={marketCapVideoUrl}>Watch on YouTube</a></figcaption>
    </figure>
    <nav className="tower-reading" aria-label="Related research">
      <strong>Related research</strong>
      <ul>
        <li><a href="/stock-market-historical-returns/">Dow Jones historical returns by year</a></li>
        <li><a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 years of Dow Jones history</a></li>
        <li><a href="/average-stock-market-return/">Average stock market return</a></li>
      </ul>
    </nav>
    <div className="tower-baseline" id="year-1929">
      <h2>{baseline.title}</h2><p>{baseline.copy}</p>
      <TowerFigure snapshot={baseline}/>
    </div>
    <div className="tower-body">
      <nav className="tower-years" aria-label="Jump to a ranking">
        <strong>Jump to a ranking</strong>
        <div>{snapshots.map(({ year }) => <a key={year} href={'#year-' + year}>{year}</a>)}</div>
      </nav>
      <div className="tower-storyline">
        {snapshots.map(snapshot => <section className="tower-period" key={snapshot.year} id={'year-' + snapshot.year}>
          <span className="tower-year">{snapshot.year}</span>
          <h2>{snapshot.title}</h2>
          <p>{snapshot.copy}</p>
          <TowerFigure snapshot={snapshot}/>
        </section>)}
        <footer className="tower-notes">
          <h2>How to read the rankings</h2>
          <p>Market capitalization is the share price multiplied by shares outstanding. Each image ranks U.S. public companies at one date. The first ten observations use December year-end values from 1929 to 2019. The last uses December 4, 2026. Companies could trade places between observations.</p>
          <p>Values are in U.S. dollars at the time, without an inflation adjustment. M means million, B means billion and T means trillion. The towers use a new scale for each year. Use the dollar figures for comparisons across years. Where rounded values match, the tables retain the order shown in the film.</p>
          <p><a className="tower-pack" href="/research-media/market-cap-towers/TNI-Market-Cap-Charts.zip" download="TNI-Market-Cap-Charts.zip">Download all 11 charts (ZIP)</a></p>
          <h3>Sources and further reading</h3>
          <p>The rankings, values and original tower illustrations come from the TNI Market Intelligence film. For a separate historical comparison, Dimensional’s U.S. stock rankings draw on CRSP and Compustat.</p>
          <ul><li><a href={marketCapVideoUrl}>Watch the original TNI film on the most valuable companies by decade</a></li>
            <li><a href="https://www2.census.gov/library/publications/1939/compendia/statab/60ed/1938-06.pdf#page=45">U.S. Census Bureau, Statistical Abstract, table 395. U.S. telephone counts in 1920 and 1929.</a></li>
            <li><a href="https://www.dimensional.com/us-en/insights/large-and-in-charge-giant-firms-atop-market-is-nothing-new">Dimensional’s research on the largest U.S. stocks since 1927</a></li>
            <li><a href="/stock-market-crash-of-1929/">What happened to the Dow after the 1929 peak?</a></li></ul>
        </footer>
      </div>
    </div>
  </article></main>
}

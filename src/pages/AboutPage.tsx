import { useRef, useState } from 'react'
import { AboutAuthorBio } from '../components/research/AuthorBiography'
import { marketCapPublication } from '../research/market-cap-towers/publication'
import { baseline, snapshots } from '../research/market-cap-towers/snapshots'

const rankings = [baseline, ...snapshots].reverse()
const dowImage = '/wp-content/uploads/2016/03/Dow-Jones-History-1920-to-1940.jpg'
const studies = [
  { label: 'S&P 500', href: '/average-stock-market-return/', title: 'Average Stock Market Return (1872–present)' },
  { label: 'Top 10', href: marketCapPublication.path, title: marketCapPublication.title },
  { label: 'SPY', href: '/research/doji-candlestick-spy-26-year-study/', title: 'Does the Doji Candlestick Really Work? A 26-Year SPY Study' },
]

function MarketCapFeature() {
  const [year, setYear] = useState(rankings[0].year)
  const ranking = rankings.find(item => item.year === year)!
  const href = marketCapPublication.path + '#year-' + year
  const alt = year + ' U.S. market cap ranking, led by ' + ranking.companies[0].join(' at ') +
    ', with ' + ranking.companies[9].join(' at ') + ' in tenth place.'
  return <section className="about-ranking" aria-labelledby="ranking-heading">
    <h2 id="ranking-heading">Top 10 U.S. companies by market cap</h2>
    <a href={href}>
      <img src={'/research-media/market-cap-towers/' + year + '.webp?v=tni'}
        alt={alt} width="1536" height="720" fetchPriority="high"/>
    </a>
    <div className="about-controls">
      <label>
        <span>Snapshot</span>
        <select aria-label="Market cap ranking date" value={year}
          onChange={event => setYear(Number(event.target.value))}>
          {rankings.map(item => <option key={item.year} value={item.year}>
            {item.year === 2026 ? 'Dec 4, 2026' : 'Dec ' + item.year}
          </option>)}
        </select>
      </label>
      <a href={href}>View rankings →</a>
    </div>
  </section>
}

function DowChart() {
  const dialog = useRef<HTMLDialogElement>(null)
  const alt = 'Dow Jones Industrial Average from 1920 to 1940, including the 1929 peak and 1932 low'
  return <figure className="about-dow">
    <a href={dowImage} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !dialog.current?.showModal) return
      event.preventDefault()
      dialog.current.showModal()
    }}>
      <img src={dowImage} loading="lazy" alt={alt}/>
      <span>Enlarge Dow chart
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true">
          <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>
        </svg>
      </span>
    </a>
    <dialog ref={dialog} aria-label="Dow Jones history" onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close()
    }}>
      <div className="about-controls">
        <h2>Dow Jones, 1920–1940</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close chart">×</button>
      </div>
      <div className="about-zoom"><img src={dowImage} alt={alt}/></div>
      <p>The original chart labels Black Thursday as a 12.6% drop. The Dow closed down 2.09% on October 24, 1929.</p>
    </dialog>
  </figure>
}

export default function AboutPage() {
  return <main className="about-tni">
    <section className="about-intro about-box">
      <div>
        <span className="about-tag">ABOUT TRADINGNINVESTMENT</span>
        <h1>Markets are complex.<br/><span>Research should not be.</span></h1>
        <p>TradingNInvestment (TNI) turns financial data, market history, and quantitative research into clear visual intelligence for investors, researchers, and market participants.</p>
        <a className="about-button" href="/research/">Explore research →</a>
      </div>
      <MarketCapFeature/>
    </section>
    <div className="about-columns">
      <div className="about-box">
        <span className="about-tag">The researcher</span>
        <AboutAuthorBio/>
      </div>
      <aside className="about-box" aria-label="Research approach">
        <h2>Research approach</h2>
        <p>We begin with verified market data and historical evidence, then present the results in a format that is simple to read and easy to understand.</p>
        <ol className="about-studies">
          {studies.map(study => <li key={study.href}>
            <a href={study.href}>
              <span>{study.label}</span>
              <strong>{study.title}</strong>
              <span aria-hidden="true">→</span>
            </a>
          </li>)}
        </ol>
        <DowChart/>
      </aside>
    </div>
    <section id="work" className="about-work">
      <div>
        <span className="about-tag">Work with TNI</span>
        <h2>Build intelligence from your data.</h2>
        <p>TNI works with financial technology teams, publishers, organizations, and research groups on specialized financial research and market intelligence.</p>
      </div>
      <div>
        <ul>
          <li>Quantitative research and modeling</li>
          <li>News analysis and event ratings</li>
          <li>Financial data visualization</li>
          <li>Sponsored research</li>
        </ul>
        <a className="about-button" href="mailto:contact@tradingninvestment.com?subject=TNI%20Research%20Project">Discuss your project ↗</a>
      </div>
    </section>
  </main>
}

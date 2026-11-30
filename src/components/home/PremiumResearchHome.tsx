import { lazy, Suspense, useRef, useState } from 'react'
import { researchItems } from '../../research/discovery'
import featuredArticles from './featuredArticles.json'
import MiniPredictionLab from './MiniPredictionLab'

const HomeSearch = lazy(() => import('./HomeSearch'))
const videoTitle = 'We’re About to See a Raging Bull Market in 2027. why?'

const featuredPaths = new Set(featuredArticles.map(article => article.path))
const moreResearch = researchItems.filter(item =>
  (item.homepagePlacement === 'featured' || item.homepagePlacement === 'regular') && !featuredPaths.has(item.path)
).slice(0, 8)

function HomeBrand() {
  return <a className="brandlink" href="#home">
    <span className="wordmark">T<i>N</i>I</span>
    <span className="brandtxt"><b>TradingNInvestment</b><small>RESEARCH · DATA · INTELLIGENCE</small></span>
  </a>
}

export default function PremiumResearchHome() {
  const [playing, setPlaying] = useState(false)
  const [searchLoaded, setSearchLoaded] = useState(false)
  const searchDialog = useRef<HTMLDialogElement>(null)

  function openSearch() {
    setSearchLoaded(true)
    searchDialog.current?.showModal()
  }

  return <div className="tni-redesign">
    <header className="mast" id="home">
      <div className="wrap">
        <HomeBrand />
        <nav className="topnav">
          <a href="/stock-market-today/">Stock Market Today</a>
          <a href="#research">Research</a>
          <a href="#work">Work with TNI</a>
        </nav>
        <div className="menus">
          <button id="find" aria-label="Search TradingNInvestment" className="search-trigger" type="button" onClick={openSearch}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="10" cy="10" r="6.5" />
              <path d="m15 15 6 6" />
            </svg>
          </button>
          <details>
            <summary>Menu</summary>
            <nav onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}>
              <a href="#prediction-lab">Prediction Lab</a>
              <a href="#news">News Agent</a>
              <a href="#references">Cited &amp; Referenced By</a>
              <a href="#video">Featured Video</a>
              <a href="#research">Featured Research Articles</a>
              <a href="#tools">Market tools</a>
              <a href="#work">Work with TNI</a>
              <a href="/about/">About TNI</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
    <dialog ref={searchDialog} aria-label="Search TradingNInvestment" onKeyDown={event => {
      if (event.key === 'Escape') event.currentTarget.close()
    }} onClick={event => {
      if (event.target === event.currentTarget) searchDialog.current?.close()
    }}>
      <div className="searchhead"><h2>Search TNI</h2><button type="button" aria-label="Close search" onClick={() => searchDialog.current?.close()}>×</button></div>
      {searchLoaded && <Suspense fallback={<p>Loading search…</p>}><HomeSearch /></Suspense>}
    </dialog>
    <main className="wrap" id="top">
      <div className="firstrow">
        <section className="labstage" aria-label="Prediction Lab" id="tni-mini-lab">
          <div className="labintro">
            <div>
              <h1>Prediction <em>Lab</em></h1>
              <p className="hook">Pick an ETF. Make your call, then compare it with TNI’s live signal.</p>
            </div>
            <details className="lab-help">
              <summary>How it works</summary>
              <div>
                <p><strong>Your call</strong> records your vote for the selected ETF and its model horizon.</p>
                <p><strong>TNI outlook</strong> shows the decision, reasoning, time, and Risk Agent link.</p>
                <p><strong>Signal replay</strong> lets you step through recorded prices and model decisions. Both the outlook and replay offer shareable cards.</p>
              </div>
            </details>
          </div>
          <div id="workspace">
            <MiniPredictionLab />
          </div>
        </section>
        <section id="news">
          <a className="news" href="https://app.tradingninvestment.com/live/news" aria-labelledby="news-agent-cta">
            <div className="newsbrand">
              <p className="eyebrow">Market intelligence</p>
              <h2>News Agent</h2>
            </div>
            <div className="newslead">
              <div>
                <h3>What’s moving markets?</h3>
                <p>Explore market impact ratings for earnings, guidance, and macro developments.</p>
              </div>
            </div>
            <div className="newsaction">
              <span id="news-agent-cta">Open News Agent</span>
            </div>
            <div className="briefnote">
              <strong>Audio brief</strong>
              <p>Listen to the stories that matter.</p>
            </div>
          </a>
        </section>
      </div>
      <section id="references" className="cites">
        <div className="sectiontitle">
          <h2>Cited &amp; Referenced By</h2>
          <a href="https://app.tradingninvestment.com/research/citations">View citations</a>
        </div>
        <div className="refrow">
          <a href="https://ir.law.fsu.edu/lr/vol46/iss4/3/" target="_blank" rel="noopener">
            <img src="/images/citations/fsu.svg" alt="" loading="lazy" decoding="async" />
            <span>
              <b>Florida State University</b>
              <small>Law Review</small>
            </span>
          </a>
          <a href="https://ecm.univ-paris1.fr/nuxeo/nxfile/default/2a2e1785-2b20-4751-9203-7f8819df8e62/file%3Acontent/2023-04%20PEREZ%20Inf.pdf" target="_blank" rel="noopener">
            <img src="/images/home-thumbnails/sorbonne-160.webp" alt="" loading="lazy" decoding="async" />
            <span>
              <b>Sorbonne University</b>
              <small>Academic reference</small>
            </span>
          </a>
          <a href="https://www.debt.org/advice/the-truth-about-dave-ramseys-baby-steps-do-they-work/" target="_blank" rel="noopener">
            <img src="/images/citations/debt-org.png" alt="" loading="lazy" decoding="async" />
            <span>
              <b>Debt.org</b>
              <small>Publication reference</small>
            </span>
          </a>
          <a href="https://webfiles2.nfp.com/webfiles/public/2020_emails/COVID-19/JH_three_insurance_opportunities.pdf" target="_blank" rel="noopener">
            <img src="/images/citations/nfp-aon.svg" alt="" loading="lazy" decoding="async" />
            <span>
              <b>NFP · An Aon Company</b>
              <small>Industry reference</small>
            </span>
          </a>
        </div>
        <p>References to TNI research. References are not endorsements.</p>
      </section>
      <section id="video" className="watch block">
        <div className="sectiontitle">
          <h2>Featured Video</h2>
        </div>
        <div className="film">
          {playing ? (
            <iframe title={videoTitle} src="https://www.youtube-nocookie.com/embed/Bg8qVzz9Fkk?autoplay=1"
              allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          ) : (
            <button id="loadfilm" aria-label={`Play ${videoTitle}`} type="button" onClick={() => setPlaying(true)}>
              <img src="/images/homepage/bull-market-2027.webp" alt="" loading="lazy" decoding="async" />
              <span aria-hidden="true">▶</span>
            </button>
          )}
          <div className="filmtext">
            <p className="eyebrow">TNI Market Intelligence · YouTube</p>
            <h3>{videoTitle}</h3>
            <a href="https://www.youtube.com/watch?v=Bg8qVzz9Fkk" target="_blank" rel="noopener">Watch on YouTube</a>
          </div>
        </div>
      </section>
      <section id="research" className="block">
        <div className="sectiontitle">
          <h2 id="featured-research">Featured Research Articles</h2>
          <a href="/research/" aria-label="Explore all research">Research library</a>
        </div>
        <div className="stories">
          {featuredArticles.map(article => <a key={article.path} className="story" href={article.path}>
            <img src={article.thumbnail} loading="lazy" decoding="async" alt="" />
            <div><small>{article.category}</small><h3>{article.title}</h3></div>
          </a>)}
        </div>
        <details className="expand">
          <summary>More original research</summary>
          <div className="linklist">
            {moreResearch.map(item => <a key={item.path} href={item.path}>{item.title}</a>)}
          </div>
        </details>
      </section>
      <section id="tools" className="tools block">
        <div className="sectiontitle">
          <h2>Explore Markets</h2>
        </div>
        <div className="toolgrid">
          <a href="/stock-market-today/">Stock Market Today</a>
          <a href="/stock-market-today/heatmap/">S&amp;P 500 Heatmap</a>
          <a href="/stock-market-today/sector-health/">Sector Health</a>
          <a href="/trading/strategies/">Trading Strategies</a>
          <a href="/research/scanners/leveraged-etf/">ETF Scanner</a>
          <a href="/stock-market-today/earnings-calendar/">Earnings Calendar</a>
        </div>
        <details className="expand">
          <summary>Market charts &amp; interactive dashboards</summary>
          <div className="linklist">
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/SPhistoricalreturnwithdividendYield/StockmarketReturn">S&amp;P 500 Historical Returns</a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/AAPLYearlyReturn/AAPLyearlyreturn">Apple (AAPL) Yearly Returns</a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/WarrenBuffetportfolioTracker/Buffetportfolio">Warren Buffett Portfolio Tracker</a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/BRKReturn/BirkshireHathawayYearlyreturn">Berkshire Hathaway Yearly Returns</a>
          </div>
        </details>
      </section>
      <section id="work" className="work">
        <div>
          <p className="eyebrow">Work with TNI</p>
          <h2>Build intelligence<br /> from your data.</h2>
        </div>
        <div>
          <p>TNI works with organizations, financial technology teams, publishers, and research groups on specialized financial research and market intelligence.</p>
          <ul>
            <li>Quantitative &amp; ML signal research</li>
            <li>News-based predictive modeling &amp; event ratings</li>
            <li>Financial data research &amp; custom visualization</li>
            <li>Sponsored research</li>
          </ul>
          <a className="solid" href="mailto:contact@tradingninvestment.com?subject=TNI%20Research%20Project">Discuss your project</a>
        </div>
      </section>
      <section className="newsletter" id="tni-sitewide-email">
        <div>
          <h2>Get TNI research by email</h2>
          <p>Quant signals, original research, and market news.</p>
        </div>
        <form method="post" target="_blank" action="https://app.kit.com/forms/10046716/subscriptions">
          <label className="sr" htmlFor="addr">Email address</label>
          <input type="email" id="addr" name="email_address" placeholder="Your email address" required autoComplete="email" />
          <button type="submit">Subscribe</button>
        </form>
      </section>
    </main>
    <footer className="end">
      <div className="wrap">
        <div className="endtop">
          <HomeBrand />
          <nav>
            <a href="/research/">Research</a>
            <a href="/about/">About</a>
            <a href="mailto:contact@tradingninvestment.com">Contact</a>
            <a href="/research-license/">Research &amp; Data License</a>
          </nav>
        </div>
        <h3>Educational &amp; Research Purposes Only</h3>
        <p>All content, data, charts, research, analysis, and tools provided by TradingNInvestment (TNI) are for educational and research purposes only and do not constitute investment, financial, trading, legal, or tax advice. Information may contain errors, omissions, or delays. Users should independently verify information, conduct their own due diligence, and consult qualified professionals where appropriate before making investment or commercial decisions. Past performance does not guarantee future results.</p>
        <small>© 2026 TradingNInvestment (TNI). All rights reserved.</small>
      </div>
    </footer>
  </div>
}

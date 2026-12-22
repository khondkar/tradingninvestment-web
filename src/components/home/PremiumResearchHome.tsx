import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import homeReading from '../../research/generated/home-reading.json'
import MiniPredictionLab from './MiniPredictionLab'
import {
  HistoricalSignalRecord,
  SignalResultsSummary,
} from './HistoricalSignalRecord'
import scorecard from './historicalScorecard.json'
import ResearchDiscussion from './ResearchDiscussion'
import { FeaturedStudy, StockOffer } from './HomeOffer'
import { markets, studyUrl, publicLab, trialUrl } from './homeLinks'
import { track, trialEvent } from './miniLabEvents'
import HomeSearch from './HomeSearch'
const videoTitle = 'TQQQ vs. QLD vs. QQQ. Who won 40 backtests?'
const coreReading: string[][] = [
  ['/ant-stock/', 'Anthropic (ANT) stock price, IPO returns, drawdowns and risk'],
  ['/sqqq-etf/', 'SQQQ vs. QQQ, TQQQ, PSQ and QID — when did the inverse fund lose?'],
  ['/qqqm-stock/', 'QQQM vs. QQQ, IQQQ, VUG and SCHG — holdings, returns and risk'],
  [
    '/new-iphone-release-apple-stock-price-history/',
    'Do iPhone launches move Apple stock? Price history around every release',
  ],
  [
    '/tqqq-returns/',
    'TQQQ drawdowns, recovery and returns: yearly, monthly, weekly and daily',
  ],
  [
    '/100-years-dow-jones-industrial-average-djia-events-history-chart/',
    'Dow Jones history chart and annual returns since 1920',
  ],
  ['/stock-market-historical-returns/', 'Dow Jones returns by year, 1921–2026'],
  [
    '/nasdaq-historical-annual-returns/',
    'Nasdaq returns by year, recovery times and drawdowns',
  ],
  [
    '/look-berkshire-hathaway-stock-brk-b-berkshire-hathaway-performance-vs-sp-500/',
    'Is Berkshire really safer than the S&amp;P 500?',
  ],
  ['/msft-stock-returns/', 'Microsoft (MSFT) stock returns'],
  ['/aapl-stock-yearly-return/', 'Apple (AAPL) stock returns'],
  ['/gs-stock-returns/', 'Goldman Sachs (GS) stock returns'],
  ['/googl-stock-returns/', 'Alphabet (GOOGL) stock returns'],
]
const reading = [...coreReading]
for (const item of homeReading) {
  if (!reading.some(([path]) => path === item.path))
    reading.push([item.path, item.title])
}
function conversion(event: MouseEvent<HTMLDivElement>) {
  if (!(event.target instanceof Element)) return
  const anchor = event.target.closest('a')
  if (!anchor) return
  const href = anchor.getAttribute('href') || ''
  const action = href.startsWith(trialUrl)
    ? 'trial_click'
    : href.startsWith(publicLab + '?ticker=')
      ? 'public_record_click'
      : href.includes('Signal%20CSV')
        ? 'csv_request_click'
        : ''
  if (!action) return
  const where =
    anchor.dataset.placement ||
    anchor.closest('section,header,.hero')?.id ||
    'homepage'
  trialEvent(action, where)
  if (
    action === 'trial_click' && !event.defaultPrevented &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
  ) {
    const signup = document.getElementById('start-trial')
    const field = signup?.querySelector<HTMLElement>('form:not([hidden]) #trial-email, .trial-confirm:not([hidden]) iframe')
    if (!signup || !field) return
    event.preventDefault()
    if (window.location.hash !== trialUrl) window.history.pushState(null, '', trialUrl)
    signup.scrollIntoView({ block: 'start' })
    field.focus({ preventScroll: true })
  }
}
function AppLinks() {
  return (
    <>
      <a href="https://app.tradingninvestment.com/">TNI App</a>
      <a href={publicLab}>Prediction Lab</a>
      <a href="https://app.tradingninvestment.com/live/news">News Agent</a>
    </>
  )
}

export default function PremiumResearchHome() {
  const [selected, setSelected] = useState(0)
  const market = markets[selected].ticker
  const [sticky, setSticky] = useState(false)
  const [playing, setPlaying] = useState(false)
  const searchDialog = useRef<HTMLDialogElement>(null)
  const menu = useRef<HTMLDetailsElement>(null)
  function openSearch() {
    if (menu.current) menu.current.open = false
    const dialog = searchDialog.current
    if (!dialog) return
    dialog.showModal()
    // Focus synchronously during the tap so the mobile keyboard can open.
    dialog.querySelector('input')?.focus({preventScroll:true})
  }
  useEffect(() => {
    const check = () =>
      setSticky(
        window.scrollY > 800 &&
          document.documentElement.scrollHeight -
            window.innerHeight -
            window.scrollY >
            220,
      )
    const close = (e: Event) => {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    document.addEventListener('pointerdown', close)
    return () => {
      window.removeEventListener('scroll', check)
      document.removeEventListener('pointerdown', close)
    }
  }, [])
  return (
    <div className="tni-redesign" id="home" onClick={conversion}>
      <header className="mast" id="header">
        <div className="w">
          <div className="bar">
            <a className="logo" href="#home">
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="8" fill="#0f766e" />
                <path
                  d="M7 22l6-8 5 4 7-10"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                TradingNInvestment<small>RESEARCH · DATA · INTELLIGENCE</small>
              </span>
            </a>
            <nav className="wide-nav" aria-label="Main navigation">
              <a href="/stock-market-today/">Stock Market Today</a>
              <a href="/research/">Research</a>
              <AppLinks />
              <a href="#work">Work with TNI</a>
              <a href="/about/">About</a>
            </nav>

            <div className="menus">
              <button
                id="find"
                aria-haspopup="dialog"
                aria-controls="tni-search-dialog"
                aria-label="Search TradingNInvestment"
                type="button"
                onClick={openSearch}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="6.5" />
                  <path d="m15 15 6 6" />
                </svg>
              </button>
              <a
                className="login"
                href="https://app.tradingninvestment.com/sign-in"
              >
                Sign in
              </a>
              <a className="btn sm" href={trialUrl} data-placement="navigation">
                Start free
              </a>
              <details
                ref={menu}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.currentTarget.open = false
                    e.currentTarget.querySelector('summary')?.focus()
                  }
                }}
              >
                <summary aria-label="Menu">
                  <svg
                    width="22"
                    height="22"
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M3 6h18M3 12h18M3 18h18" />
                  </svg>
                </summary>
                <nav
                  aria-label="More links"
                  onClick={() => {
                    if (menu.current) menu.current.open = false
                  }}
                >
                  <a href="/stock-market-today/">Stock Market Today</a>
                  <a href="/research/">Research</a>
                  <a href="/research/stocks/">Stocks</a>
                  <a href="/research/etfs/">ETFs</a>
                  <a href="/trading/">Trading</a>
                  <AppLinks />
                  <a className="menu-trial" href={trialUrl}>Start free</a>
                  <a href="#results">Signal results</a>
                  <a href="#work">Work with TNI</a>
                  <a href="/about/">About</a>
                  <a href="https://app.tradingninvestment.com/sign-in">
                    Sign in
                  </a>
                </nav>
              </details>
            </div>
          </div>
        </div>
      </header>
      <dialog
        id="tni-search-dialog"
        ref={searchDialog}
        aria-label="Search TradingNInvestment"
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.close()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget)
            searchDialog.current?.close()
        }}
      >
        <div className="searchhead">
          <h2>Search TNI</h2>
          <button
            type="button"
            aria-label="Close search"
            onClick={() => searchDialog.current?.close()}
          >
            ×
          </button>
        </div>
        <HomeSearch mode="dialog" />
      </dialog>

      <main className="w" id="top">
        <div id="tni-mini-lab" className="hero unity">
          <StockOffer />
        </div>
        <div className="proof">
          <div>
            <b>Research cited by</b> Florida State University Law Review,
            Sorbonne University, Debt.org and NFP.{' '}
            <a href="#references">See citations</a>
          </div>
          <div>
            <b>Discussed on LinkedIn</b> in the Algorithmic Traders Association
            group. <a href="#discussion">Read the comments</a>
          </div>
          <div>
            <b>Check the record.</b> See how {scorecard.highScore.signals} buys
            scoring {100 * scorecard.highScore.minimumScore} or higher compared
            with all {scorecard.eligible.signals.toLocaleString('en-US')} buys.{' '}
            <a href="#results">See results</a>
          </div>
        </div>
        <div className="freepair">
          <div className="lab card" id="try-an-etf">
            <div className="lab-label">
              <span>ETF demo</span>
              <span>No signup needed</span>
            </div>
            <h2>Try a free ETF signal</h2>
            <p className="lead">
              Make your call, then compare it with TNI’s. No account needed.
            </p>
            <div id="workspace">
              <MiniPredictionLab
                selected={selected}
                setSelected={setSelected}
              />
            </div>
          </div>
          <div className="card following" id="news">
            <div className="side-label">News Agent</div>
            <h2>What’s moving markets?</h2>
            <p>
              See which stocks a story affects, check its market impact or
              listen to the audio brief.
            </p>
            <a href="https://app.tradingninvestment.com/live/news">
              Open News Agent →
            </a>
            <div className="side-label divided">ETF research</div>
            <h2>When did waiting pay off?</h2>
            <p>
              Buying the dip put one TQQQ investor $57,567 ahead in a backtest.
              Monthly investing won 67 of 82 overlapping ten-year periods.
            </p>
            <a href="/qqq-qld-tqqq-monthly-vs-dip-vs-200-day-sma/">
              Explore the 82 backtests →
            </a>
          </div>
        </div>
        <div className="study-row">
          <FeaturedStudy />
        </div>
        <SignalResultsSummary market={market} track={track} />
        <ResearchDiscussion />
        <section id="trial">
          <div className="sh">
            <div>
              <h2 className="s">What the free trial adds</h2>
              <p className="sub">
                The SPY, QQQ and IWM outlooks are public. The trial opens the
                rest of Prediction Lab.
              </p>
            </div>
          </div>
          <div className="tgrid">
            <div className="card tcard">
              <span className="bdg">Free for 15 days, no credit card</span>
              <ul className="tl2">
                <li>
                  <b>Individual-stock signals</b>Buy, hold and sell ratings for
                  individual stocks.
                </li>
                <li>
                  <b>The evidence behind each call</b>Detailed quant, news and
                  risk reasoning, so you can judge the call yourself.
                </li>
                <li>
                  <b>Historical model evaluation</b>How the model’s past
                  decisions held up against real prices.
                </li>
                <li>
                  <b>Recorded paper trading</b>Performance tracked as it
                  happens. Paper trades are not real-money results.
                </li>
              </ul>
              <a className="btn" href={trialUrl}>
                Start my free 15-day trial →
              </a>
              <p className="fine">
                Enter your email and choose a password to start your trial.
              </p>
              <details className="fold">
                <summary>Questions before you start</summary>
                <p>
                  <b>Do I need a credit card?</b> No.
                </p>
                <p>
                  <b>When does the trial start?</b> As soon as you create your account.
                </p>
                <p>
                  <b>Can I check the results first?</b> Yes. The SPY, QQQ and
                  IWM records are public, and the signal file is available on
                  request.
                </p>
                <p>
                  <b>Is this investment advice?</b> No. TNI provides research
                  and education only.
                </p>
              </details>
            </div>
            <HistoricalSignalRecord
              market={market}
              key={market}
              track={track}
            />
          </div>
        </section>
        <section id="research">
          <div className="sh">
            <div>
              <h2 className="s" id="featured-research">
                Featured research
              </h2>
              <p className="sub">Original studies with the data behind them.</p>
            </div>
            <a href="/research/" aria-label="Explore all research">
              <b>Research library</b>
            </a>
          </div>
          <div className="cards">
            <a
              className="card rc"
              href="/amd-stock-returns-drawdowns-and-recovery/"
            >
              <div className="viz">
                <div
                  className="tm"
                  role="img"
                  aria-label="AMD reached a closing high in June 2000. Lisa Su became CEO in October 2014. The stock bottomed in July 2015 and regained its high in January 2020."
                >
                  <div className="ln"></div>
                  <div className="ln ok"></div>
                  <div className="mk" style={{ left: '0' }}></div>
                  <div className="mk" style={{ left: '73.4%' }}></div>
                  <div className="mk" style={{ left: '77.2%' }}></div>
                  <div
                    className="mk"
                    style={{ left: 'calc(100% - 2px)' }}
                  ></div>
                  <div className="lb" style={{ left: '0', top: '52px' }}>
                    Jun 2000
                    <br />
                    closing high
                  </div>
                  <div
                    className="lb"
                    style={{ right: '26.6%', top: '4px', textAlign: 'right' }}
                  >
                    Oct 2014
                    <br />
                    Lisa Su CEO
                  </div>
                  <div
                    className="lb"
                    style={{ right: '22.8%', top: '52px', textAlign: 'right' }}
                  >
                    Jul 2015
                    <br />
                    trough
                  </div>
                  <div
                    className="lb"
                    style={{ right: '0', top: '4px', textAlign: 'right' }}
                  >
                    Jan 2020
                    <br />
                    back to even
                  </div>
                </div>
              </div>
              <div className="rb">
                <span className="k">Equity research</span>
                <h3>AMD took nearly 20 years to get back to even</h3>
                <p>
                  Peak, trough and recovery, compared with Nvidia, the Nasdaq
                  and the S&amp;P 500 year by year.
                </p>
              </div>
            </a>
            <a className="card rc" href="/sp-500-returns/">
              <div
                className="viz dd"
                role="img"
                aria-label="SPY fell 55% from October 2007 to March 2009 and 34% from February to March 2020. Its full-year 2020 return with dividends was positive 18.33%."
              >
                <div className="r">
                  <span>
                    <b>−55%</b> SPY, Oct 2007 – Mar 2009
                  </span>
                  <div className="t">
                    <div className="f" style={{ width: '55%' }}></div>
                  </div>
                </div>
                <div className="r" style={{ margin: '0' }}>
                  <span>
                    <b>−34%</b> SPY, Feb–Mar 2020
                  </span>
                  <div className="t">
                    <div className="f" style={{ width: '34%' }}></div>
                  </div>
                  <span style={{ color: 'var(--mut)' }}>
                    SPY still gained 18.33% in 2020 with dividends
                  </span>
                </div>
              </div>
              <div className="rb">
                <span className="k">Market history</span>
                <h3>
                  S&amp;P 500 returns and drawdowns vs. the Dow and Nasdaq
                </h3>
                <p>
                  A calendar-year return can hide a deep drop. See how far each
                  decline went and how long the climb back took.
                </p>
              </div>
            </a>
            <a className="card rc" href={studyUrl}>
              <div className="viz">
                <h4
                  style={{
                    margin: '0 0 8px',
                    fontSize: '13px',
                    fontWeight: '600',
                  }}
                >
                  Monthly TQQQ account, end of 2022
                </h4>
                <div
                  className="bg"
                  role="img"
                  aria-label="At the end of 2022, the monthly investment account held $4,600 in cash and $686 in TQQQ."
                  style={{ margin: '0' }}
                >
                  <div className="r">
                    <span>Cash</span>
                    <div className="tr">
                      <div className="fl" style={{ width: '100%' }}></div>
                    </div>
                    <span className="v">$4,600</span>
                  </div>
                  <div className="r">
                    <span>In TQQQ</span>
                    <div className="tr">
                      <div className="fl hi" style={{ width: '14.9%' }}></div>
                    </div>
                    <span className="v">$686</span>
                  </div>
                </div>
              </div>
              <div className="rb">
                <span className="k">ETF study</span>
                <h3>
                  After the 2022 selloff, a monthly buyer still held $4,600 in
                  cash
                </h3>
                <p>
                  Monthly buying moved TQQQ from eighth to first over five
                  years, because most of the budget was still waiting.
                </p>
              </div>
            </a>
          </div>
          <div className="more">
            {reading.map(([href, title]) => (
              <a href={href} key={href}>
                {title}
              </a>
            ))}
          </div>
          <div className="inl">
            <span>
              These studies come from the same research behind Prediction Lab.
            </span>
            <a className="btn sm" href={trialUrl}>
              See the stock signals free
            </a>
          </div>
        </section>

        <section id="video">
          <div className="sh">
            <h2 className="s">Featured video</h2>
          </div>
          <div className="card vid">
            {playing ? (
              <iframe
                title={videoTitle}
                src="https://www.youtube-nocookie.com/embed/LRVcsUDcwmQ?autoplay=1"
                allow="autoplay;encrypted-media;picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <button
                className="vp"
                type="button"
                aria-label={'Play ' + videoTitle}
                onClick={() => setPlaying(true)}
              >
                <span>TNI Market Intelligence</span>
                <b>{videoTitle}</b>
                <span className="play" aria-hidden="true">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M7 4l14 8-14 8z" />
                  </svg>
                </span>
              </button>
            )}
            <div className="vt">
              <h3>What the walkthrough covers</h3>
              <ul>
                <li>
                  Four portfolios: QQQ, QLD, TQQQ and a 50/50 QQQ–QLD split.
                </li>
                <li>
                  Two purchase rules: all at once, or $100 on the first trading
                  day of each month.
                </li>
                <li>
                  Five holding periods from one to ten years, 40 backtests in
                  all.
                </li>
              </ul>
              <a href={studyUrl}>
                <b>Read the study and download the CSV</b>
              </a>
            </div>
          </div>
        </section>

        <section id="tools">
          <div className="sh">
            <div>
              <h2 className="s">Explore markets</h2>
            </div>
          </div>
          <div className="tools">
            <a href="/stock-market-today/">
              Stock Market Today<small>Live market snapshot</small>
            </a>
            <a href="/stock-market-today/heatmap/">
              S&amp;P 500 Heatmap<small>See what is moving</small>
            </a>
            <a href="/stock-market-today/sector-health/">
              Sector Health<small>Sector-by-sector view</small>
            </a>
            <a href="/trading/strategies/">
              Trading Strategies<small>Tested rule sets</small>
            </a>
            <a href="/research/scanners/leveraged-etf/">
              ETF Scanner<small>Leveraged ETF scanner</small>
            </a>
            <a href="/stock-market-today/earnings-calendar/">
              Earnings Calendar<small>Upcoming reports</small>
            </a>
          </div>
          <div className="dash">
            <b>Charts and interactive dashboards</b>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/SPhistoricalreturnwithdividendYield/StockmarketReturn">
              S&amp;P 500 historical returns
            </a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/AAPLYearlyReturn/AAPLyearlyreturn">
              Apple yearly returns
            </a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/WarrenBuffetportfolioTracker/Buffetportfolio">
              Warren Buffett portfolio tracker
            </a>
            <a href="https://public.tableau.com/app/profile/kamalkhondkar/viz/BRKReturn/BirkshireHathawayYearlyreturn">
              Berkshire Hathaway yearly returns
            </a>
          </div>
        </section>

        <section id="references">
          <div className="sh">
            <div>
              <h2 className="s">Cited and referenced by</h2>
            </div>
            <a href="https://app.tradingninvestment.com/research/citations">
              <b>View citations</b>
            </a>
          </div>
          <div className="cites">
            <a className="card" href="https://ir.law.fsu.edu/lr/vol46/iss4/3/">
              <b>Florida State University</b>
              <small>Law Review</small>
            </a>
            <a
              className="card"
              href="https://ecm.univ-paris1.fr/nuxeo/nxfile/default/2a2e1785-2b20-4751-9203-7f8819df8e62/file%3Acontent/2023-04%20PEREZ%20Inf.pdf"
            >
              <b>Sorbonne University</b>
              <small>Academic reference</small>
            </a>
            <a
              className="card"
              href="https://www.debt.org/advice/the-truth-about-dave-ramseys-baby-steps-do-they-work/"
            >
              <b>Debt.org</b>
              <small>Publication reference</small>
            </a>
            <a
              className="card"
              href="https://webfiles2.nfp.com/webfiles/public/2020_emails/COVID-19/JH_three_insurance_opportunities.pdf"
            >
              <b>NFP, an Aon company</b>
              <small>Industry reference</small>
            </a>
          </div>
          <p className="fine" style={{ marginTop: '10px' }}>
            References to TNI research. References are not endorsements.
          </p>
        </section>

        <section>
          <div className="sh">
            <div>
              <h2 className="s">Explore Prediction Lab</h2>
              <p className="sub">
                Choose a trial, explore the public records or request the data.
              </p>
            </div>
          </div>
          <div className="paths">
            <div className="card pth main">
              <h3>Start the free trial</h3>
              <p>
                15 days of stock signals and the evidence behind every call. No
                credit card. Your trial starts when you set your password.
              </p>
              <a className="btn" href={trialUrl}>
                See the stock signals free
              </a>
            </div>
            <div className="card pth">
              <h3>Check the record first</h3>
              <p>
                The SPY, QQQ and IWM signals are public, with dates and
                outcomes.
              </p>
              <a href={publicLab + '?ticker=' + market}>
                <b>Open the public record</b>
              </a>
            </div>
            <div className="card pth">
              <h3>Get the signal file</h3>
              <p>
                Every date, score, entry and exit from the January–August test.
              </p>
              <a href="mailto:contact@tradingninvestment.com?subject=Request%20Prediction%20Lab%20signal%20CSV">
                <b>Request the CSV</b>
              </a>
            </div>
          </div>
        </section>

        <section id="work">
          <div className="work">
            <div>
              <h2>Build intelligence from your data.</h2>
              <p>
                TNI works with organizations, financial technology teams,
                publishers and research groups on specialized financial research
                and market intelligence.
              </p>
            </div>
            <div>
              <ul>
                <li>Quantitative and ML signal research</li>
                <li>News-based predictive modeling and event ratings</li>
                <li>Financial data research and custom visualization</li>
                <li>Sponsored research</li>
              </ul>
              <a
                className="btn"
                href="mailto:contact@tradingninvestment.com?subject=TNI%20Research%20Project"
              >
                Discuss your project
              </a>
            </div>
          </div>
        </section>

        <section id="subscribe">
          <div className="card newsletter" id="tni-sitewide-email">
            <div>
              <h2 className="s">Get the recovery report</h2>
              <p className="sub">
                Compare 10 stocks, ETFs and indexes. Get TNI research by email. Unsubscribe anytime.
              </p>
            </div>
            <form
              className="nl"
              method="post"
              target="_blank"
              rel="noopener"
              action="https://app.kit.com/forms/10046716/subscriptions"
            >
              <input
                type="email"
                name="email_address"
                placeholder="Email address"
                aria-label="Email address"
                autoComplete="email"
                required
              />
              <button className="btn" type="submit">
                Subscribe free →
              </button>
            </form>
          </div>
        </section>
      </main>
      <footer>
        <div className="w">
          <div className="logo" style={{ fontSize: '19px' }}>
            TradingNInvestment
          </div>
          <nav>
            <a href="/research/">Research</a>
            <a href="/about/">About</a>
            <a href="mailto:contact@tradingninvestment.com">Contact</a>
            <a href="/research-license/">Research &amp; Data License</a>
          </nav>
          <h4>Educational &amp; research purposes only</h4>
          All content, data, charts, research, analysis and tools provided by
          TradingNInvestment (TNI) are for educational and research purposes
          only and do not constitute investment, financial, trading, legal or
          tax advice. Information may contain errors, omissions or delays. Users
          should independently verify information, conduct their own due
          diligence, and consult qualified professionals where appropriate
          before making investment or commercial decisions. Past performance
          does not guarantee future results.
          <br />© 2026 TradingNInvestment (TNI). All rights reserved.
        </div>
      </footer>

      {sticky && (
        <div className="stk on" role="region" aria-label="Free trial">
          <span>
            Free 15-day trial<small>Stock signals · No credit card</small>
          </span>
          <a className="btn sm" href={trialUrl} data-placement="sticky">
            Start free
          </a>
        </div>
      )}
    </div>
  )
}

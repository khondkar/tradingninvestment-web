import MarketTab from './MarketTab'
import { useMemo, useState } from 'react'
import type { MarketTodaySnapshot } from '../../hooks/useMarketTodaySnapshot'
import MarketBenchmarkStrip from './MarketBenchmarkStrip'
import { overviewData, type Inspect } from './overviewData'
import { OverviewBreadth } from './OverviewBreadth'
import { MarketCoverage } from './MarketCoverage'
import { OverviewMoves } from './OverviewMoves'
import { OverviewStocks } from './OverviewStocks'
import './SectorHealthBoard.css'
import './MarketOverview.css'

export default function MarketOverview({snapshot}:{snapshot:MarketTodaySnapshot}){
  const [pre,session]=useState(()=>typeof window!=='undefined'&&(location.hash==='#premarket'||new URLSearchParams(location.search).get('session')==='premarket'))
  const v=useMemo(()=>overviewData(snapshot,pre),[pre,snapshot])
  const [target,open]=useState<Parameters<Inspect>[0]>()
  const inspect:Inspect=opts=>open(opts)
  const regularStatus=snapshot.market_status==='open'?'Intraday quotes as of':'Regular session as of'
  const source=v.source||'Market data feed'
  return <main className="sh-page ov-page" id="overview" data-no-chart-share="" data-source={source}>
    <header className="sh-title">
      <h1>Stock Market Today</h1>
      {v.time?<div><span>{pre?'Premarket cutoff':regularStatus}</span><time dateTime={v.time}>{v.stamp}</time></div>:<div><span>{v.label} quotes unavailable</span></div>}
    </header>
    <div className="ov-switch">
      <div className="sh-periods" role="group" aria-label="Market session">
        <MarketTab onSelect={()=>session(true)} active={pre}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M6 21h12M6 15a6 6 0 0 1 12 0M12 2v3M3 6l2 2M21 6l-2 2M1 13h2M21 13h2"/></svg>
          Premarket
        </MarketTab>
        <MarketTab onSelect={()=>session(false)} active={!pre}>Regular</MarketTab>
      </div>
      <div className="ov-actions">
        <a href={'/stock-market-today/heatmap/'+(pre?'?period=premarket':'')}>Heatmap ↗</a>
        <a href="/stock-market-today/sector-health/">Sector health ↗</a>
        <button type="button" id="orbit-search" onClick={()=>inspect({search:true})}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/></svg>
          Find<span> a stock</span>
        </button>
      </div>
    </div>
    {!pre&&<MarketBenchmarkStrip benchmarks={snapshot.benchmarks}/>}
    {v.n?<div key={v.label}>
      <OverviewBreadth v={v} inspect={inspect}/>
      <OverviewMoves v={v} inspect={inspect}/>

    </div>:<section className="sh-no-data" role="status">
      <h2>{v.label} stock quotes are unavailable</h2>
      <p>{pre?'Choose Regular to see the latest regular session.':'Check the session time or try again later.'}</p>
    </section>}
    <MarketCoverage snapshot={snapshot}/>
    <nav aria-label="Explore the market" className="ov-nav">
      <a href="/stock-market-today/sector-health/">Sector health <span>Compare four periods ↗</span></a>
      <a href={'/stock-market-today/heatmap/'+(pre?'?period=premarket':'')}>Heatmap &amp; scanner <span>See session reversals ↗</span></a>
      <a href="/stock-market-today/earnings-calendar/">Earnings calendar <span>See who reports next ↗</span></a>
    </nav>
    <section className="sh-guide" aria-labelledby="market-today-how-to-title">
      <h2 id="market-today-how-to-title">How to read the market</h2>
      <details><summary id="market-overview-explainer-title">What does market breadth tell me?</summary>
        <p>A few large companies can lift an index even when most stocks fall. Breadth counts how many stocks traded above, at or below their previous close. Every quoted security gets one vote, including separate share classes.</p>
        <p>Select a dot to see a stock’s returns. Choose Up, Flat or Down for the full list. Select a sector to see the companies behind its average.</p>
      </details>
      <details><summary>How are premarket moves calculated?</summary>
        <p>We compare each stock’s latest available five-minute closing price from 4 a.m. ET up to the cutoff with the preceding trading day’s regular close. The cutoff never extends past the opening bell. A stock’s last quote may be hours earlier.</p>
        <p>Only stocks with both prices count. Open a stock to check its quote time. The No quote filter lists securities without a matched price. Regular session figures have their own timestamp.</p>
      </details>
      <details><summary id="market-today-guide-title">What do SPY, DIA, QQQ, IWM and VIX measure?</summary>
        <p>The regular session shows four ETFs. SPY tracks the S&amp;P 500, DIA the Dow Jones Industrial Average, QQQ the Nasdaq-100 and IWM the Russell 2000. The VIX reflects expected volatility implied by S&amp;P 500 options.</p>
      </details>
      <details><summary>How are sectors, gainers and losers ranked?</summary>
        <p>Each sector’s return is the arithmetic mean of its quoted stocks’ percentage changes. Choose Up or Down to rank sectors by participation. The leaders by average return can differ from the sectors with the most stocks rising.</p>
        <p>Gainers and losers rank by percentage move, with up to ten stocks on each side. The <a href={'/stock-market-today/heatmap/'+(pre?'?period=premarket':'')}>full heatmap</a> groups stocks by sector. For closing data, see <a href="/stock-market-breadth-today/">market breadth and stocks above their 200-day average</a>. For longer periods, open <a href="/stock-market-today/sector-health/">Sector Health</a>.</p>
      </details>
      <details><summary>Sources, coverage and earnings</summary>
        <p>Quotes come from {source}. Data may be delayed. Stock prices are rounded for display, and coverage varies by session. Check the time shown at the top of the page before comparing returns.</p>
        <p>The <a href="/stock-market-today/earnings-calendar/">earnings calendar</a> lists upcoming company reports, reporting times and available EPS estimates.</p>
      </details>
    </section>
    {target&&<OverviewStocks v={v} target={target} close={()=>open(undefined)} pmTime={snapshot.premarket?.updated_at_et} dailyTime={snapshot.generated_at_et}/>}
  </main>
}

import { useState } from "react"
import { episodes, range } from "../../data/charts/spyEpisodes.json"
import DividendCompoundingExplorer, { type ReturnMethodRow } from "../charts/DividendCompoundingExplorer"
import TNIResearchIdentity from "./TNIResearchIdentity"
import type { AnnualReturnsAssetConfig } from "../../research/annual-returns/types"
import "./SpyHistory.css"

const tabs = ["Returns", "Recovery", "Drawdown"] as const
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000
const byDepth = [...episodes].sort((a, b) => a.loss - b.loss)
const byDuration = [...episodes].sort((a, b) =>
  days(b.peak, b.recovery ?? range.last_date) - days(a.peak, a.recovery ?? range.last_date))

export default function SpyHistory({config, rows, through}: {
  config: AnnualReturnsAssetConfig, rows: ReturnMethodRow[], through: string
}) {
  const [active, setActive] = useState(0)
  return <article className="spy-history">
    <TNIResearchIdentity />
    <h1>{config.seo.h1}</h1>
    <p className="spy-lead">SPY finished 2020 up 18.33% with dividends reinvested. An investor who bought at the February high still watched $10,000 fall to about $6,628 in March. It took until August 10 to get back to even.</p>
    <p>By <a rel="author" href={config.author.url}>{config.author.name}</a> · TradingNInvestment Research</p>
    <div role="tablist" aria-label="SPY historical performance">
      {tabs.map((tab, i) => <button key={tab} role="tab" id={'spy-tab-'+i} aria-controls={'spy-panel-'+i} aria-selected={active === i}
        tabIndex={active === i ? 0 : -1} onClick={() => setActive(i)} onKeyDown={event => {
          const next = ({ArrowRight: (i+1)%3, ArrowLeft: (i+2)%3, Home: 0, End: 2} as Record<string,number>)[event.key]
          if (next === undefined) return
          event.preventDefault()
          setActive(next)
          document.getElementById('spy-tab-'+next)?.focus()
        }}>{tab}</button>)}
    </div>
    {tabs.map((tab, i) => <section key={tab} role="tabpanel" id={'spy-panel-'+i} aria-labelledby={'spy-tab-'+i} hidden={active !== i}>
      {tab === "Returns" ? <>
        <h2>What did SPY earn each year?</h2>
        <p>Price return measures the change in SPY’s closing share price. Total return also counts reinvested distributions. In 1994 that difference changed the sign of the result. SPY’s share price fell 2.21%, while an investor reinvesting dividends gained 0.40%.</p>
        {active === i && <DividendCompoundingExplorer assetName="SPY" data={rows} />}
        <h3>Calendar-year returns</h3><p>The first complete year is 1994. The 2026 figure covers trading through {through}.</p>
        <table><thead><tr><th>Year</th><th>Price return</th><th>Total return</th></tr></thead><tbody>
          {[...rows].reverse().map(r => <tr key={r.year}><th scope="row">{r.year}{r.is_ytd && " YTD"}</th><td>{r.price_return.toFixed(2)}%</td><td>{r.total_return.toFixed(2)}%</td></tr>)}
        </tbody></table>
      </> : <>
        <h2>{tab === "Recovery" ? "How long did investors wait to break even?" : "How far did SPY fall from its high?"}</h2>
        <p>{tab === "Recovery" ? "The 2020 selloff took 33 days to reach its low and another 140 days to recover. In 2022, SPY took 282 days just to reach its October low. The climb back took another 427 days. A peak buyer waited 709 days to break even, more than four times the 173-day wait in 2020." : "The deepest decline in this daily sample came in March 2020. A 33.72% loss required a roughly 51% gain from the low to regain the February peak. Each row starts at a closing high and tracks one decline until SPY regains that level."}</p>
        <p>Daily adjusted closes from {range.first_date} through {range.last_date}. The table includes declines of at least 10%. This window begins after the 2008 financial crisis.</p>
        <div className="spy-scroll"><table><thead><tr>{(tab === "Recovery" ? ["Peak","Back to even","Days from low","Days from peak"] : ["Peak","Low","Drawdown","$10,000 at low"]).map(s => <th key={s}>{s}</th>)}</tr></thead>
        <tbody>{(tab === "Recovery" ? byDuration : byDepth).map(e => <tr key={e.peak}><th scope="row">{e.peak}</th>
          {tab === "Recovery" ? <><td>{e.recovery ?? "Open"}</td><td>{e.recovery ? days(e.trough,e.recovery) : "—"}</td><td>{days(e.peak,e.recovery ?? range.last_date)}</td></> :
          <><td>{e.trough}</td><td>{e.loss.toFixed(2)}%</td><td>${Math.round(10000*(1+e.loss/100)).toLocaleString("en-US")}</td></>}
        </tr>)}</tbody></table></div>
        <p>Recovery is the first adjusted close at or above the prior peak. All durations are calendar days. An open episode counts elapsed days through the last observation.</p>
      </>}
    </section>)}
    <footer><p>Source: Yahoo Finance SPY closes and adjusted closes used in TNI’s annual-return and UPRO comparison studies.</p>
    <a href="/upro-etf/">Compare SPY with UPRO</a> · <a href="/sp-500-returns/">Explore S&amp;P 500 index returns</a></footer>
  </article>
}

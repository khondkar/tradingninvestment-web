import { paydayPublication } from '../../research/tqqq-payday/publication'
import './EtfSpotlight.css'

export function EtfMarketLinks() {
  return <nav className="tni-les-featured-history tni-etf-history" aria-label="Market history">
    <span>Market history</span>
    <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">100 Years of Dow Jones History <span aria-hidden="true">↗</span></a>
    <a href="/average-stock-market-return/">Average Stock Market Return <span aria-hidden="true">↗</span></a>
  </nav>
}

export function EtfSpotlight() {
  return <a className="tni-etf-study" href={paydayPublication.path} aria-label="Read the TQQQ study comparing monthly investing, buying the dip and the 200-day moving average across 82 overlapping ten-year windows">
    <div><span>TNI RESEARCH &nbsp; / &nbsp; TQQQ</span>
      <strong>Buy monthly or wait for a dip?</strong>
      <small>82 overlapping 10-year backtests</small>
      <b>Read the study <span aria-hidden="true">→</span></b>
    </div>
    <div className="tni-etf-visual">
      <span>WINDOWS WON</span>
      {[['Monthly',67],['20% dip',14],['200-day MA',1]].map(([name,count])=>
        <div key={name}><span>{name}</span><i><i style={{width:(Number(count)/82*100)+'%'}} /></i><b>{count}</b></div>)}
    </div>
  </a>
}

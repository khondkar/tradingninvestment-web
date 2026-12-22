import dataset from '../../data/charts/tqqqQldQqqComparison.json'
import {nasdaqFunds} from '../../research/leveraged-etf/tqqqQldQqqComparison'
import PerformanceComparison from './PerformanceComparison'

export default function TqqqNasdaqComparison() {
  return <PerformanceComparison dataset={dataset} defaults={nasdaqFunds} symbol="TQQQ"
    id="tqqq-qld-qqq" prefix="nasdaq" title="TQQQ vs. QLD vs. QQQ — Drawdowns, Recovery & Returns"
    introduction="Compare Nasdaq-100 exposure through QQQ, QLD’s 2× daily objective and TQQQ’s 3× daily objective."
    growthNote="QLD and TQQQ reset their leverage daily. Compounding, volatility, fund expenses and financing affect longer-period results."
    downloads={(custom,through)=><>
    {custom&&<h4>Original QQQ, QLD and TQQQ downloads</h4>}
    <div className="tni-nasdaq-downloads">
      <a className="tni-nasdaq-download" href="/data/tqqq-qld-qqq-comparison.csv" download="TNI-TQQQ-QLD-QQQ-comparison.csv">Download comparison data (CSV)</a>
      <a className="tni-nasdaq-download" href="/images/social/tqqq-qld-qqq-drawdown-recovery-og.png" download="TNI-TQQQ-QLD-QQQ-Drawdown-Recovery.png">Download research card (PNG)</a>
    </div>
    <p className="tni-nasdaq-note">Source — Yahoo Finance. Total returns use distribution-adjusted closes on matching trading days through {through}.</p>
    <p className="tni-nasdaq-note">Fund objectives and documents — <a href="https://www.invesco.com/qqq-etf/en/home.html">Invesco QQQ</a>, <a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/qld">ProShares QLD</a>, <a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq">ProShares TQQQ</a>.</p>
    </>}/>
}

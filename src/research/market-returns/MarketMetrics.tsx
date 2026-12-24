import { useState } from 'react'
import MarketRiskPanel from '../../components/research/MarketRiskPanel'
import PurchaseCalculator from '../../components/research/PurchaseCalculator'
import { common, treasuryThrough } from '../annual-returns/indexHistory'
import { riskSeries } from '../leveraged-etf/fundRisk'
import { pairRanges, type PairRange } from '../leveraged-etf/uproTqqqComparison'

const points = riskSeries(common.prices, 'sp500', common.rates)

export function Metrics() {
  const [range, setRange] = useState<PairRange>('1Y')
  return <MarketRiskPanel points={points} range={range} setRange={setRange} ranges={pairRanges} ytd
    asset="S&P 500" prefix="sp500" basis="price" page="average-stock-market-return" treasuryThrough={treasuryThrough}
    source={<p>Daily closing index levels exclude dividends. The matched index series starts in February 1971.</p>}
    comparison={<a href="#sp500-compare">Compare the S&amp;P 500 with the Dow and Nasdaq →</a>}
    note="Annualized measures use 252 trading days and three-month Treasury yields."/>
}

export function Calculator() {
  return <PurchaseCalculator data={common.prices} keys={['sp500', 'dow', 'nasdaq']} priceOnly
    link="#sp500-compare" action="Compare the indexes →"/>
}

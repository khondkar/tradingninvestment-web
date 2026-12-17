import { lazy, Suspense } from 'react'
import RiskHistoryPanel from './RiskHistoryPanel'
import './SpyHistory.css'

type View = {view: 'drawdown' | 'recovery'}
function comparison(load: () => Promise<typeof import('virtual:stock-comparison/aapl')>) {
  return lazy(async () => {
    const {default: data} = await load()
    return {default: ({view}: View) => <RiskHistoryPanel {...data} view={view}
      basis="Both series use closing prices and exclude dividends."
      explanation={<p>The two lines measure losses from each series’ own previous closing high. A return to zero marks recovery.</p>} />}
  })
}
const comparisons: Record<string, ReturnType<typeof comparison>> = {
  AAPL: comparison(() => import('virtual:stock-comparison/aapl')),
  NVDA: comparison(() => import('virtual:stock-comparison/nvda')),
  GS: comparison(() => import('virtual:stock-comparison/gs')),
}

export default function StockRiskComparison({ticker, view}: View & {ticker: string}) {
  const Chart = comparisons[ticker]
  if (!Chart) return <p>No comparison available for {ticker}.</p>
  return <Suspense fallback={<p>Loading {ticker} and S&amp;P 500 data…</p>}><Chart view={view} /></Suspense>
}

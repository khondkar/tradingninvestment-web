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
const Apple = comparison(() => import('virtual:stock-comparison/aapl'))

export default function StockRiskComparison({ticker, view}: View & {ticker: string}) {
  return <Suspense fallback={<p>Loading {ticker} and S&amp;P 500 data…</p>}><Apple view={view} /></Suspense>
}

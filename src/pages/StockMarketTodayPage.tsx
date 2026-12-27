import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import MarketOverview from '../components/market/MarketOverview'

export default function StockMarketTodayPage() {
  const snapshot = useBriefingSnapshot()
  return <MarketPageLayout active="/stock-market-today/">
    <MarketOverview snapshot={snapshot}/>
  </MarketPageLayout>
}

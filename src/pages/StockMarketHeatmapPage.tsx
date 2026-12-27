import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import HeatmapBoard from '../components/market/HeatmapBoard'

export default function StockMarketHeatmapPage() {
  const snapshot = useBriefingSnapshot()
  return <MarketPageLayout active="/stock-market-today/heatmap/">
    <HeatmapBoard snapshot={snapshot} />
  </MarketPageLayout>
}

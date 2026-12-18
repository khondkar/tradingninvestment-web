import { useMarketTodaySnapshot } from '../hooks/useMarketTodaySnapshot'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import { EtfDesk } from './EtfDesk'

export default function LeveragedEtfScannerPage() {
  const market = useMarketTodaySnapshot()
  return <MarketPageLayout active="/research/scanners/leveraged-etf/">
    <MarketBenchmarkStrip benchmarks={market.benchmarks} />
    <EtfDesk />
  </MarketPageLayout>
}

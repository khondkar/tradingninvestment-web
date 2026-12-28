import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import { EtfDesk } from './EtfDesk'

export default function LeveragedEtfScannerPage() {
  const market = useBriefingSnapshot()
  return <MarketPageLayout active="/research/scanners/leveraged-etf/">
    <MarketBenchmarkStrip benchmarks={market.benchmarks} asOf={market.generated_at_et} />
    <EtfDesk />
  </MarketPageLayout>
}

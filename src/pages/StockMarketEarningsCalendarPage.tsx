import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import EarningsCalendar from '../components/market/EarningsCalendar'
import '../components/market/StockMarketToday.css'

export default function StockMarketEarningsCalendarPage() {
  const market = useBriefingSnapshot()
  return (
    <MarketPageLayout active="/stock-market-today/earnings-calendar/">
      <main className="stock-market-today-page earnings-calendar-page">
        <MarketBenchmarkStrip benchmarks={market.benchmarks} asOf={market.generated_at_et} />
        <EarningsCalendar />
      </main>
    </MarketPageLayout>
  )
}

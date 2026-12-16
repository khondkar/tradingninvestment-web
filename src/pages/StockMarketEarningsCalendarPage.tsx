import { useMarketTodaySnapshot } from '../hooks/useMarketTodaySnapshot'
import fallback from '../data/market-today/snapshot.json'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import EarningsCalendar from '../components/market/EarningsCalendar'
import '../components/market/StockMarketToday.css'

export default function StockMarketEarningsCalendarPage() {
  const market = useMarketTodaySnapshot()
  return (
    <MarketPageLayout active="/stock-market-today/earnings-calendar/">
      <main className="stock-market-today-page earnings-calendar-page">
        <MarketBenchmarkStrip benchmarks={market.benchmarks} />
        {market.generated_at_utc === fallback.generated_at_utc && (
          <p className="ec-backup">Cached benchmark prices from {market.generated_at_et.slice(0, 10)} · Checking for new quotes</p>
        )}
        <EarningsCalendar />
      </main>
    </MarketPageLayout>
  )
}

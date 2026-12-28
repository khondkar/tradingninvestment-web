import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import SectorHealthBoard from '../components/market/SectorHealthBoard'
import { stamp } from '../components/market/sectorData'

export default function StockMarketSectorHealthPage() {
  const snapshot = useBriefingSnapshot()
  const time = snapshot.generated_at_et
  return <MarketPageLayout active="/stock-market-today/sector-health/">
    <main className="sh-page" data-no-chart-share="" data-source={snapshot.source}>
      <header className="sh-title">
        <h1>S&amp;P 500 Sector Health</h1>
        {time&&<div><span>Sector quotes as of</span><time dateTime={time}>{stamp(time)}</time></div>}
      </header>
      <MarketBenchmarkStrip benchmarks={snapshot.benchmarks} />
      <SectorHealthBoard snapshot={snapshot} />
      <section className="sh-guide" aria-labelledby="sector-guide-title">
        <h2 id="sector-guide-title">How to read sector health</h2>
        <details>
          <summary>How are sector returns calculated?</summary>
          <p>Each stock with a reported return has the same weight within its sector. The average measures how that group performed. An official S&amp;P sector index can give its largest companies more influence.</p>
          <p>The median is the middle return when the stocks in a sector are ranked. If the average is positive while the median is negative, a few larger gains may be pulling up the average.</p>
        </details>
        <details>
          <summary>What does market breadth tell me?</summary>
          <p>Breadth measures how many stocks participated in a move. Each dot represents one security with data for the selected period. The outer arcs show the direction of each sector’s average return. A sector can rise even when most of its stocks fall.</p>
        </details>
        <details>
          <summary>How do the four periods compare?</summary>
          <p>Daily uses the previous trading close. Weekly uses the most recent close on or before seven calendar days ago. Monthly measures the change since the prior month’s final close. Year to date uses the previous year’s final close. Each stock chart uses the selected period’s timestamp and coverage.</p>
        </details>
        <details>
          <summary>Data sources and timing</summary>
          <p>Source · {snapshot.source || 'Market data feed'}. The benchmarks show daily moves. Sector charts use available S&amp;P 500 constituents in each GICS sector. Periods can update at different times and cover different numbers of securities. Prices may be delayed.</p>
          <p>Returns and rankings reflect the data shown. Past performance does not guarantee future results.</p>
        </details>
      </section>
    </main>
  </MarketPageLayout>
}

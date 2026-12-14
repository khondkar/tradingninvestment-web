import { lazy, type ReactNode } from "react"
import ResearchHistoryTabs from "../components/research/ResearchHistoryTabs"
import nasdaqAnnualReturns from "../data/charts/nasdaqAnnualReturns.json"
import sp500AnnualReturns from "../data/charts/sp500AnnualReturns.json"
import nasdaqMetadata from "../data/market/nasdaq/metadata.json"
import sp500Metadata from "../data/market/sp500/metadata.json"
import { nasdaqAnnualReturnsConfig } from "../research/annual-returns/nasdaq"
import { calculateCompletedPeriodReturn } from "../research/annual-returns/calculations"
import { formatReturn, type AnnualReturnsPageData } from "../research/annual-returns/pageShared"
import GenericAnnualReturnsPage from "../templates/GenericAnnualReturnsPage"

const dataset =
  nasdaqAnnualReturns as AnnualReturnsPageData

const last20 = calculateCompletedPeriodReturn(dataset, 20)

const benchmarkDataset =
  sp500AnnualReturns as AnnualReturnsPageData

const NasdaqRisk = lazy(() => import("../components/research/NasdaqRisk"))

function NasdaqTabs({ children }: { children?: ReactNode }) {
  return (
    <ResearchHistoryTabs
      asset="Nasdaq Composite"
      prefix="nasdaq"
      sections={["Returns", "Recovery", "Drawdown"]}
      renderRisk={view => <NasdaqRisk view={view} />}
    >
      {children}
    </ResearchHistoryTabs>
  )
}

export default function NasdaqReturnsPage() {
  return (
    <GenericAnnualReturnsPage
      Body={NasdaqTabs}
      introContent={
        <div className="tni-sp500-article-intro">
          <p>Explore Nasdaq Composite returns by year since 1972. Compare the latest year-to-date performance with completed calendar years.</p>
          {last20 && (
            <p id="nasdaq-20-year-average">
              Over the last 20 complete calendar years ({last20.startYear}–{last20.endYear}),
              the Nasdaq Composite’s average annual price return was{' '}
              <strong>{formatReturn(last20.arithmeticMeanPct)}</strong>. Its compound annual growth rate was{' '}
              <strong>{formatReturn(last20.annualizedReturnPct)}</strong>. The average weights each year equally.
              The compound rate reflects how gains and losses built on one another. Both exclude dividends.
            </p>
          )}
          <p>After its March 2000 peak, the Nasdaq fell nearly 78% and took 15 years to regain that high. Select a peak to see how deep each drawdown was, how long recovery took, and how the S&amp;P 500 fared over the same dates.</p>
        </div>
      }
      config={nasdaqAnnualReturnsConfig}
      dataset={dataset}
      benchmarkDataset={benchmarkDataset}
      benchmarkName="S&P 500"
      assetAsOfDate={nasdaqMetadata.last_date}
      benchmarkAsOfDate={sp500Metadata.last_date}
    />
  )
}

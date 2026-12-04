import { lazy, type ReactNode } from "react"
import ResearchHistoryTabs from "../components/research/ResearchHistoryTabs"
import nasdaqAnnualReturns from "../data/charts/nasdaqAnnualReturns.json"
import sp500AnnualReturns from "../data/charts/sp500AnnualReturns.json"
import nasdaqMetadata from "../data/market/nasdaq/metadata.json"
import sp500Metadata from "../data/market/sp500/metadata.json"
import { nasdaqAnnualReturnsConfig } from "../research/annual-returns/nasdaq"
import type { AnnualReturnsPageData } from "../research/annual-returns/pageShared"
import GenericAnnualReturnsPage from "../templates/GenericAnnualReturnsPage"

const dataset =
  nasdaqAnnualReturns as AnnualReturnsPageData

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
          <p>Explore Nasdaq Composite returns by year since 1972. See which years finished up or down, compare this year’s return with the historical average, and track performance over 1, 3, 5, 10 and 20 years.</p>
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

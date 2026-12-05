import SpyResearchTabs from "../components/research/SpyHistory"
import { SpyResearchContext } from "../components/research/SpyArticleLinks"
import type {
  AnnualReturnsAssetConfig,
} from "../research/annual-returns/types"

import type {
  AnnualReturnsPageData,
} from "../research/annual-returns/pageShared"

import GenericAnnualReturnsPage from "./GenericAnnualReturnsPage"

import DividendCompoundingExplorer, {
  type ReturnMethodRow,
} from "../components/charts/DividendCompoundingExplorer"

import AnnualReturnsFAQ from "../components/research/AnnualReturnsFAQ"

// ============================================================================
// TNI STANDARD ETF ANNUAL RETURNS — SHARED ETF ADAPTER
//
// Purpose:
// - Render non-leveraged ETFs through TNI's shared annual-return engine.
// - Support price return vs total return.
// - Support the shared Growth of $10,000 explorer.
// - Keep ETF pages configuration-driven rather than QQQ-specific.
// ============================================================================

type EtfAnnualReturnsPageProps = {
  config: AnnualReturnsAssetConfig
  dataset: AnnualReturnsPageData
  returnMethodsData?: ReturnMethodRow[]
  benchmarkDataset?: AnnualReturnsPageData
}

export default function EtfAnnualReturnsPage({
  config,
  dataset,
  returnMethodsData,
  benchmarkDataset,
}: EtfAnnualReturnsPageProps) {
  const isSpy = config.symbol === "SPY"
  return (
    <GenericAnnualReturnsPage
      Body={isSpy ? SpyResearchTabs : undefined}
      afterBenchmarkComparison={isSpy ? <SpyResearchContext /> : undefined}
      introContent={isSpy ? <p>SPY finished 2020 up 18.33% with dividends reinvested. An investor who bought at the February high saw $10,000 fall to about $6,628 in March and regained that peak in August. Explore calendar-year returns, the depth of each decline, and the time an investor waited to break even.</p> : undefined}
      config={config}
      dataset={dataset}
      benchmarkDataset={
        benchmarkDataset
      }
      benchmarkName={
        benchmarkDataset ? (isSpy ? "QQQ" : "SPY") : undefined
      }
      assetAsOfDate={
        dataset.current_year.through_date
      }
      benchmarkAsOfDate={
        benchmarkDataset?.current_year.through_date
      }
      afterArticle={
        <AnnualReturnsFAQ
          benchmarkName={isSpy ? "QQQ" : undefined}
          config={config}
          dataset={dataset}
        />
      }
      beforeReturnExplorer={
        returnMethodsData?.length ? (
          <DividendCompoundingExplorer
            data={returnMethodsData}
            assetName={config.shortName}
          />
        ) : undefined
      }
    />
  )
}

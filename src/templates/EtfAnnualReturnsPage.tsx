import { annualThrough } from '../research/annual-returns/calculations'
import { useMemo, type ReactNode } from 'react'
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
import type { QqqmData } from "../research/annual-returns/etfDataRegistry"
import QqqmReturnSections from "../components/research/QqqmReturnSections"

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
  qqqm?: QqqmData
  config: AnnualReturnsAssetConfig
  dataset: AnnualReturnsPageData
  returnMethodsData?: ReturnMethodRow[]
  benchmarkDataset?: AnnualReturnsPageData
}

export default function EtfAnnualReturnsPage({
  qqqm,
  config,
  dataset,
  returnMethodsData,
  benchmarkDataset,
}: EtfAnnualReturnsPageProps) {
  const isSpy = config.symbol === "SPY"
  const QqqmBody = useMemo(()=>qqqm && returnMethodsData
    ? function QqqmBody({children}:{children?:ReactNode}) {
        return <QqqmReturnSections config={config} study={qqqm} methods={returnMethodsData}>{children}</QqqmReturnSections>
      } : undefined,[config,qqqm,returnMethodsData])
  if (qqqm && returnMethodsData) return <GenericAnnualReturnsPage
    config={config} dataset={dataset} assetAsOfDate={qqqm.snapshot.through}
    adjustedReturnsThrough={qqqm.snapshot.cpiThrough}
    introContent={<p>QQQM and <a href="/qqq-returns/">QQQ</a> track the same Nasdaq-100 stocks. How much difference do fees and distributions make?
      {' '}<a href="#qqqm-compare">Compare five ETFs</a> or see how long QQQM took to <a href="#qqqm-recovery">recover from its deepest decline</a>.</p>}
    Body={QqqmBody}
    returnsArticle={<section className="tni-sp500-article-intro">
      <h2>Did QQQM’s 2023 rally erase its 2022 loss?</h2>
      <p>QQQM closed 2021 at $163.55. Its 33.03% fall in 2022 meant the fund needed a gain of about 49% to break even.
        The next year it rose 53.88% and closed at $168.54. Across both years, the price gain was just <strong>3.05%</strong>.</p>
      <p>That calculation starts at year-end. An investor who bought at the earlier peak had a different wait.
        The <a href="#qqqm-recovery">recovery chart</a> shows when QQQM regained each previous high.</p>
      <h2>What does QQQM’s lower fee save?</h2>
      <p>At the December 2026 expense ratios, a constant $10,000 balance costs about $15 a year in
        {' '}<a href="https://www.invesco.com/us/en/financial-products/etfs/invesco-nasdaq-100-etf.html">QQQM</a> and $18 in
        {' '}<a href="https://www.invesco.com/qqq-etf/en/home.html">QQQ</a>. Market prices, trading spreads and the timing of distributions can affect the actual difference.
        {' '}<a href="#qqqm-compare">Compare ending values over the same trading days</a>.</p>
    </section>}
  />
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
        annualThrough(dataset)
      }
      benchmarkAsOfDate={
        benchmarkDataset && annualThrough(benchmarkDataset)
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

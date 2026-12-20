import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI NVDA ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

const articleTitle = "NVIDIA (NVDA) Stock Price, Returns, Risk & Backtests"
const articleDescription = "See NVIDIA stock returns by year since 2000, drawdowns and recoveries. Backtest NVDA, SMH and QQQ, optimize weights and run Monte Carlo simulations."

export const nvdaAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "NVDA",
  slug: "nvda-returns",
  name: "NVIDIA",
  shortName: "NVIDIA",
  startYear: 2000,
  author: kamalResearchAuthor,
  canonicalPath: "/nvda-returns/",
  embedPath: "/embed/nvda-returns/",
  csvPath: "/data/nvda-annual-returns.csv",
  returnType: "NVIDIA Price Return",
  sourceLabel: "Yahoo Finance — NVIDIA Corporation (NVDA)",
  categories: ["stock", "sp500", "nasdaq", "djia"],
  newsSymbols: ["NVDA"],
  chart: {
    id: "nvda-historical-annual-returns",
    title: "NVIDIA Historical Annual Returns by Year",
    rangeSubtitleSuffix: "Interactive NVIDIA price-return history.",
    metricLabel: "Annual price return",
    positiveLabel: "Positive year",
    negativeLabel: "Negative year",
    height: 540,
  },
  seo: {
    title: articleTitle,
    h1: articleTitle,
    researchUpdated: "2026-12-20",
    description: articleDescription,
    socialTitle: articleTitle,
    socialDescription: articleDescription,
    socialImage: "/images/social/nvda-sp500-drawdown-og.png",
  },
}

import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI NVDA ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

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
    title: "NVIDIA (NVDA) Stock Returns, Drawdowns & Recovery Since 2000",
    h1: "NVIDIA (NVDA) Stock Returns by Year, Drawdowns and Recovery — Price, Total and Real Returns",
    description: "Explore NVIDIA stock returns by year since 2000. Compare price, total and real returns. See the biggest drawdowns and find how long each recovery took.",
    socialTitle: "NVIDIA (NVDA) Returns, Drawdowns and Recovery",
    socialDescription: "How far did NVDA fall from its peak, and how long did recovery take? Compare annual returns since 2000, with dividends and after inflation.",
    socialImage: "/images/social/nvda-sp500-drawdown-og.png",
  },
}

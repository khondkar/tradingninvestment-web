import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI NVDA ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

const articleTitle = "NVIDIA Stock (NVDA) Took 3,131 Days to Regain Its 2007 High"
const articleDescription = "Compare NVIDIA’s 2002, 2007 and 2021 crashes. Explore NVDA stock returns since 2000, risk and recovery charts. Compare six ETFs and test trading strategies."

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
  publicData: {
    annualMeasures: ['Price return (%)','Total return with dividends reinvested (%)','Inflation-adjusted total return (%)'],
    comparison: { path:'/data/nvda-comparison.csv', firstDate:'2010-03-11', section:'nvda-compare', symbols:['NVDA','SMH','SOXX','XLK','QQQ','SPY','DIA'] },
  },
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
    researchUpdated: "2026-12-22",
    description: articleDescription,
    socialTitle: "Why did NVIDIA investors wait 1,356 extra days to break even?",
    socialDescription: "NVIDIA fell 89.72% from its 2002 high. Buyers at the 2007 peak faced a smaller loss and a longer wait. See what happened to $10,000 in each decline.",
    socialImage: "/images/social/nvda-study-og.png",
  },
}

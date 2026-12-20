import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI CAT ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

const articleTitle = "Caterpillar (CAT) Stock Price, Returns, Risk & Backtests"
const articleDescription = "See Caterpillar stock returns by year since 1981, drawdowns and recoveries. Backtest CAT, XLI and DIA, optimize weights and run Monte Carlo simulations."

export const catAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "CAT",
  slug: "cat-stock-price-returns-risk-backtests",
  name: "Caterpillar",
  shortName: "Caterpillar",
  startYear: 1981,
  author: kamalResearchAuthor,
  canonicalPath: "/cat-stock-price-returns-risk-backtests/",
  embedPath: "/embed/cat-stock-price-returns-risk-backtests/",
  csvPath: "/data/cat-annual-returns.csv",
  returnType: "Caterpillar Price Return",
  sourceLabel: "Yahoo Finance — Caterpillar Inc. (CAT)",
  categories: ["stock", "sp500", "djia"],
  newsSymbols: ["CAT"],
  chart: {
    id: "cat-historical-annual-returns",
    title: "Caterpillar Historical Annual Returns by Year",
    rangeSubtitleSuffix: "Interactive Caterpillar price-return history.",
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
    socialImage: "/images/social/cat-total-return-og.png",
  },
}

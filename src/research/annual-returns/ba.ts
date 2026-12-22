import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI BA ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

const articleTitle = "Boeing Stock (BA) Rebounded 116% in 2020. Still Down 53%."
const articleDescription = "Boeing surged 116% from its 2020 low. Why was $10,000 invested at the 2019 high worth only $4,662 before dividends? Explore BA returns, risk and backtests."

export const baAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "BA",
  slug: "ba-stock-price-returns-risk-backtests",
  name: "Boeing",
  shortName: "Boeing",
  startYear: 1981,
  author: kamalResearchAuthor,
  canonicalPath: "/ba-stock-price-returns-risk-backtests/",
  embedPath: "/embed/ba-stock-price-returns-risk-backtests/",
  csvPath: "/data/ba-annual-returns.csv",
  publicData: {
    annualMeasures: ["Price return (%)", "Total return with dividends reinvested (%)", "Inflation-adjusted total return (%)"],
    comparison: {
      path: "/data/ba-comparison.csv", firstDate: "2011-09-29", section: "ba-compare",
      symbols: ["BA", "SPY", "DIA", "XLI", "ITA", "XAR", "PPA"],
    },
  },
  returnType: "Boeing Price Return",
  sourceLabel: "Yahoo Finance — The Boeing Company (BA)",
  categories: ["stock", "sp500", "djia"],
  newsSymbols: ["BA"],
  chart: {
    id: "ba-historical-annual-returns",
    title: "Boeing Historical Annual Returns by Year",
    rangeSubtitleSuffix: "Interactive Boeing price-return history.",
    metricLabel: "Annual price return",
    positiveLabel: "Positive year",
    negativeLabel: "Negative year",
    height: 540,
  },
  seo: {
    title: articleTitle,
    h1: "Boeing (BA) Stock Price, Returns, Risk & Backtests",
    researchUpdated: "2026-12-22",
    description: articleDescription,
    socialTitle: "Boeing Stock More Than Doubled. Why Was $10,000 Still Worth $4,662?",
    socialDescription: "Follow BA from its 2019 high to its 2020 low and the 53-session rebound. See how the purchase date and dividends changed the result.",
    socialImage: "/images/social/ba-rebound-og.png",
  },
}

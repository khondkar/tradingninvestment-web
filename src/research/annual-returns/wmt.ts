import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

// ============================================================================
// TNI WMT ANNUAL RETURNS — ASSET CONFIGURATION
// ============================================================================

const articleTitle = "Walmart Stock (WMT) Returned 20% in 2008. Then It Fell."
const articleDescription = "The XRT retail ETF lost 38% in 2008, then gained 77% in 2009 as Walmart lost 2.6%. Compare two $10,000 investments with dividends reinvested."

export const wmtAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "WMT",
  slug: "wmt-stock-price-returns-risk-backtests",
  name: "Walmart",
  shortName: "Walmart",
  startYear: 1981,
  author: kamalResearchAuthor,
  canonicalPath: "/wmt-stock-price-returns-risk-backtests/",
  embedPath: "/embed/wmt-stock-price-returns-risk-backtests/",
  csvPath: "/data/wmt-annual-returns.csv",
  publicData: {
    annualMeasures: ["Price return (%)", "Total return with dividends reinvested (%)", "Inflation-adjusted total return (%)"],
    comparison: {
      path: "/data/wmt-comparison.csv", firstDate: "2006-06-22", section: "wmt-compare",
      symbols: ["WMT", "SPY", "DIA", "XRT", "IWD", "IWN", "XLP"],
    },
  },
  returnType: "Walmart Price Return",
  sourceLabel: "Yahoo Finance — Walmart Inc. (WMT)",
  categories: ["stock", "sp500", "djia"],
  newsSymbols: ["WMT"],
  chart: {
    id: "wmt-historical-annual-returns",
    title: "Walmart Historical Annual Returns by Year",
    rangeSubtitleSuffix: "Interactive Walmart price-return history.",
    metricLabel: "Annual price return",
    positiveLabel: "Positive year",
    negativeLabel: "Negative year",
    height: 540,
  },
  seo: {
    title: articleTitle,
    h1: "Walmart (WMT) Stock Price, Returns, Risk & Backtests",
    researchUpdated: "2026-12-22",
    description: articleDescription,
    socialTitle: "Walmart Returned 20% in 2008. Could Retail Catch Up?",
    socialDescription: "The XRT retail ETF lost 38% in 2008, then gained 77% in 2009 as Walmart lost 2.6%. Which $10,000 investment ended 2009 ahead?",
    socialImage: "/images/social/wmt-total-return-og.png",
  },
}

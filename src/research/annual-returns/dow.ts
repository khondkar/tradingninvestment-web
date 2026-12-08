// ============================================================================
// TNI ANNUAL RETURNS — DOW JONES ASSET CONFIGURATION
// ============================================================================

import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

const dowReturnsTitle =
  "Stock Market Historical Returns: Dow Jones Returns by Year, Drawdowns and Recovery (1921–Present)"

const dowReturnsDescription =
  "Total return with dividends averaged 11.15% for the Dow (1929–2025). Which peak took 25 years to regain? Compare 7.11% on price alone and 7.85% after inflation."

export const dowAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "^DJI",
  slug: "stock-market-historical-returns",
  name: "Dow Jones Industrial Average",
  shortName: "Dow Jones",
  startYear: 1921,
  author: kamalResearchAuthor,

  intelligenceEyebrow:
    "DOW JONES INTELLIGENCE",

  canonicalPath: "/stock-market-historical-returns/",
  embedPath: "/embed/stock-market-historical-returns/",
  csvPath: "/data/dow-annual-returns.csv",

  returnType: "Dow Jones Industrial Average Price Return",
  sourceLabel:
    "TNI historical data (1921–1992); Yahoo Finance — Dow Jones Industrial Average (^DJI) (1993–present)",
  categories: ["index", "dow"],
  newsSymbols: ["DIA", "^DJI"],

  chart: {
    id: "dow-jones-historical-annual-returns",
    title: "Dow Jones Historical Annual Returns by Year",
    rangeSubtitleSuffix:
      "Interactive Dow Jones price-return history.",
    metricLabel: "Annual price return",
    positiveLabel: "Positive year",
    negativeLabel: "Negative year",
    height: 540,
  },

  seo: {
    h1: dowReturnsTitle,
    title: dowReturnsTitle,
    description: dowReturnsDescription,
    socialTitle: dowReturnsTitle,
    socialDescription: dowReturnsDescription,
    socialImage:
      "/images/social/stock-market-historical-returns-og.png",
  },
} as const

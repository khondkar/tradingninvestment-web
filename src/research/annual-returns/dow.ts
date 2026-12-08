// ============================================================================
// TNI ANNUAL RETURNS — DOW JONES ASSET CONFIGURATION
// ============================================================================

import type { AnnualReturnsAssetConfig } from "./types"
import { current_year } from "../../data/charts/dowAnnualReturns.json"
import { kamalResearchAuthor } from "../author"

const dowReturnsDescription =
  "Total return of 11.15% or price gains of 7.11% a year? See what dividends added to the Dow Jones from 1929 to 2025 and why inflation left a 7.85% real return."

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
    title:
      "Stock Market Historical Returns: 100+ Years of Dow Jones Returns",
    description: dowReturnsDescription,
    socialTitle:
      `Stock Market Historical Returns: Dow Jones Returns by Year (1921–${current_year.year})`,
    socialDescription: dowReturnsDescription,
    socialImage:
      "/images/social/stock-market-historical-returns-og.png",
  },
} as const

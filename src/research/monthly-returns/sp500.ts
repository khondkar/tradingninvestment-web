// ============================================================================
// TNI S&P 500 MONTHLY RETURNS — ASSET CONFIG
// ============================================================================

import type {
  MonthlyReturnsAssetConfig,
} from "./types"
import { kamalResearchAuthor } from '../author'


export const sp500MonthlyReturnsConfig:
  MonthlyReturnsAssetConfig = {

  symbol: "^GSPC",

  slug: "sp-500-monthly-returns",

  name: "S&P 500",

  shortName: "S&P 500",

  startYear: 1928,

  canonicalPath:
    "/sp-500-monthly-returns/",

  returnType:
    "S&P 500 Monthly Price Return",

  sourceLabel:
    "Yahoo Finance — S&P 500 Index (^GSPC)",

  author: kamalResearchAuthor,

  categories: [
    "index",
    "sp500",
  ],

  newsSymbols: [
    "SPY",
    "SPX",
    "^GSPC",
  ],

  chart: {
    id:
      "sp500-historical-monthly-returns",

    title:
      "S&P 500 Historical Monthly Returns",

    metricLabel:
      "Monthly price return",
  },

  seo: {
    title:
      "S&P 500 Monthly Returns | Chart and Table Since 1928",

    description:
      "See S&P 500 monthly returns since 1928 in a chart and year-by-year table. Compare this month’s price return with its historical average and median.",
  },
}

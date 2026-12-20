import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

const articleTitle = "TQQQ Returns by Year, YTD, Holdings & Backtests"
const articleDescription = "Check TQQQ returns and holdings. Backtest TQQQ, QLD and QQQ, model pre-2010 crashes, run Monte Carlo simulations and optimize portfolio weights."

export const tqqqAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "TQQQ",
  slug: "tqqq-returns",
  name: "ProShares UltraPro QQQ",
  shortName: "TQQQ",
  startYear: 2011,
  author: kamalResearchAuthor,

  intelligenceEyebrow:
    "ProShares UltraPro QQQ · Nasdaq-100 · 3× daily",

  canonicalPath:
    "/tqqq-returns/",

  embedPath:
    "/embed/tqqq-returns/",

  csvPath:
    "/data/tqqq-annual-returns.csv",

  returnType:
    "TQQQ Price Return",

  sourceLabel:
    "Yahoo Finance — ProShares UltraPro QQQ (TQQQ)",

  categories: [
    "etf",
    "leveraged-etf",
    "nasdaq-100",
  ],

  newsSymbols: [
    "TQQQ",
    "QLD",
    "QQQ",
  ],

  leveragedEtf: {
    issuer: "ProShares",
    leverageLabel: "3× long",
    dailyObjective:
      "Seeks daily investment results, before fees and expenses, corresponding to three times (3×) the daily performance of the Nasdaq-100 Index.",
    benchmarkName: "QQQ",
    benchmarkTicker: "QQQ",
    inceptionDate: "2010-02-09",
    officialUrl:
      "https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq",
    showRolling10Year: true,
    structureSummary:
      "TQQQ uses derivatives and other financial instruments to pursue leveraged daily exposure to the Nasdaq-100.",
  },

  chart: {
    id:
      "tqqq-historical-annual-returns",

    title:
      "TQQQ Historical Annual Returns by Year",

    rangeSubtitleSuffix:
      "Interactive TQQQ price-return history.",

    metricLabel:
      "Annual price return",

    positiveLabel:
      "Positive year",

    negativeLabel:
      "Negative year",

    height: 540,
  },

  seo: {
    title: articleTitle,
    h1: articleTitle,
    researchUpdated: "2026-12-20",
    description: articleDescription,
    socialTitle: articleTitle,
    socialDescription: articleDescription,
    socialImage:
      "/images/social/tqqq-qld-qqq-drawdown-recovery-og.png",
  },
}

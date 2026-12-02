import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

export const qldAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "QLD", slug: "qld-return-drawdown-recovery", name: "ProShares Ultra QQQ", shortName: "QLD",
  startYear: 2007, author: kamalResearchAuthor,
  intelligenceEyebrow: "QLD LEVERAGED ETF INTELLIGENCE",
  canonicalPath: "/qld-return-drawdown-recovery/", embedPath: "/embed/qld-return-drawdown-recovery/",
  csvPath: "/data/qld-annual-returns.csv", returnType: "QLD Price Return",
  sourceLabel: "Yahoo Finance — QLD and QQQ", categories: ["etf", "leveraged-etf"], newsSymbols: ["QLD", "QQQ", "TQQQ"],
  companyContext: {
    title: "What did it take for QLD to break even?",
    paragraphs: [
      "At the October 2007 high, $10,000 in QLD fell to about $1,687 by March 9, 2009, with distributions reinvested. From that low, the position needed a gain of roughly 493% to break even. QLD regained its peak on March 19, 2012. QQQ had already recovered on December 8, 2010.",
      "Daily leverage helps explain the gap. If the Nasdaq-100 rises 10% and then falls 9.09%, it finishes roughly where it started. A fund delivering exactly twice each daily move would gain 20% and then lose 18.18%. Its original $100 would end near $98.18 before fees.",
      "The QLD and QQQ history begins June 21, 2006. Complete calendar-year price returns start in 2007. The three-fund comparison begins in February 2010, when TQQQ began trading, so its maximum drawdown answers a different question. Only the longer QLD and QQQ series captures the financial crisis."
    ]
  },
  leveragedEtf: {
    issuer: "ProShares", leverageLabel: "2× long", benchmarkName: "Nasdaq-100", benchmarkTicker: "^NDX",
    inceptionDate: "2006-06-19", officialUrl: "https://www.proshares.com/our-etfs/leveraged-and-inverse/qld",
    dailyObjective: "Seeks twice the daily performance of the Nasdaq-100 Index before fees and expenses.",
    showRolling10Year: true,
    structureSummary: "QLD resets its leverage daily. The sequence of daily returns, financing and fees affect its cumulative performance.",
    compositionNotes: ["QQQ provides an investable comparison for the Nasdaq-100.", "ProShares publishes current exposures, holdings and fund documents."]
  },
  chart: { id: "qld-historical-annual-returns", title: "QLD annual price returns",
    rangeSubtitleSuffix: "QLD calendar-year price returns.", metricLabel: "Annual price return",
    positiveLabel: "Positive year", negativeLabel: "Negative year", height: 540 },
  seo: {
    title: "QLD Returns, Drawdowns and Recovery vs. QQQ and TQQQ | TNI",
    h1: "QLD Returns, Drawdowns and Recovery",
    description: "QLD fell 83% in the financial crisis. Explore its annual returns, see how long recovery took and compare QQQ, QLD and TQQQ over matching dates.",
    socialTitle: "QLD fell 83%. How long did it take to recover?",
    socialDescription: "Trace the fall from $10,000 to $1,687, the climb back to even and the difference daily leverage made.",
    socialImage: "/images/social/qld-drawdown-recovery.png"
  }
}

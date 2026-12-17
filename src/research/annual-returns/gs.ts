import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

export const gsAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "GS",
  slug: "gs-stock-returns",
  name: "Goldman Sachs",
  shortName: "Goldman Sachs",
  startYear: 2000,
  author: kamalResearchAuthor,

  intelligenceEyebrow:
    "GOLDMAN SACHS STOCK INTELLIGENCE",

  canonicalPath:
    "/gs-stock-returns/",

  embedPath:
    "/embed/gs-stock-returns/",

  csvPath:
    "/data/gs-annual-returns.csv",

  returnType:
    "Goldman Sachs Price Return",

  sourceLabel:
    "Yahoo Finance — The Goldman Sachs Group, Inc. (GS)",

  categories: [
    "stock",
    "sp500",
    "djia",
  ],

  newsSymbols: [
    "GS",
  ],

  chart: {
    id:
      "gs-historical-annual-returns",

    title:
      "Goldman Sachs (GS) Historical Annual Returns by Year",

    rangeSubtitleSuffix:
      "Interactive Goldman Sachs stock price-return history.",

    metricLabel:
      "Annual price return",

    positiveLabel:
      "Positive year",

    negativeLabel:
      "Negative year",

    height: 540,
  },

  seo: {
    title: "Goldman Sachs (GS) Stock Returns by Year Since 2000",
    h1: "Goldman Sachs Stock Returns and the Long Recovery After 2008",
    description: "GS gained 100.07% in 2009. Why did it take until 2017 to regain its 2007 high? See Goldman Sachs returns by year, with dividends and after inflation.",
    socialTitle: "Goldman Sachs (GS) Stock Returns Since 2000",
    socialDescription: "GS fell 60.76% in 2008 and doubled in 2009. When did investors break even? Compare annual returns since 2000 and drawdowns against the S&P 500.",

    socialImage:
      "/images/social/gs-stock-intelligence-og.png",
  },
}

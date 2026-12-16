import type { AnnualReturnsAssetConfig } from "./types"
import { kamalResearchAuthor } from "../author"

const title = "Nasdaq Returns by Year, Distribution & Drawdowns Since 1972"
const description =
  "Nasdaq annual price returns ranged from −40.54% to +85.59% since 1972. Which range was most common? Compare price, total and real returns, drawdowns and recovery."

export const nasdaqAnnualReturnsConfig: AnnualReturnsAssetConfig = {
  symbol: "^IXIC",
  slug: "nasdaq-historical-annual-returns",
  name: "Nasdaq Composite",
  shortName: "Nasdaq",
  startYear: 1972,
  author: kamalResearchAuthor,

  // TNI NASDAQ — INDEX INTELLIGENCE IDENTITY
  intelligenceEyebrow:
    "NASDAQ INTELLIGENCE",

  canonicalPath: "/nasdaq-historical-annual-returns/",
  embedPath: "/embed/nasdaq-historical-annual-returns/",
  csvPath: "/data/nasdaq-annual-returns.csv",

  returnType: "Nasdaq Composite Price Return",
  sourceLabel: "Yahoo Finance — Nasdaq Composite (^IXIC)",
  categories: ["index", "nasdaq"],
  newsSymbols: ["^IXIC"],

  chart: {
    id: "nasdaq-historical-annual-returns",
    title: "Nasdaq Composite Historical Annual Returns by Year",
    rangeSubtitleSuffix:
      "Interactive Nasdaq Composite price-return history.",
    metricLabel: "Annual price return",
    positiveLabel: "Positive year",
    negativeLabel: "Negative year",
    height: 540,
  },

  seo: {
    h1: "Nasdaq Composite Returns by Year, Distribution and Recovery — Price, Total and Real Returns",
    title,
    description,
    socialTitle: title,
    socialDescription: description,
    socialImage:
      "/images/social/nasdaq-returns-distribution.png",
  },
} as const

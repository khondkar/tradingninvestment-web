import indexFunds from '../../pages/sectors/index-funds.json'
import { qqqAnnualReturnsConfig } from "./qqq"

const slug = "spy-return-drawdown-recovery"
const publication=indexFunds.find(page=>page.symbol==='SPY')!

export const spyAnnualReturnsConfig = {
  ...qqqAnnualReturnsConfig,
  symbol: "SPY", shortName: "SPY", slug, name: "SPDR S&P 500 ETF Trust",
  startYear: 1994, categories: ["etf"], newsSymbols: ["SPY"],
  canonicalPath: "/" + slug + "/", embedPath: "/embed/" + slug + "/", csvPath: "/data/spy-annual-returns.csv",
  returnType: "Price return", sourceLabel: "Yahoo Finance",
  chart: { ...qqqAnnualReturnsConfig.chart, id: "spy-annual-returns", title: "SPY annual price returns",
    rangeSubtitleSuffix: "Annual price returns." },
  seo: { h1: publication.title, title: publication.seoTitle, description: publication.seoDescription ?? publication.description,
    socialTitle: publication.socialTitle, socialDescription: publication.socialDescription ?? publication.seoDescription ?? publication.description, socialImage: publication.image }
}

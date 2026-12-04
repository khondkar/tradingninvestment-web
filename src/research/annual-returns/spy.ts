import { qqqAnnualReturnsConfig } from "./qqq"

const slug = "spy-return-drawdown-recovery"
const title = "SPY Returns by Year, Historical Drawdowns and Recovery Times"
const description = "SPY fell 34% in 2020 and regained its peak in 173 days. Its smaller 25% drop in 2022 took 709 days to recover. Explore SPY returns since 1994."

export const spyAnnualReturnsConfig = {
  ...qqqAnnualReturnsConfig,
  symbol: "SPY", shortName: "SPY", slug, name: "SPDR S&P 500 ETF Trust",
  startYear: 1994, categories: ["etf"], newsSymbols: ["SPY"],
  canonicalPath: "/" + slug + "/", embedPath: "/embed/" + slug + "/", csvPath: "",
  returnType: "Price return", sourceLabel: "Yahoo Finance",
  chart: { ...qqqAnnualReturnsConfig.chart, id: "spy-annual-returns", title: "SPY annual price returns",
    rangeSubtitleSuffix: "Annual price returns." },
  seo: { h1: "How Much Has SPY Returned, How Far Has It Fallen, and How Long Did Recovery Take?", title, description, socialTitle: title,
    socialDescription: description, socialImage: "/images/social/research/" + slug + "-tni-og.png" }
}

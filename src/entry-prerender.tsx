export {researchItems} from './research/discovery'
import { renderToStaticMarkup } from 'react-dom/server'

import sp500AnnualReturns from './data/charts/sp500AnnualReturns.json'
import dowAnnualReturns from './data/charts/dowAnnualReturns.json'
import nasdaqAnnualReturns from './data/charts/nasdaqAnnualReturns.json'
import sp500MonthlyReturns from './data/charts/sp500MonthlyReturns.json'
import nasdaqMetadata from './data/market/nasdaq/metadata.json'
import sp500Metadata from './data/market/sp500/metadata.json'

import { sp500AnnualReturnsConfig } from './research/annual-returns/sp500'
import { dowAnnualReturnsConfig } from './research/annual-returns/dow'
import { nasdaqAnnualReturnsConfig } from './research/annual-returns/nasdaq'
import { publishedAnnualReturnsResearchRegistry } from './research/annual-returns/registry'
import { getStockResearchData, type StockStudy } from './research/annual-returns/stockDataRegistry'
import { getEtfResearchData, type QqqmData } from './research/annual-returns/etfDataRegistry'
import { getLeveragedEtfResearchData, type SoxlStudy, type SqqqStudy } from './research/annual-returns/leveragedEtfDataRegistry'
import { sp500MonthlyReturnsConfig } from './research/monthly-returns/sp500'

import type { AnnualReturnsPageData } from './research/annual-returns/pageShared'
import type { AnnualReturnsAssetConfig } from './research/annual-returns/types'
import type { MonthlyReturnsDataset } from './research/monthly-returns/types'

import DowReturnsPage from './pages/DowReturnsPage'
export { dowFaq } from './components/research/DowHistoricalReturnsFAQ'
export { annualDataLinks } from './research/annual-returns/annualDataLinks'
import NasdaqReturnsPage from './pages/NasdaqReturnsPage'
import SP500ReturnsPage from './pages/SP500ReturnsPage'
import GenericAnnualReturnsPage from './templates/GenericAnnualReturnsPage'
import StockAnnualReturnsPage from './templates/StockAnnualReturnsPage'
import DISReturnsPage from './pages/DISReturnsPage'
import KOReturnsPage from './pages/KOReturnsPage'
import VReturnsPage from './pages/VReturnsPage'
import AVGOReturnsPage from './pages/AVGOReturnsPage'
import METAReturnsPage from './pages/METAReturnsPage'
import MUReturnsPage from './pages/MUReturnsPage'
import CSCOReturnsPage from './pages/CSCOReturnsPage'
import HDReturnsPage from './pages/HDReturnsPage'
import CVXReturnsPage from './pages/CVXReturnsPage'
import UNHReturnsPage from './pages/UNHReturnsPage'
import BAReturnsPage from './pages/BAReturnsPage'
import WMTReturnsPage from './pages/WMTReturnsPage'
import CATReturnsPage from './pages/CATReturnsPage'
import NVDAReturnsPage from './pages/NVDAReturnsPage'
import LeveragedEtfAnnualReturnsPage from './templates/LeveragedEtfAnnualReturnsPage'
import TqqqAnnualReturnsPage from './templates/TqqqAnnualReturnsPage'
import EtfAnnualReturnsPage from './templates/EtfAnnualReturnsPage'
import type { ReturnMethodRow } from './components/charts/DividendCompoundingExplorer'
import type { LeveragedEtfDrawdownDataset } from './components/research/LeveragedEtfDrawdownComparison'
import GenericMonthlyReturnsPage from './templates/GenericMonthlyReturnsPage'
import AverageStockMarketReturnPage from './pages/AverageStockMarketReturnPage'

export type AnnualPrerenderPage = {
  config: AnnualReturnsAssetConfig
  dataset: AnnualReturnsPageData
  benchmarkDataset?: AnnualReturnsPageData
  benchmarkName?: string
  assetAsOfDate?: string
  benchmarkAsOfDate?: string
  study?: StockStudy
  soxlStudy?: SoxlStudy
  sqqq?: SqqqStudy
  qqqm?: QqqmData
  returnMethodsData?: ReturnMethodRow[]
  drawdownData?: LeveragedEtfDrawdownDataset
}

const indexResearchData: Record<
  string,
  AnnualPrerenderPage
> = {
  "^DJI": {
    config: dowAnnualReturnsConfig,
    dataset: dowAnnualReturns as AnnualReturnsPageData,
  },
  "^GSPC": {
    config: sp500AnnualReturnsConfig,
    dataset: sp500AnnualReturns as AnnualReturnsPageData,
    assetAsOfDate: sp500Metadata.last_date,
  },
  "^IXIC": {
    config: nasdaqAnnualReturnsConfig,
    dataset: nasdaqAnnualReturns as AnnualReturnsPageData,
    benchmarkDataset: sp500AnnualReturns as AnnualReturnsPageData,
    benchmarkName: "S&P 500",
    assetAsOfDate: nasdaqMetadata.last_date,
    benchmarkAsOfDate: sp500Metadata.last_date,
  },
}

function resolveAnnualPrerenderPage(
  config: AnnualReturnsAssetConfig,
): AnnualPrerenderPage {
  const symbol = config.symbol

  if (config.categories.includes("leveraged-etf")) {
    const data = getLeveragedEtfResearchData(symbol)
    if (!data) {
      throw new Error(`Missing leveraged ETF data: ${symbol}`)
    }
    return {
      config,
      soxlStudy: data.study,
      sqqq:data.sqqq,
      dataset: data.annualReturns,
      benchmarkDataset: data.benchmarkAnnualReturns,
      benchmarkName: data.benchmarkName,
      returnMethodsData: data.returnMethods,
      drawdownData: data.drawdownData,
    }
  }

  if (config.categories.includes("etf")) {
    const data = getEtfResearchData(symbol)
    if (!data) {
      throw new Error(`Missing ETF data: ${symbol}`)
    }
    const benchmark = getEtfResearchData("SPY")
    return {
      qqqm:data.qqqm,
      config,
      dataset: data.annualReturns,
      benchmarkDataset:
        symbol === "SPY" ? getEtfResearchData("QQQ")?.annualReturns : symbol === "QQQ" ? benchmark?.annualReturns : undefined,
      benchmarkName: symbol === "QQQ" ? "SPY" : undefined,
      returnMethodsData: data.returnMethods,
    }
  }

  if (config.categories.includes("stock")) {
    const data = getStockResearchData(symbol)
    if (!data) {
      throw new Error(`Missing stock data: ${symbol}`)
    }
    return {
      config,
      dataset: data.annualReturns,
      study: data.study,
      benchmarkDataset: sp500AnnualReturns as AnnualReturnsPageData,
      benchmarkName: "S&P 500",
      returnMethodsData: data.returnMethods,
      drawdownData: data.drawdownData,
    }
  }

  const indexData = indexResearchData[symbol]
  if (!indexData) {
    throw new Error(`Missing index data: ${symbol}`)
  }
  return { ...indexData, config }
}

export {loadQuoteSeries} from './research/annual-returns/quoteSeries'
export function renderAnnualPage(page: AnnualPrerenderPage) {
  if (page.config.symbol === "^DJI") return renderToStaticMarkup(<DowReturnsPage />)
  if (page.config.symbol === "^GSPC") return renderToStaticMarkup(<SP500ReturnsPage />)
  if (page.config.symbol === "^IXIC") return renderToStaticMarkup(<NasdaqReturnsPage />)
  if (
    page.returnMethodsData &&
    page.config.categories.includes('leveraged-etf')
  ) {
    const Page = page.config.symbol === 'TQQQ' ? TqqqAnnualReturnsPage : LeveragedEtfAnnualReturnsPage
    return renderToStaticMarkup(
      <Page
        config={page.config}
        study={page.soxlStudy}
        sqqq={page.sqqq}
        dataset={page.dataset}
        benchmarkDataset={page.benchmarkDataset!}
        benchmarkName={page.benchmarkName ?? 'QQQ'}
        returnMethodsData={page.returnMethodsData}
        drawdownData={page.drawdownData}
      />,
    )
  }

  if (
    page.returnMethodsData &&
    page.config.categories.includes('etf') &&
    !page.config.categories.includes('leveraged-etf')
  ) {
    return renderToStaticMarkup(
      <EtfAnnualReturnsPage
        qqqm={page.qqqm}
        benchmarkDataset={page.benchmarkDataset}
        config={page.config}
        dataset={page.dataset}
        returnMethodsData={page.returnMethodsData}
      />,
    )
  }

  if (page.returnMethodsData || page.config.symbol === 'AMD') {
    const Page = page.config.symbol === 'DIS' ? DISReturnsPage
      : page.config.symbol === 'KO' ? KOReturnsPage
      : page.config.symbol === 'V' ? VReturnsPage
      : page.config.symbol === 'AVGO' ? AVGOReturnsPage
      : page.config.symbol === 'META' ? METAReturnsPage
      : page.config.symbol === 'MU' ? MUReturnsPage
      : page.config.symbol === 'CSCO' ? CSCOReturnsPage
      : page.config.symbol === 'HD' ? HDReturnsPage
      : page.config.symbol === 'CVX' ? CVXReturnsPage
      : page.config.symbol === 'UNH' ? UNHReturnsPage
      : page.config.symbol === 'BA' ? BAReturnsPage
      : page.config.symbol === 'WMT' ? WMTReturnsPage
      : page.config.symbol === 'CAT' ? CATReturnsPage
      : page.config.symbol === 'NVDA' ? NVDAReturnsPage : StockAnnualReturnsPage
    return renderToStaticMarkup(
      <Page
        study={page.study}
        config={page.config}
        dataset={page.dataset}
        returnMethodsData={page.returnMethodsData}
        drawdownData={page.drawdownData}
      />,
    )
  }

  return renderToStaticMarkup(
    <GenericAnnualReturnsPage
      config={page.config}
      dataset={page.dataset}
      benchmarkDataset={page.benchmarkDataset}
      benchmarkName={page.benchmarkName}
      assetAsOfDate={page.assetAsOfDate}
      benchmarkAsOfDate={page.benchmarkAsOfDate}
    />,
  )
}

// Only generate static HTML for research whose publication time has arrived.
export const annualPrerenderPages: AnnualPrerenderPage[] =
  publishedAnnualReturnsResearchRegistry.map(
    (entry) => resolveAnnualPrerenderPage(entry.config),
  )

export const monthlyPrerenderPages = [
  {
    config: sp500MonthlyReturnsConfig,
    dataset: sp500MonthlyReturns as MonthlyReturnsDataset,
  },
]

export function renderMonthlyPage(
  page: (typeof monthlyPrerenderPages)[number],
) {
  return renderToStaticMarkup(
    <GenericMonthlyReturnsPage
      config={page.config}
      dataset={page.dataset}
    />,
  )
}


// ============================================================================
// TNI AVERAGE STOCK MARKET RETURN — SSR / STATIC PRERENDER
// ============================================================================

export function renderAverageStockMarketReturnPage() {
  return renderToStaticMarkup(
    <AverageStockMarketReturnPage />,
  )
}

export { reportMetadata, returnQuestions, rollingCsv, rollingFile, annualFile } from './research/market-returns/report'

export { defaultRollingGraphic } from './research/market-returns/rollingGraphic'

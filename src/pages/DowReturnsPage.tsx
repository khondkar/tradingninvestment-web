import { annualThrough } from '../research/annual-returns/calculations'
import dowAnnualReturns from "../data/charts/dowAnnualReturns.json"
import adjustments from "../data/charts/dowReturnAdjustments.json"
import sp500AnnualReturns from "../data/charts/sp500AnnualReturns.json"
import { NasdaqDistribution } from "../components/research/NasdaqDistribution"
import dowHistoricalPrices from "../data/charts/dowHistoricalPrices.json"
import dowHistoricalAnnotations from "../data/charts/dowHistoricalAnnotations.json"

import { dowAnnualReturnsConfig } from "../research/annual-returns/dow"
import type { AnnualReturnsPageData } from "../research/annual-returns/pageShared"
import type {
  TNIHistoricalPricePoint,
  TNIHistoricalPriceAnnotation,
} from "../charts/tni/tniChartTypes"

import GenericAnnualReturnsPage from "../templates/GenericAnnualReturnsPage"
import GenericHistoricalPriceChart from "../templates/GenericHistoricalPriceChart"
import DowReturnSections, { DowReturnsAnalysis } from "../components/research/DowReturnSections"
import DowHistoricalReturnsFAQ from "../components/research/DowHistoricalReturnsFAQ"

const dataset =
  dowAnnualReturns as AnnualReturnsPageData

const historicalPriceData =
  dowHistoricalPrices.data as TNIHistoricalPricePoint[]

const historicalAnnotations =
  dowHistoricalAnnotations as TNIHistoricalPriceAnnotation[]

export default function DowReturnsPage() {
  return (
    <GenericAnnualReturnsPage
      config={dowAnnualReturnsConfig}
      dataset={dataset}
      Body={DowReturnSections}
      showStatisticsHeading={false}
      showPeriodReturns={false}
      returnsArticle={<DowReturnsAnalysis />}
      benchmarkDataset={sp500AnnualReturns as AnnualReturnsPageData}
      benchmarkName="S&P 500"
      assetAsOfDate={dowAnnualReturns.current_year.through_date}
      benchmarkAsOfDate={annualThrough(sp500AnnualReturns)}
      adjustedReturnsThrough={new Date(Date.UTC(Number(adjustments.throughMonth.slice(0,4)),Number(adjustments.throughMonth.slice(5)),0)).toISOString().slice(0,10)}
      afterAnnualChart={rows => <NasdaqDistribution index="dow" method="price" rows={rows} />}
      beforeGrowthExplorer={
        <section
          style={{
            marginBottom: "30px",
            padding: "clamp(10px, 2vw, 22px)",
            border: "1px solid #e4ebf3",
            borderRadius: "14px",
            background: "#ffffff",
          }}
        >
          <GenericHistoricalPriceChart
            data={historicalPriceData}
            config={{
              id: "dow-jones-historical-price-chart",
              title: `Dow Jones Historical Chart: 1921–${dowAnnualReturns.current_year.year}`,
              subtitle:
                `Dow Jones closing prices through ${dowAnnualReturns.current_year.through_date}. Logarithmic scale.`,
              symbol: "^DJI",
              metricLabel: "Dow Jones",
              branding: {
                brandName: "TradingNInvestment",
                watermarkText:
                  "TradingNInvestment.com | TNI Research",
                sourceLabel:
                  "TNI historical data (1921–1991); Yahoo Finance (^DJI) (1992–present)",
              },
              height: 600,
              useLogScale: true,
              showWatermark: true,
              showSource: true,
              annotations: historicalAnnotations,
            }}
          />
        </section>
      }
      afterMethodology={<DowHistoricalReturnsFAQ />}
    />
  )
}

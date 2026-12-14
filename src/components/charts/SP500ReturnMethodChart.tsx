import {
  useMemo,
} from 'react'

import GenericAnnualReturnsChart from '../../templates/GenericAnnualReturnsChart'

import type {
  TNIAnnualReturnPoint,
  TNIAnnualReturnsChartConfig,
} from '../../charts/tni/tniChartTypes'

import datasetJson from '../../data/sp500-historical-return-methods.json'

export type SP500ReturnMode =
  | 'price_return'
  | 'total_return'
  | 'real_total_return'

export type SP500ReturnMethodChartRow = {
  year: number
  price_return: number
  total_return: number
  real_total_return: number
  inflation: number
  is_ytd: boolean
  data_through: string
  inflation_through: string
  real_return_through: string
  period_type: string
  price_source: string
  total_return_source: string
  inflation_source: string
  methodology: string
}

type Dataset = {
  dataset: string
  start_year: number
  end_year: number
  current_year_is_ytd: boolean
  data: SP500ReturnMethodChartRow[]
}

type Props = {
  mode: SP500ReturnMode
  data?: SP500ReturnMethodChartRow[]
  rangeLabel?: string
}

const dataset =
  datasetJson as Dataset

const MODE_CONFIG = {
  price_return: {
    title:
      'U.S. stock price returns',

    metricLabel:
      'Annual Price Return',
  },

  total_return: {
    title:
      'U.S. stock total returns',

    metricLabel:
      'Annual Total Return',
  },

  real_total_return: {
    title:
      'Real U.S. stock returns',

    metricLabel:
      'Inflation-Adjusted Total Return',
  },
} satisfies Record<
  SP500ReturnMode,
  {
    title: string
    metricLabel: string
  }
>

export default function SP500ReturnMethodChart({
  mode,
  data,
  rangeLabel,
}: Props) {
  const modeConfig =
    MODE_CONFIG[mode]

  const sourceRows =
    data ?? dataset.data

  const chartData =
    useMemo<
      TNIAnnualReturnPoint[]
    >(() => {
      return sourceRows.map(
        (row) => ({
          year: row.year,

          value:
            row[mode],

          label:
            row.is_ytd
              ? `${row.year} YTD`
              : String(row.year),
        }),
      )
    }, [
      sourceRows,
      mode,
    ])

  const subtitle =
    rangeLabel ??
    (
      `${dataset.start_year}–${dataset.end_year}`
      + (
        dataset.current_year_is_ytd
          ? ' YTD'
          : ''
      )
      + ` · ${modeConfig.metricLabel}`
    )

  // A selection can span several sources. The article lists them by date.
  const sourceLabel = 'TNI · see methodology below'

  const chartConfig =
    useMemo<
      Omit<
        TNIAnnualReturnsChartConfig,
        'data'
      >
    >(() => ({
      id:
        `sp500-${mode}`,

      title:
        modeConfig.title,

      subtitle,

      symbol:
        'U.S. stocks',

      metricLabel:
        modeConfig.metricLabel,

      positiveLabel:
        'Positive Return',

      negativeLabel:
        'Negative Return',

      branding: {
        brandName:
          'TradingNInvestment',

        watermarkText:
          'TradingNInvestment.com',

        sourceLabel,
      },

      showZeroLine: true,
      showWatermark: true,
      showSource: true,

      height: 620,
    }), [
      mode,
      modeConfig,
      sourceLabel,
      subtitle,
    ])

  return (
    <GenericAnnualReturnsChart
      data={chartData}
      config={chartConfig}
    />
  )
}

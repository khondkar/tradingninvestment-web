import sqqqAnnual from '../../data/charts/sqqqAnnualReturns.json'
import sqqqMethods from '../../data/charts/sqqqReturnMethods.json'
import sqqqBenchmark from '../../data/charts/sqqqBenchmarkAnnualReturns.json'
import daily from '../../data/market/sqqq/daily.csv?raw'
import rates from '../../data/market/sqqq/rates.csv?raw'
import snapshot from '../../data/market/sqqq/snapshot.json'
import qldAnnualReturns from "../../data/charts/qldAnnualReturns.json"
import qldReturnMethods from "../../data/charts/qldReturnMethods.json"
import qldBenchmarkAnnualReturns from "../../data/charts/qldBenchmarkAnnualReturns.json"
import qldVsQqqDrawdowns from "../../data/charts/qldVsQqqDrawdowns.json"
import uproAnnualReturns from "../../data/charts/uproAnnualReturns.json"
import uproReturnMethods from "../../data/charts/uproReturnMethods.json"
import uproBenchmarkAnnualReturns from "../../data/charts/uproBenchmarkAnnualReturns.json"
import uproVsSpyDrawdowns from "../../data/charts/uproVsSpyDrawdowns.json"
import tqqqAnnualReturns from "../../data/charts/tqqqAnnualReturns.json"
import tqqqReturnMethods from "../../data/charts/tqqqReturnMethods.json"
import qqqAnnualReturns from "../../data/charts/tqqqBenchmarkAnnualReturns.json"
import tqqqVsQqqDrawdowns from "../../data/charts/tqqqVsQqqDrawdowns.json"

import nvdlAnnualReturns from "../../data/charts/nvdlAnnualReturns.json"
import nvdlReturnMethods from "../../data/charts/nvdlReturnMethods.json"
import nvdaAnnualReturns from "../../data/charts/nvdaAnnualReturns.json"
import nvdlVsNvdaDrawdowns from "../../data/charts/nvdlVsNvdaDrawdowns.json"
import amdlAnnualReturns from "../../data/charts/amdlAnnualReturns.json"
import amdlReturnMethods from "../../data/charts/amdlReturnMethods.json"
import amdlBenchmarkAnnualReturns from "../../data/charts/amdlBenchmarkAnnualReturns.json"

import tsllAnnualReturns from "../../data/charts/tsllAnnualReturns.json"
import tsllReturnMethods from "../../data/charts/tsllReturnMethods.json"
import tslaAnnualReturns from "../../data/charts/tslaAnnualReturns.json"
import tsllVsTslaDrawdowns from "../../data/charts/tsllVsTslaDrawdowns.json"

import soxlAnnualReturns from "../../data/charts/soxlAnnualReturns.json"
import soxlReturnMethods from "../../data/charts/soxlReturnMethods.json"
import smhAnnualReturns from "../../data/charts/smhAnnualReturns.json"
import soxlCloses from "../../data/market/soxl/daily.csv?raw"
import soxlVolumes from "../../data/market/soxl/volume.csv?raw"
import treasuryYields from "../../data/market/soxl/treasury-3m.csv?raw"
import { parseTreasury, type TreasuryPoint } from "../leveraged-etf/fundRisk"
import { averageFundVolumes, type FundVolumes } from "../leveraged-etf/semiconductorFunds"
import { priceHistory } from "./priceHistory"
import type { StockStudy } from "./stockDataRegistry"

import type {
  AnnualReturnsPageData,
} from "./pageShared"

import type {
  ReturnMethodRow,
} from "../../components/charts/DividendCompoundingExplorer"

import type {
  LeveragedEtfDrawdownDataset,
} from "../../components/research/LeveragedEtfDrawdownComparison"


export type SemiconductorPoint = {date: string, smh: number, soxl: number, usd: number}
export type SoxlStudy = StockStudy & {
  comparison: SemiconductorPoint[]
  earlyCloses: Pick<SemiconductorPoint, 'date' | 'soxl'>[]
  treasury: TreasuryPoint[]
  volume50: FundVolumes
}

export type SqqqStudy = {daily:string, rates:string, snapshot:typeof snapshot, real:typeof sqqqMethods.real}
export type LeveragedEtfResearchData = {
  sqqq?: SqqqStudy
  study?: SoxlStudy
  annualReturns: AnnualReturnsPageData
  returnMethods?: ReturnMethodRow[]
  benchmarkAnnualReturns: AnnualReturnsPageData
  benchmarkName: string
  drawdownData?: LeveragedEtfDrawdownDataset
}


const soxlRisk = priceHistory(soxlCloses).risk
// Use the inception of VanEck's current fund, excluding the earlier SMH HOLDRS.
const soxlRows = soxlCloses.trim().split(/\r?\n/).slice(1)
const sharedStart = soxlRows.findIndex(line => line.startsWith('2011-12-20,'))
if (sharedStart < 1) throw Error('Missing SMH inception date')
const earlyCloses = soxlRows.slice(0,sharedStart).map(line => {
  const [date, , adjusted] = line.split(',')
  return {date, soxl:+adjusted}
})
const comparison = soxlRows.slice(sharedStart)
  .map(line => {
    const [date, , soxl, smh, usd] = line.split(',')
    if (![smh, soxl, usd].every(value => Number.isFinite(+value) && +value > 0))
      throw Error('Missing semiconductor ETF price on ' + date)
    return {date, smh: +smh, soxl: +soxl, usd: +usd}
  })
if (soxlRisk.through !== soxlReturnMethods.data.at(-1)?.data_through ||
    soxlRisk.through !== soxlAnnualReturns.current_year.through_date ||
    soxlRisk.through !== smhAnnualReturns.current_year.through_date)
  throw Error("SOXL daily, annual and benchmark dates must match")

export const leveragedEtfResearchDataRegistry:
  Record<string, LeveragedEtfResearchData> = {
    SQQQ: {
      annualReturns: sqqqAnnual as AnnualReturnsPageData,
      returnMethods: sqqqMethods.data as ReturnMethodRow[],
      benchmarkAnnualReturns: sqqqBenchmark as AnnualReturnsPageData,
      benchmarkName: 'QQQ',
      sqqq: {daily,rates,snapshot,real:sqqqMethods.real},
    },
    TQQQ: {
      annualReturns:
        tqqqAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        tqqqReturnMethods.data as ReturnMethodRow[],

      benchmarkAnnualReturns:
        qqqAnnualReturns as AnnualReturnsPageData,

      benchmarkName:
        "QQQ",

      drawdownData:
        tqqqVsQqqDrawdowns as LeveragedEtfDrawdownDataset,
    },
    NVDL: {
      annualReturns:
        nvdlAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        nvdlReturnMethods.data as ReturnMethodRow[],

      benchmarkAnnualReturns:
        nvdaAnnualReturns as AnnualReturnsPageData,

      benchmarkName:
        "NVDA",

      drawdownData:
        nvdlVsNvdaDrawdowns as LeveragedEtfDrawdownDataset,
    },
    AMDL: {
      annualReturns: amdlAnnualReturns as AnnualReturnsPageData,
      returnMethods: amdlReturnMethods.data as ReturnMethodRow[],
      benchmarkAnnualReturns: amdlBenchmarkAnnualReturns as AnnualReturnsPageData,
      benchmarkName: "AMD",
    },

    QLD: {
      annualReturns: qldAnnualReturns as AnnualReturnsPageData,
      returnMethods: qldReturnMethods.data as ReturnMethodRow[],
      benchmarkAnnualReturns: qldBenchmarkAnnualReturns as AnnualReturnsPageData,
      benchmarkName: "QQQ",
      drawdownData: qldVsQqqDrawdowns as LeveragedEtfDrawdownDataset,
    },
    UPRO: {
      annualReturns: uproAnnualReturns as AnnualReturnsPageData,
      returnMethods: uproReturnMethods.data as ReturnMethodRow[],
      benchmarkAnnualReturns: uproBenchmarkAnnualReturns as AnnualReturnsPageData,
      benchmarkName: "SPY",
      drawdownData: uproVsSpyDrawdowns as LeveragedEtfDrawdownDataset,
    },
    TSLL: {
      annualReturns:
        tsllAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        tsllReturnMethods.data as ReturnMethodRow[],

      benchmarkAnnualReturns:
        tslaAnnualReturns as AnnualReturnsPageData,

      benchmarkName:
        "TSLA",

      drawdownData:
        tsllVsTslaDrawdowns as LeveragedEtfDrawdownDataset,
    },

    SOXL: {
      annualReturns:
        soxlAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        soxlReturnMethods.data as ReturnMethodRow[],

      benchmarkAnnualReturns:
        smhAnnualReturns as AnnualReturnsPageData,

      benchmarkName:
        "SMH",

      study: { risk: soxlRisk, real: soxlReturnMethods.real, comparison, earlyCloses,
        treasury:parseTreasury(treasuryYields), volume50: averageFundVolumes(soxlVolumes, comparison) },
    },
  }


export function getLeveragedEtfResearchData(
  symbol: string,
): LeveragedEtfResearchData | undefined {
  return leveragedEtfResearchDataRegistry[symbol]
}

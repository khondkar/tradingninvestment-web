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
import soxlVsSmhDrawdowns from "../../data/charts/soxlVsSmhDrawdowns.json"

import type {
  AnnualReturnsPageData,
} from "./pageShared"

import type {
  ReturnMethodRow,
} from "../../components/charts/DividendCompoundingExplorer"

import type {
  LeveragedEtfDrawdownDataset,
} from "../../components/research/LeveragedEtfDrawdownComparison"


export type LeveragedEtfResearchData = {
  annualReturns: AnnualReturnsPageData
  returnMethods?: ReturnMethodRow[]
  benchmarkAnnualReturns: AnnualReturnsPageData
  benchmarkName: string
  drawdownData?: LeveragedEtfDrawdownDataset
}


export const leveragedEtfResearchDataRegistry:
  Record<string, LeveragedEtfResearchData> = {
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

      drawdownData:
        soxlVsSmhDrawdowns as LeveragedEtfDrawdownDataset,
    },
  }


export function getLeveragedEtfResearchData(
  symbol: string,
): LeveragedEtfResearchData | undefined {
  return leveragedEtfResearchDataRegistry[symbol]
}

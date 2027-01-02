import { annualThrough } from './calculations'
import jnjAnnualReturns from "../../data/charts/jnjAnnualReturns.json"
import jnjReturnMethods from "../../data/charts/jnjReturnMethods.json"
import msftReturnMethods from "../../data/charts/msftReturnMethods.json"
import aaplAnnualReturns from "../../data/charts/aaplAnnualReturns.json"
import aaplReturnMethods from "../../data/charts/aaplReturnMethods.json"
import brkbAnnualReturns from "../../data/charts/brkbAnnualReturns.json"
import brkbReturnMethods from "../../data/charts/brk-bReturnMethods.json"
import gsAnnualReturns from "../../data/charts/gsAnnualReturns.json"
import gsReturnMethods from "../../data/charts/gsReturnMethods.json"
import googlAnnualReturns from "../../data/charts/googlAnnualReturns.json"
import googlReturnMethods from "../../data/charts/googlReturnMethods.json"
import crmAnnualReturns from "../../data/charts/crmAnnualReturns.json"
import crmReturnMethods from "../../data/charts/crmReturnMethods.json"
import crmVsSp500Drawdowns from "../../data/charts/crmVsSp500Drawdowns.json"
import jnjVsSp500Drawdowns from "../../data/charts/jnjVsSp500Drawdowns.json"
import type { LeveragedEtfDrawdownDataset } from "../../components/research/LeveragedEtfDrawdownComparison"
import ibmAnnualReturns from "../../data/charts/ibmAnnualReturns.json"
import ibmReturnMethods from "../../data/charts/ibmReturnMethods.json"
import ibmVsSp500Drawdowns from "../../data/charts/ibmVsSp500Drawdowns.json"
import nkeAnnualReturns from "../../data/charts/nkeAnnualReturns.json"
import nkeReturnMethods from "../../data/charts/nkeReturnMethods.json"
import jpmAnnualReturns from "../../data/charts/jpmAnnualReturns.json"
import jpmReturnMethods from "../../data/charts/jpmReturnMethods.json"
import msAnnualReturns from "../../data/charts/msAnnualReturns.json"
import msReturnMethods from "../../data/charts/msReturnMethods.json"
import amznAnnualReturns from "../../data/charts/amznAnnualReturns.json"
import amznReturnMethods from "../../data/charts/amznReturnMethods.json"
import tslaAnnualReturns from "../../data/charts/tslaAnnualReturns.json"
import tslaReturnMethods from "../../data/charts/tslaReturnMethods.json"
import msftAnnualReturns from "../../data/charts/msftAnnualReturns.json"
import amdAnnualReturns from "../../data/charts/amdAnnualReturns.json"
import amdDrawdowns from "../../data/charts/amdVsSp500Drawdowns.json"
import disAnnualReturns from "../../data/charts/disAnnualReturns.json"
import disReturnMethods from "../../data/charts/disReturnMethods.json"
import disCloses from "../../data/market/dis/daily.csv?raw"
import koAnnualReturns from "../../data/charts/koAnnualReturns.json"
import koReturnMethods from "../../data/charts/koReturnMethods.json"
import koCloses from "../../data/market/ko/daily.csv?raw"
import vAnnualReturns from "../../data/charts/vAnnualReturns.json"
import vReturnMethods from "../../data/charts/vReturnMethods.json"
import vCloses from "../../data/market/v/daily.csv?raw"
import metaAnnualReturns from "../../data/charts/metaAnnualReturns.json"
import metaReturnMethods from "../../data/charts/metaReturnMethods.json"
import metaCloses from "../../data/market/meta/daily.csv?raw"
import avgoAnnualReturns from "../../data/charts/avgoAnnualReturns.json"
import muAnnualReturns from "../../data/charts/muAnnualReturns.json"
import avgoReturnMethods from "../../data/charts/avgoReturnMethods.json"
import muReturnMethods from "../../data/charts/muReturnMethods.json"
import avgoCloses from "../../data/market/avgo/daily.csv?raw"
import muCloses from "../../data/market/mu/daily.csv?raw"
import cscoAnnualReturns from "../../data/charts/cscoAnnualReturns.json"
import cscoReturnMethods from "../../data/charts/cscoReturnMethods.json"
import cscoCloses from "../../data/market/csco/daily.csv?raw"
import hdAnnualReturns from "../../data/charts/hdAnnualReturns.json"
import hdReturnMethods from "../../data/charts/hdReturnMethods.json"
import hdCloses from "../../data/market/hd/daily.csv?raw"
import cvxAnnualReturns from "../../data/charts/cvxAnnualReturns.json"
import cvxReturnMethods from "../../data/charts/cvxReturnMethods.json"
import cvxCloses from "../../data/market/cvx/daily.csv?raw"
import unhAnnualReturns from "../../data/charts/unhAnnualReturns.json"
import unhReturnMethods from "../../data/charts/unhReturnMethods.json"
import unhCloses from "../../data/market/unh/daily.csv?raw"
import baAnnualReturns from "../../data/charts/baAnnualReturns.json"
import baReturnMethods from "../../data/charts/baReturnMethods.json"
import baCloses from "../../data/market/ba/daily.csv?raw"
import wmtAnnualReturns from "../../data/charts/wmtAnnualReturns.json"
import wmtReturnMethods from "../../data/charts/wmtReturnMethods.json"
import wmtCloses from "../../data/market/wmt/daily.csv?raw"
import catAnnualReturns from "../../data/charts/catAnnualReturns.json"
import catReturnMethods from "../../data/charts/catReturnMethods.json"
import catCloses from "../../data/market/cat/daily.csv?raw"
import nvdaAnnualReturns from "../../data/charts/nvdaAnnualReturns.json"
import nvdaReturnMethods from "../../data/charts/nvdaReturnMethods.json"
import aaplCloses from "../../data/market/aapl/daily.csv?raw"
import nvdaCloses from "../../data/market/nvda/daily.csv?raw"
import gsCloses from "../../data/market/gs/daily.csv?raw"
import { priceHistory } from "./priceHistory"

export type StockStudy = {
  risk: ReturnType<typeof priceHistory>["risk"]
  real: typeof aaplReturnMethods.real
}

function stockStudy(csv: string, methods: typeof aaplReturnMethods, annual: AnnualReturnsPageData): StockStudy {
  const {risk} = priceHistory(csv)
  if (risk.through !== methods.data.at(-1)?.data_through || risk.through !== annualThrough(annual))
    throw Error("Mismatched daily and annual closes for " + annual.ticker)
  return {risk, real: methods.real}
}

import type {
  AnnualReturnsPageData,
} from "./pageShared"

import type {
  ReturnMethodRow,
} from "../../components/charts/DividendCompoundingExplorer"


export type StockResearchData = {
  annualReturns: AnnualReturnsPageData
  study?: StockStudy
  returnMethods?: ReturnMethodRow[]
  drawdownData?: LeveragedEtfDrawdownDataset
}


export const stockResearchDataRegistry:
  Record<string, StockResearchData> = {
    AAPL: {
      study: stockStudy(aaplCloses, aaplReturnMethods, aaplAnnualReturns),
      annualReturns:
        aaplAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        aaplReturnMethods.data as ReturnMethodRow[],
    },

    "BRK.B": {
      annualReturns:
        brkbAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        brkbReturnMethods.data as ReturnMethodRow[],
    },

    GS: {
      study: stockStudy(gsCloses, gsReturnMethods, gsAnnualReturns),
      annualReturns:
        gsAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        gsReturnMethods.data as ReturnMethodRow[],
    },

    GOOGL: {
      annualReturns:
        googlAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        googlReturnMethods.data as ReturnMethodRow[],
    },

    IBM: {
      annualReturns: ibmAnnualReturns as AnnualReturnsPageData,
      returnMethods: ibmReturnMethods.data as ReturnMethodRow[],
      drawdownData: ibmVsSp500Drawdowns as LeveragedEtfDrawdownDataset,
    },

    NKE: {
      annualReturns: nkeAnnualReturns as AnnualReturnsPageData,
      returnMethods: nkeReturnMethods.data as ReturnMethodRow[],
    },

    JPM: {
      annualReturns: jpmAnnualReturns as AnnualReturnsPageData,
      returnMethods: jpmReturnMethods.data as ReturnMethodRow[],
    },

    MS: {
      annualReturns: msAnnualReturns as AnnualReturnsPageData,
      returnMethods: msReturnMethods.data as ReturnMethodRow[],
    },

    AMZN: {
      annualReturns:
        amznAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        amznReturnMethods.data as ReturnMethodRow[],
    },

    CRM: {
      annualReturns:
        crmAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        crmReturnMethods.data as ReturnMethodRow[],
      drawdownData: crmVsSp500Drawdowns as LeveragedEtfDrawdownDataset,
    },

    TSLA: {
      annualReturns:
        tslaAnnualReturns as AnnualReturnsPageData,

      returnMethods:
        tslaReturnMethods.data as ReturnMethodRow[],
    },

    MSFT: {
      returnMethods: msftReturnMethods.data as ReturnMethodRow[],
      annualReturns:
        msftAnnualReturns as AnnualReturnsPageData,
    },

    AMD: { annualReturns: amdAnnualReturns as AnnualReturnsPageData, drawdownData: amdDrawdowns as LeveragedEtfDrawdownDataset },
    DIS: {
      annualReturns: disAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(disCloses, disReturnMethods, disAnnualReturns),
      returnMethods: disReturnMethods.data,
    },
    KO: {
      annualReturns: koAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(koCloses, koReturnMethods, koAnnualReturns),
      returnMethods: koReturnMethods.data,
    },
    V: {
      annualReturns: vAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(vCloses, vReturnMethods, vAnnualReturns),
      returnMethods: vReturnMethods.data,
    },
    META: {
      annualReturns: metaAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(metaCloses, metaReturnMethods, metaAnnualReturns),
      returnMethods: metaReturnMethods.data,
    },
    AVGO: {
      annualReturns: avgoAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(avgoCloses, avgoReturnMethods, avgoAnnualReturns),
      returnMethods: avgoReturnMethods.data,
    },
    MU: {
      annualReturns: muAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(muCloses, muReturnMethods, muAnnualReturns),
      returnMethods: muReturnMethods.data,
    },
    CSCO: {
      annualReturns: cscoAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(cscoCloses, cscoReturnMethods, cscoAnnualReturns),
      returnMethods: cscoReturnMethods.data,
    },
    HD: {
      annualReturns: hdAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(hdCloses, hdReturnMethods, hdAnnualReturns),
      returnMethods: hdReturnMethods.data,
    },
    CVX: {
      annualReturns: cvxAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(cvxCloses, cvxReturnMethods, cvxAnnualReturns),
      returnMethods: cvxReturnMethods.data,
    },
    UNH: {
      annualReturns: unhAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(unhCloses, unhReturnMethods, unhAnnualReturns),
      returnMethods: unhReturnMethods.data,
    },
    BA: {
      annualReturns: baAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(baCloses, baReturnMethods, baAnnualReturns),
      returnMethods: baReturnMethods.data,
    },
    WMT: {
      annualReturns: wmtAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(wmtCloses, wmtReturnMethods, wmtAnnualReturns),
      returnMethods: wmtReturnMethods.data,
    },
    CAT: {
      annualReturns: catAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(catCloses, catReturnMethods, catAnnualReturns),
      returnMethods: catReturnMethods.data,
    },
    NVDA: {
      annualReturns:
        nvdaAnnualReturns as AnnualReturnsPageData,
      study: stockStudy(nvdaCloses, nvdaReturnMethods, nvdaAnnualReturns),
      returnMethods: nvdaReturnMethods.data,
    },
    JNJ: {
      annualReturns: jnjAnnualReturns as AnnualReturnsPageData,
      returnMethods: jnjReturnMethods.data as ReturnMethodRow[],
      drawdownData: jnjVsSp500Drawdowns as LeveragedEtfDrawdownDataset,
    },

  }


export function getStockResearchData(
  symbol: string,
): StockResearchData | undefined {
  return stockResearchDataRegistry[symbol]
}

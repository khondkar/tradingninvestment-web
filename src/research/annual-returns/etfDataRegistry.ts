import qqqAnnualReturns from "../../data/charts/qqqAnnualReturns.json"
import qqqmAnnual from "../../data/charts/qqqmAnnualReturns.json"
import qqqmMethods from "../../data/charts/qqqmReturnMethods.json"
import snapshot from "../../data/market/qqqm/snapshot.json"
import daily from "../../data/market/qqqm/daily.csv?raw"
import rates from "../../data/market/qqqm/rates.csv?raw"
import qqqReturnMethods from "../../data/charts/qqqReturnMethods.json"
import iwmAnnualReturns from "../../data/charts/iwmAnnualReturns.json"
import iwmReturnMethods from "../../data/charts/iwmReturnMethods.json"
import spyAnnualReturns from "../../data/charts/spyAnnualReturns.json"
import spyReturnMethods from "../../data/charts/spyReturnMethods.json"

import type {
  AnnualReturnsPageData,
} from "./pageShared"

import type {
  ReturnMethodRow,
} from "../../components/charts/DividendCompoundingExplorer"

// ============================================================================
// TNI STANDARD ETF RESEARCH DATA REGISTRY
// ============================================================================

export type QqqmData = {snapshot:typeof snapshot, daily:string, rates:string, real:typeof qqqmMethods.real}
export type EtfResearchData = {
  qqqm?: QqqmData
  annualReturns: AnnualReturnsPageData
  returnMethods?: ReturnMethodRow[]
}

const etfResearchDataRegistry: Record<
  string,
  EtfResearchData
> = {
  QQQM: {
    annualReturns:qqqmAnnual as AnnualReturnsPageData,
    returnMethods:qqqmMethods.data as ReturnMethodRow[],
    qqqm:{daily,rates,snapshot,real:qqqmMethods.real},
  },
  QQQ: {
    annualReturns:
      qqqAnnualReturns as AnnualReturnsPageData,

    returnMethods:
      qqqReturnMethods.data as ReturnMethodRow[],
  },

  IWM: {
    annualReturns:
      iwmAnnualReturns as AnnualReturnsPageData,

    returnMethods:
      iwmReturnMethods.data as ReturnMethodRow[],
  },

  SPY: {
    annualReturns:
      spyAnnualReturns as AnnualReturnsPageData,

    returnMethods:
      spyReturnMethods.data as ReturnMethodRow[],
  },
}

export function getEtfResearchData(
  symbol: string,
): EtfResearchData | undefined {
  return etfResearchDataRegistry[
    symbol.toUpperCase()
  ]
}

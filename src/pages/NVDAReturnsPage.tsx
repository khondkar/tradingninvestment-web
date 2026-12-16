import { nvdaAnnualReturnsConfig } from "../research/annual-returns/nvda"
import { getStockResearchData } from "../performance/researchData"
import StockAnnualReturnsPage from "../templates/StockAnnualReturnsPage"

export default function NVDAReturnsPage() {
  const stock = getStockResearchData("NVDA")
  if (!stock) throw Error("Missing NVIDIA stock research data")
  return <StockAnnualReturnsPage config={nvdaAnnualReturnsConfig} dataset={stock.annualReturns}
    study={stock.study} returnMethodsData={stock.returnMethods} />
}

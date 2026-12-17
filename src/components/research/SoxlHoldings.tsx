import snapshot from '../../data/charts/soxlTopStocks.json'
import StockHoldings from './StockHoldings'

const names: Record<string, string> = {
  AMD: 'Advanced Micro Devices', AVGO: 'Broadcom', MU: 'Micron Technology', INTC: 'Intel',
  NVDA: 'NVIDIA', TXN: 'Texas Instruments', ADI: 'Analog Devices', QCOM: 'Qualcomm',
  MPWR: 'Monolithic Power Systems', NXPI: 'NXP Semiconductors',
}

export default function SoxlHoldings() {
  return <StockHoldings snapshot={snapshot} market="soxl" names={names} />
}

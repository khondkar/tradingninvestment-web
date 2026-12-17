import { createRoot } from 'react-dom/client'
import StockGrowthEmbedPage from './pages/StockGrowthEmbedPage'
import GenericAnnualReturnsChart from './templates/GenericAnnualReturnsChart'
import { qqqmAnnualReturnsConfig as fund } from './research/annual-returns/qqqm'
import { data, summary } from './data/charts/qqqmAnnualReturns.json'
import methods from './data/charts/qqqmReturnMethods.json'

const canonicalUrl = 'https://tradingninvestment.com' + fund.canonicalPath
const growth = document.getElementById('growth')
if (growth) {
  createRoot(growth).render(<StockGrowthEmbedPage assetName={fund.shortName} canonicalUrl={canonicalUrl} data={methods.data} />)
} else {
  createRoot(document.getElementById('annual')!).render(<>
    <GenericAnnualReturnsChart data={data} config={{
      ...fund.chart,
      symbol: fund.symbol,
      subtitle: `${summary.start_year}–${summary.end_year} · Completed calendar years, excluding dividends`,
      branding: {
        brandName: 'TradingNInvestment',
        watermarkText: 'TradingNInvestment.com | TNI Research',
        sourceLabel: fund.sourceLabel,
      },
      showZeroLine: true, showSource: true, showWatermark: true,
    }} />
    <a style={{display: 'block', textAlign: 'center', padding: 10, color: '#164b83'}}
      href={canonicalUrl} target="_blank" rel="noopener">QQQM ETF returns on TradingNInvestment</a>
  </>)
}

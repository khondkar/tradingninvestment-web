import { createRoot } from 'react-dom/client'
import StockGrowthEmbedPage from './pages/StockGrowthEmbedPage'
import GenericAnnualReturnsChart from './templates/GenericAnnualReturnsChart'
import { gsAnnualReturnsConfig as stock } from './research/annual-returns/gs'
import { data, summary } from './data/charts/gsAnnualReturns.json'
import methods from './data/charts/gsReturnMethods.json'

const canonicalUrl = 'https://tradingninvestment.com' + stock.canonicalPath
const growth = document.getElementById('growth')
if (growth) {
  createRoot(growth).render(<StockGrowthEmbedPage assetName={stock.name} canonicalUrl={canonicalUrl} data={methods.data} />)
} else {
  createRoot(document.getElementById('annual')!).render(<>
    <GenericAnnualReturnsChart data={data} config={{
      ...stock.chart,
      symbol: stock.symbol,
      subtitle: `${summary.start_year}–${summary.end_year} · Completed calendar years, excluding dividends`,
      branding: {
        brandName: 'TradingNInvestment',
        watermarkText: 'TradingNInvestment.com | TNI Research',
        sourceLabel: stock.sourceLabel,
      },
      showZeroLine: true, showSource: true, showWatermark: true,
    }} />
    <a style={{display: 'block', textAlign: 'center', padding: 10, color: '#164b83'}}
      href={canonicalUrl} target="_blank" rel="noopener">Goldman Sachs stock returns on TradingNInvestment</a>
  </>)
}

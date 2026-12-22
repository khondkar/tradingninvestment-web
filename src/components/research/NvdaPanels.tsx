import {createStockPanels} from './StockBoardPanels'
import PerformanceComparison from './PerformanceComparison'
import {benchmarks,comparison} from '../../research/nvdaPeers'
import {stock} from '../../research/nvdaStudy'
import {holdings} from '../../performance/generated/nvda-board.json'
import {nvdaMarket} from './NvdaMarket'

const videos=[
  {title:'NVIDIA vs. Enron and the SEC investigations',detail:'Compare the first 20 trading sessions after each inquiry became public.',article:'/10-sec-accounting-cases-enron-nvidia-stock-recovery/',id:'z_KhHmULCWU'},
  {title:'AI stocks and the dot-com crash',detail:'Compare the Nasdaq sell-off with the market leaders of 2000.',article:'/nasdaq-ai-selloff-vs-dot-com-crash/',id:'zAgX9cp4bcc'},
  {title:'SOXL and semiconductor drawdowns',detail:'How daily leverage changed the path back to the previous peak.',article:'/soxl-etf/',id:'-L0TU7_usDY'},
  {title:'The ten largest U.S. companies by decade',detail:'What happened to market leaders over the next five years?',article:'/top-10-us-companies-by-market-cap-by-decade/',id:''},
]

export const {Holdings:NvdaHoldings,Calculator:NvdaCalculator,Videos:NvdaVideos,videoCount:nvdaVideoCount}=createStockPanels({
  stock,holdings,market:nvdaMarket,videos,
  assets:['nvda','smh','qqq'],company:'NVIDIA',funds:holdings.filter(row=>row.name!=='Nasdaq Composite'&&row.name!=='Dow Jones').map(row=>row.name),
  calculatorPeers:{rows:comparison.data,keys:benchmarks.slice(1).map(f=>f.key)},
  holdingNote:'The eight State Street links open the latest fund files. Their weights can change after the dates shown. TQQQ shows only the shares held directly. Swaps and futures add exposure beyond that weight.',
  comparisonNote:'SMH tracks semiconductor companies. QQQ tracks the Nasdaq‑100.',
})

export function NvdaCompare(){
  return <section id="nvda-compare" aria-label="NVIDIA and six ETFs">
    <PerformanceComparison dataset={comparison} defaults={benchmarks} id="nvda-etfs" prefix="nvda" symbol="NVDA"
      title="NVIDIA vs. six ETFs"
      introduction="Compare two semiconductor funds (SMH, SOXX), technology (XLK), the Nasdaq-100 (QQQ), the S&P 500 (SPY) and the Dow (DIA)."
      growthNote="Returns reinvest distributions. The funds can also hold NVIDIA shares."
      downloads={(custom,through)=><>
        <div className="tni-nasdaq-downloads">
          <a className="tni-nasdaq-download" href="/data/nvda-comparison.csv" download>Download NVDA and six ETFs (CSV)</a>
          <a className="tni-nasdaq-download" href="/images/social/nvda-study-og.png" download>Download recovery study (PNG)</a>
        </div>
        <p className="tni-nasdaq-note">Yahoo Finance adjusted closes through {through}. {custom?'The CSV covers the original seven tickers. ':''}Common history begins March 11, 2010.</p>
      </>}/>
  </section>
}

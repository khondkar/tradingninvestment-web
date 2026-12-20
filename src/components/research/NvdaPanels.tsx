import {createStockPanels} from './StockBoardPanels'
import {stock} from '../../research/nvdaStudy'
import {holdings} from '../../performance/generated/nvda-board.json'
import {nvdaMarket} from './NvdaMarket'

const videos=[
  {title:'NVIDIA vs. Enron and the SEC investigations',detail:'Compare the first 20 trading sessions after each inquiry became public.',article:'/10-sec-accounting-cases-enron-nvidia-stock-recovery/',id:'z_KhHmULCWU'},
  {title:'AI stocks and the dot-com crash',detail:'Compare the Nasdaq sell-off with the market leaders of 2000.',article:'/nasdaq-ai-selloff-vs-dot-com-crash/',id:'zAgX9cp4bcc'},
  {title:'SOXL and semiconductor drawdowns',detail:'How daily leverage changed the path back to the previous peak.',article:'/soxl-etf/',id:'-L0TU7_usDY'},
  {title:'The ten largest U.S. companies by decade',detail:'What happened to market leaders over the next five years?',article:'/top-10-us-companies-by-market-cap-by-decade/',id:''},
]

export const {Holdings:NvdaHoldings,Calculator:NvdaCalculator,Compare:NvdaCompare,Videos:NvdaVideos,videoCount:nvdaVideoCount}=createStockPanels({
  stock,holdings,market:nvdaMarket,videos,
  assets:['nvda','smh','qqq'],company:'NVIDIA',funds:['QQQM','TQQQ'],
  holdingNote:'TQQQ shows only the shares held directly. Swaps and futures add exposure beyond that weight.',
  comparisonNote:'SMH tracks semiconductor companies. QQQ tracks the Nasdaq‑100.',
})

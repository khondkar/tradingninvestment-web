import {createStockPanels} from './StockBoardPanels'
import {stock} from '../../research/catStudy'
import {holdings} from '../../performance/generated/cat-board.json'
import {catMarket} from './CatMarket'

const videos=[
  {title:'This is Caterpillar | Building a Better World',detail:'Caterpillar Inc. introduces its machines, customers and businesses.',article:'https://www.caterpillar.com/en/company.html',link:'Company overview',id:'JwskYVJqEN8'},
  {title:'Caterpillar Power & Energy',detail:'Caterpillar Inc. explains its power and energy business.',article:'https://investors.caterpillar.com/',link:'Investor relations',id:'MnFiFeQj2tE'},
  {title:'The ten largest U.S. companies by decade',detail:'What happened to market leaders over the next five years?',article:'/top-10-us-companies-by-market-cap-by-decade/',id:''},
]

export const {Holdings:CatHoldings,Calculator:CatCalculator,Compare:CatCompare,Videos:CatVideos,videoCount:catVideoCount}=createStockPanels({
  stock,holdings,market:catMarket,videos,
  assets:['cat','xli','dia'],company:'Caterpillar',funds:['XLI','DIA','SPY'],
  holdingNote:'ETF links download the latest State Street holdings file. Its weights may differ from the dated figures above.',
  comparisonNote:'XLI tracks the industrial sector of the S&P 500. DIA tracks the Dow Jones Industrial Average.',
})

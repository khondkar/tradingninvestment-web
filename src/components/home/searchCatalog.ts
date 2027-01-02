import catalogRoutes from '../trading/funded-catalog-routes.json'
import firmAliases from '../trading/funded-aliases.json'
import {isSectorFund,isDowBoard,isIndexFundBoard} from '../../research/sectorSymbol'
import { researchHubs, researchItems } from '../../research/discovery'
import trading from '../trading/routes.json'
import funded from '../trading/funded-routes.json'
import fundedTopics from '../trading/funded-topics.json'
import { equityScanners } from '../market/ScannerLinks'

type Destination = {
  title: string
  path: string
  aliases?: string[]
  symbol?: string
  name?: string
  primary?: boolean
  description?: string
}

const shortcuts: Destination[] = [
  {title: 'Research Library', path: '/research/', aliases: ['research', 'studies']},
  {title: 'Stocks', path: '/research/stocks/', aliases: ['stock list', 'companies']},
  {title: 'ETFs', path: '/research/etfs/', aliases: ['funds', 'etf']},
  {title: 'Prediction Lab', path: 'https://app.tradingninvestment.com/prediction-lab', aliases: ['predictionlab','predction lab','predictions','forecast']},
  {title: 'News Agent', path: 'https://app.tradingninvestment.com/live/news', aliases: ['newsagent','news','live market news','tni news agent']},
  {title: 'TNI APP', path: 'https://app.tradingninvestment.com/', aliases: ['app']},
  {title: 'Sign in', path: 'https://app.tradingninvestment.com/sign-in', aliases: ['login', 'log in']},
  {title: 'Trading — Strategies, Patterns & Tools', path: '/trading/', aliases: ['trading']},
  {title: 'Stock Market Today', path: '/stock-market-today/', aliases: ['market', 'market today']},
  {title: 'S&P 500 Market Breadth Today', path: '/stock-market-breadth-today/', aliases: ['stock market breadth today', 'advance decline', 'stocks above 200 day moving average', 'sector rotation', '52 week highs and lows']},
  {title: 'Market Sentiment Today | TNI vs. AAII & CNN Fear & Greed Index', path: '/stock-market-today/market-sentiment/', aliases: ['market sentiment', 'stock market sentiment today', 'market participation', 'VIX', 'AAII sentiment survey', 'AAII investor sentiment', 'AAII bull bear spread history', 'fear & greed index', 'fear greed', 'bullish bearish sentiment', 'TNI sentiment estimate', 'CNN Fear and Greed Index', 'sentiment accuracy', 'AAII vs CNN']},
  {title: 'S&P 500 Heatmap', path: '/stock-market-today/heatmap/', aliases: ['heat map','heatmap']},
  {title: 'Sector Health', path: '/stock-market-today/sector-health/'},
  {title: 'Earnings Calendar', path: '/stock-market-today/earnings-calendar/', aliases: ['earnings', 'sp 500 earnings calendar']},
  {title: 'Leveraged ETF Scanner', path: '/research/scanners/leveraged-etf/', aliases: ['etf scanner', 'leveraged scanner']},
  {title: 'TNI Mini Lab', path: '/#tni-mini-lab', aliases: ['mini lab']},
  {title: 'Home', path: '/', aliases: ['homepage','home page']},
  {title: 'About TradingNInvestment', path: '/about/', aliases: ['about']},
  {title: 'Research Licensing', path: '/research-license/', aliases: ['license']},
]

const aliases: Record<string,string[]> = {
  '/sp-500-monthly-returns/': ['sp 500 monthly returns','sp500 monthly return'],
  '/sp-500-returns/': ['sp 500','spx','gspc','standard and poors','sp 500 yearly returns'],
  '/stock-market-historical-returns/': ['dow','djia','dji','dow jones','dow jones industrial average','dow jones yearly returns'],
  '/nasdaq-historical-annual-returns/': ['nasdaq','nasdaq composite','ixic','nasdaq yearly returns'],
  '/100-years-dow-jones-industrial-average-djia-events-history-chart/': ['dow 100 year history chart', 'dow jones 100 years'],
  '/stock-market-crash-of-1929/': ['1929','1929 crash','great depression chart'],
  '/average-stock-market-return/': ['average market return','sp 500 total returns','sp 500 total return'],
  '/googl-stock-returns/': ['google', 'goog'],
  '/research/market-risk/': ['risk','drawdown','drawdowns','recovery'],
  '/research/etfs/leveraged/': ['leveraged etfs','leveraged etf'],
}

// Split punctuation before matching so e.g. $MU, BRK.B and S&P500 work on phone keyboards.
export function normalizeQuery(value: string) {
  return value.toLowerCase().replace(/\bs\s*(?:&|and)?\s*p\s*(?=500\b)/g,'sp ')
    .replace(/\bs\s*&\s*p\b/g,'sp')
    .replace(/\bdowjones\b/g,'dow jones').replace(/\bbrkb\b/g,'brk b')
    .replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b(?:annual|by year)\b/g,'yearly')
}

const pages: Destination[] = researchItems.map(item => ({
  ...item, primary: item.kind === 'annual' || isSectorFund(item.symbol) || isDowBoard(item.symbol) || item.path === '/ant-stock/' || item.path === '/snxx-etf/',
}))
const sections: Destination[] = []
for (const page of pages) {
  if (!page.symbol || !page.primary) continue
  const board = isIndexFundBoard(page.symbol) || isSectorFund(page.symbol) || page.path.endsWith('-stock-price-returns-risk-backtests/') ||
    page.path === '/tqqq-returns/' || page.path === '/nvda-returns/'
  if (!board && !['ANT','QQQM','SQQQ','SOXL'].includes(page.symbol)) continue
  const labels = ['Risk','Holdings','Compare','Drawdown','Recovery']
  if (board || page.symbol === 'ANT') labels.push('Calculator',(isSectorFund(page.symbol)||isDowBoard(page.symbol)||isIndexFundBoard(page.symbol))?'Dividends':'Video')
  if ((isSectorFund(page.symbol)||isDowBoard(page.symbol)||isIndexFundBoard(page.symbol)) && page.symbol!=='XLF') labels.push('Fundamentals')
  if (board) labels.push('Strategy Lab')
  if (board && page.symbol !== 'CAT') labels.push('Trading Lab')
  for (const label of labels) {
    const hash = label==='Dividends'?page.symbol.toLowerCase()+'-video':page.symbol.toLowerCase()+'-'+label.toLowerCase().replace(' ','-')
    const names = [page.symbol+' '+label, label+' '+page.symbol, page.name+' '+label]
    if (page.symbol === 'TQQQ' && label.endsWith('Lab')) names.push(label)
    if (label === 'Trading Lab') names.push('moving average crossover','cup with handle breakout')
    if (label === 'Strategy Lab') names.push('backtest','backtests','monte carlo','portfolio optimizer')
    if (label === 'Fundamentals') names.push(...['forward PE','P/E','P/B','EPS growth'].map(name=>page.symbol+' '+name))
    if (label === 'Video') names.push('videos')
    sections.push({title: page.symbol+' · '+label, path: page.path+'#'+hash, aliases: names})
  }
}

const paths = new Set<string>()
const entries = [...shortcuts, ...equityScanners, ...trading, ...fundedTopics, ...funded, ...catalogRoutes, ...pages, ...sections, ...researchHubs]
  .filter(item => !paths.has(item.path) && paths.add(item.path))
  .map((item: Destination) => {
    const title = normalizeQuery(item.title)
    const name = normalizeQuery(item.name ?? '')
    const symbol = normalizeQuery(item.symbol ?? '')
    const names = (item.aliases ?? aliases[item.path] ?? []).map(normalizeQuery)
    const alternative = item.path.startsWith('/trading/brokerage/funded-accounts/') && (firmAliases as Record<string,string>)[item.path.split('/').at(-2)!]
    const headline = (item as Destination & {metaTitle?:string}).metaTitle
    if (headline) names.push(normalizeQuery(headline))
    if (alternative) names.push(normalizeQuery(alternative))
    const primary = item.primary === true
    const url = item.path.startsWith('/') ? normalizeQuery(item.path) : ''
    const keywords = primary ? 'stock price yearly returns history' : ''
    const words = [...new Set([title,name,symbol,...names,url,keywords].join(' ').split(' '))]
    const details = new Set(normalizeQuery(item.description ?? '').split(' '))
    const label = primary && symbol && !item.symbol?.startsWith('^') && !title.split(' ').includes(symbol)
      ? item.symbol+' · '+item.title : item.title
    return {title,name,symbol,names,primary,words,details,hit:{title:label,path:item.path}}
  })

export function findMatches(value: string, currentPath = '') {
  const query = normalizeQuery(value)
  if (!query) return []
  const terms = query.split(' ')
  const ranked: {hit: {title:string; path:string}; score:number}[] = []
  for (const {title,name,symbol,names,primary,words,details,hit} of entries) {
    let score = 0
    const section = hit.path.includes('#')
    const local = section && hit.path.startsWith(currentPath+'#')
    if (local && (title.endsWith(' '+query) || names.includes(query))) score = 1300
    else if (primary && symbol === query) score = 1200
    else if (names.includes(query)) score = section && title.startsWith('tqqq ') ? 1110 : 1100
    else if (title === query || (primary && name === query)) score = 1000
    else {
      for (const term of terms) {
        if (words.includes(term)) score += 30
        else if (words.some(word => word.startsWith(term))) score += 16
        else if (term.length > 2 && details.has(term)) score += 2
        else { score = -1; break }
      }
      if (score < 0) continue
      if (primary && terms.includes(symbol)) score += 50
      if (primary && names.some(alias=>query.startsWith(alias+' '))) score += 12
      if (primary && name.startsWith(query)) score += 40
      if (primary && name && query.startsWith(name.split(' ')[0]+' ')) score += 12
      if (title.startsWith(query)) score += 20
      else if (title.includes(query)) score += 10
      if (primary) score += 5
    }
    ranked.push({hit,score})
  }
  return ranked.sort((a,b)=>b.score-a.score).map(item=>item.hit)
}

export const popular = ['TQQQ','S&P 500','Dow Jones','Nasdaq','Prediction Lab','News Agent']
  .map(title=>({title,path:findMatches(title)[0].path}))

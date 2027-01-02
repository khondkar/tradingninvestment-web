import * as communication from '../src/pages/sectors/study/communication.mjs'
import {reportPath,annualPath} from '../src/pages/sectors/spy/researchData.mjs'
import {sectorPublications,indexFunds} from './sector-catalog.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
)

const siteOrigin = 'https://tradingninvestment.com'

const vite = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

const industryStudies=[]
let researchItems
let marketHistory
let tqqq, nvda, cat, wmt, retailRace, ba, rebound

try {
  ;({ researchItems } =
    await vite.ssrLoadModule(
      '/src/research/discovery.ts',
    ))
  ;({ tqqqAnnualReturnsConfig: tqqq } = await vite.ssrLoadModule('/src/research/annual-returns/tqqq.ts'))
  ;({ nvdaAnnualReturnsConfig: nvda } = await vite.ssrLoadModule('/src/research/annual-returns/nvda.ts'))
  const {industryConfig}=await vite.ssrLoadModule('/src/research/annual-returns/industryStocks.ts')
  for(const symbol of ['CVX','UNH','DIS','KO','HD','V','AVGO','META','CSCO','MU']){
    const {default:r}=await vite.ssrLoadModule('/src/research/'+symbol.toLowerCase()+'Study.ts')
    industryStudies.push({config:industryConfig(symbol),story:r.story,profile:r.profile})
  }
  ;({ baAnnualReturnsConfig: ba } = await vite.ssrLoadModule('/src/research/annual-returns/ba.ts'))
  ;({ rebound } = await vite.ssrLoadModule('/src/research/baStudy.ts'))
  ;({ wmtAnnualReturnsConfig: wmt } = await vite.ssrLoadModule('/src/research/annual-returns/wmt.ts'))
  ;({ retailRace } = await vite.ssrLoadModule('/src/research/wmtStudy.ts'))
  ;({ catAnnualReturnsConfig: cat } = await vite.ssrLoadModule('/src/research/annual-returns/cat.ts'))
  // Use the article's calculated figures without importing the complete
  // market history into the client-side research directory.
  const { pageUrl, reportMetadata, annualFile, rollingFile, returnQuestions } =
    await vite.ssrLoadModule('/src/research/market-returns/report.ts')
  marketHistory = [new URL(pageUrl).pathname, [
    'Market data updated ' + reportMetadata.updated + '.',
    ...returnQuestions.map(({ question, answer }) => question + ' ' + answer),
    'Annual price, total and inflation-adjusted returns ' + pageUrl + '#stock-market-returns-by-year',
    'Rolling 1, 5, 10, 15, 20 and 30-year loss frequencies ' + pageUrl + '#rolling-loss-history',
    'Sources and calculation methods ' + pageUrl + '#methodology-sources-verification',
    'Annual data (CSV) ' + siteOrigin + annualFile,
    'Complete rolling periods (CSV) ' + siteOrigin + rollingFile,
  ]]
  researchItems = researchItems.map(item => siteOrigin + item.path === pageUrl
    ? { ...item, title: reportMetadata.title, description: reportMetadata.description }
    : item)
} finally {
  await vite.close()
}

// The social card highlights holdings. Use the research headline for the data directory.
const spy=indexFunds.find(item=>item.symbol==='SPY')
const sortedItems = researchItems.map(item=>item.path===spy.path
  ? {...item,title:spy.seoTitle,description:spy.seoDescription}
  : item).sort(
  (a, b) =>
    a.title.localeCompare(b.title),
)

const interactiveResearch = [
  '- [Stock Market Today data directory](https://tradingninvestment.com/stock-market-today/market-index.json) — Seven dated JSON feeds. Use the observation time for each metric. The survey estimate and market-direction study answer different questions.',
  '- [Market sentiment today](https://tradingninvestment.com/stock-market-today/market-sentiment/) — Dated TNI Core outlook, AAII Investor Sentiment Survey and bull–bear spread history. The historical comparison uses a TNI-defined rule for the CNN Fear & Greed Index.',
  '- [Six-month direction comparison](https://tradingninvestment.com/stock-market-today/market-sentiment/?horizon=6m#sentiment-results) — 224 matched weekly reports, overlapping windows and an always-up benchmark.',
  '- [Sentiment data (JSON)](https://tradingninvestment.com/stock-market-today/market-sentiment/sentiment-summary.json) and [study counts (CSV)](https://tradingninvestment.com/stock-market-today/market-sentiment/sentiment-results.csv) — Cite the reading timestamp separately from the study period.',
  '- [Historical stock return calculator](https://tradingninvestment.com/average-stock-market-return/?start=1970&end=1985&amount=50000#rolling-returns) — Inclusive calendar years and starting dollars. Change start, end and amount to share a calculation.',
]

const llms = [
  '# TradingNInvestment',
  '',
  '> Independent financial research and market intelligence focused on historical market data, quantitative research, stocks, indexes, ETFs, returns, drawdowns, and market history.',
  '',
  'Canonical site: https://tradingninvestment.com/',
  'Research index: https://tradingninvestment.com/research/',
  '',
  '## Market Data',
  '',
  '- [S&P 500 market breadth today](https://tradingninvestment.com/stock-market-breadth-today/) — Closing advance/decline counts, stocks above their moving averages, 52-week highs and lows, and sector ETF returns.',
  ...interactiveResearch,
  '',
  '## Published Research',
  '',
  ...sortedItems.map(
    (item) =>
      `- [${item.title}](${siteOrigin}${item.path}): ${item.description}`,
  ),
  '',
  '## Research Areas',
  '',
  '- [Stock Research](https://tradingninvestment.com/research/stocks/)',
  '- [Index Research](https://tradingninvestment.com/research/indexes/)',
  '- [S&P 500 Research](https://tradingninvestment.com/research/indexes/sp-500/)',
  '- [Nasdaq Research](https://tradingninvestment.com/research/indexes/nasdaq/)',
  '- [Dow Jones Research](https://tradingninvestment.com/research/indexes/dow/)',
  '- [Dow Jones historical data and 100-year chart](https://tradingninvestment.com/100-years-dow-jones-industrial-average-djia-events-history-chart/) — Dow closes by date, yearly price returns, crashes, recoveries, methods and original charts since 1920.',
  '- [ETF Research](https://tradingninvestment.com/research/etfs/)',
  '- [Market History](https://tradingninvestment.com/research/market-history/)',
  '- [Market Risk](https://tradingninvestment.com/research/market-risk/)',
  '',
].join('\n')

// The research date changes with editorial work. Use the last matched trading
// session for examples, which can lag the individual stock's newest close.
function generated(name) {
  return JSON.parse(fs.readFileSync(path.join(root, 'src/performance/generated', name + '.json'), 'utf8'))
}

function strategyDetails(config, through, assets, history) {
  const url = siteOrigin + config.canonicalPath + '#' + config.symbol.toLowerCase()
  return [
    'Research updated ' + config.seo.researchUpdated + '. Strategy examples use market data through ' + through + '.',
    'Strategy Lab: ' + url + '-strategy-lab',
    history,
    'Portfolio backtests support monthly deposits and optional monthly, quarterly or annual rebalancing across ' + assets + ' and cash. Monte Carlo simulations resample historical months in blocks. The optimizer tests portfolio weights on a later period.',
    'Worked examples: ' + url + '-strategy-examples',
  ]
}

const catBoard = generated('cat-board')
const catStudy = generated('stock-CAT').study
const boeing = generated('stock-BA')
const baLatest = boeing.returnMethods.at(-1)
const baReal = boeing.study.real.at(-1)
const baUrl = siteOrigin + ba.canonicalPath
const walmart = generated('stock-WMT')
const wmtLatest = walmart.returnMethods.at(-1)
const wmtReal = walmart.study.real.at(-1)
const wmtUrl = siteOrigin + wmt.canonicalPath
const board = generated('nvda-board')
const { study } = generated('stock-NVDA')
const researchDetails = new Map([
  marketHistory,
  [tqqq.canonicalPath, strategyDetails(tqqq, generated('tqqq-strategy-examples').through, 'TQQQ, QLD, QQQ',
    'Before the fund launched on ' + tqqq.leveragedEtf.inceptionDate + ', results are hypothetical. The pre-2010 model resets 3× Nasdaq-100 exposure daily and accounts for fund expenses and borrowing at the federal funds rate plus a spread.')],
  ...industryStudies.map(({config,profile,story})=>{
    const {symbol}=config
    const key=symbol.toLowerCase()
    const page=generated('stock-'+symbol)
    const last=page.returnMethods.at(-1)
    const real=page.study.real.at(-1)
    const {currentClose,through}=page.study.risk
    const url=siteOrigin+config.canonicalPath+'#'+key+'-'
    return [config.canonicalPath,[
      ...strategyDetails(config,generated(key+'-examples').through,[symbol,profile.peers[1],profile.peers[0]].join(', '),
        'Split-adjusted closes since '+profile.stockStart+'. Annual returns since '+config.startYear+'. Backtests exclude commissions, spreads and taxes.'),
      'Author: '+config.author.name+' ('+siteOrigin+config.author.url+')',
      symbol+' closed at $'+currentClose.toFixed(2)+' on '+through+'. '+last.year+(last.is_ytd?' YTD':'')+
        ' price return '+last.price_return.toFixed(2)+'%, total return '+last.total_return.toFixed(2)+
        '%. Inflation-adjusted total return for '+real.year+' through '+real.date+' was '+real.real.toFixed(2)+'%. '+url+'data',
      story.summary+' '+story.insight+' '+url+'study',
      symbol+' weights in '+Object.keys(profile.weights).length+' ETFs as of '+profile.weightsAsOf+' (State Street): '+
        Object.entries(profile.weights).map(([name,w])=>name+' '+w.toFixed(2)+'%').join(', ')+'. '+url+'holdings',
      'Trading Lab tests moving average crossovers and cup-with-handle breakouts on daily bars. '+url+'trading-lab',
      'Compare '+[symbol,...profile.peers].join(', ')+' from '+profile.commonStart+' through '+through+'. '+url+'compare',
      'Annual returns CSV (percentages with separate CPI dates): '+siteOrigin+config.csvPath,
      'Daily adjusted closes CSV (USD): '+siteOrigin+config.publicData.comparison.path,
      'Data license: '+siteOrigin+'/research-license/',
    ]]
  }),
  [ba.canonicalPath, [
    ...strategyDetails(ba, generated('ba-examples').through, 'BA, DIA, SPY',
      'The BA article uses split-adjusted closes from 1980 and annual returns from 1981. ETF comparisons use dividend-adjusted closes. The rebound study tracks closing prices before dividends, trading costs and taxes.'),
    'Author: ' + ba.author.name + ' (' + siteOrigin + ba.author.url + ')',
    'BA closed at $' + boeing.study.risk.currentClose.toFixed(2) + ' on ' + boeing.study.risk.through + '. ' +
      baLatest.year + (baLatest.is_ytd?' YTD':'') + ' price return ' + baLatest.price_return.toFixed(2) +
      '%, total return ' + baLatest.total_return.toFixed(2) + '%. Inflation-adjusted total return for ' +
      baReal.year + ' through ' + baReal.date + ' was ' + baReal.real.toFixed(2) + '%. ' + baUrl + '#ba-data',
    'BA dropped from $' + rebound.peak.price.toFixed(2) + ' on ' + rebound.peak.date + ' to $' + rebound.low.price.toFixed(2) +
      ' on ' + rebound.low.date + '. After ' + rebound.sessions + ' sessions BA had rebounded ' + rebound.gain.toFixed(2) +
      '% to $' + rebound.twice.price.toFixed(2) + ' on ' + rebound.twice.date + '. A $10,000 investment at the 2019 high was worth $' +
      Math.round(rebound.balance(rebound.twice.price)) + ' before dividends. ' + baUrl + '#ba-rebound',
    'Annual returns CSV (percentages, with separate CPI close dates): ' + siteOrigin + ba.csvPath,
    'Daily adjusted closes CSV (USD, not returns) from ' + ba.publicData.comparison.firstDate + ' to ' +
      boeing.study.risk.through + ': ' + siteOrigin + ba.publicData.comparison.path,
    'Data license: ' + siteOrigin + '/research-license/',
    'Trading Lab tests moving average crossovers and cup-with-handle breakouts on daily bars. ' + siteOrigin + ba.canonicalPath + '#ba-trading-lab',
    'Compare BA with SPY, DIA, XLI, ITA, XAR and PPA on matched dates. ' + siteOrigin + ba.canonicalPath + '#ba-compare',
  ]],
  [wmt.canonicalPath, [
    ...strategyDetails(wmt, generated('wmt-examples').through, 'WMT, DIA, SPY',
      'The WMT article uses split-adjusted closes from 1980 and annual returns from 1981. The historical comparison reinvests dividends, excluding taxes and trading costs.'),
    'Author: ' + wmt.author.name + ' (' + siteOrigin + wmt.author.url + ')',
    'WMT closed at $' + walmart.study.risk.currentClose.toFixed(2) + ' on ' + walmart.study.risk.through + '. ' +
      wmtLatest.year + (wmtLatest.is_ytd?' YTD':'') + ' price return ' + wmtLatest.price_return.toFixed(2) +
      '%, total return ' + wmtLatest.total_return.toFixed(2) + '%. Inflation-adjusted total return for ' +
      wmtReal.year + ' through ' + wmtReal.date + ' was ' + wmtReal.real.toFixed(2) + '%. ' + wmtUrl + '#wmt-data',
    'Walmart and XRT each started with $10,000 on 2007-12-31. At 2009-12-31 WMT was worth $' +
      Math.round(retailRace.wmt.balance) + ' and XRT $' + Math.round(retailRace.xrt.balance) + '. ' + wmtUrl + '#wmt-2008',
    'Annual returns CSV (percentages, with separate CPI close dates): ' + siteOrigin + wmt.csvPath,
    'Daily adjusted closes CSV (USD, not returns) from ' + wmt.publicData.comparison.firstDate + ' to ' +
      walmart.study.risk.through + ': ' + siteOrigin + wmt.publicData.comparison.path,
    'Data license: ' + siteOrigin + '/research-license/',
    'Trading Lab tests moving average crossovers and cup-with-handle breakouts on daily bars. ' + siteOrigin + wmt.canonicalPath + '#wmt-trading-lab',
    'Compare WMT with SPY, DIA, XRT, IWD, IWN and XLP on matched dates. ' + siteOrigin + wmt.canonicalPath + '#wmt-compare',
  ]],
  [cat.canonicalPath, [
    ...strategyDetails(cat, catBoard.examples.through, 'CAT, XLI, DIA',
      'Caterpillar price history in this study starts on ' + catStudy.risk.firstDate + '. The financial crisis case study compares price recovery with reinvested dividends. Matched CAT, XLI and DIA histories start on ' + catBoard.peers[0].date + '.'),
    'Price and total returns through ' + catStudy.risk.through + '. Inflation-adjusted returns through ' + catStudy.real.at(-1).date + '.',
  ]],
  [nvda.canonicalPath, [
    ...strategyDetails(nvda, board.examples.through, 'NVDA, SMH, QQQ',
      'NVIDIA trading history begins on ' + study.risk.firstDate + '. The dot-com and 2008 crisis studies use actual adjusted stock closes. Matched NVDA, SMH and QQQ portfolio history begins on ' + board.firstDate + '.'),
    'Price and total returns through ' + study.risk.through + '. Inflation-adjusted returns through ' + study.real.at(-1).date + '.',
    'NVDA took 1,775 calendar days to recover from its 2002 high, 3,131 days from its 2007 high and 542 days from its 2021 high. These price returns exclude dividends. ' + siteOrigin + nvda.canonicalPath + '#nvda-study',
    'NVDA Trading Lab tests moving average crossovers and cup-with-handle breakouts with optional stops and targets. ' + siteOrigin + nvda.canonicalPath + '#nvda-trading-lab',
    'Compare NVDA with SMH, SOXX, XLK, QQQ, SPY and DIA using dividend-adjusted closes. CSV ' + siteOrigin + '/data/nvda-comparison.csv',
    'NVIDIA vs. Enron and the SEC investigations: ' + siteOrigin + nvda.canonicalPath + '#nvda-video',
  ]],
])

// Use the same dated observations as the HTML and the interactive comparison.
const sectorFile = file => JSON.parse(fs.readFileSync(path.join(root, 'src/pages/sectors', file), 'utf8'))
const originalSnapshot = sectorFile('fundamentals.json')
const comparisonSnapshot = sectorFile('study/xlu-fundamentals.json')
for (const { symbol, path: route } of sectorPublications) {
  const snapshot = ['XLU','XLC'].includes(symbol)?comparisonSnapshot:originalSnapshot
  const f = snapshot.funds[symbol]
  const key = symbol.toLowerCase()
  researchDetails.set(route, [
    ...(symbol==='XLU'?[
      'Income from 100 XLU shares in 2026, before tax '+siteOrigin+route+'#xlu-income',
      'XLU recovery dates with reinvestment, cash saved and price alone '+siteOrigin+route+'#xlu-three-paths',
    ]:[]),
    ...(['XLC','XLU'].includes(symbol)?[
      symbol+' ETF holdings, annual returns from '+(symbol==='XLU'?1999:2019)+', fund expenses and recovery dates (JSON) '+siteOrigin+communication.sectorPaths(key).reportPath,
      'Annual price, total and real returns with individual data dates (CSV) '+siteOrigin+communication.sectorPaths(key).annualPath,
      (symbol==='XLU'?'XLU vs VPU, FUTY and SPY ':'XLC vs VOX, FCOM and SPY ')+siteOrigin+route+'#'+key+'-compare',
      'Company exposure at $25,000 '+siteOrigin+route+'?amount=25000#'+key+'-holdings',
      ...communication.sectorExamples(sectorFile(key+'.json'),sectorFile('indexdata/years/'+key+'.json'),sectorFile('entries/'+key+'.json').charts)
        .map(file=>'Calculator inputs and results ('+file.as_of+') '+siteOrigin+file.path),
    ]:[]),
    'Fundamentals: ' + siteOrigin + route + '#' + key + '-fundamentals',
    'State Street (' + snapshot.issuerDate + '): forward P/E ' + f.forwardPE.toFixed(2) +
      'x, P/B ' + f.pb.toFixed(2) + 'x, estimated 3–5 year EPS growth ' + f.growth.toFixed(2) + '%. ' + f.source,
    'Stock Analysis (observed ' + snapshot.peObserved + '): P/E ' + f.pe.toFixed(2) +
      'x. https://stockanalysis.com/etf/' + key + '/',
  ])
}

const spyRoute=spy.path
researchDetails.set(spyRoute, [
  'SPY data dates, assumptions and calculator inputs (HTML) '+siteOrigin+'/data/spy/',
  'SPY daily prices and dividend-adjusted levels (CSV) '+siteOrigin+'/data/spy-daily.csv',
  'SPY investment factors for all annual periods (CSV) '+siteOrigin+'/data/spy-investment-periods.csv',
  'Monte Carlo monthly inputs and default percentiles (JSON) '+siteOrigin+'/data/spy-simulation.json',
  'September 2008 purchase '+siteOrigin+spyRoute+'?amount=10000&buy=2008-09-15#spy-crisis-test',
  'Monthly deposits '+siteOrigin+spyRoute+'?mcStart=10000&deposit=250&years=10&block=6&seed=43210&mix=100,0,0&every=1#spy-monte-carlo',
  'Annual price, total and real returns since 1994. Use the observation dates for each series, including partial years.',
  'Returns, holdings, expense ratios and two historical recovery tests (JSON) '+siteOrigin+reportPath,
  'Annual returns with separate observation dates (CSV) '+siteOrigin+annualPath,
  'Buying at the peak compared with buying after a 10% drop '+siteOrigin+spyRoute+'#spy-correction-data',
  'SPY, VOO, IVV and SPYM expenses '+siteOrigin+spyRoute+'#spy-expense-data',
  'Investment example '+siteOrigin+spyRoute+'?amount=10000&start=2016&end=2025&view=total#spy-growth',
])

for(const {symbol,path:route} of [spy,...sectorPublications.filter(p=>['XLU','XLC'].includes(p.symbol))]){
  const key=symbol.toLowerCase()
  if(symbol!=='XLU'){
    const study=sectorFile('indexdata/'+key+'-portfolio-stress.json')
    researchDetails.get(route).push(...study.answers.map(a=>a.name+' '+siteOrigin+route+'#'+a.id))
  }
  researchDetails.get(route).push(
    'SPY portfolio weights, drawdowns, annual returns, volatility, income and recovery dates '+siteOrigin+route+'#'+key+'-portfolio-impact',
    (symbol==='XLC'?'VOX telecom history before XLC launched':'Historical '+symbol+' returns')+' and paired simulations with and without 2008 '+siteOrigin+route+'#'+key+'-stress-2008',
    'Portfolio and stress test inputs and results (JSON) '+siteOrigin+'/data/'+key+'-portfolio-stress.json',
  )
}

const full = [
  '# TradingNInvestment Research Corpus',
  '',
  'TradingNInvestment publishes independent financial research and market intelligence.',
  '',
  'Each research item below has one canonical public URL.',
  '',
  '## Interactive research and data',
  '',
  ...interactiveResearch,
  '',
  ...sortedItems.flatMap(
    (item) => [
      `## ${item.title}`,
      '',
      `URL: ${siteOrigin}${item.path}`,
      `Type: ${item.kind}`,
      `Subject: ${item.name}`,
      ...(item.symbol
        ? [`Symbol: ${item.symbol}`]
        : []),
      `Description: ${item.description}`,
      ...(researchDetails.get(item.path) ?? []),
      '',
    ],
  ),
].join('\n')

fs.writeFileSync(
  path.join(root, 'public', 'llms.txt'),
  llms,
  'utf8',
)

fs.writeFileSync(
  path.join(root, 'public', 'llms-full.txt'),
  full,
  'utf8',
)

console.log(
  `TNI AI discovery generated: ${sortedItems.length} published research URLs`,
)

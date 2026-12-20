import {lazy,Suspense,useState} from 'react'
import type {StockAnnualReturnsPageProps} from '../templates/StockAnnualReturnsPage'
import GenericAnnualReturnsPage from '../templates/GenericAnnualReturnsPage'
import type {AnnualReturnsPageData} from '../research/annual-returns/pageShared'
import {stock,riskOrder} from '../research/nvdaStudy'
import {pairRanges,type PairRange} from '../research/leveraged-etf/uproTqqqComparison'
import {examples} from '../performance/generated/nvda-board.json'
import benchmark from '../data/charts/sp500AnnualReturns.json'
import session from '../data/article-prices/NVDA.json'
import ArticlePrice from '../components/research/ArticlePrice'
import AnnualReturnsFAQ from '../components/research/AnnualReturnsFAQ'
import {MarketTools,declineDownloads} from '../components/research/MarketTools'
import ResearchBoard from '../components/research/ResearchBoard'
import PriceReturns from '../components/research/TqqqPriceReturns'
import {AdjustedSection,Basis} from '../components/research/StockReturnSections'
import StockTotalReturnComparison from '../components/research/StockTotalReturnComparison'
import FundAnnualDownloads from '../components/research/FundAnnualDownloads'
import {IndexDrawdown,IndexRecovery,date} from '../components/research/IndexRiskSections'
import {pct} from '../components/research/IndexReturnControls'
import MarketRiskPanel from '../components/research/MarketRiskPanel'
import RiskComparison,{TqqqVolatilityContext as VolatilityContext} from '../components/research/TqqqRisk'
import StrategyExamples from '../components/research/TqqqStrategyExamples'
import {nvdaMarket} from '../components/research/NvdaMarket'
import {NvdaCalculator,NvdaCompare,NvdaHoldings,NvdaVideos,nvdaVideoCount} from '../components/research/NvdaPanels'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import '../components/research/TqqqSections.css'
import '../components/research/SoxlHoldings.css'

const Lab=lazy(()=>import('../components/research/NvdaStrategyLab').catch(()=>({
  default:()=> <p>Strategy Lab could not load. <a href="#nvda-strategy-examples">Read the four examples below</a> or reload this page.</p>
})))
const reference=benchmark as AnnualReturnsPageData
const priceUrl='https://finance.yahoo.com/quote/NVDA/history/'
const downloads=declineDownloads('NVDA','nvda-returns')
// The daily quote and return jobs may finish at different times.
const quote:QuoteSeries={...session,rows:stock.filter(p=>p.date<=session.through).map(p=>[p.date,p.price])}
if(quote.rows.at(-1)?.[0]!==session.through)quote.rows=session.rows.map(([d,n])=>[String(d),Number(n)])
const {treasuryThrough,history}=nvdaMarket

export default function NVDAReturnsPage({config,dataset,study,returnMethodsData:methods}:StockAnnualReturnsPageProps){
  const [range,setRange]=useState<PairRange>('1Y')
  if(!study||!methods?.length)throw Error('Missing NVIDIA research history')
  const {risk}=study
  const last=methods.at(-1)!
  const stamp=risk.through===session.through?'':' · '+date(risk.through)
  const intro=<div className="tq-intro">
    <ArticlePrice symbol="NVDA" series={quote}>
      <div><dt><a href="#nvda-dividend-adjusted-return">{last.is_ytd?'YTD':last.year} total return{stamp}</a></dt><dd>{pct(last.total_return)}</dd></div>
      <div><dt><a href="#nvda-drawdown">From peak (price){stamp}</a></dt><dd>{pct(risk.currentDrawdown)}</dd></div>
    </ArticlePrice>
    <details className="tq-facts"><summary>Closing high ${risk.peakClose.toFixed(2)} · {date(risk.peakDate)} · Stock details</summary>
      <p>NVDA trades on Nasdaq. Daily history begins {date(risk.firstDate)}. The annual chart starts in {config.startYear}, the first complete calendar year. <a href={priceUrl}>Historical closes ↗</a></p>
    </details>
    <div className="tq-actions"><strong><a href="https://www.nvidia.com/en-us/about-nvidia/">NVIDIA</a> designs GPUs and AI computing systems.</strong>
      <MarketTools ticker="NVDA" label="NVDA app tools"/></div>
  </div>
  const annualDownloads=<FundAnnualDownloads ticker="NVDA" page={config.slug} study={study} methods={methods}/>
  const shared={prefix:'nvda',name:'NVIDIA (NVDA)',shortName:'NVIDIA',risk,downloads}
  const panels={
    holdings:<NvdaHoldings/>,
    'price-return':<PriceReturns config={config} annual={dataset} benchmark={reference} methods={methods} downloads={annualDownloads}/>,
    'dividend-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="total" downloads={annualDownloads}>
      <StockTotalReturnComparison assetTicker="NVDA" assetData={methods} compact/>
    </AdjustedSection>,
    'inflation-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="real" downloads={annualDownloads}/>,
    calculator:<NvdaCalculator/>,
    'strategy-lab':<Suspense fallback={<span role="status">Loading NVDA strategies…</span>}><Lab/></Suspense>,
    compare:<NvdaCompare/>,
    risk:<MarketRiskPanel asset="NVDA" heading="NVDA risk" prefix="nvda" page={config.slug} points={history.nvda}
      range={range} setRange={setRange} ranges={pairRanges} ytd={last.is_ytd} basis="total" treasuryThrough={treasuryThrough}
      overview={<RiskComparison history={history} tickers={riskOrder} range={range} setRange={setRange} ytd={last.is_ytd}/>}
      rollingNote={days=><VolatilityContext days={days} points={history.nvda} symbol="NVDA"/>}
      source={<p>Risk measures use <a href={priceUrl}>adjusted closes</a> on shared trading days from {date(nvdaMarket.rows[0].date)} through {date(nvdaMarket.through)}. See <a href="#nvda-drawdown">drawdowns since 1999</a> for the full stock history.</p>}
      comparison={<a href="#nvda-compare">Compare NVDA, SMH and QQQ →</a>}
      note="Annualized measures use 252 trading days. Prices include reinvested distributions. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
    drawdown:<IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown"/>}/>,
    recovery:<IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery"/>}/>,
  }
  return <GenericAnnualReturnsPage config={config} dataset={dataset} benchmarkDataset={reference} benchmarkName="S&P 500"
    assetAsOfDate={risk.through} adjustedReturnsThrough={study.real.at(-1)?.date} introContent={intro}
    researchBody={<>
      <p className="tq-lab-intro">
        <a href="#nvda-strategy-lab">NVDA Strategy Lab</a> lets you <a href="#nvda-custom-backtest">backtest a custom portfolio</a> of up to 10 tickers. Use the NVIDIA, SMH and QQQ presets to optimize weights and run Monte Carlo simulations.
        {' '}The <a href="#nvda-strategy-examples">dot-com crash example</a> uses NVIDIA’s actual trading history.
      </p>
      <ResearchBoard symbol="NVDA" compare="QQQ, SMH, NVDA" panels={panels} videoCount={nvdaVideoCount} videos={visible=><NvdaVideos visible={visible}/>}/>
      <StrategyExamples stock={examples}/>
      <section className="tq-library" aria-label="Related NVIDIA research">
        <h2>More NVIDIA research</h2>
        <nav>
          <a href="/research/amd-nvidia-stock-forecast-november-2026/">AMD vs. NVIDIA</a>
          <a href="/ai-chip-stocks-vs-dot-com-crash/">AI chip stocks vs. the dot-com crash</a>
          <a href="/nvdl-etf/">NVDL vs. NVDA</a>
          <a href="/aapl-stock-yearly-return/">Apple stock returns</a>
          <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
          <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
          <a href="/stock-market-historical-returns/">Dow Jones returns</a>
          <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year chart</a>
        </nav>
      </section>
      <MarketTools ticker="NVDA"/>
      <AnnualReturnsFAQ config={config} dataset={dataset}/>
    </>}/>
}

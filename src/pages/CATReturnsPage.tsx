import {lazy,Suspense,useState} from 'react'
import type {StockAnnualReturnsPageProps} from '../templates/StockAnnualReturnsPage'
import GenericAnnualReturnsPage from '../templates/GenericAnnualReturnsPage'
import type {AnnualReturnsPageData} from '../research/annual-returns/pageShared'
import CrisisStudy from '../components/research/CatCrisisStudy'
import {stock,riskOrder} from '../research/catStudy'
import {pairRanges,type PairRange} from '../research/leveraged-etf/uproTqqqComparison'
import {examples} from '../performance/generated/cat-board.json'
import benchmark from '../data/charts/sp500AnnualReturns.json'
import session from '../data/article-prices/CAT.json'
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
import {catMarket} from '../components/research/CatMarket'
import {CatCalculator,CatCompare,CatHoldings,CatVideos,catVideoCount} from '../components/research/CatPanels'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import '../components/research/TqqqSections.css'
import '../components/research/SoxlHoldings.css'

const Lab=lazy(()=>import('../components/research/CatStrategyLab').catch(()=>({
  default:()=> <p>Strategy Lab could not load. <a href="#cat-strategy-examples">Read the four examples below</a> or reload this page.</p>
})))
const reference=benchmark as AnnualReturnsPageData
const priceUrl='https://finance.yahoo.com/quote/CAT/history/'
const downloads=declineDownloads('CAT','cat-stock-price-returns-risk-backtests')
// The daily quote and return jobs may finish at different times.
const quote:QuoteSeries={...session,rows:stock.filter(p=>p.date<=session.through).map(p=>[p.date,p.price])}
if(quote.rows.at(-1)?.[0]!==session.through)quote.rows=session.rows.map(([d,n])=>[String(d),Number(n)])
const {treasuryThrough,history}=catMarket

export default function CATReturnsPage({config,dataset,study,returnMethodsData:methods}:StockAnnualReturnsPageProps){
  const [range,setRange]=useState<PairRange>('1Y')
  if(!study||!methods?.length)throw Error('Missing Caterpillar research history')
  const {risk}=study
  const last=methods.at(-1)!
  const stamp=risk.through===session.through?'':' · '+date(risk.through)
  const intro=<div className="tq-intro">
    <ArticlePrice symbol="CAT" series={quote}>
      <div><dt><a href="#cat-dividend-adjusted-return">{last.is_ytd?'YTD':last.year} total return{stamp}</a></dt><dd>{pct(last.total_return)}</dd></div>
      <div><dt><a href="#cat-drawdown">From peak (price){stamp}</a></dt><dd>{pct(risk.currentDrawdown)}</dd></div>
    </ArticlePrice>
    <details className="tq-facts"><summary>Closing high ${risk.peakClose.toFixed(2)} · {date(risk.peakDate)} · Stock details</summary>
      <p>CAT trades on the NYSE. Our daily history begins {date(risk.firstDate)}. The annual chart starts in {config.startYear}, the first complete calendar year. <a href={priceUrl}>Historical closes ↗</a></p>
    </details>
    <div className="tq-actions"><strong><a href="https://www.caterpillar.com/en/company.html">Caterpillar</a> makes construction and mining equipment, engines and power systems.</strong>
      <MarketTools ticker="CAT" label="CAT app tools"/></div>
  </div>
  const annualDownloads=<FundAnnualDownloads ticker="CAT" page={config.slug} study={study} methods={methods}/>
  const shared={prefix:'cat',name:'Caterpillar (CAT)',shortName:'Caterpillar',risk,downloads}
  const panels={
    holdings:<CatHoldings/>,
    'price-return':<PriceReturns config={config} annual={dataset} benchmark={reference} methods={methods} downloads={annualDownloads}/>,
    'dividend-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="total" downloads={annualDownloads}>
      <StockTotalReturnComparison assetTicker="CAT" assetData={methods} compact/>
    </AdjustedSection>,
    'inflation-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="real" downloads={annualDownloads}/>,
    calculator:<CatCalculator/>,
    'strategy-lab':<Suspense fallback={<span role="status">Loading CAT strategies…</span>}><Lab/></Suspense>,
    compare:<CatCompare/>,
    risk:<MarketRiskPanel asset="CAT" heading="CAT risk" prefix="cat" page={config.slug} points={history.cat}
      range={range} setRange={setRange} ranges={pairRanges} ytd={last.is_ytd} basis="total" treasuryThrough={treasuryThrough}
      overview={<RiskComparison history={history} tickers={riskOrder} range={range} setRange={setRange} ytd={last.is_ytd}/>}
      rollingNote={days=><VolatilityContext days={days} points={history.cat} symbol="CAT"/>}
      source={<p>Risk measures use <a href={priceUrl}>adjusted closes</a> on shared trading days from {date(catMarket.rows[0].date)} through {date(catMarket.through)}. See <a href="#cat-drawdown">drawdowns since 1980</a> for the full stock history.</p>}
      comparison={<a href="#cat-compare">Compare CAT, XLI and DIA →</a>}
      note="Annualized measures use 252 trading days. Prices include reinvested distributions. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
    drawdown:<IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown"/>}/>,
    recovery:<IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery"/>}/>,
  }
  return <GenericAnnualReturnsPage config={config} dataset={dataset} benchmarkDataset={reference} benchmarkName="S&P 500"
    assetAsOfDate={risk.through} adjustedReturnsThrough={study.real.at(-1)?.date} introContent={intro}
    researchBody={<>
      <p className="tq-lab-intro">
        <a href="#cat-strategy-lab">CAT Strategy Lab</a> lets you <a href="#cat-custom-backtest">backtest a custom portfolio</a> of up to 10 tickers. Use the Caterpillar, XLI and DIA presets to optimize weights and run Monte Carlo simulations.
        {' '}The <a href="#cat-strategy-examples">financial crisis example</a> uses Caterpillar’s actual trading history. See why <a href="#cat-crisis">reinvesting dividends shortened the recovery</a>.
      </p>
      <ResearchBoard symbol="CAT" compare="DIA, XLI, CAT" panels={panels} videoCount={catVideoCount} videos={visible=><CatVideos visible={visible}/>}/>
      <CrisisStudy/>
      <StrategyExamples ticker="CAT" stock={examples}/>
      <section className="tq-library" aria-label="Related Caterpillar research">
        <h2>Related stock and index research</h2>
        <nav>
          <a href="/nvda-returns/">NVIDIA stock returns</a>
          <a href="/average-stock-market-return/">Average stock market return</a>
          <a href="/aapl-stock-yearly-return/">Apple stock returns</a>
          <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
          <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
          <a href="/stock-market-historical-returns/">Dow Jones returns</a>
          <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year chart</a>
        </nav>
      </section>
      <MarketTools ticker="CAT"/>
      <AnnualReturnsFAQ config={config} dataset={dataset}/>
    </>}/>
}

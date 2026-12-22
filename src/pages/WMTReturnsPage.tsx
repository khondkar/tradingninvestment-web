import {lazy,Suspense,useState} from 'react'
import type {StockAnnualReturnsPageProps} from '../templates/StockAnnualReturnsPage'
import GenericAnnualReturnsPage from '../templates/GenericAnnualReturnsPage'
import type {AnnualReturnsPageData} from '../research/annual-returns/pageShared'
import {stock,riskOrder,market,comparison,benchmarks} from '../research/wmtStudy'
import {pairRanges,type PairRange} from '../research/leveraged-etf/uproTqqqComparison'
import examples from '../performance/generated/wmt-examples.json'
import benchmark from '../data/charts/sp500AnnualReturns.json'
import session from '../data/market/wmt/session.json'
import ArticlePrice from '../components/research/ArticlePrice'
import AnnualReturnsFAQ from '../components/research/AnnualReturnsFAQ'
import {MarketTools,declineDownloads} from '../components/research/MarketTools'
import ResearchBoard from '../components/research/ResearchBoard'
import PriceReturns from '../components/research/TqqqPriceReturns'
import {AdjustedSection,Basis} from '../components/research/StockReturnSections'
import FundAnnualDownloads from '../components/research/FundAnnualDownloads'
import {IndexDrawdown,IndexRecovery,date} from '../components/research/IndexRiskSections'
import {pct} from '../components/research/IndexReturnControls'
import MarketRiskPanel from '../components/research/MarketRiskPanel'
import RiskComparison,{TqqqVolatilityContext as VolatilityContext} from '../components/research/TqqqRisk'
import StrategyExamples from '../components/research/TqqqStrategyExamples'
import PurchaseCalculator from '../components/research/PurchaseCalculator'
import {WmtHoldings,WmtCompare,WmtCrisis,WmtVideos,videoCount} from '../components/research/WmtSections'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import '../components/research/TqqqSections.css'
import '../components/research/SoxlHoldings.css'

const reference=benchmark as AnnualReturnsPageData
// The public homepage can load the outlook service from a local article preview.
const tools={ticker:'WMT',miniLabTicker:'SPY',miniLabLabel:'TNI Mini Lab',publicMiniLab:true} as const
const priceUrl='https://finance.yahoo.com/quote/WMT/history/'
const quote:QuoteSeries={...session,rows:stock.map(p=>[p.date,p.price])}
const downloads=declineDownloads('WMT','wmt-stock-price-returns-risk-backtests')
const {history,treasuryThrough}=market
const retry=()=> <p role="alert">The lab could not load. Refresh this page to retry.</p>
const Lab=lazy(()=>import('../components/research/WmtStrategyLab').catch(()=>({default:retry})))
const TradingLab=lazy(()=>Promise.all([
  import('../components/research/TradingLab'),import('../data/market/wmt/ranges.csv?raw'),
]).then(([{default:Panel},{default:rangeCsv}])=>({
  default:()=> <Panel symbol="WMT" rows={quote.rows} source={priceUrl} rangeCsv={rangeCsv}/>,
})).catch(()=>({default:retry})))

export default function WMTReturnsPage({config,dataset,study,returnMethodsData:methods}:StockAnnualReturnsPageProps){
  const [range,setRange]=useState<PairRange>('1Y')
  if(!study||!methods?.length)throw Error('Missing Walmart research history')
  const {risk}=study
  const last=methods.at(-1)!
  const intro=<div className="tq-intro">
    <ArticlePrice symbol="WMT" series={quote}>
      <div><dt><a href="#wmt-dividend-adjusted-return">{last.is_ytd?'YTD':last.year} total return</a></dt><dd>{pct(last.total_return)}</dd></div>
      <div><dt><a href="#wmt-drawdown">From peak (price)</a></dt><dd>{pct(risk.currentDrawdown)}</dd></div>
    </ArticlePrice>
    <details className="tq-facts"><summary>Closing high ${risk.peakClose.toFixed(2)} · {date(risk.peakDate)} · Stock details</summary>
      <p>The chart uses split-adjusted Walmart closes from {date(risk.firstDate)}. The first complete calendar year is {config.startYear}. <a href="https://stock.walmart.com/stock-data/stock-split-history">Stock splits ↗</a> · <a href={priceUrl}>Historical closes ↗</a></p>
    </details>
    <div className="tq-actions"><strong><a href="https://stock.walmart.com/">Walmart</a> operates stores, e-commerce sites and Sam’s Club.</strong>
      <MarketTools {...tools} label="WMT app tools"/></div>
  </div>
  const annualDownloads=<FundAnnualDownloads ticker="WMT" page={config.slug} study={study} methods={methods}/>
  const shared={prefix:'wmt',name:'Walmart (WMT)',shortName:'Walmart',risk,downloads}
  const panels={
    holdings:<WmtHoldings/>,
    'price-return':<PriceReturns config={config} annual={dataset} benchmark={reference} methods={methods} downloads={annualDownloads}/>,
    'dividend-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="total" downloads={annualDownloads}/>,
    'inflation-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="real" downloads={annualDownloads}/>,
    calculator:<PurchaseCalculator data={comparison.data} keys={benchmarks.map(f=>f.key)} link="#wmt-growth" action="Compare all seven growth curves →"/>,
    'strategy-lab':<Suspense fallback={<span role="status">Loading WMT strategies…</span>}><Lab/></Suspense>,
    'trading-lab':<Suspense fallback={<span role="status">Loading trading charts…</span>}><TradingLab/></Suspense>,
    compare:<WmtCompare/>,
    risk:<MarketRiskPanel asset="WMT" heading="WMT risk" prefix="wmt" page={config.slug} points={history.wmt}
      range={range} setRange={setRange} ranges={pairRanges} ytd={last.is_ytd} basis="total" treasuryThrough={treasuryThrough}
      overview={<RiskComparison history={history} tickers={riskOrder} range={range} setRange={setRange} ytd={last.is_ytd}/>}
      rollingNote={days=><VolatilityContext days={days} points={history.wmt} symbol="WMT"/>}
      source={<p>Risk measures use <a href={priceUrl}>adjusted closes</a> on shared trading days from {date(market.rows[0].date)} through {date(market.through)}. See <a href="#wmt-drawdown">drawdowns since 1980</a> for the full stock history.</p>}
      comparison={<a href="#wmt-compare">Compare WMT with six ETFs →</a>}
      note="Annualized measures use 252 trading days. Prices include reinvested distributions. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
    drawdown:<IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown"/>}/>,
    recovery:<IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery"/>}/>,
  }
  return <GenericAnnualReturnsPage config={config} dataset={dataset} benchmarkDataset={reference} benchmarkName="S&P 500"
    assetAsOfDate={risk.through} adjustedReturnsThrough={study.real.at(-1)?.date} introContent={intro}
    researchBody={<>
      <div className="tq-lab-intro" style={{maxWidth:'80ch',marginInline:'auto',textWrap:'balance'}}>
        In <a href="#wmt-strategy-lab">Strategy Lab</a>, <a href="#wmt-custom-backtest">backtest</a> and optimize portfolios. Try Monte Carlo or <a href="#wmt-strategy-examples">pre-2010 history</a>.{' '}
        <a href="#wmt-trading-lab">Trading Lab</a> tests crossovers and breakouts.{' '}
        <a href="#wmt-2008">Who won the $10,000 retail test?</a>
      </div>
      <ResearchBoard symbol="WMT" compare="SPY, DIA, XRT, IWD, IWN, XLP" panels={panels} videoCount={videoCount} videos={visible=><WmtVideos visible={visible}/>}/>
      <WmtCrisis/>
      <section className="tq-library" id="wmt-data" aria-labelledby="wmt-data-title">
        <h2 id="wmt-data-title">Walmart returns and data sources</h2>
        <p>WMT closed at <strong>${risk.currentClose.toFixed(2)}</strong> on <time dateTime={risk.through}>{date(risk.through)}</time>.{' '}
          {last.year} {last.is_ytd?'year to date':'full year'} through that close, the <a href="#wmt-price-return">price return</a> was {pct(last.price_return)} and the <a href="#wmt-dividend-adjusted-return">total return</a> with dividends reinvested was {pct(last.total_return)}.</p>
        {study.real.slice(-1).map(row=><p key={row.date}>The <a href="#wmt-inflation-adjusted-return">inflation-adjusted total return</a> for {row.year} through <time dateTime={row.date}>{date(row.date)}</time> was {pct(row.real)}. Real returns stop at the latest month with matching CPI data.</p>)}
        <nav aria-label="Walmart data and sources">
          <a href={config.csvPath} download>WMT annual returns since {config.startYear} (CSV)</a>
          <a href="/data/wmt-comparison.csv" download>WMT and six ETFs, daily adjusted closes (CSV)</a>
          <a href={priceUrl}>Yahoo Finance WMT history ↗</a>
          <a href="/research-license/">Data license</a>
        </nav>
        <p className="tq-muted">The <a href="#wmt-compare">comparison</a> covers WMT, SPY, DIA, XRT, IWD, IWN and XLP from {date(comparison.first_date)} through {date(comparison.through)}. Each row uses one common trading day. Divide the ending adjusted close by the starting adjusted close and subtract one to find the total return.</p>
        <details>
          <summary>How the two backtests work</summary>
          <p><a href="#wmt-strategy-lab">Strategy Lab</a> uses dividend-adjusted closes for Walmart, DIA and SPY starting {date(market.rows[0].date)}. You can change the weights, contributions and rebalancing schedule, compare portfolios, or simulate outcomes by resampling historical months.</p>
          <p><a href="#wmt-trading-lab">Trading Lab</a> tests moving average crossovers and cup-with-handle breakouts on daily WMT prices. A signal at the close enters at the next close. Optional stops and targets can end a trade early. Overlapping trades can share the same market moves.</p>
          <p>Both labs simulate historical scenarios. Monte Carlo frequencies describe the sampled history and cannot predict the next trade.</p>
        </details>
      </section>
      <StrategyExamples ticker="WMT" stock={examples}/>
      <section className="tq-library" aria-label="Related Walmart research">
        <h2>Related stock and index research</h2>
        <nav aria-label="Index returns">
          <a href="/stock-market-historical-returns/">Dow Jones yearly returns</a>
          <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
          <a href="/sp-500-monthly-returns/">S&amp;P 500 monthly returns</a>
        </nav>
        <nav aria-label="More stock and index research">
          <a href="/amzn-stock-returns/">Amazon stock returns</a>
          <a href="/nvda-returns/">NVIDIA stock returns</a>
          <a href="/average-stock-market-return/">Average stock market return</a>
          <a href="/aapl-stock-yearly-return/">Apple stock returns</a>
          <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
          <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year chart</a>
        </nav>
      </section>
      <MarketTools {...tools}/>
      <AnnualReturnsFAQ config={config} dataset={dataset}/>
    </>}/>
}

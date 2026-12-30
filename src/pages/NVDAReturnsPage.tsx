import {lazy,Suspense,useState} from 'react'
import type {StockAnnualReturnsPageProps} from '../templates/StockAnnualReturnsPage'
import {ArticleAuthorBio} from '../components/research/AuthorBiography'
import ResearchShareButtons from '../components/research/ResearchShareButtons'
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
import {NvdaCalculator,NvdaCompare,NvdaVideos,nvdaVideoCount} from '../components/research/NvdaPanels'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import NvdaRecoveryStudy from '../components/research/NvdaRecoveryStudy'
import {benchmarks,comparison} from '../research/nvdaPeers'
import './sectors/dow.css'
import './sectors/IndexFund.css'
import './sectors/IndexResearch.css'
import '../templates/AnnualReturnsResearch.css'
import '../components/research/SoxlHoldings.css'
import './IndustryReturnsPage.css'
import '../components/research/TqqqSections.css'
import '../components/research/DowReturnSections.css'
import './xlf/xlf.css'
import './sectors/SpyArticle.css'
import NvdaStudy from './sectors/spy/NvdaStudy'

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
const symbol='NVDA',key='nvda',name='NVIDIA'
const peers=benchmarks.slice(1).map(f=>f.ticker)
const tools={ticker:symbol,miniLabTicker:'QQQ',miniLabLabel:'TNI Mini Lab',publicMiniLab:true} as const
const TradingLab=lazy(()=>Promise.all([
  import('../components/research/TradingLab'),import('../data/market/nvda/ranges.csv?raw'),
]).then(([{default:Panel},{default:rangeCsv}])=>({
  default:()=> <Panel symbol="NVDA" rows={tradingRows} source={priceUrl} rangeCsv={rangeCsv}/>,
})).catch(()=>({default:()=> <p role="alert">Trading Lab could not load. Refresh the page to retry.</p>})))
const tradingRows:QuoteSeries['rows']=stock.map(p=>[p.date,p.price])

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
      <MarketTools {...tools} label="NVDA app tools"/></div>
  </div>
  const annualDownloads=<FundAnnualDownloads ticker="NVDA" page={config.slug} study={study} methods={methods}/>
  const shared={prefix:'nvda',name:'NVIDIA (NVDA)',shortName:'NVIDIA',risk,downloads}
  const panels={
    holdings:null,
    'price-return':<PriceReturns config={config} annual={dataset} benchmark={reference} methods={methods} downloads={annualDownloads}/>,
    'dividend-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="total" downloads={annualDownloads}>
      <StockTotalReturnComparison assetTicker="NVDA" assetData={methods} compact/>
    </AdjustedSection>,
    'inflation-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="real" downloads={annualDownloads}/>,
    calculator:<NvdaCalculator/>,
    'strategy-lab':<Suspense fallback={<span role="status">Loading NVDA strategies…</span>}><Lab/></Suspense>,
    'trading-lab':<Suspense fallback={<span role="status">Loading NVDA trading charts…</span>}><TradingLab/></Suspense>,
    compare:<NvdaCompare/>,
    risk:<MarketRiskPanel asset="NVDA" heading="NVDA risk" prefix="nvda" page={config.slug} points={history.nvda}
      range={range} setRange={setRange} ranges={pairRanges} ytd={last.is_ytd} basis="total" treasuryThrough={treasuryThrough}
      overview={<RiskComparison history={history} tickers={riskOrder} range={range} setRange={setRange} ytd={last.is_ytd}/>}
      rollingNote={days=><VolatilityContext days={days} points={history.nvda} symbol="NVDA"/>}
      source={<p>Risk measures use <a href={priceUrl}>adjusted closes</a> on shared trading days from {date(nvdaMarket.rows[0].date)} through {date(nvdaMarket.through)}. See <a href="#nvda-drawdown">drawdowns since 1999</a> for the full stock history.</p>}
      comparison={<a href="#nvda-compare">Compare NVDA with six ETFs →</a>}
      note="Annualized measures use 252 trading days. Prices include reinvested distributions. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
    drawdown:<IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown"/>}/>,
    recovery:<IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery"/>}/>,
  }

  const details=<details className="sf-facts">
    <summary><span>Nasdaq</span><span>Since 1999</span><b>Stock details</b></summary>
    <div className="sf-facts-body">
      <strong>NVIDIA Corporation · NVDA</strong>
      <p>Daily prices start on {date(risk.firstDate)}. The first full year of returns is {config.startYear}. Price returns exclude dividends. Total returns reinvest them. Real returns adjust for inflation.</p>
      <p className="xlf-author">Research by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> · TradingNInvestment</p>
    </div>
  </details>
  const dates=<details id="nvda-data-dates" style={{fontSize:'0.94rem',color:'#385365',margin:'12px 0',lineHeight:1.6}}>
    <summary style={{cursor:'pointer',padding:'6px 0'}}>Market close · <time dateTime={quote.through}>{date(quote.through)}</time> · Data dates</summary>
    <p>Research updated <time dateTime={config.seo.researchUpdated}>{date(config.seo.researchUpdated!)}</time> · Market data through <time dateTime={risk.through}>{date(risk.through)}</time>
      {study.real.slice(-1).map(r=><span key={r.date}> · Real returns through <time dateTime={r.date}>{date(r.date)}</time></span>)}</p>
    <p>ETF comparison through {date(comparison.through)} · Treasury yields through {date(treasuryThrough)}. Each holding shows its own snapshot date.</p>
      <div className="tq-lab-intro" style={{maxWidth:'80ch',marginInline:'auto',textWrap:'balance'}}>
        In <a href="#nvda-strategy-lab">NVDA Strategy Lab</a>, <a href="#nvda-custom-backtest">backtest</a> up to 10 tickers, optimize NVIDIA, SMH and QQQ or run Monte Carlo.
        {' '}Explore <a href="#nvda-strategy-examples">actual trading history before 2010</a>.{' '}
        <a href="#nvda-trading-lab">Trading Lab</a> tests crossovers and breakouts.{' '}
        <a href="#nvda-study">What happened to $10,000 at three NVDA peaks?</a>
      </div>
  </details>
  return <NvdaStudy {...{config,methods,details,dates}} real={study.real} series={quote} price={intro}
    board={<ResearchBoard symbol="NVDA" compare={peers.join(', ')} panels={panels} videoCount={nvdaVideoCount} videos={visible=><NvdaVideos visible={visible}/>}/>}>
      <NvdaRecoveryStudy/>
      <div id="nvda-chart-data">
        <section className="tq-library" id={key+'-data'} aria-labelledby={key+'-data-title'}>
          <h2 id={key+'-data-title'}>{name} returns and data sources</h2>
          <p>{symbol} closed at <strong>${risk.currentClose.toFixed(2)}</strong> on <time dateTime={risk.through}>{date(risk.through)}</time>.{' '}
            {last.year} {last.is_ytd?'year to date':'full year'} through that close, the <a href={'#'+key+'-price-return'}>price return</a> was {pct(last.price_return)} and the <a href={'#'+key+'-dividend-adjusted-return'}>total return</a> with dividends reinvested was {pct(last.total_return)}.</p>
          {study.real.slice(-1).map(row=><p key={row.date}>The <a href={'#'+key+'-inflation-adjusted-return'}>inflation-adjusted total return</a> for {row.year} through <time dateTime={row.date}>{date(row.date)}</time> was {pct(row.real)}. Real returns stop at the latest month with matching CPI data.</p>)}
          <nav aria-label={name+' data and sources'}>
            <a href={config.csvPath} download>{symbol} annual returns since {config.startYear} (CSV)</a>
            <a href={'/data/'+key+'-comparison.csv'} download>{symbol} and six ETFs, daily adjusted closes (CSV)</a>
            <a href={priceUrl}>Yahoo Finance {symbol} history ↗</a>
            <a href="/research-license/">Data license</a>
          </nav>
          <p className="tq-muted">The <a href={'#'+key+'-compare'}>comparison</a> covers {[symbol,...peers].join(', ')} from {date(comparison.first_date)} through {date(comparison.through)}. Each row uses one common trading day. Divide the ending adjusted close by the starting adjusted close and subtract one to find the total return.</p>
          <details>
            <summary>How the two backtests work</summary>
            <p><a href={'#'+key+'-strategy-lab'}>Strategy Lab</a> uses dividend-adjusted closes for {name}, SMH and QQQ starting {date(nvdaMarket.rows[0].date)}. You can change the weights, contributions and rebalancing schedule, compare portfolios, or simulate outcomes by resampling historical months.</p>
            <p><a href={'#'+key+'-trading-lab'}>Trading Lab</a> tests moving average crossovers and cup-with-handle breakouts on daily {symbol} prices. A signal at the close enters at the next close. Optional stops and targets can end a trade early. Overlapping trades can share the same market moves.</p>
            <p>Both labs exclude commissions, bid-ask spreads, other trading costs and taxes. Monte Carlo frequencies describe the sampled history and cannot predict the next trade.</p>
          </details>
        </section>
      </div>
        <StrategyExamples ticker={symbol} stock={examples}/>
        <section className="tq-library" aria-label={'Related '+name+' research'}>
          <h2>Related stocks, ETFs and indexes</h2>
          <div className="industry-links">
            <nav aria-label="Related stocks">
              <h3>Stocks and studies</h3>
              <a href="/research/amd-nvidia-stock-forecast-november-2026/">AMD vs. NVIDIA</a>
              <a href="/ai-chip-stocks-vs-dot-com-crash/">AI and dot-com stocks</a>
              <a href="/10-sec-accounting-cases-enron-nvidia-stock-recovery/">NVIDIA and Enron</a>
              <a href="/aapl-stock-yearly-return/">AAPL · Apple</a>
              <a href="/cvx-stock-price-returns-risk-backtests/">CVX · Chevron</a>
              <a href="/unh-stock-price-returns-risk-backtests/">UNH · UnitedHealth</a>
            </nav>
            <nav aria-label="Related ETFs">
              <h3>ETFs</h3>
              <a href="/tqqq-returns/">TQQQ · ProShares UltraPro QQQ</a>
              <a href="/qqqm-stock/">QQQM · Invesco NASDAQ 100</a>
              <a href="/spy-return-drawdown-recovery/">SPY · S&amp;P 500</a>
              <a href="/qqq-returns/">QQQ · Invesco QQQ</a>
              <a href="/nvdl-etf/">NVDL vs. NVDA</a>
              <a href="/soxl-etf/">SOXL · Semiconductors</a>
            </nav>
            <nav aria-label="Index returns">
              <h3>Indexes</h3>
              <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
              <a href="/sp-500-monthly-returns/">S&amp;P 500 monthly returns</a>
              <a href="/stock-market-historical-returns/">Dow Jones yearly returns</a>
              <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year chart</a>
              <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
              <a href="/average-stock-market-return/">Average stock market return</a>
            </nav>
          </div>
        </section>
      <MarketTools {...tools}/>
      <AnnualReturnsFAQ config={config} dataset={dataset}/>
      <ResearchShareButtons title={config.seo.h1??config.seo.title} symbol={symbol} researchType="annual"/>
      <ArticleAuthorBio/>
    </NvdaStudy>
}

import {lazy,Suspense,useState} from 'react'
import type {StockAnnualReturnsPageProps} from '../templates/StockAnnualReturnsPage'
import GenericAnnualReturnsPage from '../templates/GenericAnnualReturnsPage'
import type {AnnualReturnsPageData} from '../research/annual-returns/pageShared'
import {pairRanges,selectPairRange,type PairRange} from '../research/leveraged-etf/uproTqqqComparison'
import benchmark from '../data/charts/sp500AnnualReturns.json'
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
import {industrySections,IndustryStory} from '../components/research/IndustrySections'
import type {IndustryStudy} from '../research/industryStudy'
import type {ComponentProps} from 'react'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import '../components/research/TqqqSections.css'
import '../components/research/SoxlHoldings.css'
import './IndustryReturnsPage.css'

const reference=benchmark as AnnualReturnsPageData

export function industryPage(research:IndustryStudy,examples:NonNullable<ComponentProps<typeof StrategyExamples>['stock']>,
  loadRanges:()=>Promise<{default:string}>){
  const {symbol,key,profile,market,stock,session,comparison,riskOrder,benchmarks,symbols,periods,earlyInvestment}=research
  const {name,issuer,peers}=profile
  const riskRanges=pairRanges.filter(period=>selectPairRange(market.rows,period).length>=2)
  const {Holdings,Compare,Videos,videoCount}=industrySections(research)
  const tools={ticker:symbol,miniLabTicker:'SPY',miniLabLabel:'TNI Mini Lab',publicMiniLab:true} as const
  const priceUrl='https://finance.yahoo.com/quote/'+symbol+'/history/'
  const quote:QuoteSeries={...session,rows:stock.map(p=>[p.date,p.price])}
  const downloads=declineDownloads(symbol,key+'-stock-price-returns-risk-backtests')
  const {history,treasuryThrough}=market
  const retry=()=> <p role="alert">The lab could not load. Refresh this page to retry.</p>
  const Lab=lazy(()=>import('../components/research/StockStrategyLab').then(({stockLab})=>({
    default:stockLab(name,symbols,periods,market,earlyInvestment),
  })).catch(()=>({default:retry})))
  const TradingLab=lazy(()=>Promise.all([import('../components/research/TradingLab'),loadRanges()])
    .then(([{default:Panel},{default:rangeCsv}])=>({
      default:()=> <Panel symbol={symbol} rows={quote.rows} source={priceUrl} rangeCsv={rangeCsv}/>,
    })).catch(()=>({default:retry})))

  return function IndustryReturnsPage({config,dataset,study,returnMethodsData:methods}:StockAnnualReturnsPageProps){
    const [range,setRange]=useState<PairRange>('1Y')
    if(!study||!methods?.length)throw Error('Missing '+symbol+' research history')
    const {risk}=study
    const last=methods.at(-1)!
    const intro=<div className="tq-intro">
      <ArticlePrice symbol={symbol} series={quote}>
        <div><dt><a href={'#'+key+'-dividend-adjusted-return'}>{last.is_ytd?'YTD':last.year} total return</a></dt><dd>{pct(last.total_return)}</dd></div>
        <div><dt><a href={'#'+key+'-drawdown'}>From peak (price)</a></dt><dd>{pct(risk.currentDrawdown)}</dd></div>
      </ArticlePrice>
      <details className="tq-facts"><summary>Closing high ${risk.peakClose.toFixed(2)} · {date(risk.peakDate)} · Stock details</summary>
        <p>The chart uses split-adjusted {name} closes from {date(risk.firstDate)}. The first complete calendar year is {config.startYear}. <a href={issuer}>{name} investor resources ↗</a> · <a href={priceUrl}>Historical closes ↗</a></p>
      </details>
      <div className="tq-actions"><strong><a href={issuer}>{name}</a> {profile.overview}</strong>
        <MarketTools {...tools} label={symbol+' app tools'}/></div>
    </div>
    const annualDownloads=<FundAnnualDownloads ticker={symbol} page={config.slug} study={study} methods={methods}/>
    const shared={prefix:key,name:name+' ('+symbol+')',shortName:name,risk,downloads}
    const panels={
      holdings:<Holdings/>,
      'price-return':<PriceReturns config={config} annual={dataset} benchmark={reference} methods={methods} downloads={annualDownloads}/>,
      'dividend-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="total" downloads={annualDownloads}/>,
      'inflation-adjusted-return':<AdjustedSection config={config} methods={methods} study={study} method="real" downloads={annualDownloads}/>,
      calculator:<PurchaseCalculator data={comparison.data} keys={benchmarks.map(f=>f.key)} link={'#'+key+'-growth'} action="Compare all seven growth curves →"/>,
      'strategy-lab':<Suspense fallback={<span role="status">Loading {symbol} strategies…</span>}><Lab/></Suspense>,
      'trading-lab':<Suspense fallback={<span role="status">Loading trading charts…</span>}><TradingLab/></Suspense>,
      compare:<Compare/>,
      risk:<MarketRiskPanel asset={symbol} heading={symbol+' risk'} prefix={key} page={config.slug} points={history[key]}
        range={range} setRange={setRange} ranges={riskRanges} ytd={last.is_ytd} basis="total" treasuryThrough={treasuryThrough}
        overview={<RiskComparison history={history} tickers={riskOrder} range={range} setRange={setRange} ytd={last.is_ytd}/>}
        rollingNote={days=><VolatilityContext days={days} points={history[key]} symbol={symbol}/>}
        source={<p>Risk measures use <a href={priceUrl}>adjusted closes</a> on shared trading days from {date(market.rows[0].date)} through {date(market.through)}. See <a href={'#'+key+'-drawdown'}>drawdowns since {profile.stockStart.slice(0,4)}</a> for the full stock history.</p>}
        comparison={<a href={'#'+key+'-compare'}>Compare {symbol} with six ETFs →</a>}
        note="Annualized measures use 252 trading days. Prices include reinvested distributions. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
      drawdown:<IndexDrawdown {...shared} basis={<Basis config={config} study={study} view="drawdown"/>}/>,
      recovery:<IndexRecovery {...shared} basis={<Basis config={config} study={study} view="recovery"/>}/>,
    }
    return <GenericAnnualReturnsPage config={config} dataset={dataset} benchmarkDataset={reference} benchmarkName="S&P 500"
      assetAsOfDate={risk.through} adjustedReturnsThrough={study.real.at(-1)?.date} introContent={intro}
      researchBody={<>
        <div className="tq-lab-intro" style={{maxWidth:'80ch',marginInline:'auto',textWrap:'balance'}}>
          In <a href={'#'+key+'-strategy-lab'}>Strategy Lab</a>, <a href={'#'+key+'-custom-backtest'}>backtest</a> and optimize portfolios. Try Monte Carlo or <a href={'#'+key+'-strategy-examples'}>pre-2010 history</a>.{' '}
          <a href={'#'+key+'-trading-lab'}>Trading Lab</a> tests crossovers and breakouts.{' '}
          <a href={'#'+key+'-study'} style={['HD','V','AVGO','CSCO','MU'].includes(symbol)?{display:'block',paddingBlock:11}:undefined}>{profile.hook}</a>
        </div>
        <ResearchBoard symbol={symbol} compare={peers.join(', ')} panels={panels} videoCount={videoCount} videos={visible=><Videos visible={visible}/>}/>
        <IndustryStory research={research}/>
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
            <p><a href={'#'+key+'-strategy-lab'}>Strategy Lab</a> uses dividend-adjusted closes for {name}, {symbols[1]} and SPY starting {date(market.rows[0].date)}. You can change the weights, contributions and rebalancing schedule, compare portfolios, or simulate outcomes by resampling historical months.</p>
            <p><a href={'#'+key+'-trading-lab'}>Trading Lab</a> tests moving average crossovers and cup-with-handle breakouts on daily {symbol} prices. A signal at the close enters at the next close. Optional stops and targets can end a trade early. Overlapping trades can share the same market moves.</p>
            <p>Both labs exclude commissions, bid-ask spreads, other trading costs and taxes. Monte Carlo frequencies describe the sampled history and cannot predict the next trade.</p>
          </details>
        </section>
        <StrategyExamples ticker={symbol} stock={examples}/>
        <section className="tq-library" aria-label={'Related '+name+' research'}>
          <h2>Related stocks, ETFs and indexes</h2>
          <div className="industry-links">
            <nav aria-label="Related stocks">
              <h3>Stocks</h3>
              {symbol==='AVGO'||symbol==='CSCO'||symbol==='MU'?<a href="/googl-stock-returns/">GOOGL · Alphabet</a>:symbol==='V'?<a href="/gs-stock-returns/">GS · Goldman Sachs</a>:symbol==='HD'?<a href="/ko-stock-price-returns-risk-backtests/">KO · Coca-Cola</a>:symbol==='KO'?<a href="/dis-stock-price-returns-risk-backtests/">DIS · Disney</a>:symbol==='DIS'?<a href="/googl-stock-returns/">GOOGL · Alphabet</a>:symbol==='CVX'?<a href="/unh-stock-price-returns-risk-backtests/">UNH · UnitedHealth Group</a>:<a href="/jnj-stock-returns/">JNJ · Johnson &amp; Johnson</a>}
              {symbol==='CSCO'||symbol==='MU'?<a href="/avgo-stock-price-returns-risk-backtests/">AVGO · Broadcom</a>:symbol==='AVGO'?<a href="/research/amd-nvidia-stock-forecast-november-2026/">AMD vs. NVIDIA</a>:<a href="/wmt-stock-price-returns-risk-backtests/">WMT · Walmart</a>}
              {['MU','CSCO','AVGO','V','HD','DIS','KO'].includes(symbol)?<a href="/amzn-stock-returns/">AMZN · Amazon</a>:<a href="/ba-stock-price-returns-risk-backtests/">BA · Boeing</a>}
              {symbol==='V'?<a href="/hd-stock-price-returns-risk-backtests/">HD · Home Depot</a>:['DIS','AVGO','CSCO','MU'].includes(symbol)?<a href="/msft-stock-returns/">MSFT · Microsoft</a>:<a href="/cat-stock-price-returns-risk-backtests/">CAT · Caterpillar</a>}
              <a href="/nvda-returns/">NVDA · NVIDIA</a>
              <a href="/aapl-stock-yearly-return/">AAPL · Apple</a>
            </nav>
            <nav aria-label="Related ETFs">
              <h3>ETFs</h3>
              <a href="/tqqq-returns/">TQQQ · ProShares UltraPro QQQ</a>
              <a href="/qqqm-stock/">QQQM · Invesco NASDAQ 100</a>
              <a href="/spy-return-drawdown-recovery/">SPY · S&amp;P 500</a>
              <a href="/qqq-returns/">QQQ · Invesco QQQ</a>
              <a href="/qld-return-drawdown-recovery/">QLD · ProShares Ultra QQQ</a>
              <a href="/iwm-returns/">IWM · Russell 2000</a>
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
      </>}/>
  }
}

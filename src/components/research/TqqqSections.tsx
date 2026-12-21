import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import TqqqPriceReturns from './TqqqPriceReturns'
import TqqqStrategyExamples from './TqqqStrategyExamples'
import ResearchBoard from './ResearchBoard'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { priceHistory } from '../../research/annual-returns/priceHistory'
import { parseTreasury, riskSeries } from '../../research/leveraged-etf/fundRisk'
import { pairRanges, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import ArticlePrice from './ArticlePrice'
import type { QuoteSeries } from '../../research/annual-returns/quoteSeries'
import dataset from '../../data/charts/tqqqQldQqqComparison.json'
import session from '../../data/market/tqqq/session.json'
import portfolio from '../../data/market/tqqq/portfolio.json'
import daily from '../../data/market/tqqq/daily.csv?raw'
import rates from '../../data/market/sqqq/rates.csv?raw'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import { AdjustedSection } from './StockReturnSections'
import { declineDownloads, MarketTools } from './MarketTools'
import FundAnnualDownloads from './FundAnnualDownloads'
import MarketRiskPanel from './MarketRiskPanel'
import TqqqNasdaqComparison from './TqqqNasdaqComparison'
import TqqqRisk, { TqqqVolatilityContext } from './TqqqRisk'
import TqqqHoldings, { dollars } from './TqqqHoldings'
import { InvestmentCalculator, TqqqLibrary, TqqqVideos } from './TqqqStudies'

import './TqqqSections.css'

const TradingLab=lazy(()=>Promise.all([
  import('./TradingLab'),import('../../data/market/tqqq/ranges.csv?raw'),
]).then(([{default:Lab},{default:ranges}])=>({
  default:()=> <Lab symbol="TQQQ" rows={rows} source={prices} rangeCsv={ranges}/>,
})).catch(error=>{
  console.error('TQQQ trading lab unavailable',error)
  return {default:()=> <p role="alert">The trading charts could not load. Refresh to retry.</p>}
}))

const StrategyLab=lazy(()=>import('./TqqqStrategyLab').catch(error=>{
  console.error('TQQQ strategy lab unavailable',error)
  return {default:()=> <p role="alert">The strategy data could not load. Refresh to retry, or use the Calculator tab.</p>}
}))

const prices='https://finance.yahoo.com/quote/TQQQ/history/'
const rows:QuoteSeries['rows']=daily.trim().split(/\r?\n/).slice(1).map(line=>{
  const [day,price]=line.split(',')
  return [day,Number(price)]
})
const downloads=declineDownloads('TQQQ','tqqq-returns')
type Props={methods:ReturnMethodRow[],config:AnnualReturnsAssetConfig,annual:AnnualReturnsPageData,benchmark:AnnualReturnsPageData}

export function TqqqIntro({methods}:Pick<Props,'methods'>){
  const latest=methods.at(-1)!
  const series=useMemo<QuoteSeries>(()=>({...session,symbol:'TQQQ',rows}),[])
  const period=latest.is_ytd?'YTD':latest.year
  const high=Math.max(...dataset.data.map(r=>r.tqqq))
  const drawdown=(dataset.data.at(-1)!.tqqq/high-1)*100
  return <div className="tq-intro">
    <ArticlePrice symbol="TQQQ" series={series}>
      <div><dt><a href="#tqqq-dividend-adjusted-return">{period} total return</a></dt><dd>{pct(latest.total_return)}</dd></div>
      <div><dt><a href="#nasdaq-drawdown-recovery">From peak (total)</a></dt><dd>{pct(drawdown)}</dd></div>
    </ArticlePrice>
    <details className="tq-facts" id="tqqq-fund-facts">
      <summary>Net asset value {dollars(portfolio.facts.nav)} · {portfolio.facts.market>=portfolio.facts.nav?'Premium':'Discount'} {pct(100*(portfolio.facts.market/portfolio.facts.nav-1))} · Net fee {portfolio.fee.toFixed(2)}% · Fund details</summary>
      <p>On {date(portfolio.facts.date)}, <a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq">ProShares</a> reported a market price of {dollars(portfolio.facts.market)} and a net asset value (NAV) of {dollars(portfolio.facts.nav)} per share. The {portfolio.facts.market>=portfolio.facts.nav?'premium':'discount'} above uses these rounded prices. The 30-day median bid–ask spread was {portfolio.facts.spread.toFixed(2)}%.</p>
      <p>Net assets {dollars(portfolio.facts.assets/1e9)} billion · Gross expenses {portfolio.facts.gross.toFixed(2)}% · {portfolio.facts.frequency} distributions. ProShares reports {portfolio.facts.volume.toLocaleString('en-US')} shares traded for {date(portfolio.facts.date)}. The daily volume above comes from Yahoo Finance and may differ.</p>
    </details>
    <div className="tq-actions">
      <strong id="tqqq-risk-due-diligence">ProShares UltraPro QQQ seeks 3× the daily return</strong>
      <MarketTools ticker="TQQQ" label="TQQQ app tools"/>
    </div>
  </div>
}

export default function TqqqSections({config,methods,annual,benchmark}:Props){
  const [range,setRange]=useState<PairRange>('1Y')
  const {risk,treasury,history}=useMemo(()=>{
    const {risk}=priceHistory(daily,{fullPrecision:true})
    risk.windows=risk.windows.filter(w=>w.firstDate>risk.firstDate)
    const treasury=parseTreasury(rates).filter(([day])=>day<=risk.through)
    const history={
      qqq:riskSeries(dataset.data,'qqq',treasury), qld:riskSeries(dataset.data,'qld',treasury),
      tqqq:riskSeries(dataset.data,'tqqq',treasury),
    }
    return {risk,treasury,history}
  },[])
  const basis=<>
    <p>These calculations use split-adjusted <a href={prices}>TQQQ closing prices</a> without distributions. <a href="#nasdaq-drawdown-recovery">See drawdowns with distributions reinvested.</a></p>
    <a className="dow-adjust-back" href="#tqqq-return-measures">Back to TQQQ research ↑</a>
  </>
  const shared={risk,prefix:'tqqq',name:'TQQQ',shortName:'TQQQ',downloads,basis}
  const study={risk,real:portfolio.real}
  const exports=<FundAnnualDownloads ticker="TQQQ" page={config.slug} study={study} methods={methods}/>
  const panels:Record<string,ReactNode>={
    holdings:<TqqqHoldings source={config.leveragedEtf!.officialUrl}/>,
    'price-return':<TqqqPriceReturns config={config} annual={annual} benchmark={benchmark} methods={methods} downloads={exports}/>,
    'dividend-adjusted-return':<AdjustedSection config={config} study={study} methods={methods} method="total" downloads={exports}/>,
    'inflation-adjusted-return':<AdjustedSection config={config} study={study} methods={methods} method="real" downloads={exports}/>,
    calculator:<InvestmentCalculator/>,
    'strategy-lab':<Suspense fallback={<span role="status">Loading TQQQ experiments…</span>}><StrategyLab/></Suspense>,
    'trading-lab':<Suspense fallback={<span role="status">Loading trading charts…</span>}><TradingLab/></Suspense>,
    compare:<section id="tqqq-compare" aria-label="QQQ vs QLD vs TQQQ"><TqqqNasdaqComparison/></section>,
    risk:<MarketRiskPanel heading="TQQQ risk" points={history.tqqq}
      overview={<TqqqRisk history={history} range={range} setRange={setRange} ytd={methods.at(-1)!.is_ytd}/>}
      rollingNote={days=><TqqqVolatilityContext days={days} points={history.tqqq}/>}
      range={range} ranges={pairRanges} setRange={setRange} ytd={methods.at(-1)!.is_ytd}
      asset="TQQQ" prefix="tqqq" page={config.slug} basis="total" treasuryThrough={treasury.at(-1)![0]}
      source={<p>Daily adjusted closes from <a href={prices}>Yahoo Finance</a> include reinvested distributions.</p>}
      comparison={<a href="#tqqq-compare">Compare TQQQ with QLD and QQQ →</a>}
      note="Annualized measures use 252 trading days. Sources include Yahoo Finance and FRED (DGS3MO)."/>,
    drawdown:<IndexDrawdown {...shared}/>,recovery:<IndexRecovery {...shared}/>,
  }
  return <>
    <div className="tq-lab-intro" style={{maxWidth:'80ch',marginInline:'auto',textWrap:'balance'}}>
      In <a href="#tqqq-strategy-lab">Strategy Lab</a>, <a href="#tqqq-custom-backtest">backtest</a> and optimize portfolios. Try Monte Carlo or a <a href="#tqqq-strategy-examples">pre-2010 simulation</a>.{' '}
      <a href="#tqqq-trading-lab">Trading Lab</a> tests crossovers and breakouts.
    </div>
    <ResearchBoard symbol="TQQQ" compare="QQQ, QLD, TQQQ" videos={visible=><TqqqVideos visible={visible}/>} videoCount={3} panels={panels}/>
    <TqqqStrategyExamples/>
    <TqqqLibrary/>
    <MarketTools ticker="TQQQ" miniLabTicker="QQQ"/>
  </>
}

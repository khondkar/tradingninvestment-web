import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import TqqqPriceReturns from './TqqqPriceReturns'
import { useResearchTabs } from './useResearchTabs'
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
import measureStyles from './DowReturnSections.css?raw'
import './TqqqSections.css'

const prices='https://finance.yahoo.com/quote/TQQQ/history/'
const downloads=declineDownloads('TQQQ','tqqq-returns')
const tabs=[
  ['holdings','Holdings'],['video','Videos'],
  ['price-return','Price return'],['dividend-adjusted-return','Total return'],
  ['inflation-adjusted-return','Real return'],['calculator','Calculator'],['compare','Compare'],
  ['risk','Risk'],['drawdown','Drawdown'],['recovery','Recovery'],
]
type Props={methods:ReturnMethodRow[],config:AnnualReturnsAssetConfig,annual:AnnualReturnsPageData,benchmark:AnnualReturnsPageData}

export function TqqqIntro({methods}:Pick<Props,'methods'>){
  const latest=methods.at(-1)!
  const series=useMemo<QuoteSeries>(()=>({
    ...session,symbol:'TQQQ',rows:daily.trim().split(/\r?\n/).slice(1).map(line=>{
      const [day,price]=line.split(',')
      return [day,Number(price)]
    }),
  }),[])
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

// Keeping selection here lets React reuse the chart trees across taps.
function TqqqNavigation({panels}:{panels:Record<string,ReactNode>}){
  const [active,setActive]=useState('holdings')
  // Keep the original article's nested links (including the three-fund charts)
  // addressable from other pages, search results, and browser history.
  useEffect(()=>{
    let frame=0
    const board=document.getElementById('tqqq-return-measures')!
    const header=document.querySelector<HTMLElement>('.site-header')
    function align(){
      const pinned=header&&['sticky','fixed'].includes(getComputedStyle(header).position)
      const top=pinned?header!.offsetHeight:0
      board.style.setProperty('--tq-top',top+'px')
      board.style.setProperty('--tq-offset',top+12+'px')
    }
    const observer=new ResizeObserver(align)
    if(header)observer.observe(header)
    align()
    function follow(){
      cancelAnimationFrame(frame)
      const hash=window.location.hash.slice(1)
      if(!hash){setActive('holdings');return}
      const target=document.getElementById(hash)
      const key=target?.closest<HTMLElement>('[data-tqqq-panel]')?.dataset.tqqqPanel
      if(!target||!key)return
      setActive(key)
      frame=requestAnimationFrame(()=>{
        const anchor=hash==='tqqq-'+key?board:target
        anchor.scrollIntoView({block:'start',behavior:'instant'})
      })
    }
    follow()
    window.addEventListener('hashchange',follow)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange',follow)
    }
  },[])

  const quick=useResearchTabs(key=>{
    const board=document.getElementById('tqqq-return-measures')!
    const rect=board.getBoundingClientRect()
    const top=parseFloat(board.style.getPropertyValue('--tq-top'))||0
    // An ordinary tap updates the view immediately without a browser anchor jump.
    // Bring the panel back only if its opening content is outside the viewport.
    if(rect.top<top-20||rect.top>window.innerHeight*.60)
      board.scrollIntoView({block:'start',behavior:'instant'})
    setActive(key.slice('tqqq-'.length))
  },'tqqq-'+active)
  return (
    <div className="tq-board" id="tqqq-return-measures">
      <nav className="tq-nav" aria-label="TQQQ research" {...quick.nav}>
        {tabs.map(([key,label])=><a key={key} {...quick.link('tqqq-'+key)}>
          {key==='compare'?<b className="tq-compare-label">{label}<small>QQQ, QLD, TQQQ</small></b>:label}
          {key==='video'?<span>3</span>:<span aria-hidden="true">›</span>}</a>)}
      </nav>
      <div className="dow-adjust tq-panels">
        {['risk','drawdown','recovery','dividend-adjusted-return','inflation-adjusted-return'].includes(active)&&<style>{measureStyles}</style>}
        {tabs.map(([key])=><div key={key} data-tqqq-panel={key} hidden={active!==key}>{key==='video'?<TqqqVideos visible={active==='video'}/>:panels[key]}</div>)}
      </div>
    </div>
  )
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
    <TqqqNavigation panels={panels}/>
    <TqqqLibrary/>
    <MarketTools ticker="TQQQ" miniLabTicker="QQQ"/>
  </>
}

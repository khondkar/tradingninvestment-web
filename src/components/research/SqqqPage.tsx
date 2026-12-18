import {useMemo, useState, type ReactNode} from 'react'
import type { SqqqStudy } from '../../research/annual-returns/leveragedEtfDataRegistry'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { parseSessions, yearEndStory, type History } from '../../research/annual-returns/sqqqStudy'
import { priceHistory } from '../../research/annual-returns/priceHistory'
import { parseTreasury, riskSeries } from '../../research/leveraged-etf/fundRisk'
import { pairRanges, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { compactShares } from '../../research/leveraged-etf/semiconductorFunds'
import GenericAnnualReturnsPage from '../../templates/GenericAnnualReturnsPage'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { IndexNavigation, pct } from './IndexReturnControls'
import { AdjustedSection } from './StockReturnSections'
import { declineDownloads, MarketTools } from './MarketTools'
import FundAnnualDownloads from './FundAnnualDownloads'
import MarketRiskPanel from './MarketRiskPanel'
import FundComparison from './QqqmComparison'
import SqqqExposure from './SqqqExposure'
import './QqqmReturnSections.css'

const downloads=declineDownloads('SQQQ','sqqq-etf')
const prices='https://finance.yahoo.com/quote/SQQQ/history/'
type Props={config:AnnualReturnsAssetConfig,study:SqqqStudy,methods:ReturnMethodRow[]}
const money=(value:number)=>'$'+Math.round(value).toLocaleString('en-US')

function Measures({config,study,methods,history,story,children}:Props & {history:History,story:ReturnType<typeof yearEndStory>,children?:ReactNode}) {
  const [range,setRange]=useState<PairRange>('1Y')
  const {snapshot}=study
  const {treasury,points,risk}=useMemo(()=>{
    const treasury=parseTreasury(study.rates)
    const points=riskSeries(history.observations,'total',treasury)
    const {risk}=priceHistory(study.daily,{fullPrecision:true})
    risk.windows=risk.windows.filter(w=>w.firstDate>risk.firstDate)
    return {treasury,points,risk}
  },[study,history])
  const latest=methods.at(-1)!
  if(risk.through!==snapshot.through || risk.through!==latest.data_through)
    throw Error('SQQQ daily and annual dates must agree')
  const basis=<>
    <p className="dow-adjust-note">Based on <a href={prices}>SQQQ daily closes</a> from {date(risk.firstDate)} to {date(risk.through)}. Reverse splits rescale earlier prices, so a historical close can appear very large. These returns exclude distributions.</p>
    <p><a href="#sqqq-compare">Compare drawdowns with distributions reinvested</a></p>
    <a className="dow-adjust-back" href="#sqqq-return-measures">Back to return measures ↑</a>
  </>
  const shared={risk,prefix:'sqqq',name:'SQQQ',shortName:'SQQQ',downloads,basis}
  const annual={risk,real:study.real}
  const exports=<FundAnnualDownloads ticker="SQQQ" page={config.slug} study={annual} methods={methods} />
  return <>
    <MarketTools ticker="SQQQ" miniLabTicker="QQQ" />
    <div className="dow-adjust dow-holdings-first qqqm-tabs">
      <IndexNavigation prefix="sqqq" name="SQQQ" holdings risk compare="PSQ · QID · QQQ · TQQQ" />
      <aside className="dow-price-snapshot" aria-label="SQQQ closing price">
        <strong>SQQQ close · ${risk.currentClose.toFixed(2)} · {pct(latest.price_return)} {latest.is_ytd?'YTD':latest.year}</strong>
        <small className="soxl-facts">
          <span>Net expense ratio <a href={config.leveragedEtf!.officialUrl}>{snapshot.fee.toFixed(2)}%</a></span>
          <span title={snapshot.volume50.SQQQ.toLocaleString('en-US')+' shares per day'}>50-day avg. volume {compactShares(snapshot.volume50.SQQQ)} shares</span>
        </small>
        <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href={prices}>Yahoo Finance</a></span>
      </aside>
      <SqqqExposure rows={history.observations} snapshot={snapshot} />
      <section id="sqqq-price-return" aria-label="Price return">{exports}{children}</section>
      <AdjustedSection config={config} study={annual} methods={methods} method="total" downloads={exports}>
        <article className="tni-sp500-article-intro">
          <h3>How did an 82% gain turn into a two-year loss?</h3>
          <p>With distributions reinvested, $10,000 grew to {money(story.high)} in 2022. SQQQ’s {Math.abs(story.secondReturn).toFixed(2)}% decline the next year applied to that larger balance. By the end of 2023, the account held {money(story.end)}. The two-year total return was <strong>{pct(story.change)}</strong>.</p>
          <img src={config.seo.socialImage} width="1200" height="630" loading="lazy" style={{width:'100%',height:'auto'}} alt="SQQQ total return with distributions reinvested. The value of $10,000 rose to $18,240 and fell to $4,814 over 2022 and 2023."/>
          <p>We use split-adjusted daily closes with distributions reinvested from December 31, 2021 through December 29, 2023. See <a href="#sqqq-price-return">price returns without distributions</a>.</p>
        </article>
      </AdjustedSection>
      <AdjustedSection config={config} study={annual} methods={methods} method="real" downloads={exports}/>
      <MarketRiskPanel points={points} range={range} ranges={pairRanges} setRange={setRange} ytd={!!latest.is_ytd}
        asset="SQQQ" prefix="sqqq" page={config.slug} basis="total" treasuryThrough={treasury.at(-1)![0]}
        source={<p>Daily adjusted closes from <a href={prices}>Yahoo Finance</a> include reinvested distributions.</p>}
        comparison={<a href="#sqqq-compare">Compare risk across five ETFs →</a>}
        note="Annualized measures use 252 trading days. Sources include Yahoo Finance and FRED (DGS3MO)." />
      <IndexDrawdown {...shared} />
      <IndexRecovery {...shared} />
      <FundComparison inverse history={history} treasury={treasury} volume={snapshot.volume50} ranges={pairRanges} fee={snapshot.fee} />
    </div>
    <nav className="soxl-related" aria-label="Related market research">
      <a href="/research/scanners/leveraged-etf/">Leveraged ETF scanner</a>
      <a href="/tqqq-returns/">TQQQ returns</a>
      <a href="/qqq-returns/">QQQ returns</a>
      <a href="/qqqm-stock/">QQQM research</a>
    </nav>
  </>
}

export default function SqqqPage({config,study,methods,dataset}:Props & {dataset:AnnualReturnsPageData}){
  const history=useMemo(()=>parseSessions(study.daily),[study.daily])
  const story=useMemo(()=>yearEndStory(history.observations,'total'),[history])
  const price=useMemo(()=>yearEndStory(history.observations,'price'),[history])
  const Body=useMemo(()=>function Body({children}:{children?:ReactNode}){
    return <Measures config={config} study={study} history={history} story={story} methods={methods}>{children}</Measures>
  },[config,study,history,story,methods])
  return <GenericAnnualReturnsPage config={config} dataset={dataset} assetAsOfDate={study.snapshot.through}
    adjustedReturnsThrough={study.snapshot.cpiThrough} Body={Body}
    introContent={<p>With distributions reinvested, $10,000 in ProShares UltraPro Short QQQ grew to <strong>{money(story.high)}</strong> in 2022. By the end of 2023, it had fallen to <strong>{money(story.end)}</strong>. <a href="#sqqq-dividend-adjusted-return">See total returns</a> or <a href="#sqqq-compare">compare five Nasdaq-100 funds</a>.</p>}
    returnsArticle={<section className="tni-sp500-article-intro">
      <h2>What changes when we exclude distributions?</h2>
      <p>SQQQ’s share price gained {price.firstReturn.toFixed(2)}% in 2022 and fell {Math.abs(price.secondReturn).toFixed(2)}% in 2023. Measured on price alone, $10,000 at the end of 2021 rose to {money(price.high)} and then fell to {money(price.end)}. That was a <strong>{pct(price.change)}</strong> two-year price return.</p>
      <p>With distributions reinvested, the same starting balance ended at {money(story.end)}. <a href="#sqqq-dividend-adjusted-return">See the total return chart</a> or <a href="#sqqq-holdings">test different holding periods</a>.</p>
    </section>} />
}

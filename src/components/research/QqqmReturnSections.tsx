import { useMemo, useState, type ReactNode } from 'react'
import type { QqqmData } from '../../research/annual-returns/etfDataRegistry'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import type { ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { histories, peers } from '../../research/annual-returns/qqqmStudy'
import { priceHistory } from '../../research/annual-returns/priceHistory'
import { parseTreasury, riskSeries } from '../../research/leveraged-etf/fundRisk'
import { pairRanges, selectPairRange, type PairRange } from '../../research/leveraged-etf/uproTqqqComparison'
import { compactShares } from '../../research/leveraged-etf/semiconductorFunds'
import { IndexDrawdown, IndexRecovery, date } from './IndexRiskSections'
import { IndexNavigation, pct } from './IndexReturnControls'
import { AdjustedSection } from './StockReturnSections'
import { declineDownloads, MarketTools } from './MarketTools'
import FundAnnualDownloads from './FundAnnualDownloads'
import MarketRiskPanel from './MarketRiskPanel'
import StockHoldings from './StockHoldings'
import QqqmComparison from './QqqmComparison'
import './QqqmReturnSections.css'

const fee = peers.find(p=>p.ticker==='QQQM')!.fee
const downloads = declineDownloads('QQQM','qqqm-stock')
const source = 'https://finance.yahoo.com/quote/QQQM/history/'
type Props = {config:AnnualReturnsAssetConfig, study:QqqmData, methods:ReturnMethodRow[], children?:ReactNode}

export default function QqqmReturnSections({config,study,methods,children}:Props) {
  const [range,setRange] = useState<PairRange>('1Y')
  const {snapshot} = study
  const {history,treasury,points,risk,ranges} = useMemo(()=>{
    const history=histories(study.daily)
    const treasury=parseTreasury(study.rates)
    const points=riskSeries(history.QQQM,'total',treasury)
    const {risk}=priceHistory(study.daily)
    risk.windows=risk.windows.filter(w=>w.firstDate>risk.firstDate)
    const ranges=pairRanges.filter(r=>selectPairRange(points,r).length>=2)
    return {history,treasury,points,risk,ranges}
  },[study])
  if(risk.through!==snapshot.through || risk.through!==methods.at(-1)?.data_through)
    throw Error('QQQM market and annual prices must agree')
  const shared={risk,prefix:'qqqm',name:'QQQM',shortName:'QQQM',downloads}
  const basis=<>
    <p className="dow-adjust-note">Based on <a href={source}>QQQM daily closing prices</a> from {date(risk.firstDate)} to {date(risk.through)}. Prices reflect splits and exclude distributions.</p>
    <p><a href="#qqqm-compare">Compare drawdowns after reinvesting distributions</a></p>
    <a className="dow-adjust-back" href="#qqqm-return-measures">Back to return measures ↑</a>
  </>
  const annual={risk,real:study.real}
  const annualDownloads=<FundAnnualDownloads ticker="QQQM" page={config.slug} study={annual} methods={methods} />
  return <>
    <MarketTools ticker="QQQM" miniLabTicker="QQQ" />
    <div className="dow-adjust dow-holdings-first qqqm-tabs">
      <IndexNavigation prefix="qqqm" name="QQQM" holdings risk compare="QQQ · IQQQ · VUG · SCHG" />
      <aside className="dow-price-snapshot" aria-label="QQQM closing price">
        <strong>QQQM close · ${risk.currentClose.toFixed(2)} · {pct(methods.at(-1)!.price_return)} YTD</strong>
        <small className="soxl-facts">
          <span>Expense ratio {fee.toFixed(2)}%</span>
          <span title={snapshot.volume50.QQQM.toLocaleString('en-US')+' shares per day'}>50-day avg. volume {compactShares(snapshot.volume50.QQQM)} shares</span>
        </small>
        <span>Market close on <time dateTime={risk.through}>{risk.through}</time> · <a href={source}>Yahoo Finance</a></span>
      </aside>
      <StockHoldings snapshot={snapshot} market="qqqm" names={{
        NVDA:'NVIDIA Corporation',MSFT:'Microsoft Corporation',SPCX:'Space Exploration Technologies Corp. (SpaceX)',
        AAPL:'Apple Inc.',AMZN:'Amazon.com, Inc.',MU:'Micron Technology, Inc.',META:'Meta Platforms, Inc.',
        TSLA:'Tesla, Inc.',AMD:'Advanced Micro Devices, Inc.',AVGO:'Broadcom Inc.',
      }} />
      <section id="qqqm-price-return" aria-label="Price return">{annualDownloads}{children}</section>
      <AdjustedSection config={config} study={annual} methods={methods} method="total" downloads={annualDownloads} />
      <AdjustedSection config={config} study={annual} methods={methods} method="real" downloads={annualDownloads} />
      <MarketRiskPanel points={points} range={range} ranges={ranges} setRange={setRange} ytd={!!methods.at(-1)?.is_ytd}
        asset="QQQM" prefix="qqqm" page={config.slug} basis="total" treasuryThrough={treasury.at(-1)![0]}
        source={<p>Daily adjusted prices from <a href={source}>Yahoo Finance</a> include reinvested distributions.</p>}
        comparison={<a href="#qqqm-compare">Compare risk across five ETFs →</a>}
        note="Annualized measures use 252 trading days. Sources include Yahoo Finance and FRED (DGS3MO)." />
      <IndexDrawdown {...shared} basis={basis} />
      <IndexRecovery {...shared} basis={basis} />
      <QqqmComparison history={history} treasury={treasury} volume={snapshot.volume50} ranges={ranges} />
    </div>
    <nav className="soxl-related" aria-label="Related market research">
      <a href="/qqq-returns/">QQQ returns by year</a>
      <a href="/nasdaq-historical-annual-returns/">Nasdaq Composite returns</a>
      <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
      <a href="/stock-market-historical-returns/">Dow Jones yearly returns</a>
    </nav>
  </>
}

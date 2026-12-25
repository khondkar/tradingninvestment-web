import {hasStudy} from '../../pages/sectors/study/registry'
import {isSectorFund} from '../../research/sectorSymbol'
import ChartEmbedAction, {embeddedChart} from './ChartEmbedAction'
import { useState, type ReactNode } from 'react'
import type { AnnualReturnsPageData } from '../../research/annual-returns/pageShared'
import type { AnnualReturnsAssetConfig } from '../../research/annual-returns/types'
import { summarizeCompletedAnnualReturns } from '../../research/annual-returns/articleCalculations'
import DividendCompoundingExplorer, { type ReturnMethodRow } from '../charts/DividendCompoundingExplorer'
import { date } from './IndexRiskSections'
import { pct } from './IndexReturnControls'
import ResearchShareButtons from './ResearchShareButtons'
import RollingTenYearComparison from './RollingTenYearComparison'
import LazyLeveragedEtfPeriodComparison from './LazyLeveragedEtfPeriodComparison'
import styles from './TqqqPriceReturns.css?raw'

type Props = {
  config: AnnualReturnsAssetConfig
  annual: AnnualReturnsPageData
  benchmark: AnnualReturnsPageData
  methods: ReturnMethodRow[]
  downloads: ReactNode
}
const tone=(n:number)=>n>0?'tq-up':n<0?'tq-down':''
const views = ['All years', '10Y', '5Y', '3Y', 'Gains', 'Losses'] as const
type View = typeof views[number]
const compound = (values:number[]) => values.reduce((balance, n) => balance * (1+n/100), 1)
const amount = (value:number) => '$'+Math.round(value).toLocaleString('en-US')
const points = (n:number) => (n>0?'+':'')+n.toFixed(2)

function More({title,children}:{title:string,children:ReactNode}) {
  const [opened,setOpened] = useState(false)
  return <details className="tp-more" onToggle={e=>{if(e.currentTarget.open)setOpened(true)}}>
    <summary>{title}</summary>
    {opened && children}
  </details>
}

export default function TqqqPriceReturns({config, annual, benchmark, methods, downloads}:Props) {
  const {symbol,slug}=config
  const stock=config.categories.includes('stock')
  const prefix=symbol.toLowerCase()
  const peerLabel=stock?'S&P 500':(isSectorFund(symbol)||(symbol==='QQQ'))?'SPY':'QQQ'
  const [view,setView] = useState<View>('All years')
  const complete = annual.data.slice().sort((a,b)=>a.year-b.year)
  const latest = annual.current_year
  const partial = latest.year > complete.at(-1)!.year && methods.at(-1)?.is_ytd
  const matches = new Map(benchmark.data.map(r=>[r.year,r.value]))
  if (partial && latest.year===benchmark.current_year.year && latest.through_date &&
      latest.through_date===benchmark.current_year.through_date) {
    matches.set(latest.year, benchmark.current_year.return_pct)
  }
  const bySign = view==='Gains' || view==='Losses'
  const selected = bySign ? complete.filter(r=>view==='Gains'?r.value>0:r.value<0)
    : view==='All years' ? complete : complete.slice(-parseInt(view))
  const stats = summarizeCompletedAnnualReturns(selected)
  const rows = selected.slice().reverse().map(r=>({year:r.year,value:r.value,ytd:false}))
  if (partial && !bySign) rows.unshift({year:latest.year,value:latest.return_pct,ytd:true})

  // Keep the scale fixed across selections. A year keeps its length when filtered.
  const levels = complete.map(r=>r.value).concat(partial?[latest.return_pct]:[])
  const min = Math.min(0,...levels), span = Math.max(0,...levels)-min || 1
  const zero = -100*min/span
  const growth = compound(selected.map(r=>r.value))
  const first = selected[0].year, last = selected.at(-1)!.year
  const years = selected.length
  const up = selected.filter(r=>r.value>0).length
  const valid = (v:View) => v==='All years' || (v==='Gains'?complete.some(r=>r.value>0)
    :v==='Losses'?complete.some(r=>r.value<0):complete.length>parseInt(v))
  const rebound = complete.filter(r=>r.year===2022 || r.year===2023)
  const twoYears = compound(rebound.map(r=>r.value))

  return <section id={prefix+'-price-return'} className="tq-content tp" aria-labelledby="benchmark-comparison-heading">
    <style>{styles}</style>
    <div className="tp-head">
      <h2 id="benchmark-comparison-heading">{symbol} price returns by year</h2>
      <div className="tq-switch" role="group" aria-label="Filter calendar years">
        {views.filter(valid).map(v=><button key={v} type="button" aria-pressed={view===v}
          onClick={()=>setView(v)}>{v}</button>)}
      </div>
    </div>
    <div className="tp-summary" id={slug+'-historical-statistics'} aria-live="polite" aria-atomic="true">
      {bySign ? <><strong>{years} {view==='Gains'?'up':'down'} years</strong> · {Number((100*years/complete.length).toFixed(1))}% of full years · {complete[0].year}–{complete.at(-1)!.year}</>
        : <><strong>{up} of {years} years up</strong> · {first}–{last} · <strong>{pct(100*(growth**(1/years)-1))}</strong> annualized</>}
    </div>
    <table className="tp-chart" data-no-chart-share={hasStudy(symbol)?'':undefined} aria-label={'Calendar-year price returns for '+symbol+' and '+peerLabel+', excluding dividends'}>
      <thead><tr><th scope="col">Year</th><th scope="col" aria-label={symbol+' price changes'}>
        <span className="tp-axis" style={{left:zero+'%'}}>0%</span></th>
        <th scope="col">{symbol}</th><th scope="col">{peerLabel}</th><th scope="col" className="tp-gap">Gap (pts)</th>
      </tr></thead>
      <tbody>{rows.map(({year,value,ytd})=>{
        const peer = matches.get(year)
        const width = 100*Math.abs(value)/span
        const rank = ytd ? 'YTD' : year===annual.summary.best_year.year?'Best':year===annual.summary.worst_year.year?'Worst':''
        return <tr key={year} className={ytd?'tp-current':undefined}>
          <th scope="row">{year}{rank && <small className={ytd?'tp-ytd':'tp-rank'}>{rank}</small>}</th>
          <td aria-hidden="true"><div className="tp-track">
            <i style={{left:zero+'%'}}/>
            <b className={tone(value)} style={{left:(value<0?zero-width:zero)+'%',width:width+'%'}}/>
          </div></td>
          <td className={tone(value)}>{pct(value)}</td>
          <td>{pct(peer)}</td>
          <td className="tp-gap">{peer==null?'—':points(value-peer)}</td>
        </tr>
      })}</tbody>
    </table>
    <div className="tp-caption">Prices exclude dividends. {partial && !bySign && latest.through_date &&
      <>YTD through {date(latest.through_date)} is separate from full years. </>}
      <span className="tp-gap">Gap is {symbol} minus {peerLabel} in percentage points.</span>
    </div>
    <ChartEmbedAction asset={symbol} chart="annual" png={hasStudy(symbol)?{
      symbol,slug,kind:'price',filter:view,benchmark:peerLabel,limits:[min,min+span],
      through:latest.through_date?date(latest.through_date):undefined,
      rows:rows.map(r=>({...r,peer:matches.get(r.year)}))
    }:undefined}/>
    {!embeddedChart && <>
    <div id={slug+'-period-returns'} className="tp-metrics">
      <div><span>Average year</span><b>{pct(stats.averageReturnPct)}</b></div>
      <div><span>Median year</span><b>{pct(stats.medianReturnPct)}</b></div>
      <div><span>Highest · {stats.bestYear.year}</span><b>{pct(stats.bestYear.value)}</b></div>
      <div><span>Lowest · {stats.worstYear.year}</span><b>{pct(stats.worstYear.value)}</b></div>
    </div>
    <div id="tni-search-ai-context" className="tp-context">
      {!bySign && <>At the end of {last}, a $10,000 investment made at the end of {first-1} would have been worth <strong>{amount(10000*growth)}</strong> before dividends, taxes and trading costs. </>}
      {bySign && <>Statistics cover only the selected full years. </>}
      <a href={'#'+prefix+'-dividend-adjusted-return'}>Include dividends →</a>
    </div>
    <div id={prefix+'-research-context'} className="tp-extra">
      {rebound.length===2 && <div className="tp-story">
        <strong>{twoYears<1?'Why the 2023 rally didn’t erase the 2022 loss':'What the 2023 rebound meant for a 2022 investor'}</strong>
        <div>After {pct(rebound[0].value)} in 2022, $10,000 fell to {amount(10000*(1+rebound[0].value/100))}. A {pct(rebound[1].value)} return in 2023 brought it to {amount(10000*twoYears)}. <a href={'#'+prefix+'-recovery'}>See recovery times →</a></div>
      </div>}
      {!stock&&!isSectorFund(symbol)&&!(symbol==='QQQ')&&<More title="Daily, weekly and monthly returns vs. QQQ">
        <LazyLeveragedEtfPeriodComparison symbol="TQQQ" benchmark="QQQ"/>
      </More>}
      {complete.length>=10&&<More title={'Rolling 10-year returns vs. '+peerLabel}>
        <RollingTenYearComparison assetName={symbol} assetDataset={annual} benchmarkName={peerLabel} benchmarkDataset={benchmark}/>
      </More>}
      <More title="Growth of $10,000 with and without dividends">
        <DividendCompoundingExplorer data={methods} assetName={symbol}/>
      </More>
      <details className="tp-more">
        <summary>Calculation, data and chart downloads</summary>
        <div className="tp-caption">Each year compares the last split-adjusted close with the preceding year-end close. The annualized rate compounds full calendar years. The average gives each year equal weight. Prices come from Yahoo Finance for <a href={'https://finance.yahoo.com/quote/'+symbol+'/history/'}>{symbol}</a> and <a href={stock?'/sp-500-returns/':'https://finance.yahoo.com/quote/'+peerLabel+'/history/'}>{peerLabel}</a>.</div>
        {downloads}
        <div className="tp-tools">
          <a href={config.csvPath} download>Full calendar years CSV</a>
          <a href="/research-license/">Usage and licensing</a>
        </div>
      </details>
      <ResearchShareButtons title={symbol+' price returns by year'} symbol={symbol} researchType="annual"/>
    </div>
    </>}
  </section>
}

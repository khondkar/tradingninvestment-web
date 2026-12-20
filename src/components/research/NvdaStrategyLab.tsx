import {useMemo,useState} from 'react'
import {createPortfolioLab} from './PortfolioLab'
import {Note, NumberInput, Sources, Summary, Warning} from './PortfolioControls'
import {earlyInvestment,periods,symbols} from '../../research/nvdaStudy'
import {labDefaults,money} from '../../research/leveraged-etf/tqqqStrategies'
import {nvdaMarket} from './NvdaMarket'
import StrategyChart from './StrategyChart'
import {date} from './IndexRiskSections'
import {pct} from './IndexReturnControls'

function EarlyHistory({active}:{active:boolean}){
  const [index,choose]=useState(0)
  const [initial,setInitial]=useState(String(labDefaults.plan.start))
  const period=periods[index], amount=Number(initial)
  const result=useMemo(()=>active&&amount>=1&&amount<=1e8?earlyInvestment(period,amount):null,[period,amount,active])
  if(!active)return null
  return <>
    <div className="tl-kicker">NVDA · Historical returns</div>
    <h3>What happened to NVIDIA before 2010?</h3>
    <div className="tl-periods" role="group" aria-label="Historical scenario">
      {periods.map((p,i)=><button type="button" aria-pressed={i===index} key={p.label} onClick={()=>choose(i)}>{p.label}</button>)}
    </div>
    <div className="tl-sub">{date(period.from)} – {date(period.to)} · One purchase at the close</div>
    {result?<><Summary items={[['Ending value',money(result.ending)],['Total return',pct(100*result.change)],['Max drawdown',pct(100*result.worst)]]}/>
      <StrategyChart symbol="NVDA" key={index} file="pre-2010" log points={result.points}
        labels={['NVDA','Initial amount']} notes={'NVDA adjusted closes | Initial '+initial+' | No deposits'}/>
      <Note>The largest decline from a previous high was <b>{pct(result.worst*100)}</b> on {date(result.low)}. It measures the fall from the highest balance reached during this period.</Note>
    </>:<Warning message="Enter a starting amount from $1 to $100 million."/>}
    <div className="tl-fields"><NumberInput title="Start ($)" value={initial} onChange={setInitial} min={1} max={1e8}/></div>
    <Sources><p>We use <a href="https://finance.yahoo.com/quote/NVDA/history/">NVIDIA adjusted closes</a> from the selected period. The horizontal line marks the starting investment. The stock series reflects splits and reinvested dividends.</p></Sources>
  </>
}

export default createPortfolioLab({
  sessions:nvdaMarket.sessions,names:[...symbols,'Cash'],History:EarlyHistory,
  source:<>Yahoo Finance adjusted closes for NVDA, SMH and QQQ include reinvested distributions. Shared history starts {date(nvdaMarket.rows[0].date)}. Both ETFs can hold NVIDIA, so their allocations may overlap with a direct position.</>,
})

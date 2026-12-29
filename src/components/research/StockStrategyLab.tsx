import {useMemo,useState} from 'react'
import {createPortfolioLab} from './PortfolioLab'
import {Note, NumberInput, Sources, Summary, Warning} from './PortfolioControls'

import {labDefaults,money,type Day} from '../../research/leveraged-etf/tqqqStrategies'

import StrategyChart from './StrategyChart'
import {date} from './IndexRiskSections'
import {pct} from './IndexReturnControls'

type Period={label:string,from:string,to:string}
export function stockLab(company:string,symbols:readonly [string,string,string],periods:Period[],
  market:{sessions:Day[],rows:{date:string}[]},earlyInvestment:(period:Period,amount:number)=>{
    ending:number,change:number,worst:number,low:string,points:{label:string,values:number[]}[]
  }){
  const [ticker,sector,indexFund]=symbols
  function EarlyHistory({active}:{active:boolean}){
    const [index,choose]=useState(0)
    const [initial,setInitial]=useState(String(labDefaults.plan.start))
    const period=periods[index], amount=Number(initial)
    const result=useMemo(()=>active&&amount>=1&&amount<=1e8?earlyInvestment(period,amount):null,[period,amount,active])
    if(!active)return null
    return <>
      <div className="tl-kicker">{ticker} · Historical returns</div>
      <h3>{ticker==='META'?'How did Meta perform after its IPO and during its biggest decline?':'What happened to '+company+' before 2010?'}</h3>
      <div className="tl-periods" role="group" aria-label="Historical scenario">
        {periods.map((p,i)=><button type="button" aria-pressed={i===index} key={p.label} onClick={()=>choose(i)}>{p.label}</button>)}
      </div>
      <div className="tl-sub">{date(period.from)} – {date(period.to)} · One purchase at the close</div>
      {result?<><Summary items={[['Ending value',money(result.ending)],['Total return',pct(100*result.change)],['Max drawdown',pct(100*result.worst)]]}/>
        <StrategyChart symbol={ticker} key={index} file={ticker==='META'?'historical-periods':'pre-2010'} log points={result.points}
          labels={[ticker,'Initial amount']} notes={ticker+' adjusted closes | Initial '+initial+' | No deposits'}/>
        <Note>The largest decline from a previous high was <b>{pct(result.worst*100)}</b> on {date(result.low)}. It measures the fall from the highest balance reached during this period.</Note>
      </>:<Warning message="Enter a starting amount from $1 to $100 million."/>}
      <div className="tl-fields"><NumberInput title="Start ($)" value={initial} onChange={setInitial} min={1} max={1e8}/></div>
      <Sources><p>We use <a href={'https://finance.yahoo.com/quote/'+ticker+'/history/'}>{company} adjusted closes</a> from the selected period. The horizontal line marks the starting investment. The stock series reflects splits and reinvested dividends.</p></Sources>
    </>
  }
  return createPortfolioLab({
    sessions:market.sessions,names:[...symbols,'Cash'],History:EarlyHistory,
    source:<>Yahoo Finance adjusted closes for {ticker}, {sector} and {indexFund} include reinvested distributions. Shared history starts {date(market.rows[0].date)}. Both ETFs can hold {company}, so their allocations may overlap with a direct position.</>,
  })
}

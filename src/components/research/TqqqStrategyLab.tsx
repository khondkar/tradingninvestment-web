import { useMemo, useState } from 'react'
import data from '../../data/charts/tqqqQldQqqComparison.json'
import rates from '../../data/market/sqqq/rates.csv?raw'
import beforeLaunch from '../../data/market/tqqq/prelaunch.csv?raw'
import {
  actualDays, labDefaults, money, names, parseIndex, prelaunch,
} from '../../research/leveraged-etf/tqqqStrategies'
import StrategyChart from './StrategyChart'
import { date } from './IndexRiskSections'
import {createPortfolioLab} from './PortfolioLab'
import {Note, NumberInput, Sources, Summary, Warning} from './PortfolioControls'

const sessions=actualDays(data.data,rates,data.next_session)
const early=parseIndex(beforeLaunch)
const {dotCom}=labDefaults
const periods=[
  {label:'Dot-com crash',from:dotCom.from,to:dotCom.to,title:'What if a daily 3× fund had existed in 2000?'},
  {label:'2008 crisis',from:'2007-12-31',to:'2008-12-31',title:'What would 3× exposure have cost in 2008?'},
  {label:'Full period',from:early[0].date,to:early.at(-1)!.date,title:'What if you held through both crashes?'},
]
const fmt=(v:number|null)=>v===null?'—':(100*v).toFixed(Math.abs(v)>.999 && Math.abs(v)<1?3:2)+'%'
const byNumber=(s:string)=>s.trim()===''?NaN:Number(s)
function BeforeLaunch({active}:{active:boolean}){
  const [scenario,setScenario]=useState(0)
  const [initial,setInitial]=useState(String(labDefaults.plan.start))
  const [fee,setFee]=useState(dotCom.fee.toFixed(2))
  const [spread,setSpread]=useState(dotCom.spread.toFixed(2))
  const period=periods[scenario],amount=byNumber(initial)
  const error=!(amount>=1&&amount<=1e8)?'Enter a starting amount from $1 to $100 million.':
    [fee,spread].some(v=>!(byNumber(v)>=0&&byNumber(v)<=5))?'Enter annual fees and spreads between 0% and 5%.':''
  const result=useMemo(()=>error?null:prelaunch(early.filter(row=>row.date>=period.from&&row.date<=period.to),
    amount,+fee,+spread),[period,amount,fee,spread,error])
  if(!active)return null
  return <>
    <div className="tl-kicker">Hypothetical · Before TQQQ launched</div>
    <h3>{period.title}</h3>
    <div className="tl-periods" role="group" aria-label="Historical scenario">
      {periods.map((p,i)=><button type="button" aria-pressed={i===scenario} key={p.label} onClick={()=>setScenario(i)}>{p.label}</button>)}
    </div>
    <div className="tl-sub">{date(period.from)} – {date(period.to)} · One investment{!error?' of '+money(amount):''}</div>
    {result?<Summary items={[['3× ending value',money(result.value)],['Nasdaq-100 · 1×',money(result.index)],['3× max drawdown',fmt(result.worst)]]}/>:<Warning message={error}/>}
    {result&&<StrategyChart key={scenario} file="prelaunch-model" log points={result.points}
      labels={['3× model','Nasdaq-100']} notes={'Hypothetical 3x daily NASDAQXNDX | Fee '+fee+'% | 2x funding at DFF + '+spread+'% | Initial '+initial}/>}
    <div className="tl-fields">
      <NumberInput title="Start ($)" value={initial} onChange={setInitial} min={1} max={1e8}/>
      <NumberInput title="Annual fee (%)" value={fee} onChange={setFee} max={5} step={.05}/>
      <NumberInput title="Loan spread (%)" value={spread} onChange={setSpread} max={5} step={.05}/>
    </div>
    {result&&<Note>The 3× model reached its deepest drawdown on <b>{date(result.bottom)}</b>. It resets daily and pays financing on two borrowed dollars per dollar invested.</Note>}
    <Sources>
      <p><a href="https://www.proshares.com/our-etfs/leveraged-and-inverse/tqqq">TQQQ</a> launched on February 9, 2010. This separate illustration uses <a href="https://fred.stlouisfed.org/series/NASDAQXNDX">Nasdaq-100 total returns</a> from Nasdaq via FRED. The 1× line tracks the dividend-reinvested index without a fund fee.</p>
      <p>At each close we triple the index return, then subtract financing and the fund fee. For each borrowed dollar, financing costs the <a href="https://fred.stlouisfed.org/series/DFF">daily federal funds rate</a> plus the loan spread. Financing uses calendar days over 360 and fees use days over 365. The account cannot fall below zero.</p>
      <p>The fee and spread are assumptions. Real swap terms, tracking differences, intraday trading and fund closure could change the result. Drawdown measures the loss from the model’s prior high. On a log scale equal distances represent equal percentage changes.</p>
    </Sources>
  </>
}

export default createPortfolioLab({sessions,names,History:BeforeLaunch,
  source: <><a href="/data/tqqq-qld-qqq-comparison.csv">Daily fund data ↓</a> uses Yahoo Finance adjusted closes for TQQQ, QLD and QQQ, with distributions reinvested.</>,
})

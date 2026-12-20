import { useMemo, useState, type ReactNode } from 'react'
import data from '../../data/charts/tqqqQldQqqComparison.json'
import rates from '../../data/market/sqqq/rates.csv?raw'
import beforeLaunch from '../../data/market/tqqq/prelaunch.csv?raw'
import {
  actualDays, backtest, checkPlan, labDefaults, money, monthFactors, names, optimize, parseIndex, prelaunch, simulate,
  type Mix, type Plan,
} from '../../research/leveraged-etf/tqqqStrategies'
import StrategyChart from './StrategyChart'
import { date } from './IndexRiskSections'
import css from './TqqqStrategyLab.css?raw'

const sessions=actualDays(data.data,rates,data.next_session)
const months=monthFactors(sessions)
const early=parseIndex(beforeLaunch)
const {dotCom,plan:initialPlan,simulation,fit}=labDefaults
const periods=[
  {label:'Dot-com crash',from:dotCom.from,to:dotCom.to,title:'What if a daily 3× fund had existed in 2000?'},
  {label:'2008 crisis',from:'2007-12-31',to:'2008-12-31',title:'What would 3× exposure have cost in 2008?'},
  {label:'Full period',from:early[0].date,to:early.at(-1)!.date,title:'What if you held through both crashes?'},
]
const tools=['Pre-2010','Backtest','Monte Carlo','Optimizer']
const fmt=(v:number|null)=>v===null?'—':(100*v).toFixed(Math.abs(v)>.999 && Math.abs(v)<1?3:2)+'%'
const mixLabel=(w:Mix)=>w.map((weight,i)=>weight?weight+'% '+names[i]:'').filter(Boolean).join(' · ')
const byNumber=(s:string)=>s.trim()===''?NaN:Number(s)
const choices=[{label:'Monthly',value:1},{label:'Quarterly',value:3},{label:'Yearly',value:12},{label:'Never',value:0}]
const defaults={start:String(initialPlan.start),deposit:String(initialPlan.deposit),funds:initialPlan.mix.slice(0,3).map(String),every:initialPlan.every}
type Fields=typeof defaults
const planFrom=(f:Fields):Plan=>{
  const [t,q,l]=f.funds.map(byNumber)
  return {mix:[t,q,l,Math.round((100-t-q-l)*1e8)/1e8],start:byNumber(f.start),deposit:byNumber(f.deposit),every:f.every}
}
const settings=(p:Plan)=>mixLabel(p.mix)+' | Start '+p.start+' | Deposit '+p.deposit+' at month end | Rebalance '+choices.find(c=>c.value===p.every)?.label

function NumberInput({title,value,onChange,max,min=0,step=1}:{
  title:string,value:string,onChange:(v:string)=>void,max:number,min?:number,step?:number
}) {
  return <label>{title}<input type="number" value={value} inputMode="decimal" min={min} max={max} step={step}
    onChange={event=>onChange(event.target.value)}/></label>
}
function Summary({items}:{items:[string,string][]}){
  return <dl className="tl-metrics" aria-live="polite">{items.map(([title,value])=>
    <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
}
function Note({children}:{children:ReactNode}){
  return <div className="tl-callout">{children}</div>
}
function Warning({message}:{message:string}){
  return <div className="tl-warning" role="alert">{message}</div>
}
function Sources({children}:{children:ReactNode}) {
  return <details className="tl-notes"><summary>How this works &amp; sources</summary>
    {children}
    <p>Amounts are nominal USD. Fractional shares, no investor taxes, transaction costs or slippage. Historical and hypothetical results do not predict future performance.</p>
  </details>
}
function FundSources(){
  return <p><a href="/data/tqqq-qld-qqq-comparison.csv">Daily fund data ↓</a> uses Yahoo Finance adjusted closes for TQQQ, QLD and QQQ, with distributions reinvested. Cash accrues at the latest available <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yield</a> at the prior close, prorated by calendar days over 365. The yield is a proxy for cash returns.</p>
}

function BeforeLaunch({active}:{active:boolean}){
  const [scenario,setScenario]=useState(0)
  const [initial,setInitial]=useState(defaults.start)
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

type Range={from:string,to:string}
const full={from:data.first_date,to:data.through}
function EditMix({fields,update,children}:{fields:Fields,update:(fields:Fields)=>void,children:ReactNode}){
  const plan=planFrom(fields)
  const cash=plan.mix[3]
  function editFund(i:number,value:string) {
    update({...fields,funds:fields.funds.map((v,j)=>i===j?value:v)})
  }
  const error=checkPlan(plan)
  return <details className="tl-setup">
    <summary>
      <span>{error?'Check portfolio inputs':mixLabel(plan.mix)}
        {!error&&<small>{money(plan.start)} start · {money(plan.deposit)}/mo · {plan.every?choices.find(c=>c.value===plan.every)?.label+' rebalance':'No rebalancing'}</small>}
      </span><b><span>Edit portfolio</span><span>Done</span></b>
    </summary>
    <div className="tl-periods" role="group" aria-label="Portfolio presets">
      {[
        {label:'All TQQQ',funds:['100','0','0']},
        {label:'TQQQ + QQQ',funds:defaults.funds},
        {label:'50% TQQQ + cash',funds:['50','0','0']},
      ].map(p=><button type="button" key={p.label} aria-pressed={p.funds.every((v,i)=>+v===byNumber(fields.funds[i]))}
        onClick={()=>update({...fields,funds:p.funds})}>{p.label}</button>)}
    </div>
    <div className="tl-fields">
      <NumberInput title="Start ($)" value={fields.start} onChange={start=>update({...fields,start})} min={1} max={1e8}/>
      <NumberInput title="Monthly ($)" value={fields.deposit} onChange={deposit=>update({...fields,deposit})} max={1e6}/>
      <label>Rebalance<select value={fields.every} onChange={e=>update({...fields,every:+e.target.value})}>
        {choices.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}
      </select></label>
    </div>
    <div className="tl-fields tl-weights">
      {fields.funds.map((v,i)=><NumberInput key={names[i]} title={names[i]+' (%)'} value={v}
        onChange={val=>editFund(i,val)} step={5} max={100}/>)}
      <div>Cash left<output>{cash>=0&&cash<=100?Number(cash.toFixed(4))+'%':'—'}</output></div>
    </div>
    {children}
  </details>
}

const labels=['Your mix','TQQQ','QQQ']
function Results({report,first='Your mix'}:{report:ReturnType<typeof backtest>,first?:string}) {
  return <table className="tl-table"><thead><tr><th>Portfolio</th><th>Ending value</th><th>Annualized</th><th>Max drop</th></tr></thead>
    <tbody>{report.results.map((r,k)=><tr key={k}><th scope="row">{k===0?first:labels[k]}</th>
      <td data-col="Ending value">{money(r.balance)}</td><td data-col="Annualized">{fmt(r.cagr)}</td><td data-col="Max drop">{fmt(r.worst)}</td></tr>)}</tbody>
  </table>
}

function Backtest({range,plan}:{range:Range,plan:Plan}) {
  const rows=useMemo(()=>sessions.filter(d=>d.date>=range.from&&d.date<=range.to),[range])
  const error=checkPlan(plan)||(!range.from||!range.to||range.from<full.from||range.to>full.to||rows.length<2?
    'Choose at least two trading closes from '+date(full.from)+' through '+date(full.to)+'.':'')
  const result=useMemo(()=>error?null:backtest(rows,plan),[rows,plan,error])
  return <>
    {result?<>
      <div className="tl-sub">{date(rows[0].date)} – {date(rows.at(-1)!.date)} · Matched fund closes</div>
      <Summary items={[['Invested',money(result.results[0].paid)],['Your mix',money(result.results[0].balance)],['Max drawdown',fmt(result.results[0].worst)]]}/>
      <StrategyChart file="backtest" points={result.points} labels={labels} notes={settings(plan)} log={rows.length>1500} key={String(rows.length>1500)}/>
      <Results report={result}/>
      <Note>All three portfolios receive the same deposits. {result.results[0].worst<0?<span>Your mix reached its deepest drawdown on <b>{date(result.results[0].low)}</b>.</span>:'Your mix had no drawdown over this period.'}</Note>
    </>:<Warning message={error}/>}
    <Sources>
      <p>Use the first and last trading closes within the selected dates. Money is added at each subsequent month-end close in the target proportions. Rebalancing restores target weights after every selected number of month ends. With “Never”, existing positions drift.</p>
      <p>Annualized returns use time-weighted growth over calendar days divided by 365.25 and are omitted for periods shorter than a year. Max drop is the worst peak-to-trough loss on that same daily return series, excluding deposits.</p>
      <FundSources/>
    </Sources>
  </>
}

function MonteCarlo({plan,active}:{plan:Plan,active:boolean}){
  const [years,setYears]=useState(simulation.years)
  const [block,setBlock]=useState(simulation.block)
  const [seed,setSeed]=useState(simulation.seed)
  const error=checkPlan(plan)
  const result=useMemo(()=>!active||error?null:simulate(months,plan,years,block,seed,simulation.count),[active,years,block,seed,plan,error])
  if(!active)return null
  return <>
    <div className="tl-fields">
      <label>Horizon<select value={years} onChange={e=>setYears(+e.target.value)}>
        {[1,3,5,10,20].map(y=><option key={y} value={y}>{y} {y===1?'year':'years'}</option>)}
      </select></label>
      <label>Sample blocks<select value={block} onChange={e=>setBlock(+e.target.value)}>
        {[1,3,6,12].map(b=><option key={b} value={b}>{b} {b===1?'month':'months'}</option>)}
      </select></label>
      <button type="button" onClick={()=>setSeed(seed+1)}>Resample ↻</button>
    </div>
    <div className="tl-sub">{simulation.count.toLocaleString('en-US')} hypothetical paths · Fund history only, since 2010</div>
    {result?<>
      <Summary items={[['10th percentile',money(result.final[1])],['Median ending',money(result.final[0])],['90th percentile',money(result.final[2])]]}/>
      <Note><b>{result.below.toLocaleString('en-US')} of {result.count.toLocaleString('en-US')}</b> paths ended below the {money(result.paid)} invested. These scenarios reuse historical returns. They exclude the dot-com and 2008 crashes.</Note>
      <StrategyChart fan file="monte-carlo" labels={['Median','10th','90th','Invested']} points={result.points}
        notes={settings(plan)+' | '+result.count+' paths | '+block+'-month blocks | seed '+seed+' | data through '+data.through}/>
    </>:<Warning message={error}/>}
    <Sources>
      <p>We sample blocks of consecutive monthly returns with replacement from {months.length} complete months of shared history. Each block uses the same months for every holding. Cash flows and rebalancing occur at month end. The shaded band spans the 10th to 90th percentiles at each step.</p>
      <p>Sampling preserves relationships within a block. It breaks longer trends and can overrepresent a strong market. These frequencies describe this sample only. Seed {seed} keeps the same draws when you adjust weights. Resample changes the seed.</p>
      <FundSources/>
    </Sources>
  </>
}

function Optimizer({apply,active}:{apply:(mix:Mix,from:string)=>void,active:boolean}){
  const [year,setYear]=useState(fit.year)
  const [cap,setCap]=useState(fit.cap)
  const result=useMemo(()=>active?optimize(sessions,year+'-12-31',cap):null,[active,year,cap])
  if(!active)return null
  const held=result?.results[0]
  return <>
    <div className="tl-sub">Find the highest annualized return within a historical drawdown limit. Then test the mix on later dates.</div>
    <div className="tl-fields tl-fit">
      <label>Fit through<select value={year} onChange={e=>setYear(+e.target.value)}>
        {[2016,2018,2020,2022,2024].map(y=><option key={y} value={y}>Dec {y}</option>)}
      </select></label>
      <label>Max drawdown<select value={cap} onChange={e=>setCap(+e.target.value)}>
        {[10,20,30,40,50,60,70,80,90,100].map(c=><option key={c} value={c}>{c}%</option>)}
      </select></label>
    </div>
    {result&&held?<>
      <div className="tl-kicker">Historical fit · {result.eligible} of {result.count} mixes qualified</div>
      <h3>{mixLabel(result.winner.mix)}</h3>
      <div className="tl-strip" aria-label="Allocation">{names.map((name,k)=><span key={name} style={{width:result.winner.mix[k]+'%'}}/>)}</div>
      <Summary items={[['Fit return / yr',fmt(result.winner.cagr)],['Fit max drop',fmt(result.winner.worst)],['Later max drop',fmt(held.worst)]]}/>
      <Note>After {year}, the selected mix <b>{-100*held.worst>cap?'exceeded':'stayed within'} the {cap}% limit</b>. A historical limit cannot guarantee future protection.</Note>
      <div className="tl-sub">Later test · {date(result.split)} – {date(data.through)} · $10,000, no deposits</div>
      <Results report={result} first="Fitted mix"/>
      <button type="button" className="tl-action" onClick={()=>apply(result.winner.mix,result.split)}>Edit this mix in Backtest →</button>
      <StrategyChart file="later-test" points={result.points} labels={['Fitted mix','TQQQ','QQQ']}
        notes={'Fit through '+year+' | Max drawdown '+cap+'% | '+mixLabel(result.winner.mix)+' | Monthly rebalance | Start 10000 | No deposits'}/>
    </>:<Warning message="No allocation met this historical limit."/>}
    <Sources>
      <p>Starting {date(data.first_date)}, we test every long-only combination of TQQQ, QLD, QQQ and cash in 10% increments. We rebalance monthly and rank eligible mixes by compound annual return, breaking ties by smaller daily drawdown.</p>
      <p>The fit stops at the last trading close of the selected year. The later test starts at that close with the same weights. Selecting different limits after viewing the later results can overfit the sample. This is a historical comparison, not a recommendation.</p>
      <FundSources/>
    </Sources>
  </>
}

export default function TqqqStrategyLab(){
  const [view,setView]=useState(0)
  const [fields,setFields]=useState(defaults)
  const [range,setRange]=useState<Range>({from:labDefaults.from,to:data.through})
  const plan=useMemo(()=>planFrom(fields),[fields])
  function apply(mix:Mix,from:string){
    setFields({start:'10000',deposit:'0',funds:mix.slice(0,3).map(String),every:1})
    setRange({from,to:data.through})
    setView(1)
    document.getElementById('tqqq-strategy-lab')?.scrollIntoView({block:'start',behavior:'instant'})
  }
  return <div className="tl">
    <style>{css}</style>
    <h2>TQQQ strategy lab</h2>
    <div className="tl-tabs" role="group" aria-label="Strategy tools">
      {tools.map((label,i)=><button type="button" key={label} aria-pressed={i===view} onClick={()=>setView(i)}>{label}</button>)}
    </div>
    <BeforeLaunch active={view===0}/>
    {(view===1||view===2)&&<>
      <h3>{view===1?'How would your mix have performed?':'How far apart could outcomes be?'}</h3>
      <EditMix fields={fields} update={setFields}>
        {view===1&&<div className="tl-fields tl-range">
          <label>From<input type="date" min={full.from} max={full.to} value={range.from} onChange={e=>setRange({...range,from:e.target.value})}/></label>
          <label>Through<input type="date" min={full.from} max={full.to} value={range.to} onChange={e=>setRange({...range,to:e.target.value})}/></label>
          <button type="button" onClick={()=>setRange(full)}>All dates</button>
        </div>}
      </EditMix>
    </>}
    {view===1&&<Backtest plan={plan} range={range}/>}
    <MonteCarlo plan={plan} active={view===2}/>
    <Optimizer apply={apply} active={view===3}/>
  </div>
}

import {onlySpy,spyFactors,observedWindows,sharedLimit,monthLabel,type SpyHistory} from '../../pages/sectors/spy/simulation'
import {modelLimit,readSimulation,simulationUrl} from '../../pages/sectors/spy/scenarios'
import {hasStudy} from '../../pages/sectors/study/registry'
import {useEffect, useMemo, useState, type ComponentType, type ReactNode} from 'react'
import { backtest, checkPlan, labDefaults, money, monthFactors, optimize, simulate, type Day, type Mix, type Plan } from '../../research/leveraged-etf/tqqqStrategies'
import {choices,fmt} from './portfolioSettings'
import {Note,NumberInput,Sources,Summary,Warning} from './PortfolioControls'
import CustomBacktest from './CustomBacktest'
import type {HistorySeries} from '../../research/customPortfolio'
import StrategyChart from './StrategyChart'
import TableDisclosure from './TableDisclosure'
import { date } from './IndexRiskSections'
import css from './TqqqStrategyLab.css?raw'


const {plan:initialPlan,simulation,fit}=labDefaults

const byNumber=(s:string)=>s.trim()===''?NaN:Number(s)
const defaults={start:String(initialPlan.start),deposit:String(initialPlan.deposit),funds:initialPlan.mix.slice(0,3).map(String),every:initialPlan.every}
type Fields=typeof defaults
const planFrom=(f:Fields):Plan=>{
  const [t,q,l]=f.funds.map(byNumber)
  return {mix:[t,q,l,Math.round((100-t-q-l)*1e8)/1e8],start:byNumber(f.start),deposit:byNumber(f.deposit),every:f.every}
}

type Range={from:string,to:string}
type Universe={spyArchive?:SpyHistory, sessions:Day[], names:readonly [string,string,string,'Cash'], History:ComponentType<{active:boolean}>, source:ReactNode, indexSeries?:HistorySeries, sampleNote?:string, Fan?:ComponentType<{plan:Plan, years:number, block:number, seed:number, result:ReturnType<typeof simulate>, notes:string, sample?:string}>}
// Each route creates one stable set of controls, bound to its own matched market history.
export function createPortfolioLab({sessions,names,History,source,indexSeries,sampleNote,spyArchive,Fan,crisisTest=Boolean(Fan)}:Universe & {crisisTest?:boolean}){
  const tools=[names[0]==='META'?'IPO & recovery':'Pre-2010','Backtest','Monte Carlo','Optimizer']
  const data={first_date:sessions[0].date,through:sessions.at(-1)!.date}
  const months=monthFactors(sessions)
  const fitYears=[2016,2018,2020,2022,2024].filter(year=>{
    const pivot=sessions.findLastIndex(row=>row.date<=year+'-12-31')
    return pivot>=252&&pivot<sessions.length-252
  })
  const mixLabel=(w:Mix)=>w.map((weight,i)=>weight?weight+'% '+names[i]:'').filter(Boolean).join(' · ')

  const settings=(p:Plan)=>mixLabel(p.mix)+' | Start '+p.start+' | Deposit '+p.deposit+' at month end | Rebalance '+choices.find(c=>c.value===p.every)?.label


  function FundSources(){
    return <p>{source} Cash accrues at the latest available <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yield</a> at the prior close, prorated by calendar days over 365. The yield is a proxy for cash returns.</p>
  }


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
          {label:'All '+names[0],funds:['100','0','0']},
          {label:names[0]+' + '+names[2],funds:defaults.funds},
          {label:'50% '+names[0]+' + cash',funds:['50','0','0']},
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

  const labels=['Your mix',names[0],names[2]]
  function Results({report,first='Your mix'}:{report:ReturnType<typeof backtest>,first?:string}) {
    return <TableDisclosure label="Portfolio results">
      <table className="tl-table"><thead><tr><th>Portfolio</th><th>Ending value</th><th>Annualized</th><th>Max drop</th></tr></thead>
        <tbody>{report.results.map((r,k)=><tr key={k}><th scope="row">{k===0?first:labels[k]}</th>
          <td data-col="Ending value">{money(r.balance)}</td><td data-col="Annualized">{fmt(r.cagr)}</td><td data-col="Max drop">{fmt(r.worst)}</td></tr>)}</tbody>
      </table>
    </TableDisclosure>
  }

  function Backtest({range,plan}:{range:Range,plan:Plan}) {
    const rows=useMemo(()=>sessions.filter(d=>d.date>=range.from&&d.date<=range.to),[range])
    const error=checkPlan(plan)||(!range.from||!range.to||range.from<full.from||range.to>full.to||rows.length<2?
      'Choose at least two trading closes from '+date(full.from)+' through '+date(full.to)+'.':'')
    const result=useMemo(()=>error?null:backtest(rows,plan),[rows,plan,error])
    return <>
      {result?<>
        <div className="tl-sub">{date(rows[0].date)} – {date(rows.at(-1)!.date)} · Matched closing dates</div>
        <Summary items={[['Invested',money(result.results[0].paid)],['Your mix',money(result.results[0].balance)],['Max drawdown',fmt(result.results[0].worst)]]}/>
        <StrategyChart symbol={names[0]} file="backtest" points={result.points} labels={labels} notes={settings(plan)} log={rows.length>1500} key={String(rows.length>1500)}/>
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
    const spy=names[0]==='SPY'
    const scenario=spy||['XLC','XLU'].includes(names[0])?'#'+names[0].toLowerCase()+'-monte-carlo':''
    const [initial]=useState(()=>scenario&&typeof location!=='undefined'&&(spy||location.hash===scenario)?readSimulation(location.search):null)
    const [years,setYears]=useState<number>(initial?.years??(Fan?10:simulation.years))
    const [block,setBlock]=useState(initial?.block??simulation.block)
    const [seed,setSeed]=useState(initial?.seed??simulation.seed)
    const [history,setHistory]=useState(initial?.sample??'full')
    const single=Boolean(spyArchive)&&onlySpy(plan.mix)
    const fullSample=single&&history==='full'
    const sample=fullSample?spyArchive!.sample:sampleNote
    const selected=fullSample?'full':'shared'
    const error=checkPlan(plan)
    useEffect(()=>{
      if(!scenario||!active||error||location.hash!==scenario)return
      const href=simulationUrl(location.href,plan,years,block,seed,selected).replace(/#spy-monte-carlo$/,scenario)
      if(href!==location.href)window.history.replaceState(window.history.state,'',href)
    },[active,scenario,plan,years,block,seed,selected,error])
    useEffect(()=>{
      if(!scenario)return
      const restore=()=>{
        if(location.hash!==scenario)return
        const saved=readSimulation(location.search)
        setYears(saved.years);setBlock(saved.block);setSeed(saved.seed);setHistory(saved.sample)
      }
      window.addEventListener('popstate',restore)
      return ()=>window.removeEventListener('popstate',restore)
    },[scenario])
    const result=useMemo(()=>!active||error?null:simulate(fullSample?spyFactors(spyArchive!,plan.mix):months,plan,years,block,seed,simulation.count),[active,years,block,seed,plan,error,fullSample])
    const observed=useMemo(()=>active&&fullSample&&!error?observedWindows(spyArchive!,plan.start,plan.deposit,years):null,[active,fullSample,error,plan,years])
    if(!active)return null
    return <>
      <div className={spy&&single?'tl-fields tl-weights':'tl-fields'}>
        {spy&&single&&<label>SPY history<select value={history} onChange={e=>setHistory(e.target.value)}>
          <option value="full">Since {spyArchive!.base.slice(0,4)}</option>
          <option value="shared">Since {sampleNote?.slice(4,8)}</option>
        </select></label>}
        <label>Horizon<select value={years} onChange={e=>setYears(+e.target.value)}>
          {[1,3,5,10,20].map(y=><option key={y} value={y}>{y} {y===1?'year':'years'}</option>)}
        </select></label>
        <label>Sample blocks<select value={block} onChange={e=>setBlock(+e.target.value)}>
          {[1,3,6,12].map(b=><option key={b} value={b}>{b} {b===1?'month':'months'}</option>)}
        </select></label>
        <button type="button" onClick={()=>setSeed(seed===4294967295?1:seed+1)}>Resample ↻</button>
      </div>
      {!Fan&&<div className="tl-sub">{simulation.count.toLocaleString('en-US')} hypothetical paths · Shared history since {data.first_date.slice(0,4)}</div>}
      {result?<>
        {Fan?<>
          {spy&&<div className="tl-sub" style={{fontSize:'0.94rem',lineHeight:1.48,marginBlock:'12px'}}>
            <strong>{fullSample?spyArchive!.rows.length:months.length} monthly returns</strong> · {sample}. {!single&&'This allocation uses dates shared by all assets. '}{fullSample?modelLimit:sharedLimit} <a href="/data/spy-simulation.json">Inputs &amp; default results</a>
          </div>}
          <Fan plan={plan} sample={sample} years={years} block={block} seed={seed} result={result}
            notes={settings(plan)+' | '+result.count+' paths | '+block+'-month blocks | seed '+seed+' | monthly total returns '+(sample??'Jul 2006 to Nov 2026')}/>
          {observed&&<section aria-label="Actual SPY holding periods" style={{margin:'18px 0',padding:'18px 0',borderBlock:'1px solid #d9e6e7',lineHeight:1.55}}>
            <strong style={{fontSize:'1.14rem',letterSpacing:'-0.025em'}}>How did SPY do over real {years}-year periods?</strong>
            <p style={{margin:'6px 0',fontSize:'1rem',lineHeight:1.55}}><b>{observed.below} of {observed.count}</b> periods ended below the {money(observed.paid)} invested. The lowest ending balance was <b>{money(observed.worst_usd)}</b> from {monthLabel(observed.from)} to {monthLabel(observed.through)}.</p>
            <small style={{display:'block',color:'#425969'}}>Each period starts one month after the last. A single crash can affect many overlapping periods.</small>
          </section>}
          <Note>The median is the middle outcome across {result.count.toLocaleString('en-US')} simulations. The darkest band contains the middle 50% at each month. The full band contains the middle 80%. {sample?'Sample period: '+sample+'.':'These scenarios include the 2008 financial crisis in the sample.'} Actual results can fall outside both bands.</Note>
        </>:<>
        <Summary items={[['10th percentile',money(result.final[1])],['Median ending',money(result.final[0])],['90th percentile',money(result.final[2])]]}/>
        <Note><b>{result.below.toLocaleString('en-US')} of {result.count.toLocaleString('en-US')}</b> paths ended below the {money(result.paid)} invested. These scenarios reuse historical returns. {sampleNote ?? 'They exclude the dot-com and 2008 crashes.'}</Note>
        <StrategyChart symbol={names[0]} fan file="monte-carlo" labels={['Median','10th','90th','Invested']} points={result.points}
          notes={settings(plan)+' | '+result.count+' paths | '+block+'-month blocks | seed '+seed+' | data through '+data.through}/>
        </>}
      </>:<Warning message={error}/>}
      <Sources>
        <p>We sample blocks of consecutive monthly returns with replacement from {fullSample?spyArchive!.rows.length:months.length} complete months of {fullSample?'SPY':'shared'} history. Each block uses the same months for every holding. Cash flows and rebalancing occur at month end. The shaded band spans the 10th to 90th percentiles at each step.</p>
        <p>Sampling preserves relationships within a block. It breaks longer trends and can overrepresent a strong market. These frequencies describe this sample only. Seed {seed} repeats the draws for the same sample and block length. Resample changes the seed.</p>
        {fullSample?<p>SPY monthly total returns use consecutive month-end adjusted closes from the <a href="/data/spy-daily.csv">SPY daily archive</a>. No investor taxes or trading costs are deducted.</p>:<FundSources/>}
      </Sources>
    </>
  }

  function Optimizer({apply,active}:{apply:(mix:Mix,from:string)=>void,active:boolean}){
    const search=['XLC','XLU'].includes(names[0])&&typeof location!=='undefined'?new URLSearchParams(location.search):null
    const [year,setYear]=useState(()=>fitYears.find(y=>String(y)===search?.get('fitThrough'))??fit.year)
    const [cap,setCap]=useState(()=>[10,20,30,40,50,60,70,80,90,100].find(c=>String(c)===search?.get('maxDrop'))??fit.cap)
    const result=useMemo(()=>active?optimize(sessions,year+'-12-31',cap):null,[active,year,cap])
    if(!active)return null
    const held=result?.results[0]
    return <>
      <div className="tl-sub">Find the highest annualized return within a historical drawdown limit. Then test the mix on later dates.</div>
      <div className="tl-fields tl-fit">
        <label>Fit through<select value={year} onChange={e=>setYear(+e.target.value)}>
          {fitYears.map(y=><option key={y} value={y}>Dec {y}</option>)}
        </select></label>
        <label>Max drawdown<select value={cap} onChange={e=>setCap(+e.target.value)}>
          {[10,20,30,40,50,60,70,80,90,100].map(c=><option key={c} value={c}>{c}%</option>)}
        </select></label>
      </div>
      {result&&held?<>
        <div data-tni-chart={names[0]==='MMM'?'Optimized allocation · Fit through '+year+' · '+cap+'% drawdown limit':undefined} style={names[0]==='MMM'?undefined:{display:'contents'}}>
        <div className="tl-kicker">Historical fit · {result.eligible} of {result.count} mixes qualified</div>
        <h3>{mixLabel(result.winner.mix)}</h3>
        <div className="tl-strip" aria-label="Allocation">{names.map((name,k)=><span key={name} style={{width:result.winner.mix[k]+'%'}}/>)}</div>
        <Summary items={[['Fit return / yr',fmt(result.winner.cagr)],['Fit max drop',fmt(result.winner.worst)],['Later max drop',fmt(held.worst)]]}/>
        </div>
        <Note>After {year}, the selected mix <b>{-100*held.worst>cap?'exceeded':'stayed within'} the {cap}% limit</b>. A historical limit cannot guarantee future protection.</Note>
        <div className="tl-sub">Later test · {date(result.split)} – {date(data.through)} · $10,000, no deposits</div>
        <Results report={result} first="Fitted mix"/>
        <button type="button" className="tl-action" onClick={()=>apply(result.winner.mix,result.split)}>Edit this mix in Backtest →</button>
        <StrategyChart symbol={names[0]} file="later-test" points={result.points} labels={['Fitted mix',names[0],names[2]]}
          notes={'Fit through '+year+' | Max drawdown '+cap+'% | '+mixLabel(result.winner.mix)+' | Monthly rebalance | Start 10000 | No deposits'}/>
      </>:<Warning message="No allocation met this historical limit."/>}
      <Sources>
        <p>Starting {date(data.first_date)}, we test every long-only combination of {names.slice(0,3).join(', ')} and cash in 10% increments. We rebalance monthly and rank eligible mixes by compound annual return, breaking ties by smaller daily drawdown.</p>
        <p>The fit stops at the last trading close of the selected year. The later test starts at that close with the same weights. Selecting different limits after viewing the later results can overfit the sample. This is a historical comparison, not a recommendation.</p>
        <FundSources/>
      </Sources>
    </>
  }

  return function PortfolioLab(){
    const prefix='#'+names[0].toLowerCase()+'-'
    const initialView=crisisTest?(window.location.hash===prefix+'crisis-test'?0:window.location.hash===prefix+'monte-carlo'?2:hasStudy(names[0])&&window.location.hash===prefix+'optimizer'?3:1):0
    const [view,setView]=useState(initialView)
    const [preset]=useState(()=>{
      if(!['#xlc-','#xlu-'].includes(prefix)||typeof location==='undefined'||location.hash!==prefix+'custom-backtest')return null
      const p=new URLSearchParams(location.search)
      const from=p.get('from'),to=p.get('to')
      if(p.get('preset')!=='balanced'||!from||!to||from>=to||from<full.from||to>full.to||
         !sessions.some(r=>r.date===from)||!sessions.some(r=>r.date===to))return null
      return {range:{from,to},fields:readSimulation(location.search).fields}
    })
    const [custom,setCustom]=useState(crisisTest&&!preset)
    const [opened,setOpened]=useState(initialView===1)
    useEffect(()=>{
      const showCrisis=()=>setView(0)
      const showBacktest=()=>{setView(1);setOpened(true);setCustom(true)}
      const follow=()=>{
        if((crisisTest||prefix==='#nvda-')&&window.location.hash===prefix+'crisis-test')showCrisis()
        if((crisisTest||prefix==='#nvda-')&&window.location.hash===prefix+'monte-carlo')setView(2)
        if(((crisisTest&&(prefix==='#spy-'||hasStudy(names[0])))||prefix==='#nvda-')&&window.location.hash===prefix+'optimizer')setView(3)
        if(window.location.hash==='#'+names[0].toLowerCase()+'-custom-backtest'){
          setView(1)
          setOpened(true)
          setCustom(!preset)
        }
      }
      follow()
      window.addEventListener('hashchange',follow)
      if(crisisTest){
        window.addEventListener('show-crisis',showCrisis)
        window.addEventListener('show-backtest',showBacktest)
      }
      return ()=>{
        window.removeEventListener('hashchange',follow)
        window.removeEventListener('show-crisis',showCrisis)
        window.removeEventListener('show-backtest',showBacktest)
      }
    },[])
    const [fields,setFields]=useState(preset?.fields??defaults)
    const [mc,setMC]=useState(()=>(prefix==='#spy-'||['#xlc-','#xlu-'].includes(prefix))&&typeof location!=='undefined'&&(prefix==='#spy-'||location.hash===prefix+'monte-carlo')?readSimulation(location.search).fields:{...defaults,deposit:'0',funds:['100','0','0']})
    useEffect(()=>{
      if(prefix!=='#spy-'&&!['#xlc-','#xlu-'].includes(prefix))return
      const restore=()=>{if(location.hash===prefix+'monte-carlo')setMC(readSimulation(location.search).fields)}
      window.addEventListener('popstate',restore)
      return ()=>window.removeEventListener('popstate',restore)
    },[prefix])
    const montePlan=useMemo(()=>planFrom(mc),[mc])
    const [range,setRange]=useState<Range>(preset?.range??{from:labDefaults.from,to:data.through})
    const plan=useMemo(()=>planFrom(fields),[fields])
    function apply(mix:Mix,from:string){
      setFields({start:'10000',deposit:'0',funds:mix.slice(0,3).map(String),every:1})
      setRange({from,to:data.through})
      setCustom(false)
      setView(1)
      document.getElementById(names[0].toLowerCase()+'-strategy-lab')?.scrollIntoView({block:'start',behavior:'instant'})
    }
    return <div className="tl">
      <style>{css}</style>
      <h2>{names[0]} strategy lab</h2>
      <div className="tl-tabs" role="group" aria-label="Strategy tools">
        {tools.map((label,i)=><button type="button" key={label} aria-pressed={i===view} onClick={()=>{if(crisisTest&&i===1)setOpened(true);setView(i);if(prefix==="#spy-"||['#xlc-','#xlu-'].includes(prefix))location.hash=prefix+["crisis-test","custom-backtest","monte-carlo","optimizer"][i]}}>{crisisTest&&i===0?'Crisis test':label}</button>)}
      </div>
      <History active={view===0}/>
      {view===1&&<div className="tl-periods tl-mode" role="group" aria-label="Backtest mode">
        <button type="button" aria-pressed={!custom} onClick={()=>setCustom(false)}>{names[0]} presets</button>
        <button type="button" aria-pressed={custom} onClick={()=>{setOpened(true);setCustom(true)}}>Custom tickers</button>
      </div>}
      {opened&&<CustomBacktest symbol={indexSeries?.symbol ?? names[0]} indexSeries={indexSeries} active={view===1&&custom}/>}
      {((view===1&&!custom)||view===2)&&<>
        <h3>{view===1?'How would your mix have performed?':'How far apart could outcomes be?'}</h3>
        <EditMix fields={crisisTest&&view===2?mc:fields} update={crisisTest&&view===2?setMC:setFields}>
          {view===1&&<div className="tl-fields tl-range">
            <label>From<input type="date" min={full.from} max={full.to} value={range.from} onChange={e=>setRange({...range,from:e.target.value})}/></label>
            <label>Through<input type="date" min={full.from} max={full.to} value={range.to} onChange={e=>setRange({...range,to:e.target.value})}/></label>
            <button type="button" onClick={()=>setRange(full)}>All dates</button>
          </div>}
        </EditMix>
      </>}
      {view===1&&!custom&&<Backtest plan={plan} range={range}/>}
      <MonteCarlo plan={crisisTest?montePlan:plan} active={view===2}/>
      <Optimizer apply={apply} active={view===3}/>
    </div>
  }

}

import {isSectorFund,isDowBoard} from '../../research/sectorSymbol'
import {useEffect,useMemo,useState} from 'react'
import TableDisclosure from './TableDisclosure'
import {
  equalWeights,importSeries,inputIssue,matchCloses,maxPositions,runCustom,
  type CustomPlan,type HistorySeries,type Library,type Position,
} from '../../research/customPortfolio'
import {loadHistory,loadLibrary} from '../../research/portfolioArchive'
import {labDefaults,money} from '../../research/leveraged-etf/tqqqStrategies'
import {choices,fmt} from './portfolioSettings'
import {NumberInput,Sources,Summary,Warning} from './PortfolioControls'
import {date} from './IndexRiskSections'
import StrategyChart from './StrategyChart'
import styles from './CustomBacktest.css?raw'

function initial(symbol:string):CustomPlan {
  const benchmark=isSectorFund(symbol)||isDowBoard(symbol)||['QQQ','MU','AVGO','META','DIS','KO','HD','CSCO','V','CVX','UNH','BA','WMT','XCMP'].includes(symbol)?'SPY':symbol==='CAT'?'DIA':'QQQ'
  return {start:'10000',deposit:'500',every:1,benchmark,
    positions:[{ticker:symbol,weight:'40'},{ticker:benchmark,weight:'60'}]}
}
const label=(t:string)=>t==='CASH'?'Cash · 3M Treasury':t==='USD'?'USD · Ultra Semiconductors':t
const message=(error:unknown)=>error instanceof Error?error.message:'Could not run this portfolio.'
type Props={symbol:string,active:boolean,indexSeries?:HistorySeries}

export default function CustomBacktest({symbol,active,indexSeries}:Props){
  const [plan,setPlan]=useState(()=>initial(symbol))
  const [range,setRange]=useState({from:labDefaults.from,to:''})
  const [info,setInfo]=useState<Library>()
  const [local,setLocal]=useState<HistorySeries[]>([])
  const [issue,setIssue]=useState('')
  const [fileMessage,setFileMessage]=useState('')
  const [retry,setRetry]=useState(0)
  const [saved,setSaved]=useState<Record<string,HistorySeries>>(()=>indexSeries ? {[indexSeries.symbol]:indexSeries} : {})
  const {positions,benchmark}=plan
  const selected=[...new Set([...positions.map(p=>p.ticker),benchmark].filter(Boolean))]
  const key=selected.join('|')
  const localNames=local.map(s=>s.symbol)
  const tickers=Object.keys(info?.library??{}).sort()
  if(indexSeries && !tickers.includes(indexSeries.symbol))tickers.unshift(indexSeries.symbol)
  const weights=positions.reduce((n,p)=>n+(+p.weight||0),0)
  const validSum=Math.abs(weights-100)<1e-8

  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    async function fill(){
      const index=info??await loadLibrary(signal)
      const missing=key.split('|').filter(t=>Object.hasOwn(index.library,t)&&!saved[t])
      const updates=await Promise.all(missing.map(t=>loadHistory(index,t,signal)))
      if(signal.aborted)return
      setInfo(index)
      if(updates.length)setSaved(prev=>({...prev,...Object.fromEntries(updates.map(s=>[s.symbol,s]))}))
      setIssue('')
    }
    fill().catch(()=>{if(!signal.aborted)setIssue('Could not load the selected histories. Check your connection and retry.')})
    return ()=>controller.abort()
  },[info,key,retry,saved])

  const matched=useMemo(()=>{
    if(!info)return null
    const series=key.split('|').map(t=>local.find(s=>s.symbol===t)??saved[t])
    if(!series.every(Boolean))return null
    try{return {rows:matchCloses(series,info)}}
    catch(err){return {error:message(err)}}
  },[info,key,saved,local])
  const rows=matched?.rows
  const first=rows?.[0].date??'', last=rows?.at(-1)?.date??''
  const from=range.from||first, to=range.to||last
  const outcome=useMemo(()=>{
    if(!rows||!active||inputIssue(plan))return null
    try{return {result:runCustom(rows,plan,{from,to})}}
    catch(err){return {error:message(err)}}
  },[rows,plan,from,to,active])
  if(!active)return null
  const error=inputIssue(plan)||matched?.error||outcome?.error
  const result=outcome?.result
  const names=benchmark?['Your mix',benchmark]:['Your mix']
  const changed=(patch:Partial<CustomPlan>)=>setPlan(old=>({...old,...patch}))
  function edit(index:number,patch:Partial<Position>){
    changed({positions:positions.map((p,i)=>i===index?{...p,...patch}:p)})
  }
  function dates(ticker:string){
    const s=ticker===indexSeries?.symbol ? indexSeries : local.find(s=>s.symbol===ticker)
    return s?{from:s.levels[0][0],to:s.levels.at(-1)![0]}:info?.library[ticker]
  }
  const options=(holding?:number)=>[...localNames,...tickers]
    .filter(t=>holding===undefined||!positions.some((p,i)=>i!==holding&&p.ticker===t))
    .map(t=><option key={t} value={t}>
      {label(t)}{indexSeries?.symbol===t?(t==='SP500'?' · S&P 500 price index':t==='XCMP'?' · Nasdaq Composite total return':''):''}{localNames.includes(t)?' · CSV':''}
    </option>)
  const imported=selected.filter(t=>localNames.includes(t))
  const notes=[
    positions.map(p=>p.weight+'% '+p.ticker).join(' / '),'Benchmark '+(benchmark||'none'),
    'Start '+plan.start,'Monthly '+plan.deposit,'Rebalance '+choices.find(c=>c.value===plan.every)?.label,
    'Common USD adjusted closes',imported.length?'Local CSV '+imported.join(', '):'TNI archive',
  ].join(' | ')
  async function addFile(file:File){
    try{
      if(file.size>5_000_000)throw Error('Use a CSV smaller than 5 MB.')
      const added=importSeries(await file.text(),[...tickers,...localNames])
      setLocal(prev=>[...prev,...added])
      setFileMessage('Added '+added.map(s=>s.symbol).join(', ')+'. Choose a ticker in your portfolio or benchmark.')
    }catch(err){setFileMessage(message(err))}
  }
  function reset(){
    setPlan(initial(symbol))
    setRange({from:labDefaults.from,to:''})
    setIssue('')
    setFileMessage('')
  }
  function period(years:number){
    const d=new Date(last)
    d.setUTCFullYear(d.getUTCFullYear()-years)
    const start=d.toISOString().slice(0,10)
    setRange({from:years&&start>first?start:'',to:''})
  }

  return <div className="cb">
    <style>{styles}</style>
    <div className="cb-head"><h3>Build your portfolio</h3><button type="button" onClick={reset}>Reset</button></div>
    {indexSeries?.symbol==='SP500' ? <div className="tl-sub">SP500 tracks the S&amp;P 500 price index without dividends. Use SPY for a fund with distributions reinvested. Custom tests use shared dates.</div> : indexSeries?.symbol==='XCMP' && <div className="tl-sub"><a href="https://fred.stlouisfed.org/series/NASDAQXCMP">XCMP</a> tracks the Nasdaq Composite with dividends reinvested. Custom tests use shared dates from the selected histories.</div>}
    {issue&&<><Warning message={issue}/><button type="button" onClick={()=>{setIssue('');setRetry(n=>n+1)}}>Retry</button></>}
    {!info&&!issue&&<p role="status">Loading the ticker list…</p>}
    {info&&<>
      <div className="cb-work">
        <div className="cb-holdings">
          <div style={symbol==='MMM'?undefined:{display:'contents'}} data-tni-chart={symbol==='MMM'?'Custom allocation · '+positions.map(p=>p.ticker+' '+p.weight+'%').join(' · '):undefined}>
          <div className="cb-head"><b>Holdings</b><output className={validSum?'':'cb-invalid'}>{Number(weights.toFixed(4))}% allocated</output></div>
          <div className="cb-bar" aria-hidden="true">{positions.map((p,i)=><i key={i} style={{width:Math.max(0,+p.weight)+'%'}}/>)}</div>
          </div>
          {positions.map(({ticker,weight},i)=>
            <div className="cb-row" key={i}>
              <select aria-label={'Holding '+(i+1)} value={ticker} onChange={e=>edit(i,{ticker:e.target.value})}>
                {options(i)}
              </select>
              <label><input aria-label={ticker+' weight (%)'} type="number" inputMode="decimal" min="0" max="100" step="any" value={weight} onChange={e=>edit(i,{weight:e.target.value})}/>%</label>
              <button type="button" aria-label={'Remove '+ticker} disabled={positions.length===1} onClick={()=>changed({positions:positions.filter((_,k)=>i!==k)})}>×</button>
            </div>)}
          <div className="cb-actions">
            {positions.length<maxPositions&&<select aria-label="Add holding" value="" onChange={e=>changed({positions:[...positions,{ticker:e.target.value,weight:weights<100?String(+(100-weights).toFixed(6)):''}]})}>
              <option value="" disabled>+ Add ticker</option>{options(-1)}
            </select>}
            <button type="button" onClick={()=>changed({positions:equalWeights(positions)})}>Equal weights</button>
          </div>
          <details className="cb-import"><summary>Import other tickers from CSV</summary>
            <p>Use daily USD adjusted closes with dividends reinvested. Put dates in YYYY-MM-DD format under <code>Date</code> and one ticker per column, e.g. <code>Date,BND,GLD</code>.</p>
            <p>Prices stay in this tab. Imported tickers disappear on reload. Use a different name to compare your data with a built-in ticker.</p>
            <input aria-label="Import adjusted closes" type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];if(f)void addFile(f);e.target.value=''}}/>
            {fileMessage&&<p role="status">{fileMessage}</p>}
            {local.length>0&&<button type="button" onClick={()=>{if(imported.length)reset();setLocal([]);setFileMessage('Imported data removed.')}}>{imported.length?'Reset and clear CSV data':'Clear CSV data'}</button>}
          </details>
        </div>
        <div className="cb-plan">
          <div className="tl-fields">
            <NumberInput title="Start ($)" value={plan.start} onChange={start=>changed({start})} min={1} max={1e8}/>
            <NumberInput title="Monthly ($)" value={plan.deposit} onChange={deposit=>changed({deposit})} max={1e6}/>
            <label>Rebalance<select value={plan.every} onChange={e=>changed({every:+e.target.value})}>
              {choices.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}
            </select></label>
            <label>Benchmark<select value={benchmark} onChange={e=>changed({benchmark:e.target.value})}>
              <option value="">None</option>{options()}
            </select></label>
            <label>From<input type="date" value={from} onChange={e=>setRange({...range,from:e.target.value})}/></label>
            <label>Through<input type="date" value={to} onChange={e=>setRange({...range,to:e.target.value})}/></label>
          </div>
          <div className="tl-periods" role="group" aria-label="Custom backtest period">
            {[1,3,5,10,0].map(y=><button type="button" key={y} disabled={!last} onClick={()=>period(y)}>{y?y+'Y':'All dates'}</button>)}
          </div>
        </div>
      </div>
      <details className="cb-dates"><summary>{tickers.length} built-in choices · View data coverage</summary>
        <ul>{selected.map(t=>{const coverage=dates(t);return coverage&&<li key={t}>{label(t)} · {date(coverage.from)} – {date(coverage.to)}{localNames.includes(t)?' · CSV':''}</li>})}</ul>
      </details>
      {!issue&&(error?<><Warning message={error}/>{rows&&<p className="tl-sub">Shared history · {date(first)} – {date(last)}</p>}</>:result?<>
        <div className="tl-sub">{date(result.first)} – {date(result.last)} · {result.points.length.toLocaleString('en-US')} shared closes
          {imported.length>0&&' · Your CSV includes '+imported.join(', ')}</div>
        {(from<first||to>last||(range.to===''&&last<info.through))&&<NoteRange first={from<first?first:''} last={to>last||(!range.to&&last<info.through)?last:''} selected={selected} dates={dates}/>}
        <Summary items={[['Ending value',money(result.results[0].balance)],['Invested',money(result.results[0].paid)],['Max drawdown',fmt(result.results[0].worst)]]}/>
        <StrategyChart symbol={symbol} key={key+result.first+result.last} points={result.points} labels={names} file="custom-backtest" notes={notes} log={result.points.length>1500}/>
        <TableDisclosure label="Portfolio results">
          <table className="tl-table"><thead><tr><th>Portfolio</th><th>Ending value</th><th>Annualized</th><th>Max drop</th></tr></thead>
            <tbody>{result.results.map((r,i)=><tr key={i}><th scope="row">{names[i]}</th>
              <td data-col="Ending value">{money(r.balance)}</td><td data-col="Annualized">{fmt(r.cagr)}</td><td data-col="Max drop">{fmt(r.worst)}</td>
            </tr>)}</tbody>
          </table>
        </TableDisclosure>
      </>:<p role="status">Matching trading dates…</p>)}
      <Sources>
        <p>Choose up to 10 holdings totaling 100%. Only dates shared by the holdings and optional benchmark count. The benchmark receives the same contributions. Missing prices are never filled.</p>
        <p>We start at the first common close and add the monthly amount at subsequent US month-end closes, in target proportions. Rebalancing restores those weights after each selected interval. With “Never”, existing holdings drift.</p>
        <p>Annualized return and drawdown use time-weighted daily returns excluding deposits. Periods under one year show no annualized rate. A gap in shared dates can hide interim losses.</p>
        <p>Built-in stock and fund histories use adjusted prices from TNI’s Yahoo Finance archives. CASH accrues the prior available <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yield</a> over calendar days divided by 365. USD is a semiconductor ETF. Imported data is supplied by you.</p>
        <p>Custom holdings apply only to this backtest. Monte Carlo and Optimizer use the article’s preset securities.</p>
      </Sources>
    </>}
  </div>
}

function NoteRange({first,last,selected,dates}:{first:string,last:string,selected:string[],dates:(t:string)=>{from:string,to:string}|undefined}){
  const limiting=selected.filter(t=>dates(t)?.from===first||dates(t)?.to===last)
  return <div className="tl-callout">The test uses shared dates only. Check the available history for {limiting.join(', ')||'each ticker'}.</div>
}

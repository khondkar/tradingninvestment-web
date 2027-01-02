import {EtfLink,EtfStudies,EtfDirectory,etfResearch} from "./spy/EtfStudies"
import './fundTools.css'
import {useMemo,useState,useId,useRef} from 'react'
import {loadLibrary,loadHistory} from '../../research/portfolioArchive'
import {importSeries} from '../../research/customPortfolio'
import library from './indexdata/tickers.json'
import {date} from '../../components/research/IndexRiskSections'

const extraLimit=5
const priority=['SPY','QQQ','IWM','DIA','TQQQ','QQQM','NVDA','AAPL','XLK','XLF','MU','SOXX']
const order=t=>priority.includes(t)?priority.indexOf(t):priority.length

export function joinPrices(calendar,levels,tickers){
 const maps=tickers.map(t=>levels.get(t))
 const rows=[]
 for(const day of calendar){
  if(!maps.every(m=>m.has(day)))continue
  const row={date:day}
  tickers.forEach((t,i)=>row[t]=maps[i].get(day))
  rows.push(row)
 }
 if(rows.length<2)throw Error('These tickers need at least two shared closing dates.')
 return {tickers,rows}
}

// Keep the article's own prices, and load only the individual histories readers add.
export function createFundList(data){
 const {symbol,peers}=data.profile
 const pair=[symbol,data.profile.benchmark??'SPY'],defaults=['XLC','XLU'].includes(symbol)?[symbol,...peers,pair[1]]:[...pair,...peers]
 const utility=symbol==='XLU'||symbol==='XLC'
 const levels=new Map(defaults.map(t=>[t,new Map(data[t].map(([day,,p])=>[day,p]))]))
 const calendar=data[symbol].map(r=>r[0])
 const extra=data.peerPrices
 if(extra)for(const [t,values] of Object.entries(extra.levels)){
  levels.set(t,new Map(extra.calendar.map((day,i)=>[day,values[i]])))
 }
 const base=[...new Set([...defaults,...levels.keys(),...library])].sort((a,b)=>order(a)-order(b)||a.localeCompare(b))
 const join=tickers=>joinPrices(calendar,levels,tickers)
 const normal=join(extra?['SPY','VOO','IVV','SPYM']:utility?[symbol,peers[0]]:defaults),basic=join(pair)
 const customStart=utility?join([symbol,...peers]):basic
 const fixed=utility?customStart.tickers.slice(0,2):pair
 return function useFundList(){
  const [standard,setStandard]=useState(null)
  const [custom,setCustom]=useState(null)
  const [editing,setEditing]=useState(false)
  const selection=editing?(custom||customStart):standard
  const limit=editing&&!utility?pair.length+extraLimit:5
  const [available,setAvailable]=useState(base)
  const [pending,setPending]=useState('')
  const loading=useRef(false)
  async function change(next,file,selectPair=false){
   if(loading.current)return false
   if(next.length>limit||next[0]!==symbol||(editing&&!selectPair&&next[1]!==fixed[1])||new Set(next).size!==next.length)throw Error('Choose different tickers within the comparison limit.')
   loading.current=true
   try{
    const target=next.find(t=>!levels.has(t))
    if(target){
     setPending(target)
     if(file){
      if(file.size>2000000)throw Error('Choose a daily CSV smaller than 2 MB.')
      const series=importSeries(await file.text(),[...available,'CASH'])
      if(series.length!==1||series[0].symbol!==target)throw Error('Use a two-column CSV with the header Date,'+target+'.')
      const observations=new Map(series[0].levels)
      const [first,last]=[series[0].levels[0][0],series[0].levels.at(-1)[0]]
      const common=calendar.filter(d=>d>=first&&d<=last)
      if(common.length<2||common.some(d=>!observations.has(d)))throw Error('Use daily adjusted closes for every trading date in the overlapping period.')
      levels.set(target,observations)
     }else{
      if(!base.includes(target))throw Error('Choose a suggested ticker or use a CSV.')
      try{
       const signal=new AbortController().signal
       const prices=await loadHistory(await loadLibrary(signal),target,signal)
       levels.set(target,new Map(prices.levels))
      }catch{throw Error('Could not load '+target+'. Your selection is unchanged.')}
     }
    }
    const set=join(next)
    if(file)setAvailable(old=>[...old,target])
    if(selectPair){setEditing(false);setStandard(set)}
    else if(editing)setCustom(set)
    else setStandard(set)
    return true
   }catch(e){
    if(file)levels.delete(next.at(-1))
    throw e
   }finally{setPending('');loading.current=false}
  }
  const reset=()=>{
   if(utility&&editing){setCustom(null);return}
   if(!utility)setCustom(null)
   setStandard(null);setEditing(false)
  }
  function applyGroup(keys){
   if(loading.current||keys[0]!==symbol||keys.length>5||!keys.every(t=>levels.has(t)))return
   setStandard(join(keys));setEditing(false)
  }
  const shared={applyGroup,change,available,pending,reset,last:calendar.at(-1),editing,setEditing,limit,publicTickers:base,pair}
  return {compare:{...shared,...(selection||normal)},risk:{...shared,...(selection||basic)},custom:!!selection}
 }
}

export function FundTickers({list,palette,label,onReset}){
 const {pair,tickers,rows,change,available,pending,reset,last,editing,setEditing,limit}=list
 const [input,write]=useState(''),[error,warn]=useState(''),[open,show]=useState(false),[highlight,point]=useState(-1)
 const id=useId(),field=useRef(null)
 const term=input.trim().toUpperCase()
 const utility=tickers[0]==='XLU'||tickers[0]==='XLC'
 const optional=tickers[0]==='XLU'?'FUTY':'FCOM'
 const full=tickers.length>=limit
 const matches=useMemo(()=>available.filter(t=>!tickers.includes(t)&&t.startsWith(term)).sort((a,b)=>Number(b===term)-Number(a===term)),[available,term,tickers])
 const custom=term&&!available.includes(term)&&/^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(term)&&term!=='CASH'
 const expanded=open&&!full&&matches.length>0
 function clear(){show(false);point(-1);write('');warn('')}
 async function update(next,file){
  warn('');show(false)
  try{if(await change(next,file))clear()}catch(e){warn(e.message)}
 }
 function add(t){
  if(tickers.includes(t))return warn(t+' is already selected.')
  if(!available.includes(t)){warn(t?'Choose a listed ticker or import its daily adjusted closes.':'Enter a ticker.');return}
  update([...tickers,t])
 }
 function move(i){
  point(i)
  document.getElementById(id+'-'+i)?.scrollIntoView({block:'nearest'})
 }
 function key(e){
  if(e.key==='Escape'){show(false);point(-1);return}
  if(e.key==='Enter'){
   e.preventDefault()
   add(expanded&&highlight>=0?matches[highlight]:term)
  }else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){
   e.preventDefault();show(true)
   move(e.key==='ArrowDown'?Math.min(matches.length-1,highlight+1):Math.max(0,highlight-1))
  }
 }
 return <div className="ix-tickers" role="group" aria-label={label+' tickers'}>
  {label==='Compare'&&!utility&&<div className="ix-mode">
   <div role="group" aria-label="Comparison mode">
    <button type="button" aria-pressed={!editing} disabled={!!pending} onClick={()=>{clear();setEditing(false)}}>Standard</button>
    <button type="button" aria-pressed={editing} disabled={!!pending} onClick={()=>{clear();setEditing(true)}}>
     <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M3 6h8m4 0h2M3 14h2m4 0h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/></svg>
     Custom
    </button>
   </div>
   <span>{editing?pair.join(' and ')+' stay on the chart.':'Choose Custom to add up to 5 stocks or ETFs to '+pair.join(' and ')+'.'}</span>
  </div>}
  {utility&&editing&&<div className="xup-edit-head">
   <span>{tickers[0]} and {tickers[1]} stay on the chart. {full?'You can change the other three.':tickers.includes(optional)?'Replace '+optional+' or add a stock or ETF.':'Add up to three stocks or ETFs.'}</span>
   <strong>{tickers.length} of {limit}</strong>
  </div>}
  <div className="ix-line">
   <div className="ix-chips">
    {tickers.map((t,i)=><span key={t} className="ix-token" style={{'--accent':palette[i]}}>
     {(!i||(editing&&i===1))?<b>{t}</b>:<>
      <select aria-label={'Replace '+t} style={{width:(t.length+3.1)+'ch'}} disabled={!!pending} value={t} onChange={e=>update(tickers.map(v=>v===t?e.target.value:v))}>
       {available.filter(v=>v===t||!tickers.includes(v)).map(v=><option key={v}>{v}</option>)}
      </select>
      <button type="button" aria-label={'Remove '+t} disabled={!!pending} onClick={()=>update(tickers.filter(v=>v!==t))}>×</button>
     </>}
    </span>)}
   </div>
   {!full&&<div className="ix-search">
    <div className="ix-field" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
     <input ref={field} role="combobox" autoComplete="off" spellCheck="false" aria-autocomplete="list" aria-expanded={expanded} aria-controls={id} aria-activedescendant={expanded&&highlight>=0?id+'-'+highlight:undefined} aria-label="Add stock or ETF" placeholder="Search ticker" value={input} maxLength={15} disabled={!!pending} onFocus={()=>show(true)} onClick={()=>show(true)} onKeyDown={key} onChange={e=>{write(e.target.value.toUpperCase());point(-1);warn('');show(true)}}/>
     {expanded&&<div id={id} className="ix-menu" role="listbox" aria-label="Available tickers">
      {matches.map((t,i)=><button type="button" key={t} tabIndex={-1} role="option" id={id+'-'+i} aria-selected={highlight===i} onMouseDown={e=>e.preventDefault()} onClick={()=>add(t)}>{t}<span>＋</span></button>)}
     </div>}
    </div>
    <button type="button" className="ix-add" disabled={!!pending} onClick={()=>{if(!term){field.current?.focus();show(true)}else add(term)}}>+ Add</button>
   </div>}
   <button type="button" className="ix-reset" disabled={!!pending} onClick={()=>{reset();clear();onReset?.()}}>Reset</button>
  </div>
  <div className="ix-status" role="status">{pending?'Loading '+pending+'…':utility&&editing?(full?'Five tickers selected. Remove or replace one to change the lineup.':(tickers.length-2)+' of 3 editable tickers selected · Shared with Risk'):(editing?(tickers.length-2)+' of '+extraLimit+' added':tickers.length+' of '+limit+' tickers')+(full?' · Replace or remove a ticker to add another.':' · Shared across Compare and Risk')}
   {rows.at(-1).date!==last&&<> · Latest shared close {date(rows.at(-1).date)}</>}
  </div>
  {tickers[0]==="SPY"&&label!=="Compare"&&<EtfStudies tickers={tickers}/>}{!full&&custom&&!matches.length&&<div className="ix-import">{term} isn’t in the library. Add a CSV with the header <b>Date,{term}</b> and daily adjusted closes. Your file stays in this tab.
   <input aria-label={'Load '+term+' CSV'} type="file" accept=".csv,text/csv" disabled={!!pending} onChange={e=>{const file=e.target.files?.[0];if(file)update([...tickers,term],file);e.target.value=''}}/>
  </div>}
  {error&&<div role="alert" className="ix-error">{error}</div>}
 </div>
}

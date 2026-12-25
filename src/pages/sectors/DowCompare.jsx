import {dowStocks} from './catalog'
import {useMemo,useState} from 'react'
import {loadHistory,loadLibrary} from '../../research/portfolioArchive'
import {pairRanges,selectPairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import {compareAssets} from '../../research/leveraged-etf/tqqqHub'
import {date} from '../../components/research/IndexRiskSections'


// The article has its own daily series for these four assets. Only fetch an
// additional history from the local portfolio archive when it is selected.
export default function makeCompare(data){
const {symbol,key,peers}=data.profile
const defaults=[symbol,'SPY',...peers]
const cache=new Map(defaults.map(t=>[t,new Map(data[t].map(r=>[r[0],r[2]]))]))
const groups=[['Indexes and styles',['SPY','DIA','QQQ','VIG']],['Sectors',[...new Set([peers[1],'XLP','XLF','VDC'])]],['Companies',[...dowStocks.map(p=>p.symbol),'KO','WMT','HD','AAPL','JNJ','JPM','CAT','NVDA']],['Leveraged',[]]]
const all=groups.flatMap(([,g])=>g)
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const pct=n=>(n>0?'+':'')+n.toFixed(2)+'%'
const display=new Intl.ListFormat('en-US',{style:'long',type:'conjunction'})
const maxFunds=5
function matched(keys){
 const maps=keys.map(t=>cache.get(t))
 const rows=[]
 for(const [d] of data[symbol]){
  if(!maps.every(m=>m.has(d)))continue
  const row={date:d}
  keys.forEach((t,i)=>row[t]=maps[i].get(d))
  rows.push(row)
 }
 if(rows.length<2)throw Error('These assets do not have enough shared closes. Try another ticker.')
 return rows
}
return function Compare({palette,Curve,period,FromCalculator}){
 const initial=period?[symbol,'SPY']:defaults
 const amount=period?.amount??10000
 const format=v=>amount%1||amount<100?'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):money(v)
 const growth='Growth of '+format(amount)
 const [chosen,pick]=useState(initial),[range,set]=useState(period?'Selected':'5Y'),[view,choose]=useState('growth')
 const [pending,busy]=useState(''),[error,warn]=useState('')
 const [history,update]=useState(()=>matched(initial))
 const allowed=useMemo(()=>Object.fromEntries(pairRanges.map(r=>[r,selectPairRange(history,r)])),[history])
 const selected=useMemo(()=>period?history.filter(r=>r.date>=period.begin&&r.date<=period.through):[],[period,history])
 const exact=selected.length>1&&selected[0].date===period.begin&&selected.at(-1).date===period.through
 const actual=range==='Selected'&&exact?range:allowed[range]?.length>=2?range:'ALL',sample=actual==='Selected'?selected:allowed[actual]
 const first=sample[0].date,last=sample.at(-1).date
 const results=useMemo(()=>compareAssets(sample,chosen,first,last,amount),[sample,chosen,amount])
 const leveraged=chosen.some(t=>groups[3][1].includes(t))
 const file=useMemo(()=>{
  const lines=[['Date',...chosen.map(t=>t+' growth of $'+amount),...chosen.map(t=>t+' drawdown (%)')]]
  const peaks=chosen.map(t=>sample[0][t])
  for(const r of sample){
   const change=chosen.map(t=>(amount*r[t]/sample[0][t]).toFixed(2))
   const loss=chosen.map((t,i)=>{peaks[i]=Math.max(peaks[i],r[t]);return (100*(r[t]/peaks[i]-1)).toFixed(4)})
   lines.push([r.date,...change,...loss])
  }
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(row=>row.join(',')).join('\r\n'))
 },[chosen,sample,amount])
 async function change(next){
  if(pending||next.length>maxFunds||next[0]!==symbol||new Set(next).size!==next.length)return
  warn('')
  try{
   const ticker=next.find(k=>!cache.has(k))
   if(ticker){
    if(!all.includes(ticker))throw Error('Please choose a listed ticker.')
    busy(ticker)
    const signal=new AbortController().signal
    const info=await loadLibrary(signal)
    const s=await loadHistory(info,ticker,signal)
    cache.set(ticker,new Map(s.levels))
   }
   const dates=matched(next)
   if(range==='Selected'&&(dates[0].date>period.begin||dates.at(-1).date<period.through)){
    warn('That selection does not cover the full calculator period. Choose a shorter period first.')
    return
   }
   update(dates);pick(next)
  }catch{warn('The selection has not changed. Check the available history or choose another ticker.')}
  finally{busy('')}
 }
 function options(current=''){
  return groups.map(([label,tickers])=><optgroup key={label} label={label}>{tickers.filter(t=>t===current||!chosen.includes(t)).map(t=><option key={t} value={t}>{t}</option>)}</optgroup>)
 }
 const reset=()=>{change(initial);choose('growth');set(period?'Selected':'5Y')}
 return <section className="tq-content" id={key+'-compare'}>
  <div className="tq-heading"><h2>{chosen.length>1?symbol+' vs. '+display.format(chosen.slice(1)):symbol+' performance'}</h2><button className="cmp-reset" type="button" disabled={!!pending} onClick={reset}>Reset comparison</button></div>
  {actual==='Selected'&&<FromCalculator period={period}/>}
  <p>Compare {symbol} with up to four other stocks or ETFs. Each position starts with {format(amount)} on the same date, with distributions reinvested.</p>
  <div className="cmp-build">
   <div className="cmp-funds" role="group" aria-label="Comparison funds">
    <span className="cmp-fixed" style={{'--fund':palette[0]}}>{symbol}</span>
    {chosen.slice(1).map((t,k)=><div className="cmp-chip" key={t} style={{'--fund':palette[k+1]}}>
     <select aria-label={'Replace '+t} value={t} disabled={!!pending} onChange={e=>change(chosen.map(v=>v===t?e.target.value:v))}>{options(t)}</select>
     <button type="button" aria-label={'Remove '+t} disabled={!!pending} onClick={()=>change(chosen.filter(v=>v!==t))}>×</button></div>)}
    {chosen.length<maxFunds&&<select aria-label="Add stock or ETF" className="cmp-add" disabled={!!pending} value="" onChange={e=>change([...chosen,e.target.value])}><option disabled value="">+ Add stock or ETF</option>{options()}</select>}
   </div>
   <div className="cmp-info" role="status">{pending?'Loading '+pending+'…':chosen.length+' of 5 assets'+(chosen.length===5?' · Replace or remove a fund to add another.':'')}</div>
  </div>
  {error&&<p role="alert">{error}</p>}
  <div className="tq-tools cmp-tools">
   <div className="tq-switch">{period&&<button type="button" aria-pressed={actual==='Selected'} disabled={!exact} onClick={()=>set('Selected')}>Calculator dates</button>}{pairRanges.map(r=><button key={r} disabled={allowed[r].length<2} aria-pressed={r===actual} type="button" onClick={()=>set(r)}>{r==='ALL'?'All':r}</button>)}</div>
   <div className="tq-switch">{['growth','Drawdown'].map(v=><button key={v} type="button" onClick={()=>choose(v)} aria-pressed={view===v}>{v==='growth'?growth:v}</button>)}</div>
  </div>
  <div className="cmp-dates"><span>{date(first)} – {date(last)} · {sample.length.toLocaleString('en-US')} shared closes</span><a href={file} download={'TNI-'+chosen.join('-')+'-'+actual+'.csv'}>Download CSV ↓</a></div>
  {range!==actual&&<p className="tq-note">The selected assets have less than {range==='YTD'?'a full year-to-date history':parseInt(range)+' years of shared history'}. Showing all shared dates.</p>}
  <Curve amount={amount} key={chosen.join('-')+actual+view} records={sample} keys={chosen} labels={chosen} loss={view==='Drawdown'}/>
  <div className="tq-scroll"><table className="tq-table"><caption>{growth} with distributions reinvested</caption><thead><tr><th>Fund</th><th>Ending value</th><th>Return</th><th>Worst decline</th><th>Low</th><th>Recovery</th></tr></thead><tbody>
   {results.funds.map((f,i)=><tr key={f.symbol}><th scope="row" style={{color:palette[i]}}>{f.symbol}</th><td>{format(f.value)}</td><td>{pct(f.change)}</td><td className="tq-down">{pct(f.loss)}</td><td>{date(f.low)}</td><td>{f.recovery?date(f.recovery):f.loss<0?'Open':'—'}</td></tr>)}
  </tbody></table></div>
  <p className="tq-note">Comparisons use only dates with an adjusted close for every selected fund. A shorter series can move both the start and end of the chart. {leveraged&&'Leveraged and inverse funds reset frequently. Compounding can cause longer-term performance to differ from a simple multiple of the index.'}</p>
  <a href={'#'+key+'-calculator'}>Try your own amount and dates →</a></section>
}

}

import {balanceGap} from './study/utilities.mjs'
import {GapChart,GroupFinding,PairFinding,UtilitiesPairs} from './study/UtilitiesCompare.jsx'
import {FundTickers} from './FundTickers.jsx'
import {CompareShare} from './CompareShare.jsx'
import {useMemo,useState} from 'react'
import {pairRanges,selectPairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import {compareAssets} from '../../research/leveraged-etf/tqqqHub'
import {date} from '../../components/research/IndexRiskSections'


export default function makeCompare(data){
const {symbol,key}=data.profile
const leveragedTickers=new Set(['TQQQ','QLD','SOXL','UPRO','SQQQ','QID','PSQ','TSLL','NVDL','USD','SNXX'])
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const pct=n=>(n>0?'+':'')+n.toFixed(2)+'%'
const display=new Intl.ListFormat('en-US',{style:'long',type:'conjunction'})
return function Compare({palette,Curve,period,FromCalculator,list,investment,amountControl}){
 const {tickers:chosen,rows:history}=list
 const utility=symbol==='XLU'||symbol==='XLC'
 const amount=investment??period?.amount??10000
 const format=v=>amount%1||amount<100?'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):money(v)
 const growth='Growth of '+format(amount)
 const [range,set]=useState(period?'Selected':'5Y'),[view,choose]=useState('growth')
 const allowed=useMemo(()=>Object.fromEntries(pairRanges.map(r=>[r,selectPairRange(history,r)])),[history])
 const selected=useMemo(()=>period?history.filter(r=>r.date>=period.begin&&r.date<=period.through):[],[period,history])
 const exact=selected.length>1&&selected[0].date===period.begin&&selected.at(-1).date===period.through
 const actual=range==='Selected'&&exact?range:allowed[range]?.length>=2?range:'ALL',sample=actual==='Selected'?selected:allowed[actual]
 const first=sample[0].date,last=sample.at(-1).date
 const results=useMemo(()=>compareAssets(sample,chosen,first,last,amount),[sample,chosen,amount])
 const leveraged=chosen.some(t=>leveragedTickers.has(t))
 const gaps=useMemo(()=>utility&&chosen.length===2?balanceGap(sample,...chosen,amount):null,[sample,chosen,amount])
 const file=useMemo(()=>{
  const lines=[['Date',...chosen.map(t=>t+' growth of $'+amount),...chosen.map(t=>t+' drawdown (%)')]]
  if(gaps)lines[0].push(chosen.join(' minus ')+' (USD)')
  const peaks=chosen.map(t=>sample[0][t])
  for(const r of sample){
   const change=chosen.map(t=>(amount*r[t]/sample[0][t]).toFixed(2))
   const loss=chosen.map((t,i)=>{peaks[i]=Math.max(peaks[i],r[t]);return (100*(r[t]/peaks[i]-1)).toFixed(4)})
   const line=[r.date,...change,...loss]
   if(gaps)line.push(gaps[lines.length-1].toFixed(2))
   lines.push(line)
  }
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(row=>row.join(',')).join('\r\n'))
 },[chosen,sample,amount,gaps])
 return <section className="tq-content" data-no-chart-share="" id={key+'-compare'}>
  {utility&&<UtilitiesPairs list={list}/>}
  <h2 className={utility&&list.editing?'xup-custom-title':undefined}>{list.editing?'Custom comparison':utility&&chosen.length===2?symbol+' vs '+chosen[1]:chosen.length>1?symbol+' vs. '+display.format(chosen.slice(1)):symbol+' performance'}</h2>
  {utility&&chosen.length>2&&<GroupFinding results={results} first={first} amount={amount} loss={view==='Drawdown'} last={last} through={period&&actual==='Selected'?period.through:data.profile.through}/>}
  {actual==='Selected'&&<FromCalculator period={{...period,amount}}/>}
  {amountControl}
  {(!utility||chosen.length<3)&&<p>Each investment starts at {format(amount)} on the same date, with dividends reinvested.</p>}
  {(!utility||list.editing||chosen.length!==2)&&<FundTickers list={list} palette={palette} label="Compare" onReset={()=>{choose('growth');set(period?'Selected':'5Y')}}/>}
  <div className="tq-tools cmp-tools">
   <div className="tq-switch">{period&&<button type="button" aria-pressed={actual==='Selected'} disabled={!exact} onClick={()=>set('Selected')}>Calculator dates</button>}{pairRanges.map(r=><button key={r} disabled={allowed[r].length<2} aria-pressed={r===actual} type="button" onClick={()=>set(r)}>{r==='ALL'?'All':r}</button>)}</div>
   <div className="tq-switch">{['growth','Drawdown'].map(v=><button key={v} type="button" onClick={()=>choose(v)} aria-pressed={view===v}>{v==='growth'?growth:v}</button>)}</div>
  </div>
  <div className="cmp-dates"><span>{date(first)} – {date(last)} · {sample.length.toLocaleString('en-US')} shared closes</span><a href={file} download={'TNI-'+chosen.join('-')+'-'+actual+'.csv'}>Download CSV ↓</a></div>
  {range!==actual&&<p className="tq-note">The selected assets have less than {range==='Selected'?'the full calculator period':range==='YTD'?'a full year-to-date history':parseInt(range)+' years of shared history'}. Showing all shared dates.</p>}
  {utility&&<PairFinding results={results} amount={amount} loss={view==='Drawdown'} last={last} through={period&&actual==='Selected'?period.through:data.profile.through}/>}
  <Curve amount={amount} key={chosen.join('-')+actual+view} records={sample} keys={chosen} labels={chosen} loss={view==='Drawdown'}/>
  <CompareShare slug={data.profile.slug} {...{amount,chosen,sample,palette,first,last}} loss={view==='Drawdown'} canEmbed={chosen.every(t=>list.publicTickers.includes(t))}/>
  {gaps&&view==='growth'&&<GapChart key={chosen.join('-')+first+last} {...{sample,chosen,gaps}}/>}
  <div className="tq-scroll"><table className="tq-table"><caption>{growth} with distributions reinvested</caption><thead><tr><th>{utility?'Ticker':'Fund'}</th><th>Ending value</th><th>Return</th><th>Worst decline</th><th>Low</th><th>Recovery</th></tr></thead><tbody>
   {results.funds.map((f,i)=><tr key={f.symbol}><th scope="row" style={{color:palette[i]}}>{f.symbol}</th><td>{utility?f.value.toLocaleString('en-US',{style:'currency',currency:'USD'}):format(f.value)}</td><td>{pct(f.change)}</td><td className="tq-down">{pct(f.loss)}</td><td>{date(f.low)}</td><td>{f.recovery?date(f.recovery):f.loss<0?'Open':'—'}</td></tr>)}
  </tbody></table></div>
  <p className="tq-note">Comparisons use only dates with an adjusted close for every selected fund. A shorter series can move both the start and end of the chart. {leveraged&&'Leveraged and inverse funds reset frequently. Compounding can cause longer-term performance to differ from a simple multiple of the index.'}</p>
  {symbol==='XLU'&&list.editing&&<p><a href="#xlu-peer-study">How did XLU, VPU and FUTY compare each year? →</a></p>}
  <a href={'#'+key+'-calculator'}>Try your own amount and dates →</a></section>
}

}

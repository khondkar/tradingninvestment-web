import {StudyContext} from '../../pages/sectors/spy/context'
import {useContext,useEffect,useState, type ReactNode } from 'react'
import TableDisclosure from './TableDisclosure'
import {compareAssets} from '../../research/leveraged-etf/tqqqHub'
import {selectPairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import {pct} from './IndexReturnControls'
import {date} from './IndexRiskSections'
const dollars=(n:number)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const tone=(n:number)=>n>0?'tq-up':n<0?'tq-down':''

export default function PurchaseCalculator<K extends string>({data,keys,link,action,priceOnly=false,controls,renderResults}:{
  data:({date:string}&Record<K,number>)[],keys:readonly K[],link:string,action:string,priceOnly?:boolean
  controls?:ReactNode
  renderResults?:(result:NonNullable<ReturnType<typeof compareAssets>>)=>ReactNode
}){
  const first=data[0].date,through=data.at(-1)!.date
  const symbol=keys[0].toUpperCase()
  const ctx=useContext(StudyContext)
  const [amount,setAmount]=useState('10000')
  useEffect(()=>{if(ctx?.selection)setAmount(String(ctx.selection.amount))},[ctx?.selection?.amount])
  useEffect(()=>{if(ctx?.guideRange&&controls)choose(ctx.guideRange)},[ctx?.guideRange])
  const [requestedStart,setStart]=useState(()=>selectPairRange(data,'5Y')[0]?.date??first)
  const [requestedEnd,setEnd]=useState(through)
  const [preset,choose]=useState<'YTD'|'1Y'|'3Y'|'5Y'|'10Y'|'ALL'|null>(controls?'5Y':null)
  const matched=preset?selectPairRange(data,preset):null
  const start=matched?matched[0]?.date??first:controls&&requestedStart&&requestedStart<first?first:requestedStart
  const end=matched?through:controls&&requestedEnd>through?through:requestedEnd
  const result=compareAssets(data,keys,start,end,Number(amount))
  const primary=result?.funds[0]
  return <section className="tq-content" id={(controls?keys[0].toLowerCase():keys[0])+'-calculator'}>
    <h2>{symbol} investment calculator</h2>
    <p className="tq-muted">What would a single purchase have been worth, and how much could it have lost along the way?</p>
    {controls}
    {((!preset&&start!==requestedStart)||matched&&matched.length<2)&&<p className="tq-note" role="status">The earliest shared close is {date(first)}. The buy date is limited to the available history.</p>}
    <div className="tq-inputs">
      <label>Amount in USD<input value={amount} min="0.01" step="0.01" type="number" onChange={e=>{setAmount(e.target.value);const n=Number(e.target.value);if(n>=0.01&&n<=1e9)ctx?.set({amount:n})}}/></label>
      <label>Buy date<input value={start} min={first} max={through} type="date" onChange={e=>{choose(null);setEnd(end);setStart(e.target.value)}}/></label>
      <label>End date<input value={end} min={first} max={through} type="date" onChange={e=>{choose(null);setStart(start);setEnd(e.target.value)}}/></label>
    </div>
    <div className="tq-switch">{(['YTD','1Y','3Y','5Y','10Y','ALL'] as const).map(range=>{
      const period=selectPairRange(data,range)
      if(period.length<2)return null
      const from=period[0].date
      return <button type="button" key={range} aria-pressed={start===from&&end===through} onClick={()=>{if(controls){choose(range);ctx?.setRange?.(range)}setStart(from);setEnd(through)}}>{range==='ALL'?'All':range}</button>
    })}</div>
    {result&&primary?<div aria-live="polite">
      {renderResults?renderResults(result):<TableDisclosure label={symbol+' ending value · '+dollars(primary.value)}>
      <div className="tq-scroll" data-tni-chart={symbol==='MMM'?'3M investment · '+dollars(Number(amount))+' from '+result.start+' to '+result.end:undefined}><table className="tq-table">
        <caption>From {date(result.start)} through {date(result.end)} · {priceOnly?'Price indexes, excluding dividends':'Distributions reinvested'}</caption>
        <thead><tr><th>Asset</th><th>Ending value</th><th>{priceOnly?'Price return':'Total return'}</th><th>Max drawdown</th></tr></thead>
        <tbody>{result.funds.map(f=><tr key={f.symbol}><th scope="row">{f.symbol}</th><td>{dollars(f.value)}
          <i style={{width:(100*f.value/Math.max(...result.funds.map(v=>v.value)))+'%'}}/></td>
          <td className={tone(f.change)}>{pct(f.change)}</td><td className={tone(f.loss)}>{pct(f.loss)}</td></tr>)}</tbody>
      </table></div></TableDisclosure>}
      <p className="tq-note">{primary.loss<0?<>At its deepest drawdown in this period, the {symbol} position lost <strong>{dollars(primary.lost)} ({pct(primary.loss)})</strong> from {date(primary.peak)} to {date(primary.low)}. {primary.recovery?'It regained that peak on '+date(primary.recovery)+'.':'It was still below that peak at the end of the period.'}</>:symbol+' had no closing decline over this period.'}</p>
    </div>:<p role="alert">Enter a positive amount and a range with at least two trading days between {date(first)} and {date(through)}.</p>}
    <p className="tq-muted">This calculation uses the first and last available closes inside your date range. {priceOnly?'The indexes exclude dividends, costs and taxes.':'It assumes fractional shares, reinvested distributions and no trading costs or taxes.'} Drawdown measures the largest percentage fall from a closing high within the period.</p>
    <a href={link}>{action}</a>
  </section>
}

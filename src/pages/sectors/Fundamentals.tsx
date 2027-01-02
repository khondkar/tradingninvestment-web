import {useState} from 'react'
import TableDisclosure from '../../components/research/TableDisclosure'
import snapshot from './fundamentals.json'
import './fundamentals.css'
import UtilitiesSnapshot from './study/UtilitiesSnapshot'

const {funds}=snapshot
type SymbolKey=keyof typeof funds
const metrics=[
  ['forwardPE','Forward P/E','Price relative to forecast earnings for the next fiscal year'],
  ['pb','Price / book (P/B)','Price relative to reported book value'],
  ['pe','P/E','Price relative to earnings'],
  ['growth','Est. EPS growth','Expected earnings growth over 3–5 years'],
] as const
const choices=['SPY',...Object.keys(funds).filter(k=>k!=='SPY')] as SymbolKey[]
const formatDate=(d:string)=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const ratio=(v:number)=>v.toFixed(2)+'×'
const quote=(symbol:SymbolKey)=>'https://stockanalysis.com/etf/'+symbol.toLowerCase()+'/'
function gap(v:number,unit:string,places:number){
  return Math.abs(v)<0.5*10**(-places)?'the same as':Math.abs(v).toFixed(places)+unit+(v>0?' higher than':' lower than')
}

export default function Fundamentals({symbol,plain=false}:{symbol:SymbolKey,plain?:boolean}){
  const [peer,choose]=useState<SymbolKey>(symbol==='SPY'?'XLE':'SPY')
  if(symbol==='XLU'||symbol==='XLC')return <UtilitiesSnapshot symbol={symbol} plain={plain}/>
  const primary=funds[symbol], secondary=funds[peer]
  const period=formatDate(snapshot.issuerDate), quoteDate=formatDate(snapshot.peObserved)
  const id=symbol.toLowerCase()+'-fundamentals'
  const rows=metrics.map(([field,label,hint])=>{
    const a=primary[field], b=secondary[field]
    const display=field==='growth'?(v:number)=>v.toFixed(2)+'%':ratio
    return {field,label,hint,a,b,display,observed:field==='pe'?quoteDate:period}
  })
  const csv=[['Metric',symbol,peer,'Date','Source'],...rows.map(r=>[r.label,r.display(r.a),r.display(r.b),r.observed,r.field==='pe'?'Stock Analysis':'State Street'])].map(line=>line.map(s=>'"'+s+'"').join(',')).join('\r\n')
  return <section id={id} className="sector-facts" aria-labelledby={id+'-title'}>
    <div className="sf-head">
      <h2 id={id+'-title'}>{symbol} fundamentals</h2>
      <div className="sf-controls">
        {!plain&&<label>Compare with <select value={peer} onChange={e=>choose(e.target.value as SymbolKey)}>
          {choices.filter(t=>t!==symbol).map(t=><option key={t}>{t}</option>)}
        </select></label>}
        <a href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv)} download={symbol+'-vs-'+peer+'-fundamentals.csv'}>↓ CSV</a>
      </div>
    </div>
    <TableDisclosure label={symbol+' vs. '+peer+' · Valuation and earnings'}>
      <div className="sf-sheet">
        <div className="sf-brand"><span>Valuation &amp; earnings</span><span><img src="/favicon.svg" width="21" height="21" alt="" aria-hidden="true"/>TradingNInvestment</span></div>
        <table aria-label={symbol+' and '+peer+' fund fundamentals'}>
          <thead><tr><th scope="col">Metric</th><th scope="col"><i/>{symbol}</th><th scope="col"><i/>{peer}</th></tr></thead>
          <tbody>{rows.map(({field,label,hint,a,b,display})=>{
            const peak=Math.max(a,b)
            return <tr key={field}>
              <th scope="row">{label} <small>{hint}</small></th>
              {[a,b].map((v,i)=><td key={i}>{display(v)}<span aria-hidden="true"><i style={{width:100*v/peak+'%'}}/></span></td>)}
            </tr>
          })}</tbody>
        </table>
        <div className="sf-reading" aria-live="polite">
          <strong>{symbol} vs. {peer}</strong>
          <span>{symbol}’s forward P/E is {gap(100*(primary.forwardPE/secondary.forwardPE-1),'%',1)} {peer}’s. Estimated EPS growth is {gap(primary.growth-secondary.growth,' percentage points',2)} {peer}’s.</span>
        </div>
      </div>
    </TableDisclosure>
    <div className="sf-sources">
      <div>Forward P/E, P/B and estimated EPS growth · State Street, <time dateTime={snapshot.issuerDate}>{period}</time> · <a href={primary.source}>{symbol} ↗</a> · <a href={secondary.source}>{peer} ↗</a></div>
      <div>P/E · Stock Analysis, observed <time dateTime={snapshot.peObserved}>{quoteDate}</time> · <a href={quote(symbol)}>{symbol} ↗</a> · <a href={quote(peer)}>{peer} ↗</a></div>
    </div>
    <details><summary>How to read these figures</summary>
      <p>Each pair of bars uses its own scale. Compare the two funds within a row. Forward P/E uses forecast earnings and P/B uses the book value of the underlying companies. P/E comes from a separate provider whose methods and reporting date can differ.</p>
      <p>EPS means earnings per share. The 3–5 year growth estimate covers the companies in the fund. It can change as analysts revise forecasts and the portfolio changes. It does not predict the ETF’s return.</p>
    </details>
  </section>
}


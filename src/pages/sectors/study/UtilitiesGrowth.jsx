import {useState} from 'react'
import {bases,initialInvestment,investmentOutcome,comparisonMetrics} from '../investment.mjs'
import './utilities-growth.css'

const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Math.abs(n)<100?2:0})
const exact=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const pct=n=>(n>0?'+':'')+n.toFixed(2)+'%'
const date=s=>new Date(s+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const compact=n=>n===0?'$0':n>=1000?'$'+(n/10**(Math.floor(Math.log10(n)/3)*3)).toLocaleString('en-US',{maximumFractionDigits:1})+['','K','M','B','T'][Math.floor(Math.log10(n)/3)]:money(n)
const colors=['#007561','#3a5bbb']
const names=['XLU','SPY']
const display=['Price only','Dividends reinvested','After inflation']
function series(history,amount,start,end,basis){
 const years=history.filter(r=>r.year>=start&&r.year<=end)
 let values=[amount,amount]
 const rows=[{day:years[0].from,values}]
 for(const row of years){
  values=[row.rates,(row.spyRates??row.benchmarkRates)].map((r,i)=>values[i]*(1+r[basis]/100))
  rows.push({day:row.through[basis],values})
 }
 return rows
}

export function GrowthFigure({history,amount,start,end,basis,metrics,plain=false}){
 const [selected,inspect]=useState(null)
 const rows=series(history,amount,start,end,basis)
 const last=rows.length-1
 const focus=selected===null?last:Math.min(selected,last)
 const current=rows[focus]
 const delta=rows[last].values[0]-rows[last].values[1]
 const high=Math.max(...rows.flatMap(r=>r.values))
 const unit=10**Math.floor(Math.log10(high/4))
 const step=unit*[1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*unit>=high/4)
 const cap=step*4
 const x=i=>100*(Date.parse(rows[i].day)-Date.parse(rows[0].day))/(Date.parse(rows[last].day)-Date.parse(rows[0].day))
 const y=v=>100-100*v/cap
 const ticks=[0,1,2,3,4].map(i=>step*i)
 const years=[...new Set([0,...(last>=4?[Math.round(last/2)]:[]),last])]
 const download=['Observation date,Basis,Starting USD,XLU USD,SPY USD',...rows.map(({day,values})=>[day,bases[basis].id,amount.toFixed(2),...values.map(v=>v.toFixed(2))].join(','))].join('\r\n')
 const label=r=>date(r.day)+'. XLU '+exact(r.values[0])+', SPY '+exact(r.values[1])
 function point(e){
  const box=e.currentTarget.getBoundingClientRect()
  const percent=100*(e.clientX-box.left)/box.width
  inspect(rows.reduce((i,_,j)=>Math.abs(percent-x(j))<Math.abs(percent-x(i))?j:i,0))
 }
 const slider=plain?{}:{
  role:'slider',tabIndex:0,'aria-label':'Compare XLU and SPY balances. Use arrow keys to change the date.',
  'aria-valuemin':0,'aria-valuemax':last,'aria-valuenow':focus,'aria-valuetext':label(current),
  onPointerMove:point,onPointerDown:e=>{e.currentTarget.focus({preventScroll:true});point(e)},onPointerLeave:e=>{if(e.pointerType==='mouse')inspect(null)},
  onBlur:()=>inspect(null),onKeyDown:e=>{
    const next={Home:0,End:last,ArrowLeft:focus-1,ArrowDown:focus-1,ArrowRight:focus+1,ArrowUp:focus+1,Escape:last}[e.key]
    if(next!==undefined){e.preventDefault();inspect(Math.max(0,Math.min(last,next)))}
  }
 }
 return <section className="xg" aria-label="XLU and SPY investment growth">
  <div className="xg-dates">{display[basis]} · <span style={{whiteSpace:'nowrap'}}>{date(rows[0].day)} – {date(rows[last].day)}</span></div>
  <h3 data-tni-finding={plain?'':undefined}>{Math.abs(delta)<.005?'Both funds finished at the same value':<>{delta>0?'XLU':'SPY'} finished <span style={{color:colors[delta>0?0:1]}}>{money(Math.abs(delta))} ahead</span></>} on {money(amount)} per fund.</h3>
  <div className="xg-readout">
   {names.map((name,i)=><div key={name} style={{color:colors[i]}}><b>{name}</b><strong>{money(current.values[i])}</strong></div>)}
   <time dateTime={current.day}>{date(current.day)}</time>
  </div>
  <figure className="xg-figure">
   <div className="xg-plot" {...slider}>
    {ticks.map((tick,i)=><div key={i} className="xg-rule" style={{top:y(tick)+'%'}}><span>{compact(tick)}</span></div>)}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={'Annual balances. '+label(rows[0])+'. '+label(rows[last])}>
      {[1,0].map(j=><path key={j} d={'M'+rows.map((r,i)=>x(i)+','+y(r.values[j])).join('L')} fill="none" stroke={colors[j]} strokeLinejoin="round" strokeLinecap="round" strokeWidth="3" vectorEffect="non-scaling-stroke"/>)}
    </svg>
    <span className="xg-cursor" style={{left:x(focus)+'%'}}/>
    {current.values.map((n,i)=><i key={i} style={{backgroundColor:colors[i],top:y(n)+'%',left:x(focus)+'%'}}/>)}
    {years.map((i,j)=><span className="xg-year" key={i} style={{left:x(i)+'%',transform:'translateX('+(j===0?0:i===last?-100:-50)+'%)'}}>{rows[i].day.endsWith('-11-30')?'Nov ':''}{rows[i].day.slice(0,4)}</span>)}
   </div>
   <figcaption>{!plain&&'Touch the lines or use the arrow keys to inspect a date. '}Balances are measured at year end{rows[last].day.endsWith('-11-30')?' and the last available month':''}. The lines omit moves between those dates.</figcaption>
  </figure>
  <div className="xg-summary"><table><caption>Results for the selected period</caption>
   <thead><tr><th scope="col">Measure</th><th scope="col">XLU</th><th scope="col">SPY</th></tr></thead>
   <tbody>{metrics.map(m=><tr key={m.key} data-metric={m.key}><th scope="row">{m.label}</th>{names.map((name,i)=><td key={name}>{m.rows[i]?.text??'Under 1 year'}</td>)}</tr>)}</tbody>
  </table></div>
  <div className="xg-foot">
   <details><summary>Annual balances and method</summary>
    <p data-tni-method="">Both funds start with the same lump sum. We compound each calendar year’s return on the previous balance. Price excludes dividends. Total reinvests them. Real uses the reinvested balance divided by the change in CPI-U, in {start-1} dollars.</p>
    <p>Sources include historical closes for <a href="https://finance.yahoo.com/quote/XLU/history/">XLU</a> and <a href="https://finance.yahoo.com/quote/SPY/history/">SPY</a> and <a href="https://fred.stlouisfed.org/series/CPIAUCNS">CPI-U</a>. Fund expenses are reflected in returns. Taxes and trading costs are excluded. The default ends in 2025 because December 2026 CPI is pending.</p>
    <div className="xg-summary"><table><caption>{display[basis]} · Balances in US dollars</caption>
     <thead><tr><th scope="col">Close</th><th scope="col">XLU</th><th scope="col">SPY</th></tr></thead>
     <tbody>{rows.map(({day,values})=><tr key={day}><th scope="row">{date(day)}</th>{values.map((n,i)=><td key={i}>{exact(n)}</td>)}</tr>)}</tbody>
    </table></div>
   </details>
   {!plain&&<a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(download)} download={'XLU-SPY-'+start+'-'+end+'-'+bases[basis].id+'.csv'}>CSV ↓</a>}
  </div>
 </section>
}
export function StaticGrowth({history}){
 const {start,end,basis,raw}=initialInvestment(history)
 const amount=Number(raw)
 const result=investmentOutcome(history,amount,start,end)[basis]
 const peer=investmentOutcome(history.map(r=>({...r,rates:r.spyRates})),amount,start,end)[basis]
 const metrics=comparisonMetrics('XLU',result,peer,basis,money,pct)
 return <section id="xlu-growth"><h2>How did $10,000 grow in XLU and SPY?</h2>
  <GrowthFigure {...{history,start,end,basis,metrics,amount}} plain/>
 </section>
}

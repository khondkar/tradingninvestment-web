import {useRef,useState} from 'react'
import {ChartTools,Icon} from './ChartTools'
import {Amount} from './Growth'
import {date,format,money,teal,navy,ink,rose} from './study.mjs'
import {estimate,checked,breakEvenMonths} from './fees.mjs'

const expense=v=>format(v,v===.0945?4:2)+'%'
const cost=n=>n>0&&n<.005?'<$0.01':money(n,2)
const difference=n=>n===0?'—':(n<0?'−':'+')+cost(Math.abs(n))
export default function FundCosts({amount,series,compact,change,pinned,onPin}){
 const plot=useRef(null)
 const [years,period]=useState(1),[raw,edit]=useState('')
 const funds=series.map(f=>({fee:estimate(f.ticker,amount,years),...f}))
 const known=funds.filter(f=>f.fee)
 const missing=funds.filter(f=>!f.fee)
 const other=known.slice(1)
 const selected=other.find(f=>f.ticker===pinned)??other[0]
 const max=Math.max(...known.map(f=>f.fee.total))
 const wide=max>=1e5
 const W=compact?380:1080,h=compact?66:55,H=38+known.length*h
 const left=compact?11:295,right=compact?368:wide?644:700
 const duration=years===1?'1 year':years+' years',sum=money(amount,amount%1?2:0)
 const at=[compact?10:12,compact?143:252,compact?248:wide?856:870,W-10]
 const fs=compact?wide?12:14:18
 const fee=selected?.fee
 const entered=raw.trim().replace(/[$,\s]/g,'')
 const ok=/^\d+(\.\d{0,2})?$/.test(entered)&&+entered<=1e10
 const months=fee?breakEvenMonths(fee.saving,+entered):null
 const csv=[['Fund','Expense ratio (%)','Average balance ($)','Estimated annual expenses ($)','Years','Estimated expenses ($)','Difference vs SPY ($)','Checked','Source'],
  ...known.map(({fee:f})=>[f.ticker,f.percent,amount,f.annual.toFixed(2),years,f.total.toFixed(2),f.difference.toFixed(2),checked,f.source])]
 return <div className="sp-costs">
  <div className="sr-kicker">Fund expenses <i/> Annual expense ratios</div>
  <div className="sp-lead">
   <h2>What does each ETF cost?</h2>
   <div className="sr-periods" role="group" aria-label="Expense horizon">{[1,5,10,20].map(n=><button key={n} aria-pressed={years===n} onClick={()=>period(n)}>{n}Y</button>)}</div>
  </div>
  <div className="sp-average"><span>Average balance</span><Amount amount={amount} set={change}/><span>held steady for {duration}</span></div>
  <svg className="sp-fees" ref={plot} viewBox={'0 0 '+W+' '+H} role="img" aria-label={'Estimated costs on '+sum+' over '+duration+'. '+known.map(f=>f.ticker+' '+cost(f.fee.total)).join(', ')}>
   {['ETF','Ratio',years===1?'Per year':years+'Y cost','vs. SPY'].map((s,i)=><text key={s} x={at[i]} y="21" textAnchor={i?'end':'start'} fill={ink} fontSize={compact?13:16} fontWeight="600">{s}</text>)}
   {known.map(({ticker,color,fee:f},i)=>{
    const w=(right-left)*f.total/max
    return <g key={ticker} transform={'translate(0 '+(31+i*h)+')'}>
     <path d={'M0 0H'+W} stroke="#dae5eb"/>
     <text x={at[0]} y={compact?26:34} fontSize={fs+1} fontWeight="730" fill={color}>{ticker}</text>
     <text x={at[1]} y={compact?26:34} textAnchor="end" fill={ink} fontSize={fs} fontWeight="600">{expense(f.percent)}</text>
     <rect x={left} y={compact?39:20} width={right-left} height={compact?9:15} rx="4" fill="#edf2f5"/>
     <rect x={left} y={compact?39:20} width={w} height={compact?9:15} rx="4" fill={color}/>
     <text x={at[2]} y={compact?26:34} textAnchor="end" fill={navy} fontSize={fs+1} fontWeight="710">{cost(f.total)}</text>
     <text x={at[3]} y={compact?26:34} textAnchor="end" fill={f.difference>0?rose:teal} fontSize={fs} fontWeight="660">{difference(f.difference)}</text>
    </g>
   })}
  </svg>
  {missing.length>0&&<p>No fund expense ratio shown for {missing.map(s=>s.ticker).join(', ')}. Stocks and unverified fees are excluded.</p>}
  {fee&&<div className="sp-savings">
   <div>
    <label>SPY vs. <select aria-label="Compare fees with SPY" value={fee.ticker} onChange={e=>onPin(e.target.value)}>{other.map(({ticker})=><option key={ticker}>{ticker}</option>)}</select></label>
    <div className="sp-saving-number" style={{color:fee.saving>=0?teal:rose}}>{cost(Math.abs(fee.saving))} <small>{fee.saving>0?'less':fee.saving===0?'difference':'more'} per year</small></div>
    <span>{fee.ticker} · {fee.name}</span>
   </div>
   <div className="sp-payback">
    <label>One-time switching cost <span>$ <input value={raw} inputMode="decimal" placeholder="Enter cost" aria-label="One-time switching cost in dollars" onChange={e=>edit(e.target.value)} maxLength={16}/></span></label>
    <div aria-live="polite">{fee.saving<=0?'No annual fee savings to offset a switching cost.':!raw?'Enter your estimated cost to see when fee savings would cover it.':!ok?'Enter a nonnegative dollar amount, with up to two decimals.':months===0?'No switching cost to recover.':<>Fee savings cover this cost in about <b>{format(months)} {months===1?'month':'months'}</b>.</>}</div>
   </div>
  </div>}
  <p className="sp-caution">Historical returns already reflect fund expenses. The chart above uses the same average balance each year and excludes trading costs and taxes.</p>
  <ChartTools plot={plot} title={'Estimated ETF costs over '+duration} source="Fund issuers · Operating expenses" file={'expenses-'+known.map(f=>f.ticker).join('-')+'-'+years+'y'} rows={csv}
    note={sum+' average balance · Rates checked '+date(checked)+' · Constant balance, before trading costs and taxes'}>
   <details><summary><Icon name="info" size={16}/>Expense ratios and sources · {date(checked)}</summary>
    <p>Estimated cost equals the average balance × annual expense ratio × years. Fees and balances can change. This simple estimate excludes compounding, bid–ask spreads, commissions and taxes. The switching estimate divides your one-time cost by the fee savings per month and rounds up. It assumes no other difference in returns. Different funds can have very different exposures.</p>
    <p>{known.map(({fee:f})=><a key={f.ticker} href={f.source} target="_blank" rel="noopener">{f.ticker} ↗ </a>)} · <a href="https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/mutual-fund-and-etf-fees-and-expenses-investor-bulletin">SEC guide to fund expenses</a></p>
   </details>
  </ChartTools>
 </div>
}

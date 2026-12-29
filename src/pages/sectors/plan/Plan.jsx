import {useMemo,useState} from 'react'
import {calculate,compare,history,defaults} from './study.mjs'
import PriceChart from './PriceChart.jsx'
import './plan.css'
const fmt=(n,dp=2)=>n.toLocaleString('en-US',{maximumFractionDigits:dp,minimumFractionDigits:dp})
const usd=(n,dp=2)=>'$'+fmt(n,dp)
const pct=n=>n===null?'—':(n>0?'+':'')+fmt(n)+'%'
const tone=n=>n>0?'tni-trade-gain':n<0?'tni-trade-loss':''
function Icon({name}){
 const d={plan:'M5 4v5m0 7v4M3 9h4v7H3zM12 2v3m0 8v5M10 5h4v8h-4zM19 6v5m0 7v4m-2-11h4v7h-4z',past:'M3 4v5h5M3 9a9 9 0 1 1 .5 7M12 7v5l3 2',mc:'M2 12h4C14 12 14 3 22 3M2 12h20M2 12h4c8 0 8 9 16 9',controls:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0'}
 return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d[name]}/></svg>
}
function Matches({symbol,records,peer}){
 const [days,pick]=useState(20)
 const s=records.find(r=>r.n===days)
 if(!s)return null
 const {count,wins,targets,stops,net,events}=s
 return <div className="td-history">
   <div className="td-charthead"><strong>What followed similar setups?</strong><div className="tni-trade-horizon" role="group" aria-label="Trading sessions after entry">{records.map(r=><button key={r.n} aria-pressed={days===r.n} onClick={()=>pick(r.n)}>{r.n}D</button>)}</div></div>
   <div className="td-note">{count} non-overlapping trades · {days} sessions after entry · {count<10?'Very small sample':'Historical results'}</div>
   {count>0&&<>
    <div className="td-comparison">
     {[[symbol+' positive',fmt(100*wins/count,1)+'%',wins+' of '+count+' trades'],[symbol+' median',pct(s.median),'Held to the end',s.median],[peer+' median',pct(s.spy),'Same dates',s.spy],['Worst drawdown',pct(s.worst),'Closing prices',s.worst]].map(([label,value,desc,n])=><div key={label}>{label}<b className={tone(n)}>{value}</b><small>{desc}</small></div>)}
    </div>
    <div className="td-split"><strong>With your exits</strong><span className="tni-trade-gain">Target first <b>{targets}/{count}</b></span><span className="tni-trade-loss">Stop first <b>{stops}/{count}</b></span><span>Time exit <b>{count-targets-stops}/{count}</b></span><span>Median <b className={tone(net)}>{pct(net)}</b></span></div>
    <div className="td-strip" aria-hidden="true"><i style={{width:(100*targets/count)+'%'}}/><i style={{width:(100*stops/count)+'%'}}/></div>
    <details><summary>Review {count} matching dates</summary><div className="td-events">
      <div><b>Setup date</b><b>{symbol}</b><b>{peer}</b><b>Exit</b><b>Plan</b></div>
      {events.map(e=><div key={e.date}><span>{e.date}</span><span>{pct(e.unprotected)}</span><span>{pct(e.spy)}</span><span>{e.stopped?'Stop':e.reached?'Target':'Time'}</span><span className={tone(e.change)}>{pct(e.change)}</span></div>)}
    </div></details>
   </>}
 </div>
}
function Inputs({values,edit,plan}){
 const names={account:'Account size ($)',risk:'Risk per trade (%)',entry:'Entry price ($)',stop:'Stop price ($)',target:'Target price ($)',bps:'Slippage per side (bps)'}
 return <div className="tni-trade-setup td-editor">
  <div className="td-blue"><Icon name="controls"/><b>Trade planner</b><button type="button" onClick={()=>edit(null)}>Reset</button></div>
  <div className="td-inputs">{Object.entries(names).map(([k,label])=>
   <label key={k}>{label}<input aria-label={label} name={k} type="number" inputMode="decimal" min={k==='bps'?0:.01} step={k==='bps'?1:k==='risk'?.1:.01} max={k==='risk'||k==='bps'?100:undefined} value={values[k]} onChange={e=>edit({...values,[k]:e.target.value})}/></label>)}</div>
  {plan.error?<div role="alert">{plan.error}</div>:<div className="td-budget"><span>Risk budget <b>{usd(plan.budget)}</b></span><span>Risk per share <b>{usd(plan.loss)}</b></span><span>Capital used <b>{usd(plan.money)}</b></span></div>}
  <div className="td-note">Long position · Whole shares. <br/>Gaps can push losses past the stop.</div>
 </div>
}
function trend(d){return d.ma.every(v=>d.close>v)?'Above all averages':d.ma.every(v=>d.close<v)?'Below all averages':'Mixed'}
export default function Plan({rows,ranges,symbol,switchView,fields,edit,study}){
 const {volume,benchmark:spy=study.spy}=study
 const peer=symbol==='SPY'?'QQQ':'SPY'
 const h=useMemo(()=>history(rows,ranges,volume,spy),[rows,ranges,volume,spy])
 const [weekly,setWeekly]=useState(false)
 const last=h.last,values=fields??defaults(last)
 const plan=useMemo(()=>calculate(values),[fields,h])
 const records=useMemo(()=>compare(h,plan),[h,plan])
 const date=new Date(last.date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
 const change=100*(last.close/h.daily.at(-2).close-1)
 return <div className="tni-trade-lab td-planner">
  <div className="tni-trade-header">
   <div className="tni-trade-title"><div className="tni-trade-symbol"><Icon name="plan"/></div>
    <div><h2>{symbol} Trading Lab</h2><div className="td-status"><b>Daily</b> {trend(last)} <span>·</span> <b>Weekly</b> {trend(h.weekly.at(-1))}</div></div>
   </div>
   <div className="tni-trade-quote"><strong><em className={tone(change)}>{pct(change)}</em>{usd(last.close)}</strong><span>{date} close</span></div>
  </div>
  <div className="tni-trade-results td-upper">
   <div className="tni-trade-views" role="group" aria-label="Trading Lab results">
    <button aria-pressed="true"><Icon name="plan"/>Trade plan</button>
    <button aria-pressed="false" onClick={()=>switchView(false)}><Icon name="past"/>Historical results</button>
    <button aria-pressed="false" onClick={()=>switchView(true)}><Icon name="mc"/>Monte Carlo</button>
    <span>Saved daily prices</span>
   </div>
   <div className="td-readings">
    {[['RSI (14)',fmt(last.rsi,1)],['ATR (14)',usd(last.atr)],['Rel. volume',fmt(last.rvol)+'×'],['vs. '+peer+' (20D)',(last.gap>0?'+':'')+fmt(last.gap)+' pp',last.gap]].map(([label,value,n])=><div key={label}>{label}<b className={tone(n)}>{value}</b></div>)}
   </div>
   <PriceChart symbol={symbol} study={h} plan={plan} weekly={weekly} setWeekly={setWeekly}/>
   <div className="td-band"><span>Prior range</span><span>20D low <b>{usd(h.low)}</b></span><div><i style={{left:Math.max(0,Math.min(100,(last.close-h.low)/(h.high-h.low)*100))+'%'}}/></div><span>20D high <b>{usd(h.high)}</b></span></div>
  </div>
  <Inputs values={values} plan={plan} edit={edit}/>
  <div className="td-lower">
   {!plan.error&&<div aria-live="polite" className="td-final">
    <div>Shares<b>{fmt(plan.shares,0)}</b></div>
    <div>Loss at stop<b className="tni-trade-loss">{plan.shares?'−':''}{usd(plan.planned)}</b></div>
    <div>Gain at target<b className="tni-trade-gain">{plan.shares?'+':''}{usd(plan.reward)}</b></div>
    <div>Risk / reward<b>1 : {fmt(plan.ratio)}</b></div>
   </div>}
   {plan.shares===0?<div role="alert">The account or risk budget is too small for one share.</div>:plan.capped&&<div className="td-note">Available cash limits the number of shares.</div>}
   <Matches peer={peer} symbol={symbol} records={records}/>
   <details className="td-method"><summary>How the setup and historical test work</summary>
    <p>The chart uses saved daily prices and volume through {date}. The final weekly candle includes the sessions available so far. Daily trend compares the close with 20, 50 and 200-day simple averages. Weekly trend uses 10 and 40 weeks.</p>
    <p>The daily readings use Wilder’s 14-session <a href="https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/RSI">RSI</a> and <a href="https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/atr">ATR</a>. Relative volume compares the latest volume with the prior 20-session mean. The {peer} difference compares 20-session price returns in percentage points. The prior high and low are reference levels.</p>
    <p>The example starts at the last close with a stop 1.5 ATR below and a target 3 ATR above. Choose your own prices. The share count rounds down to stay within both cash and planned risk, including slippage at entry and exit. One basis point equals 0.01%. Actual fills can differ.</p>
    <p>From {rows[0][0]}, after 200 closes, we match days on the same side of the 200-day average as the last close, within 10 RSI points, 0.5 percentage points of ATR as a share of price, and 0.5× relative volume. Each horizon takes the earliest available match, enters at the following close and skips overlapping windows.</p>
    <p>The first row holds both funds to the end with the same per-side slippage. Drawdown uses the largest peak-to-trough decline in {symbol} closes within a window. The second row applies your percentage stop and target distances to each historical entry. A gap uses the open. If both levels trade on the same day and the order is unclear, the stop counts first.</p>
    <p>Price returns exclude dividends, commissions and taxes. These are small historical samples. They do not predict the next trade.</p>
   </details>
  </div>
 </div>
}

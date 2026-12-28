import { amountLabel } from './amount'
import {OutcomeFlow, CalendarDrops} from './OutcomeFlow'
import { WriterButtons } from './WriterTools'
import { useId, useState, type ReactNode } from 'react'
import { InvestmentField, useInvestment } from './Investment'
import { complete, date, decadeSeries, end, latest, money, nominal, pct, price, quote, real, returnQuestions, start } from './report'
import { afterThree as streaks, dailyStats, buyHold, decades, fiveBest, followLoss as losses, formatYear,
  frequency, latestSaving, marketSpan, missed, monthlyStart, monthlyWealth, purchasing,
  recentStart, retirement, targetWindows as histories, thirty, twentyLoss as twenty, unkeptGains, worstReal } from './questionData'
import GoalHistory,{cash} from './GoalHistory'
import './Questions.css'

type Bar = [string,number,string,string?]
const green='#007766', blue='#3463b9', red='#aa3c44', amber='#ad6209'
const span30=formatYear(recentStart,end)
const highest=decades.reduce((a,b)=>a.multiple>b.multiple?a:b)
const lowest=decades.reduce((a,b)=>a.multiple<b.multiple?a:b)
const last=decades.at(-1)!
const last10=decadeSeries.at(-1)!

function Bars({rows,limit}:{rows:Bar[];limit?:number}){
  const top=limit??Math.max(...rows.map(r=>r[1]))
  return <div className="vq-values">{rows.map(([label,value,display,color])=>
    <div key={label}><span>{label}</span><b>{display}</b><i aria-hidden="true">
      <i style={{width:100*value/(top||1)+'%',background:color||green}}/>
    </i></div>)}</div>
}
function Card({id,q,note,children}:{id:string;q:string;note:ReactNode;children:ReactNode}){
  return <section id={id} className="vq-card" aria-labelledby={id+'-q'}>
    <h4 id={id+'-q'}>{q}</h4><div className="vq-art">{children}</div><small>{note}</small><WriterButtons includeShare/>
  </section>
}
function Line({values,other,color=green,guide,markers=[]}:{values:number[];other?:number[];color?:string;guide?:number;markers?:number[]}){
  const id='line'+useId().replace(/\W/g,'')
  const max=Math.max(...values,...(other||[]),guide??0,1)
  const cy=(x:number)=>120-114*x/max
  const d=(points:number[])=>points.map((v,i)=>(i?'L':'M')+(i*500/(points.length-1)).toFixed(2)+' '+cy(v).toFixed(2)).join('')
  return <svg className="vq-trace" aria-hidden="true" viewBox="0 0 500 125" preserveAspectRatio="none">
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={color} stopOpacity=".24"/><stop offset="1" stopColor={color} stopOpacity=".02"/></linearGradient></defs>
    <path d="M0 6H500M0 63H500M0 120H500" stroke="#c9d9e3" strokeDasharray="4 4"/>
    {guide!==undefined&&<path d={'M0 '+cy(guide)+'H500'} stroke="#355776" strokeDasharray="5 3" strokeWidth="1.7"/>}
    <path d={d(values)+' L500 120H0Z'} fill={'url(#'+id+')'}/>
    {other&&<path d={d(other)} stroke={blue} strokeWidth="2.6" fill="none" vectorEffect="non-scaling-stroke"/>}
    <path d={d(values)} stroke={color} strokeWidth="2.7" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"/>
    {markers.filter(i=>i>=0).map(i=><circle key={i} cx={500*i/(values.length-1)} cy={cy(values[i])} r="5.2" fill={color} stroke="white" strokeWidth="2"/>)}
  </svg>
}
function Group({id,title,sub,children}:{id:string;title:string;sub:string;children:ReactNode}){
  return <div className="vq-group" id={id}><h3>{title}</h3><div className="vq-context">{sub}</div><div className="vq-grid">{children}</div></div>
}
function Outcomes({from}:{from:number}){
  const targetWindows=histories.map(w=>({...w,rows:w.rows.filter(r=>r.start>=from)}))
  const followLoss=losses.filter(row=>row.year>=from)
  const afterThree=streaks.filter(r=>r.year>=from+3)
  const twentyLoss=twenty(from)
  const countUp=afterThree.filter(r=>r.total_return>0).length
  const [target,change]=useState(10)
  const states=['Recovered the full loss','Gained but still behind','Lost money again']
  const colors=[green,amber,red]
  const [examined,explore]=useState<number|null>(null)
  const sample=examined===null ? undefined : followLoss[examined]
  const observed=sample&&complete[sample.year-start]
  const recovery=sample&&complete[sample.following-start]
  const counts=states.map((_,i)=>followLoss.filter(x=>x.state===i).length)
  const min=targetWindows[1].rows.filter(r=>r.rate>=target).length
  return <>
    <Card id="annual-return-target" q={'How often did stocks earn at least '+target+'% a year?'}
      note="Annualized total return over overlapping periods. Each bar shows the share that reached the selected rate.">
      <div className="vq-switch">{[5,7,8,10,12].map(r=><button type="button" key={r} aria-pressed={r===target} onClick={()=>change(r)}>{r}%</button>)}</div>
      <Bars limit={1} rows={targetWindows.map(({n,rows})=>{
        const hits=rows.filter(d=>d.rate>=target).length
        return [n+(n===1?' year':' years'),hits/rows.length,frequency(hits,rows.length),n===10?green:blue]
      })}/>
      <div className="vq-answer">{min} of {targetWindows[1].rows.length} ten-year periods reached {target}%.</div>
    </Card>
    <Card id="after-a-loss" q="What happened the year after stocks fell?" note="Each line starts with a losing year. Full recovery means ending the next year at or above the balance before the loss.">
      <div className="vq-number"><b>{counts[0]}</b> of {followLoss.length} losses were fully recovered.</div>
      <OutcomeFlow years={followLoss} labels={states} colors={colors} active={examined}/>
      <div className="vq-matrix" role="group" aria-label="Choose a losing year">{followLoss.map((x,i)=>
        <button type="button" key={x.year} style={{background:colors[x.state]}} aria-pressed={examined===i}
          aria-label={x.year+' to '+x.following+', '+states[x.state]} onClick={()=>explore(i)}
          onFocus={()=>explore(i)} onPointerEnter={e=>{if(e.pointerType==='mouse')explore(i)}}></button>)}</div>
      <div className="vq-observed" aria-live="polite">{observed&&recovery?
        <>{observed.year} {pct(observed.total_return)} → {recovery.year} {pct(recovery.total_return)}</>
        :'Select a square to compare both years. Earliest first.'}</div>
    </Card>
    <Card id="after-three-gains" q="After three winning years, did the streak continue?" note="Each year preceded by three positive years counts once. Longer streaks can contribute multiple observations.">
      <div className="vq-number"><b>{frequency(countUp,afterThree.length)}</b> of fourth years were positive.</div>
      <div className="vq-stripe" aria-hidden="true">{afterThree.map(r=><i key={r.year} title={r.year+' · '+pct(r.total_return)} style={{background:r.total_return>0?green:red}}/>)}</div>
      <div className="vq-split"><b>{countUp} up</b><b>{afterThree.length-countUp} flat or down</b></div>
    </Card>
    <Card id="twenty-year-loss" q="Could you still lose money after 20 years?" note="Each bar shows ending wealth for the weakest 20-year period under that measure, per $1 invested. Real returns include dividends.">
      <div className="vq-number"><b>{twentyLoss[1].loss} in {twentyLoss[1].count}</b> lost money with dividends reinvested.</div>
      <Bars rows={twentyLoss.map(({worst,loss},i)=>[
        ['Price only','With dividends','After inflation'][i]+' · '+loss+' '+(loss===1?'loss':'losses'),worst,'$'+worst.toFixed(2),[amber,green,blue][i]])}/>
    </Card>
  </>
}
function Timing(){
  const [from,setFrom]=useState(1928)
  const [dip,setDip]=useState(10)
  const {annualDrops,entryWins,gradualWins,delays}=dailyStats(from,dip)
  const timingWins=delays.filter(r=>r.immediate>r.waiting).length
  const waitWins=delays.filter(r=>r.immediate<r.waiting).length
  const signals=delays.filter(r=>r.entered).length
  const [monthly,setMonthly]=useState(500)
  const hit=monthlyWealth.findIndex(v=>v*monthly>=1e6)
  const elapsed=hit+1
  const final=monthlyWealth.at(-1)!*monthly
  const years=monthlyWealth.length/12
  const moneyDate=hit<0?'':new Date(Date.UTC(monthlyStart,hit,1)).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
  const lastPeriod=latestSaving.at(-1)!
  return <>
    <Card id="saving-monthly" q={'What did '+cash(monthly)+' a month grow to?'} note={'Month-end deposits over the last 10, 20 and 30 full years through '+end+'. The deposit also updates the million-dollar chart.'}>
      <div className="vq-switch">{[100,250,500,1000].map(v=><button key={v} type="button" aria-pressed={monthly===v} onClick={()=>setMonthly(v)}>{money(v)}</button>)}</div>
      <Bars rows={latestSaving.map(y=>[y.deposits/12+' years',y.factor,cash(monthly*y.factor)])}/>
      <div className="vq-answer">{money(monthly*lastPeriod.deposits)} contributed over 30 years.</div>
    </Card>
    <Card id="million-dollar" q={'How long did it take to reach $1 million?'} note={'Monthly deposits from January '+monthlyStart+' at '+cash(monthly)+'/month. The dashed line marks $1 million at month-end.'}>
      <div className="vq-number"><b>{hit<0?'Not reached':Math.floor(elapsed/12)+(elapsed%12?' yr '+elapsed%12+' mo':' years')}</b>{moneyDate||'in '+years+' years'}</div>
      <Line values={monthlyWealth.map(v=>v*monthly)} guide={1e6} markers={[hit]}/>
      <div className="vq-split"><span>{monthlyStart}</span><b>{cash(final)} in {end}</b></div>
    </Card>
    <div className="vq-filter">
      <label>Timing and drawdown years<select value={from} onChange={e=>setFrom(+e.target.value)}>{[1928,1958,1980,2000].map(y=><option key={y} value={y}>{y}–{end}</option>)}</select></label>
      <label>Drop before buying<select value={dip} onChange={e=>setDip(+e.target.value)}>{[5,10,15,20,25,30].map(d=><option key={d} value={d}>{d}%</option>)}</select></label>
    </div>
    <Card id="lump-sum-timing" q="Invest all at once or spread purchases over a year?" note={formatYear(from,end)+'. One purchase at the prior December close versus 12 equal purchases through November. Cash earned 0%.'}>
      <div className="vq-number"><b>{frequency(entryWins,annualDrops.length)}</b> of years favored investing immediately.</div>
      <Bars limit={annualDrops.length} rows={[['All at once',entryWins,entryWins+' years'],['Monthly',gradualWins,gradualWins+' years',blue]]}/>
    </Card>
    <Card id="wait-for-correction" q={'Did waiting for a '+dip+'% drop pay off?'} note={formatYear(from,end)+'. Ten-year periods. Cash earned 0% until the first '+dip+'% dip from the highest close since the start.'+(signals<delays.length?' No entry in '+(delays.length-signals)+' periods.':'')}>
      <div className="vq-number"><b>{waitWins} of {delays.length}</b> periods favored waiting.</div>
      <Bars limit={delays.length} rows={[['Invest immediately',timingWins,timingWins+' wins'],['Wait for '+dip+'%',waitWins,waitWins+' wins',blue]]}/>
    </Card>
    <Card id="calendar-drops" q="How often did stocks fall 10%, 20% or 30%?" note={formatYear(from,end)+'. Largest fall from the prior December close or a later closing high within each year. Thresholds overlap.'}>
      <CalendarDrops drops={annualDrops} end={end}/>
      <Bars limit={1} rows={[10,20,30].map(t=>{
        const n=annualDrops.filter(d=>d>=t/100).length
        return ['At least '+t+'%',n/annualDrops.length,n+' of '+annualDrops.length+' years',t===30?'#912549':t===20?'#bb4746':'#bf7833']
      })}/>
    </Card>
  </>
}
function LongRun(){
  const input=useInvestment()
  const {amount}=input
  const [withdraw,adjustDraw]=useState(4)
  const reversePath=retirement(true,withdraw), actualPath=retirement(false,withdraw)
  const [fee,adjust]=useState(1)
  const all=[1],skipped=[1]
  thirty.forEach(r=>{
    all.push(all.at(-1)!*(1+r.total_return/100))
    skipped.push(skipped.at(-1)!*(fiveBest.includes(r)?1:1+r.total_return/100))
  })
  const net=buyHold*(1-fee/100)**thirty.length
  const exhausted=actualPath.indexOf(0)
  return <>
    <div className="vq-filter"><InvestmentField {...input}/><label>Yearly retirement withdrawal<select value={withdraw} onChange={e=>adjustDraw(+e.target.value)}>
      {[2,3,4,5,6,7].map(r=><option key={r} value={r}>{r}% of starting balance</option>)}
    </select></label></div>
    <Card id="worst-start" q="What if you picked the worst starting year for a decade?" note={'Ending balances for '+amountLabel(amount)+' invested for 10 calendar years. Every January start since '+start+' with a complete decade.'}>
      <Bars rows={([{d:lowest,label:'Worst',color:red},{d:last,label:'Latest',color:blue},{d:highest,label:'Best',color:green}]).map(({d,label,color})=>{
        return [label+' · '+formatYear(d.start,d.end),d.multiple,cash(d.multiple*amount),color]
      })}/>
    </Card>
    <Card id="thirty-year-inflation" q="How much did inflation take away?" note={'One '+amountLabel(amount)+' investment, '+span30+'. Purchasing power is measured in starting-year dollars.'}>
      <div className="vq-number"><b>{frequency(buyHold-purchasing,buyHold)}</b> less purchasing power.</div>
      <Bars rows={[['Ending balance',buyHold,cash(buyHold*amount)],['After inflation',purchasing,cash(purchasing*amount),blue]]}/>
    </Card>
    <Card id="annual-fee" q="How much did annual fees cost over 30 years?" note={span30+'. Hypothetical fees deducted at each year-end. The gap includes lost growth.'}>
      <div className="vq-switch">{[.05,.25,.5,1].map(f=><button type="button" key={f} aria-pressed={fee===f} onClick={()=>adjust(f)}>{f}%</button>)}</div>
      <Bars rows={[['Without fees',buyHold,cash(amount*buyHold)],['With '+fee+'% fee',net,cash(amount*net),amber]]}/>
      <div className="vq-answer">{frequency(buyHold-net,buyHold)} less after fees.</div>
    </Card>
    <Card id="missed-best-years" q="What if you missed the five best years?" note={span30+'. Those five returns are replaced with 0%. The best years are known only in hindsight.'}>
      <div className="vq-number"><b>{frequency(buyHold-missed,buyHold)}</b> smaller ending balance.</div>
      <Line values={all} other={skipped} markers={fiveBest.map(y=>y.year-recentStart+1)}/>
      <div className="vq-list"><div><i style={{background:green}}/>All 30 years<b>{cash(amount*buyHold)}</b></div>
        <div><i style={{background:blue}}/>Missed five<b>{cash(amount*missed)}</b></div></div>
      <div className="vq-answer">{fiveBest.map(y=>y.year).sort().join(' · ')}</div>
    </Card>
    <Card id="retire-before-crash" q="What if you retired at the start of 1929?" note={'Start with '+amountLabel(amount)+'. Withdraw '+amountLabel(Math.round(amount*withdraw)/100)+' ('+withdraw+'% of the initial balance) in inflation-adjusted dollars at the start of each year. The reverse order is a hypothetical comparison.'}>
      <div className="vq-number"><b>{exhausted>0?'Year '+exhausted:'30 years'}</b> {exhausted>0?'The balance ran out in '+(1928+exhausted)+'.':'of withdrawals.'}</div>
      <Line color={red} values={actualPath} other={reversePath}/>
      <div className="vq-list">{[actualPath,reversePath].map((path,i)=><div key={i}>
        <i style={{background:i?blue:red}}/>{i?'Returns reversed':'1929–1958'}<b>{cash(path.at(-1)!*amount)}</b>
      </div>)}</div>
    </Card>
  </>
}
function DataAnswers(){
  const {amount}=useInvestment()
  const adjustments=[
    [pct(nominal.mean),'Arithmetic mean',pct(nominal.cagr)+' compounded · '+pct(real.cagr)+' after inflation'],
    [cash(last.multiple*amount),formatYear(last.start,last.end)+' with dividends',cash((1+last10.price_return/100)**10*amount)+' price only · '+cash((1+last10.real_total_return/100)**10*amount)+' after inflation'],
    [unkeptGains.length+' of '+decadeSeries.length,'Ten-year periods','Positive total return · Negative real return'],
    [formatYear(worstReal.start,worstReal.end),'Weakest decade',pct(worstReal.real_total_return)+' a year after inflation'],
    [pct(price.cagr),'Price growth per year',pct(nominal.cagr)+' with dividends reinvested'],
    ['1872 → 1957','Historical series','Reconstructed market history → S&P 500 launch'],
    [date(latest.real_return_through),'Inflation-adjusted cutoff',date(quote.date)+' market close · Monthly inflation']
  ]
  return <div className="vq-data" id="data-answers"><h3>About the numbers</h3>
    {returnQuestions.map(({question,answer},i)=>{
      const [value,name,detail]=adjustments[i]
      return <details key={question}>
        <summary><span>{i===1?'What did '+amountLabel(amount)+' grow to over the last full decade?':question}</span>
          <span><strong>{value}</strong> {name}<small>{detail}</small></span></summary>
        <p>{i===1?'A single '+amountLabel(amount)+' investment held from the start of '+last.start+' to the end of '+last.end+' assumes reinvestment of dividends for the total and inflation-adjusted balances.':answer}</p>
      </details>
    })}
  </div>
}
export default function VisualQuestions(){
  const [from,setFrom]=useState(start)
  return <section className="mr-section vq" id="stock-return-questions" aria-labelledby="return-faq-heading">
    <GoalHistory/>
    <nav className="vq-jump" aria-label="Investor questions">
      <a href="#investor-outcomes">Returns</a><a href="#investor-timing">Timing</a>
      <a href="#investor-wealth">Wealth</a><a href="#data-answers">Data notes</a>
    </nav>
    <div data-no-chart-share="">
      <Group id="investor-outcomes" title="Good years and bad years" sub={formatYear(from,end)+' · U.S. stocks with dividends reinvested unless indicated'}>
        <div className="vq-filter"><label>Historical sample<select value={from} onChange={e=>setFrom(+e.target.value)}>
          {[start,1928,1958,1980].map(y=><option key={y} value={y}>{y}–{end}</option>)}
        </select></label></div>
        <Outcomes key={from} from={from}/></Group>
      <Group id="investor-timing" title="When you invest" sub={marketSpan+' · S&P 500 and predecessor prices · Dividends excluded'}><Timing/></Group>
      <Group id="investor-wealth" title="What you kept" sub="One initial investment · Dividends reinvested · Before tax"><LongRun/></Group>
    </div>
    <DataAnswers/>
  </section>
}

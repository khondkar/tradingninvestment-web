import {useEffect,useRef} from 'react'
import {priceWindows} from '../../../research/annual-returns/quoteWindows'
import {riskMetrics,riskValue,rollingVolatility} from '../../../research/leveraged-etf/fundRisk'
import {selectPairRange} from '../../../research/leveraged-etf/uproTqqqComparison'
import {chartSections,recoveryValues} from './chartFacts.mjs'

function Snapshot({caption,labels,rows}){
 return <table className="sf-values">
  <caption>{caption}</caption>
  <thead><tr>{labels.map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
  <tbody>{rows.map(([label,...values],i)=><tr key={i}>
   <th scope="row">{label}</th>{values.map((value,j)=><td key={j}>{value}</td>)}
  </tr>)}</tbody>
 </table>
}

function riskSnapshot(points){
 const period=selectPairRange(points,'1Y'),end=period.at(-1).date
 const metrics=riskMetrics(period,true)
 const latest=rollingVolatility(points,63,end).at(-1)
 return {from:period[0].date,end,...metrics,rolling:latest?.volatility??null}
}

// All the cells are rendered on the server. Interactive changes in the labs
// leave this dated reference to the published defaults intact.
export function createChartGuide({data,summary,points,spyPoints,date,fmt,cash}){
 const {symbol,key,study}=data.profile
 const fund=data[symbol],end=fund.at(-1)
 const [recovery,drawdowns,price,investment,risk]=chartSections(symbol)
 const balances=recoveryValues(fund,study)
 const events=['Peak','Low with dividends','Reinvested recovery','Price recovery']
 const {episodes,results,benchmark,total}=summary
 const [a,b]=episodes
 const windows=[...priceWindows(fund),{label:'Since '+fund[0][0].slice(0,4),start:0,percent:100*(end[1]/fund[0][1]-1)}]
 const pair=[riskSnapshot(points),riskSnapshot(spyPoints)]
 const [first,second]=pair
 if(first.from!==second.from||first.end!==second.end)throw Error('Risk dates differ for '+symbol+' and SPY')
 const pct=value=>(value>0?'+':'')+fmt(value)+'%'
 const guideId=key+'-chart-guide'
 return function ChartGuide({plain}){
  const guide=useRef(null)
  useEffect(()=>{
   if(plain)return
   let frame
   const show=()=>{
    cancelAnimationFrame(frame)
    const target=document.getElementById(window.location.hash.slice(1))
    if(!target||!guide.current?.contains(target))return
    guide.current.open=true
    frame=requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
   }
   show()
   window.addEventListener('hashchange',show)
   return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',show)}
  },[plain])
  return <details id={guideId} className="sf-guide" ref={guide}>
   <summary>How to read the {symbol} charts and check the numbers</summary>
   <nav aria-label={symbol+' chart guide'}>
    {['Recovery','Drawdowns','Price','Calculator','Risk'].map((name,i)=><a key={name} href={'#'+[recovery,drawdowns,price,investment,risk][i].id}>{name}</a>)}
   </nav>
   <section id={recovery.id}>
    <h3>{recovery.title}</h3>
    <p>Both lines in the <a href={'#'+key+'-recovery-study'}>{study.peak.slice(0,4)} recovery chart</a> start at $10,000. The price line tracks only the original shares. The other line uses each distribution to buy more {symbol} shares. Both use closing prices in US dollars.</p>
    <Snapshot caption={symbol+' investment at four turning points'} labels={['Date','Price only','Reinvested']}
     rows={balances.map(({day,price,total},i)=>[<><time dateTime={day}>{date(day)}</time><small>{events[i]}</small></>,cash(price),cash(total)])}/>
    <p>On {date(study.total)}, the reinvested account reached <strong>{cash(balances[2].total)}</strong>. The original shares were still <strong>{cash(10000-balances[2].price)} short</strong> of $10,000. They crossed that mark {fmt(study.lag,0)} calendar days later. Dividends taken as cash would be a separate balance.</p>
   </section>
   <section id={drawdowns.id}>
    <h3>{drawdowns.title}</h3>
    <p>The {b.year} decline was {b.loss<a.loss?'shallower':'deeper'} than the {a.year} decline. Regaining the earlier high took <strong>{fmt(Math.abs(b.time-a.time),0)} {b.time>a.time?'more':'fewer'} days</strong>. Each clock starts at the peak and includes the fall and the rebound.</p>
    <Snapshot caption={symbol+' recoveries with dividends reinvested'} labels={['Measure',a.year,b.year]}
     rows={[[ 'Peak',date(a.start),date(b.start)],['Low',date(a.low),date(b.low)],['Loss at low',pct(-a.loss),pct(-b.loss)],['Recovered',date(a.end),date(b.end)],['Calendar days',a.time,b.time]]}/>
    <p>Recovery means the first closing balance at or above the original high. The Drawdown tab uses price alone, so its low and recovery dates can differ.</p>
   </section>
   <section id={price.id}>
    <h3>{price.title}</h3>
    <p>The line follows the split-adjusted price of one {symbol} share. Each button compares the starting close with <strong>{cash(end[1],2)} on {date(end[0])}</strong>. A date between trading sessions uses the most recent preceding close.</p>
    <Snapshot caption={symbol+' price changes through '+date(end[0])} labels={['Period','Start price','Change']}
     rows={windows.map(({label,start,percent})=>[<>{label}<small>{date(fund[start][0])}</small></>,cash(fund[start][1],2),pct(percent)])}/>
    <p>These percentages cover the entire period and exclude dividends. YTD starts at the last close of the previous year. The first full calendar year in the annual chart is {Number(fund[0][0].slice(0,4))+1}.</p>
   </section>
   <section id={investment.id}>
    <h3>{investment.title}</h3>
    <p>The default example invests $10,000 in each fund at the {date(total.begin)} close and measures the results on {date(total.through)}. Reinvestment changed the ending {symbol} balance by <strong>{cash(total.balance-results[0].balance,symbol==='XLU'?2:0)}</strong> compared with the original shares alone.{symbol==='XLU'&&' The difference uses the unrounded balances.'}</p>
    <Snapshot caption={'Value of $10,000 over '+total.years+' full years'} labels={['Measure',symbol,'SPY']}
     rows={['Price only','Reinvested','Real total'].flatMap((label,i)=>[
      [label,cash(results[i].balance,symbol==='XLU'?2:0),cash(benchmark[i].balance,symbol==='XLU'?2:0)],
      [label+' per year',pct(results[i].annual),pct(benchmark[i].annual)]
     ])}/>
    <p>Real total shows what the reinvested balance could buy in December {summary.start-1} dollars. It uses the US Consumer Price Index for All Urban Consumers (CPI-U). Annualized return is the constant yearly growth rate that connects the starting and ending values. The example assumes no deposits, withdrawals, personal taxes or trading costs.</p>
   </section>
   <section id={risk.id}>
    <h3>{risk.title}</h3>
    <p>The Risk tab starts with one year of daily total returns for {symbol} and SPY. Each line shows annualized volatility over the preceding 63 trading days. A rising line means bigger daily swings in either direction.</p>
    <Snapshot caption={date(first.from)+' to '+date(first.end)+' · Dividends reinvested'} labels={['Measure',symbol,'SPY']}
     rows={[[ 'Total return','total'],['Max drawdown','drawdown'],['Volatility','volatility'],['63-day volatility','rolling'],['Sharpe ratio','sharpe'],['Sortino ratio','sortino']].map(([name,field])=>[name,...pair.map(r=>riskValue(r[field],!['sharpe','sortino'].includes(field)))])}/>
    <p>Maximum drawdown is the largest fall from a prior high inside this window. Volatility uses the sample standard deviation of daily returns, annualized with 252 trading days. The first rolling point can include days before the chart starts.</p>
    <p>Sharpe and Sortino measure returns above the three-month Treasury rate. Sharpe counts variation in both directions. Sortino uses only shortfalls below that rate for its risk measure.</p>
   </section>
   <a href={'#'+guideId}>Back to chart guide ↑</a>
  </details>
 }
}

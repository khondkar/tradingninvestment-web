import ChartActions from '../../chart-sharing/ChartActions'
import {Fundamentals} from './IndexPanels'
import {useId,useState} from 'react'
import './compareTools.css'
import {crossovers,outcomes,tradingRanges} from '../../research/annual-returns/tradingLab'

function SimulationShare({chart,slug,symbol}){
 const [open,toggle]=useState(false),[message,status]=useState('')
 const id=useId()
 const article='https://tradingninvestment.com/'+slug+'/#'+symbol.toLowerCase()+'-monte-carlo'
 const source=new URL(chart.src,article).href
 const alt=chart.alt.replaceAll('&','&amp;').replaceAll('"','&quot;')
 const snippet='<figure style="max-width:1080px;margin:0 auto">\n  <a href="'+article+'"><img src="'+source+'" width="2160" height="1398" alt="'+alt+'" loading="lazy" style="display:block;width:100%;height:auto"></a>\n  <figcaption>Hypothetical results · <a href="'+article+'">TradingNInvestment · '+symbol+' 10-year Monte Carlo simulation</a></figcaption>\n</figure>'
 async function copy(){
  try{await navigator.clipboard.writeText(snippet);status('Embed code copied.')}
  catch{document.getElementById(id).select();status('Copy the selected code manually.')}
 }
 return <div className="ix-share ix-simulation-share">
  <div className="ix-share-row">
   <a href={'#'+symbol.toLowerCase()+'-monte-carlo'}><img src="/favicon.svg" alt="" aria-hidden="true" width="23" height="23"/>TradingNInvestment</a>
   <div>
    <a className="ix-download" download={'TNI-'+symbol+'-monte-carlo-10-year.png'} href={chart.src}>
     <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v11m-4-4 4 4 4-4M2 13v4h16v-4"/></svg>
     Download PNG
    </a>
    <ChartActions source={chart.src} title={symbol+' 10-year Monte Carlo simulation'} url={article}/>
    <button type="button" aria-expanded={open} aria-label="Embed 10-year Monte Carlo simulation" onClick={()=>{toggle(!open);status('')}}>
     <span aria-hidden="true">{'</>'}</span> Embed
    </button>
   </div>
  </div>
  {open&&<div className="ix-code">
   <label htmlFor={id}>Embed the {symbol} 10-year Monte Carlo simulation</label>
   <div>The chart includes the TNI logo, assumptions and a link to the full study.</div>
   <textarea readOnly rows={4} id={id} value={snippet} onFocus={e=>e.target.select()}/>
   <div className="ix-code-actions"><button type="button" onClick={copy}>Copy embed code</button></div>
   <span role="status">{message}</span>
  </div>}
 </div>
}

export function DataTable({caption,labels,rows}){
 return <div className="tq-scroll" role="region" aria-label={caption} tabIndex={0}>
  <table className="tq-table"><caption>{caption}</caption>
   <thead><tr>{labels.map(l=><th key={l} scope="col">{l}</th>)}</tr></thead>
   <tbody>{rows.map(([name,...cells],i)=><tr key={i}><th scope="row">{name}</th>{cells.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody>
  </table>
 </div>
}
const fmt=(n,p=2)=>n.toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})
const money=n=>'$'+fmt(n,0)
const pc=n=>(n>0?'+':'')+fmt(n)+'%'
import {modelLimit,ruleLimit} from './spy/agentData.mjs'
export default function Reference({children,plain,methods,real,stocks,rows,data,compare,date,mc,checkpoints,sample}){
 const {symbol,key:prefix,peers,benchmark='SPY'}=data.profile
 const anchor=key=>plain&&!(symbol==='SPY'&&key==='holdings')?prefix+'-'+key:undefined
 const last=methods.at(-1)
 const closes=rows.map(r=>r[1]),events=crossovers(closes,20,50,true)
 const report=outcomes(closes,events.signals,events.eligible,20)
 const ranges=tradingRanges(rows,'Date,Open,High,Low,Close\n'+rows.map(([d,c],i)=>[d,...data.ohlc[i],c].join(',')).join('\n'))
 const example=outcomes(closes,events.signals,events.eligible,20,{type:'percent',value:5,ranges},undefined,5)
 const final=checkpoints.steps.at(-1)
 const prices=data[symbol],top=prices.reduce((a,b)=>a[2]>b[2]?a:b)
 const grouped=new Map()
 for(const [d,v] of data.dist)if(d>='2023-01-01')grouped.set(d.slice(0,4),(grouped.get(d.slice(0,4))||0)+v)
 return <section className="xlf-data" id={prefix+'-chart-data'} aria-labelledby={prefix+'-data-title'}>
 <h2 id={prefix+'-data-title'}>{symbol} returns, holdings and chart data</h2>
 <p>At the {date(last.data_through)} close, {symbol} traded at <strong>${fmt(prices.at(-1)[1])}</strong>. Its year-to-date price return was {pc(last.price_return)}. Reinvesting distributions brought the total return to <strong>{pc(last.total_return)}</strong>. The highest dividend-adjusted close in the daily sample since 2015 was on {date(top[0])}.</p>
 {children}
 <details id={anchor('price-return')}><summary>Annual price, total and inflation-adjusted returns</summary>
 <p id={anchor('dividend-adjusted-return')}>Price return excludes dividends. Total return reinvests distributions. Real total return adjusts that result for US inflation using CPI-U. The growth comparison uses {benchmark} with distributions reinvested. Price and total returns run through {date(last.data_through)}. Real returns run through {date(real.at(-1).date)}.</p>
 <div id={anchor('inflation-adjusted-return')}><DataTable caption={''+symbol+' annual returns since the first complete calendar year'} labels={['Year','Price','Total','Real total']} rows={methods.map((m,i)=>[m.year+(m.is_ytd?' YTD':''),pc(m.price_return),pc(m.total_return),real[i]?pc(real[i].real)+(real[i].partial&&!m.is_ytd?' through '+date(real[i].date):''):'Awaiting CPI']).reverse()}/></div></details>
 <details id={anchor('holdings')}><summary>Largest holdings in {symbol} on {date(data.profile.holdDate)}</summary>
 <DataTable caption={'Estimated exposure for $10,000 invested in '+symbol} labels={['Ticker','Name','Weight','Exposure']} rows={stocks.map(f=>[f.ticker,f.name,fmt(f.weight)+'%',money(100*f.weight)])}/></details>
 <details id={anchor('video')}><summary>Distributions per share since {data.dist[0][0].slice(0,4)}</summary><DataTable caption={'Annual '+symbol+' distributions in US dollars'} labels={['Year','Per share']} rows={[...grouped].reverse().map(([y,v])=>[y==='2026'?'2026 YTD':y,'$'+fmt(v,4)])}/></details>
 <details id={anchor('compare')}><summary>Five-year comparison with {benchmark}, {peers.join(" and ")}</summary>
 <p id={anchor('risk')}>The comparison includes dividends. Each maximum drawdown starts at an earlier high within the same five-year period.</p>
 <DataTable caption={'Growth of $10,000 from '+date(compare.from)+' to '+date(last.data_through)} labels={['Asset','Ending balance','Total return','Max drawdown','Low date']} rows={compare.funds.map(f=>[f.symbol,money(f.value),pc(f.change),pc(f.loss),date(f.low)])}/></details>
 {/* The live board takes over this same anchor and table after hydration. */}
 {plain&&<Fundamentals profile={data.profile}/>}
 <details id={anchor('trading-lab')}><summary id={symbol==='SPY'?anchor('crossovers'):undefined}>Trading Lab results for the 20-day and 50-day crossover</summary>
 <p>When {symbol}’s 20-day moving average crossed above the 50-day average, a purchase at the next close and a 20-session holding period produced a gain in <strong>{report.wins} of {report.n} completed trades</strong> ({fmt(100*report.wins/report.n,1)}%). The win rate across all eligible entries was {fmt(report.baseline,1)}%. The default test has no stop, target or slippage. {symbol==='SPY'?ruleLimit:'Signals can overlap.'}</p>
 <p>For comparison, a 5% stop with 0.05% slippage on each purchase and sale produced {example.wins} winning trades out of {example.n}. The average return was <strong>{fmt(example.mean,3)}%</strong> versus <strong>{fmt(example.noStopMean,3)}%</strong> for buying on the same dates and holding for 20 sessions with the same slippage. A gap below the stop uses the opening price before slippage. These price returns exclude dividends, commissions and taxes.</p></details>
 <section id={anchor('strategy-lab')}><h2 id={anchor('monte-carlo')}>What could $10,000 in {symbol} become in ten years?</h2>
 <p>The median ending balance was <strong>{money(final[2])}</strong> across {fmt(checkpoints.count,0)} simulated paths. The middle 80% ended between <strong>{money(final[1])}</strong> and <strong>{money(final[3])}</strong>. In {checkpoints.below} paths, the investment finished below its $10,000 starting value.</p>
 <p>The simulation draws six-month blocks of {symbol} total returns from {sample} with replacement. It reinvests dividends and assumes no additional deposits. The results are hypothetical and depend on the historical sample. {symbol==='SPY'&&modelLimit}</p>
 {symbol==='SPY'&&data.charts.observed&&<p>Across {data.charts.observed.count} overlapping ten-year periods in the actual SPY history, {data.charts.observed.below} ended below $10,000. The lowest ending balance was <strong>{money(data.charts.observed.worst_usd)}</strong> from {date(data.charts.observed.from)} to {date(data.charts.observed.through)}. These periods overlap, so one crash can affect many of them. Portfolios that include other assets use {data.charts.sharedSample}.</p>}
 <details data-no-chart-share="" id={prefix+'-simulation-chart'} open={plain||(typeof location!=='undefined'&&location.hash==='#'+prefix+'-simulation-chart')||undefined}><summary>Monte Carlo chart and annual percentiles</summary>
 <figure><img width="2160" height="1398" loading="lazy" className="storyimage" src={mc.src} alt={mc.alt}/><figcaption>{symbol} ten-year Monte Carlo simulation. Each band shows the distribution of balances at that point in time. The dashed line marks the original $10,000.</figcaption></figure>
 <SimulationShare chart={mc} symbol={symbol} slug={data.profile.slug}/>
 <DataTable caption={'Hypothetical '+symbol+' balances by year in US dollars'} labels={['Year','10th percentile','Median','90th percentile']} rows={checkpoints.steps.map(([year,...v])=>[year,...v.map(money)])}/></details>
 {!plain&&<p><a href={'#'+prefix+'-monte-carlo'}>Change the investment or download the simulation →</a></p>}</section>
 </section>
}

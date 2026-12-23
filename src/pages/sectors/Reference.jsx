import Fundamentals from './Fundamentals'
import {crossovers,outcomes} from '../../research/annual-returns/tradingLab'

function DataTable({caption,labels,rows}){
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
export default function Reference({plain,methods,real,stocks,rows,data,compare,date,mc,checkpoints,sample}){
 const {symbol,key:prefix,peers}=data.profile
 const anchor=key=>plain?prefix+'-'+key:undefined
 const last=methods.at(-1)
 const closes=rows.map(r=>r[1]),events=crossovers(closes,20,50,true)
 const report=outcomes(closes,events.signals,events.eligible,20)
 const final=checkpoints.steps.at(-1)
 const prices=data[symbol],top=prices.reduce((a,b)=>a[2]>b[2]?a:b)
 const grouped=new Map()
 for(const [d,v] of data.dist)if(d>='2017-01-01')grouped.set(d.slice(0,4),(grouped.get(d.slice(0,4))||0)+v)
 return <section className="xlf-data" id={prefix+'-chart-data'} aria-labelledby={prefix+'-data-title'}>
 <h2 id={prefix+'-data-title'}>{symbol} returns, holdings and chart data</h2>
 <p>At the {date(last.data_through)} close, {symbol} traded at <strong>${fmt(prices.at(-1)[1])}</strong>. Its year-to-date price return was {pc(last.price_return)}. Reinvesting distributions brought the total return to <strong>{pc(last.total_return)}</strong>. The reinvested balance was {fmt(100*(1-prices.at(-1)[2]/top[2]))}% below its {date(top[0])} high.</p>
 <details id={anchor('price-return')}><summary>Annual price, total and inflation-adjusted returns</summary>
 <p id={anchor('dividend-adjusted-return')}>Price return excludes dividends. Total return reinvests distributions. Real total return adjusts that result for US inflation using CPI-U. The 2026 price and total returns run through December 22. The 2026 real return runs through November 30.</p>
 <div id={anchor('inflation-adjusted-return')}><DataTable caption={''+symbol+' annual returns since the first complete calendar year'} labels={['Year','Price','Total','Real total']} rows={methods.map((m,i)=>[m.year+(m.is_ytd?' YTD':''),pc(m.price_return),pc(m.total_return),pc(real[i].real)]).reverse()}/></div></details>
 <details id={anchor('holdings')}><summary>All {stocks.length} equity holdings and their weights</summary>
 <p>The list excludes cash, futures and contingent rights. State Street reports weights as a percentage of fund assets. These weights describe the current portfolio and are not used to reconstruct past returns.</p>
 <DataTable caption={symbol+' equity holdings on '+date(last.data_through)} labels={['Ticker','Company','Weight']} rows={stocks.map(r=>[r.ticker,r.name,fmt(r.weight)+'%'])}/></details>
 <details id={anchor('video')}><summary>Distributions per share since {Math.max(2017,methods[0].year-1)}</summary><DataTable caption={'Annual '+symbol+' distributions in US dollars'} labels={['Year','Per share']} rows={[...grouped].reverse().map(([y,v])=>[y==='2026'?'2026 YTD':y,'$'+fmt(v,3)])}/></details>
 <details id={anchor('compare')}><summary>Five-year comparison with SPY, {peers.join(" and ")}</summary>
 <p id={anchor('risk')}>The comparison includes dividends. Each maximum drawdown starts at an earlier high within the same five-year period.</p>
 <DataTable caption={'Growth of $10,000 from '+date(compare.from)+' to '+date(last.data_through)} labels={['Fund','Ending balance','Total return','Max drawdown','Low date']} rows={compare.funds.map(f=>[f.symbol,money(f.value),pc(f.change),pc(f.loss),date(f.low)])}/></details>
 {/* The live board takes over this same anchor and table after hydration. */}
 {plain&&<Fundamentals symbol={symbol} plain/>}
 <details id={anchor('trading-lab')}><summary>Trading Lab results for the 20-day and 50-day crossover</summary>
 <p>When {symbol}’s 20-day moving average crossed above the 50-day average, a purchase at the next close and a 20-session holding period produced a gain in <strong>{report.wins} of {report.n} completed trades</strong> ({fmt(100*report.wins/report.n,1)}%). The win rate across all eligible entries was {fmt(report.baseline,1)}%. The historical test uses closing prices with no stop or profit target. Signals can overlap.</p></details>
 <section id={anchor('strategy-lab')}><h2 id={anchor('monte-carlo')}>What could $10,000 in {symbol} become in ten years?</h2>
 <p>The median ending balance was <strong>{money(final[2])}</strong> across {fmt(checkpoints.count,0)} simulated paths. The middle 80% ended between <strong>{money(final[1])}</strong> and <strong>{money(final[3])}</strong>. In {checkpoints.below} paths, the investment finished below its $10,000 starting value.</p>
 <p>The simulation draws six-month blocks of {symbol} total returns from {sample} with replacement. It reinvests dividends and assumes no additional deposits. The results are hypothetical and depend on the historical sample.</p>
 <details open={plain||undefined}><summary>Monte Carlo chart and annual percentiles</summary>
 <figure><img width="2160" height="1398" loading="lazy" className="storyimage" src={mc.src} alt={mc.alt}/><figcaption>{symbol} ten-year Monte Carlo simulation. Each band shows the distribution of balances at that point in time. The dashed line marks the original $10,000.</figcaption></figure>
 <DataTable caption={'Hypothetical '+symbol+' balances by year in US dollars'} labels={['Year','10th percentile','Median','90th percentile']} rows={checkpoints.steps.map(([year,...v])=>[year,...v.map(money)])}/></details>
 {!plain&&<p><a href={'#'+prefix+'-monte-carlo'}>Change the investment or download the simulation →</a></p>}</section>
 </section>
}

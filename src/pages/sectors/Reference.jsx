import {UtilitiesEvidence} from './study/UtilitiesEvidence.jsx'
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
export default function Reference({ChartGuide,peer,plain,methods,real,stocks,rows,data,compare,date,mc,checkpoints,sample}){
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
 <p>At the {date(last.data_through)} close, {symbol} traded at <strong>${fmt(prices.at(-1)[1])}</strong>. Its {symbol==='XLU'?last.year:'year-to-date'} price return was {pc(last.price_return)}. Reinvesting distributions brought the total return to <strong>{pc(last.total_return)}</strong>. The reinvested balance was {fmt(100*(1-prices.at(-1)[2]/top[2]))}% below its {date(top[0])} high.</p>
 {ChartGuide&&<ChartGuide plain={plain}/>}
 <details open={plain&&symbol==='XLU'||undefined} id={symbol==='XLU'?'xlu-annual-table':anchor('price-return')}><summary id={symbol==='XLU'?anchor('price-return'):undefined}>{symbol==='XLU'?'XLU performance by year · price, total and real returns':'Annual price, total and inflation-adjusted returns'}</summary>
 <p id={anchor('dividend-adjusted-return')}>Price return excludes dividends. Total return reinvests distributions. Real total return adjusts that result for US inflation using CPI-U. The 2026 price and total returns run through {date(last.data_through)}. {symbol==='XLU'?'* The real return through November 30 excludes December because December CPI was unavailable.':'The 2026 real return runs through November 30.'}</p>
 {ChartGuide&&<p>Each bar represents one calendar year. Bars to the left of zero show a loss. The last year with all three measures,  {methods.at(-2).year}, returned {pc(methods.at(-2).price_return)} on price alone, {pc(methods.at(-2).total_return)} with distributions reinvested and {pc(real.at(-2).real)} after inflation. {symbol==='XLU'?'The 2026 real return covers January through November while the price and total returns cover all twelve months.':'The full-year average excludes the partial year.'}</p>}
 <div id={anchor('inflation-adjusted-return')}><DataTable caption={''+symbol+' annual returns since the first complete calendar year'} labels={['Year','Price','Total','Real total']} rows={methods.map((m,i)=>[m.year+(m.is_ytd?(symbol==='XLU'?'*':' YTD'):''),pc(m.price_return),pc(m.total_return),pc(real[i].real)]).reverse()}/></div></details>
 <details id={anchor('holdings')}><summary>{symbol==='XLU'?'XLU ETF holdings list · '+stocks.length+' stocks and their weights':<>All {stocks.length} equity holdings and their weights</>}</summary>
 <p>The list excludes cash, futures and contingent rights. State Street reports weights as a percentage of fund assets. These weights describe the current portfolio and are not used to reconstruct past returns.</p>
 {ChartGuide&&<p>The ten largest positions represented <strong>{fmt(stocks.slice(0,10).reduce((sum,r)=>sum+r.weight,0))}%</strong> of fund assets on {date(data.profile.holdDate??last.data_through)}. The largest, {stocks[0].name} ({stocks[0].ticker}), accounted for {fmt(stocks[0].weight)}%. These figures count each share class separately. On a $10,000 investment, that group represents about {money(100*stocks.slice(0,10).reduce((sum,r)=>sum+r.weight,0))}.</p>}
 <DataTable caption={symbol+' equity holdings on '+date(data.profile.holdDate??last.data_through)} labels={['Ticker','Company','Weight']} rows={stocks.map(r=>[r.ticker,r.name,fmt(r.weight)+'%'])}/></details>
 <details id={anchor('video')}><summary>{symbol==='XLU'?'XLU ETF dividend history':'Distributions per share'} since {Math.max(2017,methods[0].year-1)}</summary>
 {ChartGuide&&<p>Each figure adds the cash distributions per share recorded during that year. The amount excludes share price changes. Reinvesting each payment buys more shares, so the effect on total return also depends on the payment dates and prices.</p>}
 <DataTable caption={'Annual '+symbol+' distributions in US dollars'} labels={['Year','Per share']} rows={[...grouped].reverse().map(([y,v])=>[y==='2026'&&symbol!=='XLU'?'2026 YTD':y,'$'+fmt(v,3)])}/></details>
 {peer?<UtilitiesEvidence {...{peer,compare,plain,date}} profile={data.profile} Table={DataTable}/>:(
 <details id={anchor('compare')}><summary>Five-year comparison with SPY, {peers.join(' and ')}</summary>
 {symbol==='XLU'&&<p>On {date(last.data_through)}, the difference between the XLU and VPU balances was ${fmt(Math.abs(compare.funds.find(f=>f.symbol==='XLU').value-compare.funds.find(f=>f.symbol==='VPU').value))} on a $10,000 investment made on {date(compare.from)}, with dividends reinvested.</p>}
 {ChartGuide&&<p>Each line begins at $10,000 on {date(compare.from)}. The distance between two lines on the same date is the difference in dollar balances, with distributions reinvested. The low date marks the deepest decline from an earlier high for that fund.</p>}
 <DataTable caption={'Growth of $10,000 from '+date(compare.from)+' to '+date(last.data_through)} labels={['Fund','Ending balance','Total return','Max drawdown','Low date']} rows={compare.funds.map(f=>[f.symbol,money(f.value),pc(f.change),pc(f.loss),date(f.low)])}/></details>
 )}
 {/* The live board takes over this same anchor and table after hydration. */}
 {plain&&<Fundamentals symbol={symbol} plain/>}
 <details id={anchor('trading-lab')}><summary>Trading Lab results for the 20-day and 50-day crossover</summary>
 <p>When {symbol}’s 20-day moving average crossed above the 50-day average, a purchase at the next close and a 20-session holding period produced a gain in <strong>{report.wins} of {report.n} completed trades</strong> ({fmt(100*report.wins/report.n,1)}%). The win rate across all eligible entries was {fmt(report.baseline,1)}%. The historical test uses closing prices with no stop or profit target. Signals can overlap.</p>
 {ChartGuide&&<p>The baseline counts every eligible entry with the same 20-session holding period. It measures the share of profitable entries. A higher win rate alone cannot tell you whether gains outweighed losses. This example excludes dividends, transaction costs and slippage.</p>}</details>
 <section id={anchor('strategy-lab')}>
 {plain&&['XLC','XLU'].includes(symbol)&&<>
  <h3 id={anchor('custom-backtest')}>A portfolio split evenly between {symbol} and SPY</h3>
  <p>Start with $10,000 at the December 31, 2019 close and hold through December 31, 2025. Reinvest distributions with no new deposits or rebalancing.</p>
  <h3 id={anchor('optimizer')}>A historical drawdown limit</h3>
  <p>Compare {symbol}, {peers[1]}, SPY and cash allocations through December 2022. The highest annualized return within a 30% drawdown limit is a historical fit. Later losses can exceed that limit.</p>
 </>}
 <h2 id={anchor('monte-carlo')}>What could $10,000 in {symbol} become in ten years?</h2>
 <p>The median ending balance was <strong>{money(final[2])}</strong> across {fmt(checkpoints.count,0)} simulated paths. The middle 80% ended between <strong>{money(final[1])}</strong> and <strong>{money(final[3])}</strong>. In {checkpoints.below} paths, the investment finished below its $10,000 starting value.</p>
 <p>The simulation draws six-month blocks of {symbol} total returns from {sample} with replacement. It reinvests dividends and assumes no additional deposits. The results are hypothetical and depend on the historical sample.</p>
 {['XLU','XLC','SPY'].includes(symbol)&&<p><a href={'#'+prefix+'-stress-2008'}>{symbol==='XLC'?'See the 2008 telecom stress test using VOX':'Compare ten-year simulations with and without 2008'} →</a></p>}
 <details open={plain||undefined}><summary>Monte Carlo chart and annual percentiles</summary>
 <figure><img width="2160" height="1398" loading="lazy" className="storyimage" aria-describedby={ChartGuide?prefix+"-simulation-note":undefined} src={mc.src} alt={mc.alt}/><figcaption>{symbol} ten-year Monte Carlo simulation. Each band shows the distribution of balances at that point in time. The dashed line marks the original $10,000.</figcaption></figure>
 {ChartGuide&&<p id={prefix+'-simulation-note'}>Choose a year along the horizontal axis and read the balances vertically. Half the simulated balances fall on either side of the median. About one path in ten ends below the 10th percentile and one in ten ends above the 90th. A single investment can move between bands. The table shows nominal US dollars before taxes and trading costs.</p>}
 <DataTable caption={'Hypothetical '+symbol+' balances by year in US dollars'} labels={['Year','10th percentile','Median','90th percentile']} rows={checkpoints.steps.map(([year,...v])=>[year,...v.map(money)])}/></details>
 {!plain&&<p><a href={'#'+prefix+'-monte-carlo'}>Change the investment or download the simulation →</a></p>}</section>
 </section>
}

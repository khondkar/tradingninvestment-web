import Compare from './Compare.jsx'
import Reference from './Reference'
import {useState,useMemo,useEffect} from 'react'
import {slug,title} from './publication.json'
import data from './history.json'
import cpi from '../../data/market/stock-cpi.json'
import ArticlePrice from '../../components/research/ArticlePrice'
import ResearchBoard from '../../components/research/ResearchBoard'
import PriceReturns from '../../components/research/TqqqPriceReturns'
import {AdjustedSection} from '../../components/research/StockReturnSections'
import {IndexDrawdown,IndexRecovery,date} from '../../components/research/IndexRiskSections'
import {MarketTools,declineDownloads} from '../../components/research/MarketTools'
import {priceHistory} from '../../research/annual-returns/priceHistory'
import TradingLab from '../../components/research/TradingLab'
import MarketRiskPanel from '../../components/research/MarketRiskPanel'
import PurchaseCalculator from '../../components/research/PurchaseCalculator'
import {parseTreasury,riskSeries} from '../../research/leveraged-etf/fundRisk'
import {pairRanges,selectPairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import {compareAssets} from '../../research/leveraged-etf/tqqqHub'
import {portfolioDays} from '../../research/leveraged-etf/tqqqStrategies'
import {createPortfolioLab} from '../../components/research/PortfolioLab'
import ChartEmbedAction from '../../components/research/ChartEmbedAction'
import {ArticleAuthorBio} from '../../components/research/AuthorBiography'
import ResearchShareButtons from '../../components/research/ResearchShareButtons'
import Menu from './Menu'
import Fan from './Fan.jsx'
import RelatedMarkets from '../RelatedMarkets'
import '../../templates/AnnualReturnsResearch.css'
import '../../components/research/SoxlHoldings.css'
import '../IndustryReturnsPage.css'
import '../../components/research/TqqqSections.css'
import '../../components/research/DowReturnSections.css'
import './xlf.css'
const source='https://www.ssga.com/us/en/individual/etfs/state-street-financial-select-sector-spdr-etf-xlf'
const prices='https://finance.yahoo.com/quote/XLF/history/'
const holdings='https://www.ssga.com/library-content/products/fund-data/etfs/us/holdings-daily-us-en-xlf.xlsx'
const {XLF,SPY,stocks}=data
const through=XLF.at(-1)[0], fmt=(n,dp=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp})
const cash=(n,dp=0)=>'$'+fmt(n,dp), pct=n=>(n>0?'+':'')+fmt(n)+'%',tone=n=>n>0?'tq-up':n<0?'tq-down':'',days=(b,a)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const rows=XLF.map(([d,c])=>[d,c])
const rangeCsv='Date,Open,High,Low,Close\n'+XLF.map(([d,c],i)=>[d,...data.ohlc[i],c].join(',')).join('\n')
const {risk}=priceHistory(rangeCsv,{fullPrecision:true})
const yearly=arr=>{
 let m=new Map(arr.map(r=>[r[0].slice(0,4),r]))
 return Array.from({length:28},(_,i)=>{
   const year=1999+i, end=m.get(String(year)), start=m.get(String(year-1))
   return {year,price_return:100*(end[1]/start[1]-1),total_return:100*(end[2]/start[2]-1),is_ytd:year===2026,data_through:end[0]}
 })
}
const methods=yearly(XLF)
const real=methods.map(r=>{
 const y=r.year, key=y+(r.is_ytd?'-11':'-12'),end=XLF.findLast(a=>a[0].startsWith(key)),base=XLF.findLast(a=>a[0].startsWith((y-1)+'-12'))
 const factor=cpi[key]/cpi[(y-1)+'-12']
 return {year:y,partial:r.is_ytd,date:end[0],real:100*(end[2]/base[2]/factor-1),realPrice:100*(end[1]/base[1]/factor-1),inflation:100*(factor-1)}
})
const annual=arr=>{
 const data=arr.slice(0,-1).map(m=>({year:m.year,value:m.price_return}))
 const ranked=[...data].sort((a,b)=>a.value-b.value)
 return {data,current_year:{year:2026,return_pct:arr.at(-1).price_return,through_date:through},summary:{best_year:ranked.at(-1),worst_year:ranked[0],start_year:1999,end_year:2025}}
}
const csv=lines=>'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))
const annualCsv=csv([['Year','Price %','Total %','Real total %','Through','Real through'],...methods.map((r,i)=>[r.year,r.price_return.toFixed(4),r.total_return.toFixed(4),real[i].real.toFixed(4),r.data_through,real[i].date])])
const config={symbol:'XLF',shortName:'XLF',slug:slug,name:'Financial Select Sector SPDR ETF',categories:['etf'],startYear:1999,csvPath:annualCsv}
const tickerData=Object.fromEntries(['SPY','KRE','KBE'].map(s=>[s,new Map(data[s].map(r=>[r[0],r[2]]))]))
const daily=XLF.map(([date,p,xlf])=>({date,xlf,spy:tickerData.SPY.get(date),kre:tickerData.KRE.get(date),kbe:tickerData.KBE.get(date),price:p}))
const shared=daily.filter(r=>r.spy&&r.kre&&r.kbe)
const treasury=parseTreasury(data.rates),points=riskSeries(daily,'xlf',treasury)
const series={symbol:'XLF',rows,through,open:55.22,high:55.29,low:54.99,volume:24880890}
const dollarPeak=Math.max(...XLF.map(r=>r[2]))
const crisisImage='/images/social/xlf-895-days.png'
function Switch({items,value,set}){
 return <div className="tq-switch">{items.map(v=><button key={v} type="button" aria-pressed={value===v} onClick={()=>set(v)}>{v}</button>)}</div>
}
export function Intro(){
 return <><ArticlePrice series={series} symbol="XLF" showAll>
 <div><dt><a href="#xlf-dividend-adjusted-return">YTD total return</a></dt><dd>{pct(methods.at(-1).total_return)}</dd></div>
 <div><dt><a href="#xlf-risk">From peak (total)</a></dt><dd>{pct(100*(XLF.at(-1)[2]/dollarPeak-1))}</dd></div>
 </ArticlePrice>
 <details className="tq-facts"><summary>Net asset value $55.24 · Gross fee 0.08% · $50.14 billion in assets · Fund details</summary>
 <p><a href={source}>State Street</a> launched the Financial Select Sector SPDR ETF on December 16, 1998. It seeks to track the Financial Select Sector Index before expenses. The December 22, 2026 closing price of $55.25 was one cent above NAV. An expense ratio of 0.08% costs about $8 a year per $10,000 if the balance stays constant.</p></details>
 <div className="tq-actions"><strong>Only 24.5% of XLF was in banks. Where did the rest go?</strong><MarketTools ticker="XLF"/></div></>
}
function Spark({values}){
 const lo=Math.min(...values),hi=Math.max(...values),pts=values.map((v,i)=>[i*160/(values.length-1),42-38*(v-lo)/(hi-lo||1)].join(',')).join(' ')
 return <svg className={'tq-trace '+tone(values.at(-1)-values[0])} viewBox="0 0 160 46" aria-hidden="true" preserveAspectRatio="none"><path d={'M0 46 L'+pts+' L160 46 Z'} fill="currentColor" opacity=".1"/><polyline points={pts} stroke="currentColor" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke"/></svg>
}
const sectors=[['Financial services',33.9,'#0d5480'],['Banks',24.50,'#078674'],['Capital markets',24.34,'#5286b6'],['Insurance',13.67,'#b68a40'],['Consumer finance',3.59,'#8662a8']]
function StockRow({r,amount}){
 const [open,show]=useState(false)
 const q=r.quotes,prev=q.at(-2),close=q.at(-1),diff=close-prev
 return <><tr><th scope="row"><button type="button" onClick={()=>show(!open)} aria-expanded={open}><span>{open?'−':'+'}</span><strong>{r.ticker}</strong><small>{r.name}</small></button></th>
 <td>{fmt(r.weight)}%<i style={{width:(100*r.weight/stocks[0].weight)+'%'}}/></td>
 <td className="tq-history"><Spark values={q}/></td><td className="tq-prior">{cash(prev,2)}</td><td><b>{cash(close,2)}</b></td><td className={'tq-day-usd '+tone(diff)}>{diff<0?'−':'+'}{cash(Math.abs(diff),2)}</td><td className={tone(diff)}>{pct(100*diff/prev)}</td></tr>
 {open&&<tr className="tq-detail"><td colSpan={7}><b>{r.name}</b> · {fmt(r.shares,0)} shares held by XLF · {cash(amount*r.weight/100,2)} of your {cash(amount)}<div className="tq-wide"><Spark values={q}/></div>
 {date(r.start)} – Dec 22, 2026 · {cash(q[0],2)} to {cash(close,2)} ({pct((close/q[0]-1)*100)}) · <a href={'https://stockanalysis.com/stocks/'+r.ticker.toLowerCase()+'/history/'}>Price history ↗</a></td></tr>}</>
}
function Holdings(){
 const [mode,setMode]=useState('Top 10'),[amount,change]=useState('10000'),[search,find]=useState('')
 const dollars=Math.max(0,Math.min(+amount,1e9)),part=w=>cash(dollars*w/100,2)
 const filtered=stocks.filter(r=>(r.ticker+' '+r.name).toLowerCase().includes(search.trim().toLowerCase()))
 return <section id="xlf-holdings" className="tq-content"><div className="tq-heading"><h2>XLF holdings</h2><a href={holdings}>State Street · Dec 22, 2026 ↗</a></div>
 <p className="tq-muted">Berkshire Hathaway, JPMorgan, Visa and Mastercard account for <b>41.07%</b> of the fund. The ten largest stocks make up <b>57.93%</b>.</p>
 <div className="look"><div><label>Investment ($) <input type="number" min="0" max="1000000000" value={amount} onChange={e=>change(e.target.value)}/></label>
 <span><b>{part(24.5)}</b> in banks</span><span><b>{part(stocks[2].weight+stocks[3].weight)}</b> in Visa + Mastercard</span><span><b>{part(stocks[0].weight)}</b> in Berkshire</span></div>
 <div className="mixstrip">{sectors.map(([name,w,col])=><button key={name} title={name+' · '+w+'% · '+part(w)} aria-label={name+' '+w+'%, show industries'} onClick={()=>setMode('Industries')} style={{width:w+'%',background:col}}/>)}</div>
 <div className="mixkeys">{sectors.map(([name,w,col])=><span key={name}><i style={{background:col}}/>{name} {w}%</span>)}</div></div>
 <div className="tq-tools"><Switch items={['Top 10','All stocks (77)','Industries']} value={mode} set={setMode}/>{mode.startsWith('All')?<input placeholder="Ticker or company" type="search" value={search} onChange={e=>find(e.target.value)} aria-label="Search holdings"/>:<a download="XLF-holdings.csv" href={csv([['Ticker','Company','Weight %','Fund shares','Exposure USD'],...stocks.map(s=>[s.ticker,s.name,s.weight,s.shares,(dollars*s.weight/100).toFixed(2)])])}>↓ CSV</a>}</div>
 {mode==='Top 10'?<><div className="tq-scroll"><table className="tq-table tq-leaders"><caption>Top 10 stocks by weight · Closing prices, December 21–22, 2026</caption><thead><tr><th>Stock</th><th>Weight</th><th className="tq-history">21 closes</th><th className="tq-prior">Previous</th><th>Close</th><th className="tq-day-usd">Day $</th><th>Day %</th></tr></thead><tbody>{stocks.slice(0,10).map(s=><StockRow key={s.ticker} r={s} amount={dollars}/>)}</tbody></table></div>
 <p className="tq-muted">Select a stock to see its share count, recent price history and your estimated exposure. Weights change daily. The stock list excludes cash and futures.</p></>:<div className="tq-scroll tq-long"><table className="tq-table"><caption>Estimated allocation of {cash(dollars,2)} at the published weights</caption><thead><tr><th>{mode==='Industries'?'Industry':'Company'}</th><th>Weight</th><th>Exposure</th></tr></thead>
 <tbody>{mode==='Industries'?sectors.map(([name,w,col])=><tr key={name}><th><i className="dot" style={{background:col}}/>{name}</th><td>{fmt(w)}%</td><td>{part(w)}</td></tr>):filtered.map(r=><tr key={r.ticker}><th>{r.ticker}<small>{r.name}</small></th><td>{fmt(r.weight)}%</td><td>{part(r.weight)}</td></tr>)}</tbody></table>{mode!=='Industries'&&!filtered.length&&<p>No holdings matched your search.</p>}</div>}
 </section>
}

const palette=['#067867','#3066a6','#975319','#734899','#b12f50']
function Curve({records,keys,labels,loss=false}){
 const [cursor,pick]=useState(null)
 const idx=Math.min(cursor??records.length-1,records.length-1)
 const lines=useMemo(()=>keys.map(k=>{
 let peak=records[0][k]
 return records.map(r=>{peak=Math.max(peak,r[k]);return loss?(r[k]/peak-1)*100:10000*r[k]/records[0][k]})
 }),[records,loss,keys.join()])
 const max=loss?0:Math.max(...lines.flat()),min=loss?Math.min(-1,...lines.flat()):0
 const [compact,setCompact]=useState(()=>typeof window!=='undefined'&&window.innerWidth<660)
 useEffect(()=>{const mq=window.matchMedia('(max-width:659px)');const update=()=>setCompact(mq.matches);mq.addEventListener('change',update);return ()=>mq.removeEventListener('change',update)},[])
 const W=compact?445:875,L=compact?76:88,R=W-15,B=compact?219:276
 const x=i=>L+i*(R-L)/(records.length-1),y=n=>18+(B-18)*(max-n)/(max-min),label=v=>loss?fmt(v,1)+'%':cash(v)
 const paths=useMemo(()=>lines.map(row=>row.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')),[lines,compact])
 return <div className="curve"><div className="readout"><strong>{date(records[idx].date)}</strong>{keys.map((k,i)=><span style={{color:palette[i]}} key={k}>{labels[i]} <b>{label(lines[i][idx])}</b></span>)}</div>
 <svg role="img" aria-label={labels.join(' and ')+(loss?' daily drawdowns':' growth of ten thousand dollars')} viewBox={'0 0 '+W+' '+(B+40)} onPointerLeave={e=>{if(e.pointerType==='mouse')pick(null)}} onPointerMove={e=>{let b=e.currentTarget.getBoundingClientRect();pick(Math.round(Math.max(0,Math.min(1,((e.clientX-b.left)/b.width*W-L)/(R-L)))*(records.length-1)))}}>
 {[0,.25,.5,.75,1].map(f=>{let n=min+(max-min)*f;return <g key={f}><text x={L-9} y={y(n)+5} fontSize="15" textAnchor="end" fill="#425969">{!loss&&Math.abs(n)>99999?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:1}).format(n):label(n)}</text><line x1={L} x2={R} y1={y(n)} y2={y(n)} stroke="#dfd8c7"/></g>})}
 {!loss&&<line x1={L} x2={R} y1={y(10000)} y2={y(10000)} stroke="#507281" strokeDasharray="4 5"/>}
 {paths.map((p,i)=><polyline key={keys[i]} points={p} fill="none" stroke={palette[i]} strokeWidth={i===0?2.6:1.75} strokeLinejoin="round"/>)}
 <line x1={x(idx)} x2={x(idx)} y1={18} y2={B} stroke="#67879c" strokeDasharray="2 4"/>
 {lines.map((row,i)=><circle key={i} cx={x(idx)} cy={y(row[idx])} r="4" fill={palette[i]} stroke="white"/>)}
 {(compact?[0,.5,1]:[0,.25,.5,.75,1]).map(f=><text key={f} x={L+(R-L)*f} y={B+29} fontSize="16" textAnchor={f===0?'start':f===1?'end':'middle'} fill="#425969">{records[Math.round((records.length-1)*f)].date.slice(0,7)}</text>)}</svg>
 <input type="range" min={0} max={records.length-1} value={idx} onChange={e=>pick(+e.target.value)} aria-label="Inspect date"/></div>
}
function Payouts(){
 const byyear=Object.entries(data.dist.reduce((o,[d,v])=>{const k=d.slice(0,4);(o[k]??=[]).push([d,v]);return o},{})).reverse()
 const [shares,set]=useState('100')
 const count=Math.max(0,+shares)
 return <section className="tq-content" id="xlf-video"><h2>XLF distributions</h2>
 <p>The four 2026 distributions through December 22 sum to <b>$0.848 per share</b>. This example takes the cash instead of buying more shares.</p>
 <div className="tq-inputs"><label>Shares held<input type="number" min="0" value={shares} onChange={e=>set(e.target.value)}/></label></div>
 <div className="tq-scroll"><table className="tq-table"><caption>Quarterly cash payments · 2026</caption><thead><tr><th>Ex-dividend date</th><th>Per share</th><th>Your cash</th></tr></thead><tbody>{byyear[0][1].map(([d,v])=><tr key={d}><th>{date(d)}</th><td>{cash(v,3)}</td><td>{cash(v*count,2)}</td></tr>)}</tbody></table></div>
 <p className="tq-note">With {fmt(count,2)} shares held for all four payments, you would have received <b>{cash(count*.848,2)}</b> before tax. Reinvesting the payments changes the number of shares you hold.</p>
 <div className="tq-scroll"><table className="tq-table"><caption>Recent distributions at a fixed share count</caption><thead><tr><th>Year</th><th>Payments</th><th>Per share</th><th>Cash received</th></tr></thead><tbody>{byyear.slice(0,10).map(([y,r])=>{const v=r.reduce((a,b)=>a+b[1],0);return <tr key={y}><th>{y}</th><td>{r.length}</td><td>{cash(v,3)}</td><td>{cash(v*count,2)}</td></tr>})}</tbody></table></div>
 <p className="tq-muted">Yahoo Finance distribution history, rounded to the nearest tenth of a cent. The table begins after the 2016 real estate separation.</p><a href="#xlf-dividend-adjusted-return">See total returns with reinvestment →</a></section>
}
function Entry({active=true}){
 const [entry,change]=useState('2007-06-01')
 const records=useMemo(()=>daily.filter(r=>r.date>=entry),[entry])
 if(!active)return null
 const controls=<section className="tq-content entry"><h3>How long did it take to get $10,000 back?</h3>
 <p>Change the purchase date to see when reinvestment first brought the balance back to $10,000 after it fell below the starting value.</p>
 <div className="tq-tools"><label>Buy date <input type="date" value={entry} min={daily[0].date} max={daily.at(-2).date} onChange={e=>change(e.target.value)}/></label>
 <div className="tq-switch">{[['2007-06-01','2007 peak'],['2009-03-06','2009 low'],['2020-02-19','COVID shock'],['2023-03-08','Bank stress']].map(([d,s])=><button key={d} aria-pressed={entry===d} onClick={()=>change(d)}>{s}</button>)}</div></div>
</section>
 if(!entry||entry<daily[0].date||records.length<2)return <>{controls}<p>Choose an entry date in the available history. <button onClick={()=>change('2007-06-01')}>Reset</button></p></>
 const begin=records[0]
 const result=['xlf','price'].map(key=>{
  const bottom=records.reduce((a,b)=>a[key]<b[key]?a:b)
  const low=records.findIndex(r=>r[key]<begin[key])
  const recovered=low<0?null:records.find((r,i)=>i>low&&r[key]>=begin[key])
  return {key,lowest:bottom[key]/begin[key]*10000,day:bottom.date,below:low>=0,back:recovered?.date}
 })
 return <>{controls}<section className="tq-content entry">
 <Curve key={entry} records={records} keys={['xlf','price']} labels={['Reinvested','Price only']}/>
 <div className="tq-scroll"><table className="tq-table"><caption>Purchase at the {date(begin.date)} close · Through {date(through)}</caption><thead><tr><th>Basis</th><th>Low balance</th><th>Low date</th><th>First break-even</th><th>Days from purchase</th></tr></thead><tbody>{result.map((r,i)=><tr key={i}><th>{i?'Price only':'Reinvested'}</th><td>{cash(r.lowest)}</td><td>{date(r.day)}</td><td>{r.back?date(r.back):r.below?'Still below':'Never below'}</td><td>{r.back?fmt(days(r.back,begin.date),0):'—'}</td></tr>)}</tbody></table></div>
 <p className="tq-note">{result.every(s=>s.back)?'Reinvestment moved the first break-even date forward by '+fmt(days(result[1].back,result[0].back),0)+' calendar days. ':''}The low covers the entire period and can occur after the first recovery. Price alone excludes dividend cash. It assumes no separate cash balance.</p></section></>
}
const sessions=portfolioDays(shared,['xlf','kre','spy'],data.rates,'2026-12-23')
const Strategy=createPortfolioLab({Fan,sessions,names:['XLF','KRE','SPY','Cash'],History:Entry,source:<>XLF, KRE and SPY use daily total returns on common sessions starting {date(shared[0].date)}.</>})
function Metrics(){
 const [range,set]=useState('1Y')
 return <MarketRiskPanel points={points} range={range} setRange={set} ranges={pairRanges} ytd={true} asset="XLF" prefix="xlf" basis="total" page={slug} treasuryThrough={treasury.at(-1)[0]} source={<p>Daily adjusted closing prices include distributions.</p>} comparison={<a href="#xlf-compare">Compare against SPY and bank ETFs →</a>} note="Annualized measures use 252 trading days and three-month Treasury yields."/>
}

const sorted=methods.slice(0,-1)
const end=sorted.reduce((v,r)=>v*(1+r.total_return/100),10000)
const benchmark=yearly(SPY)
const spyEnd=benchmark.slice(0,-1).reduce((v,r)=>v*(1+r.total_return/100),10000)
const mix=sorted.map((r,i)=>r.total_return-benchmark[i].total_return)
const wins=mix.filter(v=>v>0).length
const windowWins=sorted.slice(9).map((_,i)=>{
 const roll=a=>a.slice(i,i+10).reduce((x,r)=>x*(1+r.total_return/100),1)
 return [1999+i,roll(sorted),roll(benchmark)]
})
const maxGap=windowWins.filter(w=>w[1]>w[2]).length
const chartRange=selectPairRange(shared,'5Y')
const chartCompare={from:chartRange[0].date,...compareAssets(chartRange,['xlf','spy','kbe','kre'],chartRange[0].date,through,10000)}
function Research({plain}){
 return <section className="tq-library analysis" id="xlf-recovery-study">
 <div className="kicker">XLF / Historical study</div><h2>One crash, two recovery dates</h2>
 <p>Someone who put $10,000 into XLF on June 1, 2007 had <b>$1,731</b> left at the March 6, 2009 close, even after reinvesting distributions. Getting back to the original investment required a gain of about 478% from that low.</p>
 <figure id={plain?"xlf-drawdown":undefined}><img loading="lazy" src={crisisImage} width="1200" height="630" className="storyimage" alt="XLF first recovered on July 5, 2017 with reinvested distributions and December 17, 2019 on price alone."/>
 <figcaption id={plain?"xlf-recovery":undefined}>A $10,000 XLF purchase at the June 2007 high reached break-even on July 5, 2017 with dividends reinvested and on December 17, 2019 using price alone.</figcaption></figure>
 <ChartEmbedAction asset="XLF" chart="study"/>
 <p>The first break-even was close. On July 5, 2017, the reinvested position cleared $10,000 by less than a dollar. At the same close the price-only position was worth {cash(10000*25.07/30.88546)}. It took another 895 calendar days for the share price to catch up to its old high.</p>
 <p>A price chart leaves out the extra shares bought with each distribution. An investor who took the dividends as cash would still own that cash if it had been saved. Neither line accounts for taxes, trading costs or inflation.</p>
 <div className="xbuttons">{!plain&&<a className="xb" href="#xlf-crisis-test" onClick={()=>window.dispatchEvent(new Event('show-crisis'))}>Test your purchase date →</a>}<a download="XLF-financial-crisis.png" href={crisisImage}>Download cream chart ↓</a></div>
 <h2>How often did XLF beat SPY over a decade?</h2>
 <p>Financials beat SPY in {wins} of 27 complete calendar years. Over the {windowWins.length} overlapping ten-year periods ending each December from 2008 through 2025, XLF finished ahead in <b>{maxGap} of {windowWins.length}</b>. The starting year changes how much of the financial crisis a buyer experienced.</p>
 <p>With dividends reinvested, $10,000 at the end of 1998 became <strong>{cash(end)} in XLF</strong> versus <strong>{cash(spyEnd)} in SPY</strong> at the end of 2025. In December 1998 purchasing power, the XLF balance was worth {cash(end*cpi['1998-12']/cpi['2025-12'])}.</p>
 <details><summary>See all 18 ten-year periods</summary><div className="tq-content tq-scroll"><table className="tq-table"><caption>Annualized total returns, measured at calendar year-end</caption><thead><tr><th>Years</th><th>XLF</th><th>SPY</th><th>Lead</th></tr></thead><tbody>{windowWins.map(([y,a,b])=><tr key={y}><th>{y}–{y+9}</th><td>{pct(100*(a**.1-1))}</td><td>{pct(100*(b**.1-1))}</td><td>{fmt(100*(a**.1-b**.1))} pts</td></tr>)}</tbody></table></div></details>
 <p>These windows overlap. Adjacent rows share nine years of data. The original financial sector also held real estate companies that moved out in 2016. A backtest using today’s 77 stocks would miss that change.</p>
 <Reference {...{plain,methods,real,stocks,rows,data,date,compare:chartCompare}}/>
 <h2>XLF questions and data</h2>
 <details><summary>Is XLF a bank ETF?</summary><p>Banks represented 24.50% on December 22. Financial services represented 33.90% and capital markets 24.34%. The <a href="#xlf-compare">comparison</a> includes KBE and KRE for narrower bank exposure.</p></details>
 <details><summary>Why do the risk and drawdown tabs give different losses?</summary><p>Risk uses reinvested distributions over your chosen interval. Drawdown follows split-adjusted prices from their prior closing highs, even when that high was before the selected chart window. The 2007–09 losses were 82.69% with reinvestment and 83.75% on price alone.</p></details>
 <details><summary>What changed in 2016?</summary><p>As real estate became a separate sector, XLF distributed shares of the real estate ETF XLRE. Our price series follows the provider’s adjustment for that event. We do not add the distribution a second time. <a href="https://www.ssga.com/library-content/products/fund-docs/etfs/us/tax-documents/US-Form-8937-XLF-Signed-New.pdf">State Street corporate action disclosure ↗</a></p></details>
 <details><summary>What period and data sources are used?</summary>
 <p>Daily XLF closes begin December 22, 1998. Full years start in 1999. The final 2026 period ends on December 22, except for real returns, which stop at November 30. Annual returns compare the final trading closes of successive years. Calculations use unrounded returns before display.</p>
 <p><a href={source}>State Street</a> supplies holdings, industry allocations, NAV, fees and fund details as of December 22, 2026. <a href={prices}>Yahoo Finance</a> supplies price, adjusted close and distribution history through December 21. The last session uses <a href="https://stockanalysis.com/etf/xlf/history/">Stock Analysis</a> closing prices and trading data. State Street also reports XLF closing at $55.25. Prices can differ across sources and data revisions can shift break-even dates.</p>
 <p>Other sources include <a href="https://fred.stlouisfed.org/series/CPIAUCNS">CPI-U, unadjusted</a> and <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yields</a> via FRED. Past performance does not predict future results.</p></details>
 <nav><a href={annualCsv} download="XLF-annual-returns.csv">Annual data ↓</a><a href={holdings}>Fund holdings ↓</a><a href="/spy-return-drawdown-recovery/">SPY research ↗</a><a href="#xlf-return-measures">Back to tools ↑</a></nav>
 </section>
}
const common={prefix:'xlf',name:'XLF',shortName:'XLF',risk,downloads:declineDownloads('XLF',slug),basis:<p>Daily split-adjusted price closes, excluding dividends. <a href="#xlf-recovery-study">Compare the two recovery dates →</a></p>}
const download=<div className="xbuttons"><a href={annualCsv} download="XLF-returns.csv">Download annual returns ↓</a></div>
function Board(){
 const panels={
  holdings:<Holdings/>,
  'price-return':<PriceReturns config={config} annual={annual(methods)} benchmark={annual(benchmark)} methods={methods} downloads={null}/>,
  'dividend-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={download}/>,
  'inflation-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="real" downloads={download}/>,
  'strategy-lab':<Strategy/>,'trading-lab':<TradingLab symbol="XLF" rows={rows} source={prices} rangeCsv={rangeCsv}/>,
  compare:<Compare Curve={Curve} palette={palette}/>,risk:<Metrics/>,calculator:<PurchaseCalculator data={daily} keys={['xlf','spy']} link="#xlf-compare" action="Compare financials with bank ETFs →"/>,
  drawdown:<IndexDrawdown {...common}/>,recovery:<IndexRecovery {...common}/>
 }
 return <><div className="tq-lab-intro linkbar"><a className="xstudy" href="#xlf-recovery-study"><strong>2007 peak study</strong> Dividends cut the wait to break even by 895 days <span>See chart →</span></a><div><a href="#xlf-custom-backtest" onClick={()=>window.dispatchEvent(new Event('show-backtest'))}>Backtest a portfolio</a> · <a href="#xlf-trading-lab">Trading Lab</a> · <a href="#related-research">Related research</a> · <a href="#xlf-monte-carlo">Monte Carlo</a> · <a href="#xlf-calculator">Investment calculator</a> · <a href="#xlf-drawdown">Drawdowns</a> · <a href="#xlf-chart-data">Chart data</a></div></div>
 <ResearchBoard Menu={Menu} symbol="XLF" compare="Add up to four ETFs" panels={panels} videoCount={0} videos={()=><Payouts/>}/>
 </>
}

// Share the actual chart components with the three interactive iframe routes.
export function xlfEmbed(id){
 const panel=id==='price'?<Intro/>:id==='dividends'?
   <AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={null}/>:
   <IndexDrawdown {...common} downloads={null}/>
 return <div id="board" className="xlf-embed"><div id="intro">{panel}</div></div>
}

function RelatedResearch(){
 return <section className="tq-library" id="related-research" aria-label="Related XLF research">
   <h2>Related stocks, ETFs and indexes</h2>
   <div className="industry-links">
     <nav aria-label="Related stocks">
       <h3>Stocks</h3>
       <a href="/look-berkshire-hathaway-stock-brk-b-berkshire-hathaway-performance-vs-sp-500/">BRK.B · Berkshire Hathaway</a>
       <a href="/jpm-stock-returns/">JPM · JPMorgan Chase</a>
       <a href="/v-stock-price-returns-risk-backtests/">V · Visa</a>
       <a href="/gs-stock-returns/">GS · Goldman Sachs</a>
       <a href="/ms-stock-returns/">MS · Morgan Stanley</a>
       <a href="/research/jpm-vs-gs-earnings-analysis/">JPM vs. GS · Earnings</a>
     </nav>
     <RelatedMarkets/>
   </div>
 </section>
}

export default function XlfPage(){
 // The initial render keeps the tables, chart images and anchors available without JavaScript.
 const [plain,setPlain]=useState(true)
 useEffect(()=>setPlain(false),[])
 return <main className="tni-annual-page xlf-page">
  <div><article id="article">
   <section style={{marginBottom:30}}>
    <h1 className="tni-sp500-research-title">{title}</h1>
    <div className="xlf-dates">Research updated <time dateTime="2026-12-23">Dec 23, 2026</time> · Market data through <time dateTime={through}>{date(through)}</time></div>
    <div id="intro" className="tq-intro"><Intro/></div>
    <p className="xlf-author">Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
   </section>
   <div id="board">
    {plain?<nav id="xlf-return-measures" className="linkbar" aria-label="XLF research contents">
      <a href="#xlf-recovery-study">2007 recovery</a><a href="#xlf-chart-data">Chart data</a>
      <a href="#xlf-holdings">Holdings</a><a href="#xlf-price-return">Annual returns</a>
      <a href="#xlf-monte-carlo">Monte Carlo</a><a href="#related-research">Related research</a>
    </nav>:<Board/>}
    <Research plain={plain}/>
    <RelatedResearch/>
    <ResearchShareButtons title={title} symbol="XLF" researchType="annual"/>
    <ArticleAuthorBio/>
   </div>
  </article></div>
 </main>
}

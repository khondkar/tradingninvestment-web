import {utilitiesStudy} from './study/utilities.mjs'
import PortfolioStories from './study/PortfolioStories'
import {portfolioRevision} from './study/portfolioMeta.mjs'
import {RecoveryTable,Income,QuickAnswers,RollingLead,OverviewLink} from './study/Utilities.jsx'
import Fundamentals from './Fundamentals'
import makeCompare from './Compare.jsx'
import Reference from './Reference'
import {useState,useMemo,useEffect} from 'react'
import {sectors as publications,entries} from './catalog'
import {sectorHistory} from './series.mjs'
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
import Menu from '../xlf/Menu'
import Chart from '../xlf/Fan.jsx'
import RelatedMarkets from '../RelatedMarkets'
import '../../templates/AnnualReturnsResearch.css'
import '../../components/research/SoxlHoldings.css'
import '../IndustryReturnsPage.css'
import '../../components/research/TqqqSections.css'
import '../../components/research/DowReturnSections.css'
import '../xlf/xlf.css'

const stockLinks={
 META:['meta-stock-price-returns-risk-backtests','Meta Platforms'],
 AAPL:['aapl-stock-yearly-return','Apple'],MSFT:['msft-stock-returns','Microsoft'],NVDA:['nvda-returns','NVIDIA'],
 AMZN:['amzn-stock-returns','Amazon'],TSLA:['tsla-stock-returns','Tesla'],GOOGL:['googl-stock-returns','Alphabet'],
 NKE:['nke-stock-returns','Nike'],JNJ:['jnj-stock-returns','Johnson & Johnson'],
 ...Object.fromEntries(Object.entries({AVGO:'Broadcom',MU:'Micron',CSCO:'Cisco',HD:'Home Depot',WMT:'Walmart',BA:'Boeing',CAT:'Caterpillar',CVX:'Chevron',KO:'Coca-Cola',UNH:'UnitedHealth',DIS:'Disney'}).map(([ticker,label])=>[ticker,[ticker.toLowerCase()+'-stock-price-returns-risk-backtests',label]])),
 XLF:['xlf-stock-price-return-holdings-and-backtests','Financials'],
 ...Object.fromEntries(publications.map(p=>[p.symbol,[p.slug,p.name.split(' Select Sector')[0]]]))
}
export function makeStudy(data, dashboard){
const utility=data.profile.symbol==='XLU'?utilitiesStudy(data):null
const guided=['XLC','XLU'].includes(data.profile.symbol)
const {symbol,key,sector,source,holdings,peers,study,nav,fee,inception,aum,industries,volume}=data.profile
const publication=publications.find(p=>p.symbol===symbol)
const {name,title,slug,image:crisisImage,imageAlt}=publication
const {charts:{mc,sample,checkpoints,lab},notes}=entries.find(e=>e.publication.symbol===symbol)
const {hook,allocation,question,answer,recovery}=notes
// Show live articles only, falling back to stocks while the remaining sectors are released.
const links=[...new Set([...notes.links,'XLF','XLK','XLE','CVX','CAT','HD','WMT','JNJ','MSFT'])].filter(t=>t!==symbol&&stockLinks[t]).slice(0,6)
const {daily,shared,labels,keys}=sectorHistory(data)
const Compare=makeCompare(data)
const prices='https://finance.yahoo.com/quote/'+symbol+'/history/'
const {SPY,stocks}=data
const fund=data[symbol], startYear=Number(fund[0][0].slice(0,4))+1
const windowYears=2026-startYear>=10?10:5
const weight=n=>stocks.slice(0,n).reduce((sum,r)=>sum+r.weight,0)
const leaders=symbol==='XLC'?3:2
const leadingNames=stocks.slice(0,leaders).map(r=>r.ticker).join(' + ')
const payments=data.dist.filter(([d])=>d.startsWith('2026')).reduce((v,[,cash])=>v+cash,0)
const colors=['#0d5480','#078674','#5286b6','#b68a40','#8662a8','#4c7168','#b14f35','#375075','#71978e','#896438','#36597f','#786086','#5b8150','#79684b','#72899b','#576685']
const sectors=industries.map(([name,w],i)=>[name,w,colors[i%colors.length]])
const through=fund.at(-1)[0], fmt=(n,dp=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp})
const cash=(n,dp=0)=>'$'+fmt(n,dp), pct=n=>(n>0?'+':'')+fmt(n)+'%',tone=n=>n>0?'tq-up':n<0?'tq-down':'',days=(b,a)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const rows=fund.map(([d,c])=>[d,c])
const rangeCsv='Date,Open,High,Low,Close\n'+fund.map(([d,c],i)=>[d,...data.ohlc[i],c].join(',')).join('\n')
const {risk}=priceHistory(rangeCsv,{fullPrecision:true})
const yearly=arr=>{
 let m=new Map(arr.map(r=>[r[0].slice(0,4),r]))
 return Array.from({length:2027-startYear},(_,i)=>{
   const year=startYear+i, end=m.get(String(year)), start=m.get(String(year-1))
   return {year,price_return:100*(end[1]/start[1]-1),total_return:100*(end[2]/start[2]-1),is_ytd:year===2026,data_through:end[0]}
 })
}
const methods=yearly(fund)
const real=methods.map(r=>{
 const y=r.year, key=y+(r.is_ytd?'-11':'-12'),end=fund.findLast(a=>a[0].startsWith(key)),base=fund.findLast(a=>a[0].startsWith((y-1)+'-12'))
 const factor=cpi[key]/cpi[(y-1)+'-12']
 return {year:y,partial:r.is_ytd,date:end[0],real:100*(end[2]/base[2]/factor-1),realPrice:100*(end[1]/base[1]/factor-1),inflation:100*(factor-1)}
})
// The final price and total return are complete. The real series still awaits December CPI.
const nominalMethods=symbol==='XLU'?methods.map(row=>({...row,is_ytd:false})):methods
const annual=arr=>{
 const data=(symbol==='XLU'?arr:arr.slice(0,-1)).map(m=>({year:m.year,value:m.price_return}))
 const ranked=[...data].sort((a,b)=>a.value-b.value)
 return {data,current_year:{year:2026,return_pct:arr.at(-1).price_return,through_date:through},summary:{best_year:ranked.at(-1),worst_year:ranked[0],start_year:startYear,end_year:data.at(-1).year}}
}
const csv=lines=>'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))
const annualCsv=csv([['Year','Price %','Total %','Real total %','Through','Real through'],...methods.map((r,i)=>[r.year,r.price_return.toFixed(4),r.total_return.toFixed(4),real[i].real.toFixed(4),r.data_through,real[i].date])])
const config={symbol,shortName:symbol,slug,name,categories:['etf'],startYear,csvPath:annualCsv}
const treasury=parseTreasury(data.rates),points=riskSeries(daily,key,treasury)
const [open,high,low]=data.ohlc.at(-1)
const series={symbol,rows,through,open,high,low,volume}
const dollarPeak=Math.max(...fund.map(r=>r[2]))
function Switch({items,value,set}){
 return <div className="tq-switch">{items.map(v=><button key={v} type="button" aria-pressed={value===v} onClick={()=>set(v)}>{v}</button>)}</div>
}
function Intro(){
 return <><ArticlePrice source={guided?{url:prices,label:'Yahoo Finance'}:undefined} detailed={!!dashboard} series={series} symbol={symbol} showAll>
 <div><dt><a href={'#'+key+'-dividend-adjusted-return'}>{utility?'2026':'YTD'} total return</a></dt><dd>{pct(methods.at(-1).total_return)}</dd></div>
 <div><dt><a href={'#'+key+'-risk'}>From peak (total)</a></dt><dd>{pct(100*(fund.at(-1)[2]/dollarPeak-1))}</dd></div>
 </ArticlePrice>
 {!dashboard&&<><details className="tq-facts"><summary>Net asset value {nav} · Gross fee {fee} · {cash(aum,2)} billion in assets · Fund details</summary>
 <p><a href={source}>State Street</a> launched the {name} on {inception}. It seeks to track the {sector} Select Sector Index before expenses. On December 22, 2026, the fund closed at {cash(fund.at(-1)[1],2)} against a net asset value of {nav}. At a constant balance of $10,000, a {fee} expense ratio costs about {cash(100*parseFloat(fee))} a year.</p></details>
 <div className="tq-actions"><strong>{hook}</strong><MarketTools ticker={symbol}/></div></>}</>
}
function Spark({values}){
 const lo=Math.min(...values),hi=Math.max(...values),pts=values.map((v,i)=>[i*160/(values.length-1),42-38*(v-lo)/(hi-lo||1)].join(',')).join(' ')
 return <svg className={'tq-trace '+tone(values.at(-1)-values[0])} viewBox="0 0 160 46" aria-hidden="true" preserveAspectRatio="none"><path d={'M0 46 L'+pts+' L160 46 Z'} fill="currentColor" opacity=".1"/><polyline points={pts} stroke="currentColor" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke"/></svg>
}
function StockRow({r,amount}){
 const [open,show]=useState(false)
 const q=r.quotes,prev=q.at(-2),close=q.at(-1),diff=close-prev
 return <><tr><th scope="row"><button type="button" onClick={()=>show(!open)} aria-expanded={open}><span>{open?'−':'+'}</span><strong>{r.ticker}</strong><small>{r.name}</small></button></th>
 <td>{fmt(r.weight)}%<i style={{width:(100*r.weight/stocks[0].weight)+'%'}}/></td>
 <td className="tq-history"><Spark values={q}/></td><td className="tq-prior">{cash(prev,2)}</td><td><b>{cash(close,2)}</b></td><td className={'tq-day-usd '+tone(diff)}>{diff<0?'−':'+'}{cash(Math.abs(diff),2)}</td><td className={tone(diff)}>{pct(100*diff/prev)}</td></tr>
 {open&&<tr className="tq-detail"><td colSpan={7}><b>{r.name}</b> · {fmt(r.shares,0)} shares held by {symbol} · {cash(amount*r.weight/100,2)} of your {cash(amount)}<div className="tq-wide"><Spark values={q}/></div>
 {date(r.start)} – {date(through)} · {cash(q[0],2)} to {cash(close,2)} ({pct((close/q[0]-1)*100)}) · <a href={'https://stockanalysis.com/stocks/'+r.ticker.toLowerCase()+'/history/'}>Price history ↗</a></td></tr>}</>
}
function Holdings({edit}){
 const [mode,setMode]=useState('Top 10'),[local,setLocal]=useState('10000'),[search,find]=useState('')
 const amount=edit?.raw??local,change=edit?.update??setLocal
 const dollars=Math.max(0,Math.min(+amount,1e9)),part=w=>cash(dollars*w/100,2)
 const filtered=stocks.filter(r=>(r.ticker+' '+r.name).toLowerCase().includes(search.trim().toLowerCase()))
 return <section id={key+(dashboard?'-holding-details':'-holdings')} className="tq-content"><div className="tq-heading"><h2>{symbol} holdings</h2><a href={holdings}>State Street · {date(data.profile.holdDate??through)} ↗</a></div>
 <p className="tq-muted">{leadingNames} account for <b>{fmt(weight(leaders))}%</b> of the fund. The ten largest positions make up <b>{fmt(weight(10))}%</b>. {allocation}</p>
 <div className="look"><div><label>Investment ($) <input type="number" min="0" max="1000000000" value={amount} onChange={e=>change(e.target.value)}/></label>
 <span><b>{part(sectors[0][1])}</b> in {sectors[0][0]}</span><span><b>{part(weight(leaders))}</b> in {leadingNames}</span><span><b>{part(stocks[0].weight)}</b> in {stocks[0].ticker}</span></div>
 <div className="mixstrip">{sectors.map(([name,w,col])=><button key={name} title={name+' · '+w+'% · '+part(w)} aria-label={name+' '+w+'%, show industries'} onClick={()=>setMode('Industries')} style={{width:w+'%',background:col}}/>)}</div>
 <div className="mixkeys">{sectors.map(([name,w,col])=><span key={name}><i style={{background:col}}/>{name} {w}%</span>)}</div></div>
 <div className="tq-tools"><Switch items={['Top 10','All stocks ('+stocks.length+')','Industries']} value={mode} set={setMode}/>{mode.startsWith('All')?<input placeholder="Ticker or company" type="search" value={search} onChange={e=>find(e.target.value)} aria-label="Search holdings"/>:<a download={symbol+'-holdings.csv'} href={csv([['Ticker','Company','Weight %','Fund shares','Exposure USD'],...stocks.map(s=>[s.ticker,s.name,s.weight,s.shares,(dollars*s.weight/100).toFixed(2)])])}>↓ CSV</a>}</div>
 {mode==='Top 10'?<><div className="tq-scroll"><table className="tq-table tq-leaders"><caption>Top 10 stocks by weight · Closing prices, {date(fund.at(-2)[0])} – {date(through)}</caption><thead><tr><th>Stock</th><th>Weight</th><th className="tq-history">21 closes</th><th className="tq-prior">Previous</th><th>Close</th><th className="tq-day-usd">Day $</th><th>Day %</th></tr></thead><tbody>{stocks.slice(0,10).map(s=><StockRow key={s.ticker} r={s} amount={dollars}/>)}</tbody></table></div>
 <p className="tq-muted">Select a stock to see its share count, recent price history and your estimated exposure. Weights change daily. The stock list excludes cash, futures and contingent rights.</p></>:<div className="tq-scroll tq-long"><table className="tq-table"><caption>Estimated allocation of {cash(dollars,2)} at the published weights</caption><thead><tr><th>{mode==='Industries'?'Industry':'Company'}</th><th>Weight</th><th>Exposure</th></tr></thead>
 <tbody>{mode==='Industries'?sectors.map(([name,w,col])=><tr key={name}><th><i className="dot" style={{background:col}}/>{name}</th><td>{fmt(w)}%</td><td>{part(w)}</td></tr>):filtered.map(r=><tr key={r.ticker}><th>{r.ticker}<small>{r.name}</small></th><td>{fmt(r.weight)}%</td><td>{part(r.weight)}</td></tr>)}</tbody></table>{mode!=='Industries'&&!filtered.length&&<p>No holdings matched your search.</p>}</div>}
 </section>
}

const palette=['#067867','#3066a6','#975319','#734899','#b12f50','#097d99','#51651a']
function Curve({records,keys,labels,loss=false,amount=10000}){
 const [cursor,pick]=useState(null)
 const idx=Math.min(cursor??records.length-1,records.length-1)
 const lines=useMemo(()=>keys.map(k=>{
 let peak=records[0][k]
 return records.map(r=>{peak=Math.max(peak,r[k]);return loss?(r[k]/peak-1)*100:amount*r[k]/records[0][k]})
 }),[records,loss,keys.join(),amount])
 const max=loss?0:Math.max(...lines.flat()),min=loss?Math.min(-1,...lines.flat()):0
 const [compact,setCompact]=useState(()=>typeof window!=='undefined'&&window.innerWidth<660)
 useEffect(()=>{const mq=window.matchMedia('(max-width:659px)');const update=()=>setCompact(mq.matches);mq.addEventListener('change',update);return ()=>mq.removeEventListener('change',update)},[])
 const W=compact?445:875,L=compact?76:88,R=W-15,B=compact?219:276
 const x=i=>L+i*(R-L)/(records.length-1),y=n=>18+(B-18)*(max-n)/(max-min),label=v=>loss?fmt(v,1)+'%':cash(v,amount%1||amount<100?2:0)
 const paths=useMemo(()=>lines.map(row=>row.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')),[lines,compact])
 return <div className="curve"><div className="readout"><strong>{date(records[idx].date)}</strong>{keys.map((k,i)=><span style={{color:palette[i]}} key={k}>{labels[i]} <b>{label(lines[i][idx])}</b></span>)}</div>
 <svg role="img" aria-label={labels.join(' and ')+(loss?' daily drawdowns':' growth of '+cash(amount,amount%1?2:0))} viewBox={'0 0 '+W+' '+(B+40)} onPointerLeave={e=>{if(e.pointerType==='mouse')pick(null)}} onPointerMove={e=>{let b=e.currentTarget.getBoundingClientRect();pick(Math.round(Math.max(0,Math.min(1,((e.clientX-b.left)/b.width*W-L)/(R-L)))*(records.length-1)))}}>
 {[0,.25,.5,.75,1].map(f=>{let n=min+(max-min)*f;return <g key={f}><text x={L-9} y={y(n)+5} fontSize="15" textAnchor="end" fill="#425969">{!loss&&Math.abs(n)>99999?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:1}).format(n):label(n)}</text><line x1={L} x2={R} y1={y(n)} y2={y(n)} stroke={guided?'#dfe3e8':'#dfd8c7'}/></g>})}
 {!loss&&<line x1={L} x2={R} y1={y(amount)} y2={y(amount)} stroke="#507281" strokeDasharray="4 5"/>}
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
 return <section className="tq-content" id={key+'-video'}><h2>{symbol} distributions</h2>
 <p>The four 2026 distributions through {date(through)} sum to <b>{cash(payments,utility?6:3)} per share</b>. This example takes the cash instead of buying more shares.</p>
 <div className="tq-inputs"><label>Shares held<input type="number" min="0" value={shares} onChange={e=>set(e.target.value)}/></label></div>
 <div className="tq-scroll"><table className="tq-table"><caption>Quarterly cash payments · 2026</caption><thead><tr><th>Ex-dividend date</th><th>Per share</th><th>Your cash</th></tr></thead><tbody>{byyear[0][1].map(([d,v])=><tr key={d}><th>{date(d)}</th><td>{cash(v,utility?6:3)}</td><td>{cash(v*count,2)}</td></tr>)}</tbody></table></div>
 <p className="tq-note">With {fmt(count,2)} shares held for all four payments, you would have received <b>{cash(count*payments,2)}</b> before tax. Reinvesting the payments changes the number of shares you hold.</p>
 <div className="tq-scroll"><table className="tq-table"><caption>Recent distributions at a fixed share count</caption><thead><tr><th>Year</th><th>Payments</th><th>Per share</th><th>Cash received</th></tr></thead><tbody>{byyear.slice(0,10).map(([y,r])=>{const v=r.reduce((a,b)=>a+b[1],0);return <tr key={y}><th>{y}</th><td>{r.length}</td><td>{cash(v,utility?6:3)}</td><td>{cash(v*count,2)}</td></tr>})}</tbody></table></div>
 <p className="tq-muted">{utility?'State Street distributions, shown to six decimal places.':'Yahoo Finance distribution history, rounded to the nearest tenth of a cent.'} The first year may include only a partial year of payments.</p><a href={'#'+key+'-dividend-adjusted-return'}>See total returns with reinvestment →</a></section>
}
function Entry({active=true}){
 const [entry,change]=useState(()=>{
  if(!guided||typeof location==='undefined')return study.peak
  const date=new URLSearchParams(location.search).get('purchase')
  return date&&daily.slice(0,-1).some(r=>r.date===date)?date:study.peak
 })
 const records=useMemo(()=>daily.filter(r=>r.date>=entry),[entry])
 if(!active)return null
 const controls=<section className="tq-content entry"><h3>How long did it take to get $10,000 back?</h3>
 <p>Change the purchase date to see when reinvestment first brought the balance back to $10,000 after it fell below the starting value.</p>
 <div className="tq-tools"><label>Buy date <input type="date" value={entry} min={daily[0].date} max={daily.at(-2).date} onChange={e=>change(e.target.value)}/></label>
 <div className="tq-switch">{[[study.peak,'Study peak'],[study.low,'Study low'],['2020-02-19','COVID shock'],['2022-01-03','2022 open']].map(([d,s])=><button key={d} aria-pressed={entry===d} onClick={()=>change(d)}>{s}</button>)}</div></div>
</section>
 if(!entry||entry<daily[0].date||records.length<2)return <>{controls}<p>Choose an entry date in the available history. <button onClick={()=>change(study.peak)}>Reset</button></p></>
 const begin=records[0]
 const result=[key,'price'].map(key=>{
  const bottom=records.reduce((a,b)=>a[key]<b[key]?a:b)
  const low=records.findIndex(r=>r[key]<begin[key])
  const recovered=low<0?null:records.find((r,i)=>i>low&&r[key]>=begin[key])
  return {key,lowest:bottom[key]/begin[key]*10000,day:bottom.date,below:low>=0,back:recovered?.date}
 })
 return <>{controls}<section className="tq-content entry">
 <Curve key={entry} records={records} keys={[key,'price']} labels={['Reinvested','Price only']}/>
 <div className="tq-scroll"><table className="tq-table"><caption>Purchase at the {date(begin.date)} close · Through {date(through)}</caption><thead><tr><th>Basis</th><th>Low balance</th><th>Low date</th><th>First break-even</th><th>Days from purchase</th></tr></thead><tbody>{result.map((r,i)=><tr key={i}><th>{i?'Price only':'Reinvested'}</th><td>{cash(r.lowest)}</td><td>{date(r.day)}</td><td>{r.back?date(r.back):r.below?'Still below':'Never below'}</td><td>{r.back?fmt(days(r.back,begin.date),0):'—'}</td></tr>)}</tbody></table></div>
 <p className="tq-note">{result.every(s=>s.back)?'Reinvestment moved the first break-even date forward by '+fmt(days(result[1].back,result[0].back),0)+' calendar days. ':''}The low covers the entire period and can occur after the first recovery. Price alone excludes dividend cash. It assumes no separate cash balance.</p></section></>
}
const sessions=portfolioDays(shared,keys,data.rates,data.profile.nextSession??'2026-12-23')
function Fan(props){return <Chart {...props} profile={{symbol,sector,slug,mc,sample,labels}}/>}
const Strategy=createPortfolioLab({Fan,sessions,indexSeries:dashboard?{symbol,levels:fund.map(([date,,value])=>[date,value])}:undefined,names:labels,History:Entry,sampleNote:sample,source:<>{symbol}, {peers[1]} and SPY use daily total returns on common sessions starting {date(shared[0].date)}.</>})
function Metrics(){
 const [range,set]=useState('1Y')
 return <MarketRiskPanel points={points} range={range} setRange={set} ranges={pairRanges} ytd={true} asset={symbol} prefix={key} basis="total" page={slug} treasuryThrough={treasury.at(-1)[0]} source={<p>Daily adjusted closing prices include distributions.</p>} comparison={<a href={'#'+key+'-compare'}>Compare against SPY, {peers.join(' and ')} →</a>} note="Annualized measures use 252 trading days and three-month Treasury yields."/>
}

const sorted=utility?methods:methods.slice(0,-1)
const end=sorted.reduce((v,r)=>v*(1+r.total_return/100),10000)
const benchmark=yearly(SPY)
const spyEnd=(utility?benchmark:benchmark.slice(0,-1)).reduce((v,r)=>v*(1+r.total_return/100),10000)
const mix=sorted.map((r,i)=>r.total_return-benchmark[i].total_return)
const wins=mix.filter(v=>v>0).length
const windowWins=sorted.slice(windowYears-1).map((_,i)=>{
 const roll=a=>a.slice(i,i+windowYears).reduce((x,r)=>x*(1+r.total_return/100),1)
 return [startYear+i,roll(sorted),roll(benchmark)]
})
const maxGap=windowWins.filter(w=>w[1]>w[2]).length
const chartRange=selectPairRange(shared,'5Y')
const chartCompare={from:chartRange[0].date,...compareAssets(chartRange,[key,'spy',...peers.map(p=>p.toLowerCase())],chartRange[0].date,through,10000)}
function Research({plain}){
 const {episodes=[],start:fromYear,end:toYear,total,spy}=studyView?.summary??{}
 const [a,b]=episodes
 const month=d=>new Date(d+'T12:00:00Z').toLocaleString('en-US',{year:'numeric',month:'long',timeZone:'UTC'})
 return <section className="tq-library analysis" id={key+'-recovery-study'}>
 <div className="kicker">{symbol} / Historical study</div><h2>{utility?'When did $10,000 in XLU break even after the 2007 peak?':dashboard?'How quickly did '+symbol+' recover from the '+study.peak.slice(0,4)+' peak?':"One crash, two recovery dates"}</h2>
 {utility&&<p data-tni-finding="">Reinvesting dividends brought the balance back to $10,000 on <strong>{date(study.total)}</strong>. Saving the dividends in cash took {utility.days} more days. The shares alone took {study.lag} more days.</p>}
 <p id={plain&&guided?key+'-crisis-test':undefined}>For a $10,000 investment in {symbol} at the {date(study.peak)} close, the low on {date(study.low)} left just <b>{cash(study.balance)}</b> with dividends reinvested. Recovering from that balance required a gain of {fmt(100*(10000/study.balance-1),1)}%.</p>
 <figure id={plain?key+'-drawdown':undefined}><img loading="lazy" src={crisisImage} width="1200" height="630" className="storyimage" alt={imageAlt} aria-details={utility?'xlu-three-paths':dashboard?key+"-recovery-values":undefined}/>
 <figcaption id={plain?key+'-recovery':undefined}>{utility?<>The dashed line marks the original $10,000. Each dot marks the first close at or above that amount after the decline.</>:dashboard?<>The first close back above $10,000 came on {date(study.total)} with dividends reinvested and on {date(study.price)} for the original shares. <a href={'#'+key+'-recovery-values'}>See both balances at each date →</a></>:imageAlt}</figcaption></figure>
 <ChartEmbedAction asset={symbol} chart="study"/>
 {utility?<RecoveryTable data={data} study={utility} date={date} cash={cash}/>:null}
 {!utility&&<p>{recovery} At the first reinvested break-even, the original shares alone were worth {cash(study.priceBalance)}.</p>}
 {dashboard&&!utility&&<p>With dividends reinvested, {symbol} took <strong>{a.time} days</strong> to regain its {month(a.start)} high. The {b.loss<a.loss?'smaller ':b.loss>a.loss?'larger ':''}decline from {month(b.start)} took <strong>{b.time} days</strong> to recover. <a href={'#'+key+'-recovery'}>Explore {symbol} recoveries →</a></p>}
 {!utility&&<p>A price chart leaves out the extra shares bought with each distribution. An investor who took the dividends as cash would still own that cash if it had been saved. Neither line accounts for taxes, trading costs or inflation.</p>}
 <div className="xbuttons">{!plain&&<a className="xb" href={'#'+key+'-crisis-test'} onClick={()=>window.dispatchEvent(new Event('show-crisis'))}>Test your purchase date →</a>}<a download={symbol+'-recovery.png'} href={crisisImage}>{dashboard?'Download chart ↓':'Download cream chart ↓'}</a></div>
 {utility&&<Income study={utility} data={data} benchmark={benchmark.at(-1).total_return} cash={cash} fmt={fmt}/>}
 <h2>How often did {symbol} beat SPY over {windowYears} years?</h2>
 {utility&&<RollingLead plain={plain} periods={windowWins} years={windowYears} wins={maxGap}/>}
 {utility?<p>XLU beat SPY in {wins} of the {sorted.length} individual calendar years. The last ten-year period in which XLU led ended in {windowWins.findLast(w=>w[1]>w[2])[0]+windowYears-1}. The result depends on the purchase date.</p>:<p>{symbol} beat SPY in {wins} of {sorted.length} complete calendar years{symbol==='XLU'?' from 1999 through 2026':''}. Across {windowYears}-year periods ending each December from {startYear+windowYears-1} through {sorted.at(-1).year}, {symbol} finished ahead in <b>{maxGap} of {windowWins.length}</b>.</p>}
 <p>With dividends reinvested, $10,000 at the end of {startYear-1} became <strong>{cash(end)} in {symbol}</strong> versus <strong>{cash(spyEnd)} in SPY</strong> at the end of {sorted.at(-1).year}. {!utility&&<>In December {startYear-1} purchasing power, the {symbol} balance was worth {cash(end*cpi[(startYear-1)+'-12']/cpi['2025-12'])}.</>}</p>
 <details><summary>See {windowWins.length===1?'the period':'all '+windowWins.length+' periods'}</summary><div className="tq-content tq-scroll"><table className="tq-table"><caption>Annualized total returns, measured at calendar year-end</caption><thead><tr><th>Years</th><th>{symbol}</th><th>SPY</th><th>Lead</th></tr></thead><tbody>{windowWins.map(([y,a,b])=><tr key={y}><th>{y}–{y+windowYears-1}</th><td>{pct(100*(a**(1/windowYears)-1))}</td><td>{pct(100*(b**(1/windowYears)-1))}</td><td>{fmt(100*(a**(1/windowYears)-b**(1/windowYears)))} pts</td></tr>)}</tbody></table></div></details>
 <p>{windowWins.length>1?'Adjacent periods share '+(windowYears-1)+' years of data. ':'Only one complete ten-year period is available. '}{symbol} returns follow the fund’s actual historical portfolio. Applying the current holdings to earlier years would give a different result.</p>
 {guided&&<PortfolioStories symbol={symbol}/>}
 {plain&&studyView?.fees}
 <Reference peer={utility?.peer} ChartGuide={studyView?.ChartGuide} {...{plain,methods,real,stocks,rows,data,date,compare:chartCompare,mc,checkpoints,sample}}/>
 <h2 id={dashboard?slug+"-faq-heading":undefined}>{symbol} questions and data</h2>
 {utility&&<QuickAnswers study={utility} plain={plain} data={data}/>}
 {dashboard&&<details><summary>How did $10,000 in {symbol} compare with SPY from {fromYear} to {toYear}?</summary><p>With dividends reinvested, $10,000 grew to {cash(total.balance)} in {symbol} and {cash(spy.balance)} in SPY. <a href={'#'+key+'-dividend-adjusted-return'}>Try your own amount →</a></p></details>}
 {!utility&&<details><summary>{question}</summary><p>{answer} <a href={'#'+key+'-compare'}>Compare the funds →</a></p></details>}
 <details><summary>Why do the risk and drawdown tabs give different losses?</summary><p>Risk uses reinvested distributions over your chosen interval. Drawdown follows split-adjusted prices from their prior closing highs, even when that high was before the selected chart window.</p></details>
 <details><summary>What does the investment calculator assume?</summary>{dashboard?<p>The returns calculator compares a lump sum in {symbol} and SPY on matching dates. Price excludes distributions, Total reinvests them and Real adjusts total returns for changes in purchasing power using CPI-U. The default period covers the last {toYear-fromYear+1} complete calendar years. Taxes and trading costs are excluded.</p>:<p>The calculator follows {symbol} and SPY on shared dates with distributions reinvested. The crisis test also shows what the original shares were worth without dividend cash. Both omit personal taxes and transaction costs.</p>}</details>
 <details><summary>What period and data sources are used?</summary>
 <p>Daily {symbol} closes begin {date(fund[0][0])}. Full years start in {startYear}. The 2026 period ends on {date(through)}, except for real returns, which stop at November 30. Annual returns compare the final trading closes of successive years. Calculations use unrounded returns before display.</p>
  {symbol==='XLU'?<p><a data-tni-source="" href={source}>State Street</a> reports the December 30 fund weights, net asset value and assets. Industry weights are from December 31. <a data-tni-source="" href={prices}>Yahoo Finance</a> supplies closing prices and adjusted closes. State Street provides distribution amounts and payment dates. Historical prices reflect the <a href="https://www.ssga.com/library-content/products/fund-docs/etfs/us/information-schedules/ap-notice/notice-to-aps-stock-splits-11-21-25.pdf">two-for-one split on December 5, 2025</a>. We use the last available Treasury yield after {date(treasury.at(-1)[0])}. The comparison with VPU and FUTY starts on {date(shared[0].date)}, the first close for all four ETFs.</p>:symbol==='XLC'?<p><a href={source}>State Street</a> supplies fund details, fees, NAV, industry allocations and <a href={holdings}>portfolio weights</a> for {date(data.profile.holdDate)}. We combine share classes in the company chart and separate them in the holdings table. Equity weights exclude cash and derivatives. <a href={prices}>Yahoo Finance</a> supplies daily prices, adjusted closes and distributions through {date(through)}. The 2018 trading history begins in June, so calendar-year comparisons start in 2019. Treasury yields run through {date(treasury.at(-1)[0])}. We carry the most recent available yield forward.</p>:<p><a href={source}>State Street</a> supplies holdings, industry allocations, NAV, fees and fund details as of December 22, 2026. <a href={prices}>Yahoo Finance</a> supplies price, adjusted close and distribution history through December 21. The last session uses <a href={'https://stockanalysis.com/etf/'+key+'/history/'}>Stock Analysis</a> closing prices and trading data. State Street also reports {symbol} closing at {cash(fund.at(-1)[1],2)}. Prices can differ across sources and data revisions can shift break-even dates.</p>}
 <p>Other sources include <a href="https://fred.stlouisfed.org/series/CPIAUCNS">CPI-U, unadjusted</a> and <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yields</a> via FRED. Past performance does not predict future results.</p></details>
 {studyView?.downloads}
 <nav><a href={annualCsv} download={symbol+'-annual-returns.csv'}>Annual data ↓</a><a href={holdings}>Fund holdings ↓</a><a href="/spy-return-drawdown-recovery/">SPY research ↗</a><a href={'#'+key+'-return-measures'}>Back to tools ↑</a></nav>
 </section>
}
const common={prefix:key,name:symbol,shortName:symbol,risk,downloads:declineDownloads(symbol,slug),basis:<p>Daily split-adjusted price closes, excluding dividends. <a href={'#'+key+'-recovery-study'}>Compare the two recovery dates →</a></p>}
const download=<div className="xbuttons"><a href={annualCsv} download={symbol+'-returns.csv'}>Download annual returns ↓</a></div>
const studyView=dashboard?.({data,charts:{mc,sample,checkpoints,lab},publication,quote:<Intro/>,series,rows,rangeCsv,treasury,prices,Curve,fmt,cash,startYear,points,daily})
function Board(){
 const panels={
  holdings:<Holdings/>,
  'price-return':<PriceReturns config={config} annual={annual(methods)} benchmark={annual(benchmark)} methods={nominalMethods} downloads={null}/>,
  'dividend-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={nominalMethods} method="total" downloads={download}/>,
  'inflation-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="real" downloads={download}/>,
  'strategy-lab':<Strategy/>,'trading-lab':<TradingLab symbol={symbol} rows={rows} source={prices} rangeCsv={rangeCsv}/>,
  compare:<Compare Curve={Curve} palette={palette}/>,risk:<Metrics/>,fundamentals:<Fundamentals symbol={symbol}/>,calculator:<PurchaseCalculator data={daily} keys={[key,'spy']} link={'#'+key+'-compare'} action={'Compare '+symbol+' with peers →'}/>,
  drawdown:<IndexDrawdown {...common}/>,recovery:<IndexRecovery {...common}/>
 }
 if(studyView)return <studyView.Board panels={panels} videos={()=><Payouts/>}/>
 return <><div className="tq-lab-intro linkbar"><a className="xstudy" href={'#'+key+'-recovery-study'}><strong>{study.peak.slice(0,4)} peak study</strong> Dividends cut the wait to break even by {fmt(study.lag,0)} days <span>See chart →</span></a><div><a href={'#'+key+'-custom-backtest'} onClick={()=>window.dispatchEvent(new Event('show-backtest'))}>Backtest a portfolio</a> · <a href={'#'+key+'-trading-lab'}>Trading Lab</a> · <a href="#related-research">Related research</a> · <a href={'#'+key+'-monte-carlo'}>Monte Carlo</a> · <a href={'#'+key+'-calculator'}>Investment calculator</a> · <a href={'#'+key+'-drawdown'}>Drawdowns</a> · <a href={'#'+key+'-chart-data'}>Chart data</a></div></div>
 <ResearchBoard Menu={Menu} symbol={symbol} compare="Add up to four ETFs" panels={panels} videoCount={0} videos={()=><Payouts/>}/>
 </>
}

// Share the actual chart components with the three interactive iframe routes.
function embed(id){
 const chart=embedChart(id)
 return guided?<div className="xu-embed">{chart}</div>:chart
}

function embedChart(id){
 if(studyView&&id==='compare')return studyView.compare
 if(studyView&&id==='annual')return <PriceReturns config={config} annual={annual(methods)} benchmark={annual(benchmark)} methods={nominalMethods} downloads={null}/>
 const panel=id==='price'?<Intro/>:id==='dividends'?
   <AdjustedSection config={config} study={{real,risk}} methods={nominalMethods} method="total" downloads={null}/>:
   <IndexDrawdown {...common} downloads={null}/>
 return <div id="board" className="xlf-embed"><div id="intro">{panel}</div></div>
}

function RelatedResearch(){
 return <section className={dashboard?"tq-library nm-library":"tq-library"} id="related-research" aria-label={'Related '+symbol+' research'}>
   <h2>{dashboard?"Related research":"Related stocks, ETFs and indexes"}</h2>
   <div className={dashboard?"nm-library-groups":"industry-links"}>
     <nav aria-label="Related stocks and sectors">
       <h3>Stocks and sectors</h3>
       {links.map(ticker=>{const [path,label]=stockLinks[ticker];return <a key={ticker} href={'/'+path+'/'}>{ticker} · {label}</a>})}
     </nav>
     <RelatedMarkets/>
   </div>
 </section>
}

function Page(){
 // The initial render keeps the tables, chart images and anchors available without JavaScript.
 const [plain,setPlain]=useState(true)
 useEffect(()=>setPlain(false),[])
 return <main data-tni-revision={guided?portfolioRevision:undefined} className={dashboard?"tni-annual-page xlf-page dow-board ix-fund":"tni-annual-page xlf-page"}>
  <div><article id="article" {...(guided?{'data-tni-research':'data','data-tni-calculators':'growth exposure fees investment recovery backtest optimizer simulation tilt stress'}:{})} data-fund-symbol={symbol} data-sector-study={dashboard?"":undefined}>
   {studyView?<studyView.Header plain={plain}><Intro/></studyView.Header>:<section style={{marginBottom:30}}>
    <h1 className="tni-sp500-research-title">{title}</h1>
    <div className="xlf-dates">Research updated <time dateTime="2026-12-23">Dec 23, 2026</time> · Prices and holdings through <time dateTime={through}>{date(through)}</time></div>
    <div id="intro" className="tq-intro"><Intro/></div>
    <p className="xlf-author">Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
   </section>}
   <div id="board">
    {plain&&utility&&<nav className="tn-reading" aria-label="XLU research shortcuts">
     <a className="tn-up" href="#xlu-overview">↑ Overview</a>
     <a href="#xlu-growth">Growth</a>
     <a href="#xlu-fundamentals">Fundamentals</a>
     <a href="#xlu-chart-data">Data</a>
    </nav>}
    {plain&&studyView?.opening}
    {plain?<nav id={key+'-return-measures'} className="linkbar" aria-label={symbol+' research contents'}>
       {utility&&<a href="#xlu-growth">Growth of $10,000</a>}
      <a href={'#'+key+'-recovery-study'}>{study.peak.slice(0,4)} recovery</a><a href={'#'+key+'-chart-data'}>Chart data</a>
      {dashboard&&<a href={'#'+key+'-chart-guide'}>Chart guide</a>}
      <a href={'#'+key+'-holdings'}>Holdings</a><a href={'#'+key+'-price-return'}>Annual returns</a>
      {guided&&<a href={'#'+key+'-expense-data'}>Compare {symbol}, {peers.join(', ')} and SPY</a>}
      <a href={'#'+key+'-fundamentals'}>Fundamentals</a>
      <a href={'#'+key+'-monte-carlo'}>Monte Carlo</a><a href="#related-research">Related research</a>
    </nav>:<Board/>}
    {plain&&studyView?.growth}
    {(!plain||!utility)&&studyView?.links}
    <Research plain={plain}/>
    {utility&&<OverviewLink/>}
    <RelatedResearch/>
    <ResearchShareButtons title={title} symbol={symbol} researchType="annual"/>
    <ArticleAuthorBio/>
   </div>
  </article></div>
 </main>
}

return {Page,embed}
}

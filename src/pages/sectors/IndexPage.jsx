import ResearchTables from './spy/ResearchTables'
import followup from './spy/positions.json'
import {CrisisView} from './spy/SpyStudy';import {StudyContext as SharedSpy} from './spy/context'
import {useContext as getStudyContext} from 'react';
import {requestPage} from '../../components/home/homeLinks'
import './dow.css'
import {createInvestment} from './Investment.jsx'
import {investmentOutcome} from './investment.mjs'
import {lazy,Suspense} from 'react'
import '../../components/research/SpyHistory.css'
import './IndexFund.css'
import {indexQuote} from './indexQuote.mjs'

import {Fundamentals,Holdings} from './IndexPanels'
import {CompareEmbed} from './CompareShare.jsx'
import {Payouts} from './DowPanels'

import makeCompare from './FundCompare.jsx'
import {createFundList,FundTickers} from './FundTickers.jsx'
import {RiskBars,PurchaseBars} from './FundMeasures.jsx'
import Reference from './FundReference'
import {useState,useMemo,useEffect} from 'react'
import {sectors as publications,dowStocks} from './catalog'
import {spyHistory} from './spy/simulation'
import {sectorHistory} from './series.mjs'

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
import Menu from './ResearchMenu'
import Plan from './plan/Plan.jsx'
import './IndexResearch.css'
import Chart from '../xlf/Fan.jsx'
import RelatedMarkets from '../RelatedMarkets'
import '../../templates/AnnualReturnsResearch.css'
import '../../components/research/SoxlHoldings.css'
import '../IndustryReturnsPage.css'
import '../../components/research/TqqqSections.css'
import '../../components/research/DowReturnSections.css'
import '../xlf/xlf.css'
import './SpyArticle.css'
import CompareStudy from './spy/CompareStudy'
import {PeerFrame} from './spy/PricePaths'
import peerPrices from './indexdata/spy-peers.json'
import SpyStudy,{ToolHeader} from './spy/SpyStudy'

const stockLinks={
 QQQ:['qqq-returns','Nasdaq-100'],IWM:['iwm-returns','Russell 2000'],SPY:['spy-return-drawdown-recovery','S&P 500'],QQQM:['qqqm-stock','Nasdaq-100'],TQQQ:['tqqq-returns','Leveraged Nasdaq-100'],

 JPM:['jpm-stock-returns','JPMorgan Chase'], V:['v-stock-price-returns-risk-backtests','Visa'],
 AAPL:['aapl-stock-yearly-return','Apple'],MSFT:['msft-stock-returns','Microsoft'],NVDA:['nvda-returns','NVIDIA'],
 AMZN:['amzn-stock-returns','Amazon'],TSLA:['tsla-stock-returns','Tesla'],GOOGL:['googl-stock-returns','Alphabet'],
 NKE:['nke-stock-returns','Nike'],JNJ:['jnj-stock-returns','Johnson & Johnson'],
 ...Object.fromEntries(Object.entries({AVGO:'Broadcom',MU:'Micron',CSCO:'Cisco',HD:'Home Depot',WMT:'Walmart',BA:'Boeing',CAT:'Caterpillar',CVX:'Chevron',KO:'Coca-Cola',UNH:'UnitedHealth',DIS:'Disney'}).map(([ticker,label])=>[ticker,[ticker.toLowerCase()+'-stock-price-returns-risk-backtests',label]])),
 XLF:['xlf-stock-price-return-holdings-and-backtests','Financials'],
 ...Object.fromEntries([...publications,...dowStocks].map(p=>[p.symbol,[p.slug,p.name.split(' Select Sector')[0]]]))
}
const SpyRisk=lazy(()=>import('../../components/research/SpyRisk'))
function LongHistory({view}){
 const [open,set]=useState(false)
 return <details className="tq-content ix-archive" onToggle={e=>set(e.currentTarget.open)}>
  <summary>SPY history since 1993 · Dividends reinvested</summary>
  {open&&<Suspense fallback={<p>Loading SPY history…</p>}><SpyRisk view={view}/></Suspense>}
 </details>
}
export function makeStudy(data){
const {symbol,key,source,peers,study,volume,name}=data.profile
if(symbol==='SPY')data={...data,peerPrices,followup,crisisPrices:[...data.early,...data.SPY]}
const {slug,title,related}=data.profile
const {charts:{mc,sample,checkpoints},image:crisisImage,imageAlt,cpi,current}=data
const links=[...new Set([...related,'SPY','XLF','XLP'])].filter(t=>t!==symbol&&stockLinks[t])
const unit=study.lag===1?'day':'days'

const {daily,shared,labels,keys}=sectorHistory(data)
const Compare=makeCompare(data),useFundList=createFundList(data)
const prices='https://finance.yahoo.com/quote/'+symbol+'/history/'
const {stocks}=data
const {benchmark:peer='SPY'}=data.profile
const isSpy=symbol==='SPY'
const paired=data.history.filter(r=>r.benchmarkRates||r.spyRates).map(r=>({year:r.year,price_return:(r.benchmarkRates??r.spyRates)[0],total_return:(r.benchmarkRates??r.spyRates)[1]}))
const fund=data[symbol],{methods,real,history}=data,startYear=methods[0].year
const windowYears=10
const through=fund.at(-1)[0], fmt=(n,dp=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp})
const cash=(n,dp=0)=>'$'+fmt(n,dp), pct=n=>(n>0?'+':'')+fmt(n)+'%',days=(b,a)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const rows=fund.map(([d,c])=>[d,c])
const rangeCsv='Date,Open,High,Low,Close\n'+fund.map(([d,c],i)=>[d,...data.ohlc[i],c].join(',')).join('\n')
const {risk}=priceHistory(rangeCsv,{fullPrecision:true})
const annual=arr=>{
 const data=arr.slice(0,-1).map(m=>({year:m.year,value:m.price_return}))
 const ranked=[...data].sort((a,b)=>a.value-b.value)
 return {data,current_year:{year:2026,return_pct:arr.at(-1).price_return,through_date:through},summary:{best_year:ranked.at(-1),worst_year:ranked[0],start_year:arr[0].year,end_year:data.at(-1).year}}
}
const priceBenchmark={...annual(paired),symbol:peer,ticker:peer}
const csv=lines=>'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))
const annualCsv=csv([['Year','Price %','Total %','Real total %','Through','Real through'],...methods.map((r,i)=>[r.year,r.price_return.toFixed(4),r.total_return.toFixed(4),real[i]?.real.toFixed(4)??'',r.data_through,real[i]?.date??''])])
const config={symbol,shortName:symbol,slug,name,categories:['etf'],startYear,csvPath:annualCsv}
const treasury=parseTreasury(data.rates)
const [open,high,low]=data.ohlc.at(-1)
const series=indexQuote({symbol,rows,through,open,high,low,volume},null)
const dollarPeak=Math.max(...fund.map(r=>r[2]))
function Intro(){
 return <><ArticlePrice detailed series={series} symbol={symbol} showAll>
 <div><dt><a href={'#'+key+'-dividend-adjusted-return'}>YTD total return</a></dt><dd>{pct(methods.at(-1).total_return)}</dd></div>
 <div><dt><a href={'#'+key+'-risk'}>From peak (total)</a></dt><dd>{pct(100*(fund.at(-1)[2]/dollarPeak-1))}</dd></div>
 </ArticlePrice>
 {series.through!==through&&<p className="tq-note">YTD total return and decline from peak use adjusted prices through {date(through)}.</p>}

 </>
}
function sectorName(){return data.profile.sector}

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
 {[0,.25,.5,.75,1].map(f=>{let n=min+(max-min)*f;return <g key={f}><text x={L-9} y={y(n)+5} fontSize="15" textAnchor="end" fill="#425969">{!loss&&Math.abs(n)>99999?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:1}).format(n):label(n)}</text><line x1={L} x2={R} y1={y(n)} y2={y(n)} stroke="#dfd8c7"/></g>})}
 {!loss&&<line x1={L} x2={R} y1={y(amount)} y2={y(amount)} stroke="#507281" strokeDasharray="4 5"/>}
 {paths.map((p,i)=><polyline key={keys[i]} points={p} fill="none" stroke={palette[i]} strokeWidth={i===0?2.6:1.75} strokeLinejoin="round"/>)}
 <line x1={x(idx)} x2={x(idx)} y1={18} y2={B} stroke="#67879c" strokeDasharray="2 4"/>
 {lines.map((row,i)=><circle key={i} cx={x(idx)} cy={y(row[idx])} r="4" fill={palette[i]} stroke="white"/>)}
 {(compact?[0,.5,1]:[0,.25,.5,.75,1]).map(f=><text key={f} x={L+(R-L)*f} y={B+29} fontSize="16" textAnchor={f===0?'start':f===1?'end':'middle'} fill="#425969">{records[Math.round((records.length-1)*f)].date.slice(0,7)}</text>)}</svg>
 <input type="range" min={0} max={records.length-1} value={idx} onChange={e=>pick(+e.target.value)} aria-label="Inspect date"/></div>
}

function Entry({active=true}){if(isSpy)return active?<CrisisView prices={data.crisisPrices}/>:null;
 const [entry,change]=useState(study.peak)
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
const sessions=portfolioDays(shared,keys,data.rates,data.profile.nextSession??'2026-12-24')
function Fan(props){return <Chart {...props} profile={{symbol,sector:data.profile.sector,slug,mc,sample:props.sample??sample,defaultSample:sample,labels}}/>}
const Strategy=createPortfolioLab({Fan,sessions,
  spyArchive:isSpy?spyHistory(data.early,data.SPY,data.profile.nextSession):undefined,
  indexSeries:{symbol,levels:fund.map(([date,,value])=>[date,value])},names:labels,History:Entry,sampleNote:data.charts.sharedSample??sample,source:<>{symbol}, {peers[1]} and {peer} use daily total returns on common sessions starting {date(shared[0].date)}.</>})
function FromCalculator({period}){
 return <div className="ti-source"><span>{cash(period.amount,period.amount%1?2:0)} · {date(period.begin)} – {date(period.through)} · Total return, dividends reinvested</span><a href={period.back}>← Back to calculator</a></div>
}
function Metrics({period,list}){
    const context=getStudyContext(SharedSpy)
    const local=useState('1Y')
    const [range,set]=context?.guideRange&&!period?[context.guideRange,context.setRange]:local
 const {rows,tickers}=list
 const lines=useMemo(()=>tickers.map((ticker,i)=>({ticker,color:palette[i],points:riskSeries(rows,ticker,treasury)})),[rows,tickers])
 const points=lines[0].points
 const ranges=useMemo(()=>pairRanges.filter(r=>selectPairRange(points,r).length>=2),[points])
 const exact=period&&points.some(p=>p.date===period.begin)&&points.some(p=>p.date===period.through)
 const controls=<><FundTickers list={list} palette={palette} label="Risk metrics" onReset={()=>set('1Y')}/>
  {period&&!exact&&<p className="dow-adjust-note">These tickers do not cover the calculator dates. Choose a shared period below.</p>}
  {!ranges.includes(range)&&!exact&&<p className="dow-adjust-note">The selected period is longer than the shared history. Showing all shared dates.</p>}</>
 return <MarketRiskPanel key={String(!!exact)} investment={exact?period:undefined} points={points} range={ranges.includes(range)?range:'ALL'} setRange={set} ranges={ranges} ytd={true} asset={symbol} prefix={key} basis="total" page={slug}
  comparisonTools={{controls,lines,render:items=><RiskBars items={items}/>}}
  treasuryThrough={treasury.at(-1)[0]} source={<p>Daily adjusted closing prices include distributions. Risk comparisons use the same dates for all selected tickers.</p>} comparison={<a href={'#'+key+'-compare'}>Compare growth and drawdowns →</a>} note="Annualized measures use 252 trading days and three-month Treasury yields.">{period&&<FromCalculator period={period}/>}</MarketRiskPanel>
}

const firstComparison=paired[0].year
const sorted=methods.filter(r=>r.year>=firstComparison&&!r.is_ytd)
const end=sorted.reduce((v,r)=>v*(1+r.total_return/100),10000)
const benchmark=paired
const peerEnd=benchmark.slice(0,-1).reduce((v,r)=>v*(1+r.total_return/100),10000)
const mix=sorted.map((r,i)=>r.total_return-benchmark[i].total_return)
const wins=mix.filter(v=>v>0).length
const windowWins=sorted.slice(windowYears-1).map((_,i)=>{
 const roll=a=>a.slice(i,i+windowYears).reduce((x,r)=>x*(1+r.total_return/100),1)
 return [firstComparison+i,roll(sorted),roll(benchmark)]
})
const maxGap=windowWins.filter(w=>w[1]>w[2]).length
const chartRange=selectPairRange(shared,'5Y')
const chartCompare={from:chartRange[0].date,...compareAssets(chartRange,[key,peer.toLowerCase(),...peers.map(p=>p.toLowerCase())],chartRange[0].date,through,10000)}
function Research({plain,afterData}){
 return <section className="tq-library analysis" id={isSpy?'spy-reference':key+'-recovery-study'}>
  {!isSpy&&<>
  <div className="kicker">{symbol} / Recovery</div><h2>How quickly did {symbol} recover from the {study.peak.slice(0,4)} crash?</h2>
  <p>At the {date(study.peak)} closing high, a $10,000 investment in {name} began a decline that took its value to <b>{cash(study.balance)}</b> by {date(study.low)}, including reinvested dividends. The investment needed a {fmt(100*(10000/study.balance-1),1)}% gain to break even.</p>
 <figure id={plain?key+'-drawdown':undefined}><img loading="lazy" src={crisisImage} width="1200" height="630" className="storyimage" alt={imageAlt}/>
 <figcaption id={plain?key+'-recovery':undefined}>{imageAlt}</figcaption></figure>
 <ChartEmbedAction asset={symbol} chart="study"/>
  <p>On {date(study.total)}, reinvesting distributions brought the position back to <strong>{cash(study.totalAtBreakEven)}</strong>. The original shares alone were worth {cash(study.priceBalance)}. The share price first regained its previous high on {date(study.price)}, {fmt(study.lag,0)} {unit} later.</p>
  {isSpy&&<p>SPY regained its February 2020 high in <strong>{days(study.total,study.peak)} calendar days</strong> with dividends reinvested. The smaller decline that began on January 3, 2022 took <strong>{days(fund.find(r=>r[0]>'2022-01-03'&&r[2]>=fund.find(d=>d[0]==='2022-01-03')[2])[0],'2022-01-03')} days</strong> to recover. <a href="#spy-recovery">Explore SPY recoveries since 1993 →</a></p>}
  <p>This was the deepest completed decline from a total-return high in the daily sample starting in 2015 for which the share price also recovered on a later date. The price line excludes cash dividends. Both series use adjusted historical share units and omit taxes and trading costs.</p>
 <div className="xbuttons">{!plain&&<a className="xb" href={'#'+key+'-crisis-test'} onClick={()=>window.dispatchEvent(new Event('show-crisis'))}>Test your purchase date →</a>}<a download={symbol+'-recovery.png'} href={crisisImage}>Download chart ↓</a></div>
 <h2>How often did {symbol} beat {peer} over {windowYears} years?</h2>
 <p>{symbol} beat {peer} in {wins} of {sorted.length} complete calendar years from {firstComparison} through 2025. Across {windowYears}-year periods ending each December from {firstComparison+windowYears-1} through 2025, {symbol} finished ahead in <b>{maxGap} of {windowWins.length}</b>.</p>
 <p>With dividends reinvested, $10,000 at the end of {firstComparison-1} became <strong>{cash(end)} in {symbol}</strong> versus <strong>{cash(peerEnd)} in {peer}</strong> at the end of 2025. In December {firstComparison-1} purchasing power, the {symbol} balance was worth {cash(end*cpi[(firstComparison-1)+'-12']/cpi['2025-12'])}.</p>
 <details><summary>See {windowWins.length===1?'the period':'all '+windowWins.length+' periods'}</summary><div className="tq-content tq-scroll"><table className="tq-table"><caption>Annualized total returns, measured at calendar year-end</caption><thead><tr><th>Years</th><th>{symbol}</th><th>{peer}</th><th>Lead</th></tr></thead><tbody>{windowWins.map(([y,a,b])=><tr key={y}><th>{y}–{y+windowYears-1}</th><td>{pct(100*(a**(1/windowYears)-1))}</td><td>{pct(100*(b**(1/windowYears)-1))}</td><td>{fmt(100*(a**(1/windowYears)-b**(1/windowYears)))} pts</td></tr>)}</tbody></table></div></details>
  <p>{windowWins.length>1?'Adjacent periods share '+(windowYears-1)+' years of returns.':'Only one complete decade is available. That result describes one investment period.'} The comparison starts with the first full calendar year shared by {symbol} and {peer}.</p>
 </>}
 <Reference {...{plain,methods,real,stocks,rows,data,date,compare:chartCompare,mc,checkpoints,sample}}>{isSpy&&<ResearchTables data={data} plain={plain}/>}</Reference>
 {afterData}<h2 id={slug+'-faq-heading'}>{symbol} questions and data</h2>
 <details><summary>How did $10,000 in {symbol} compare with {peer} from 2016 to 2025?</summary>
  <p>With dividends reinvested, $10,000 grew to {tenYearBalance('rates')} in {symbol} and {tenYearBalance(isSpy?'benchmarkRates':'spyRates')} in {peer}. The comparison uses closing values from December 31, 2015 through December 31, 2025, before taxes and trading costs. <a href={'#'+key+'-risk'}>Compare investment risk</a></p>
 </details>
 <details><summary>How concentrated are {symbol}’s holdings?</summary>
  <p>On {date(data.profile.holdDate)}, the top ten positions represented {fmt(stocks.slice(0,10).reduce((s,r)=>s+r.weight,0))}% of the fund. <a href={'#'+key+'-holdings'}>Check your investment in each holding →</a></p>
  {isSpy&&<figure>
   <img loading="lazy" className="storyimage" width="1200" height="630" src="/images/social/spy-holdings.png" alt="SPY’s top ten holdings and the rest of the fund as portions of a $10,000 investment"/>
   <figcaption><a download="SPY-Top-10-holdings.png" href="/images/social/spy-holdings.png">Download the holdings chart ↓</a></figcaption>
  </figure>}
 </details>
 <details><summary>Why do the risk and drawdown tabs give different losses?</summary><p>Risk uses reinvested distributions over your chosen interval. {isSpy&&<>The historical panels since 1993 include reinvested dividends. </>}The main drawdown chart follows split-adjusted prices from their prior closing highs, even when that high was before the selected chart window.</p></details>
 <details><summary>What does the investment calculator assume?</summary><p>The Return calculator starts at the closing price on the last trading day before your first year. Price excludes cash distributions, Total reinvests them and Real converts the reinvested balance to starting-year purchasing power. The {peer} comparison and risk tools use total returns. The crisis test also shows what the original shares were worth without dividend cash. Both omit personal taxes and transaction costs.</p></details>
 <details><summary>What period and data sources are used?</summary>
 <p>Daily {symbol} closes in the trading tools begin {date(fund[0][0])}. Full years start in {startYear}. Price and total returns end on {date(through)}. Inflation-adjusted returns stop at {date(real.at(-1).date)}. {isSpy&&<>The purchase test also uses earlier Yahoo Finance closes from {date(data.early[0][0])}. The two adjusted series are matched at their shared January 2015 close.</>} Annual returns compare the final trading closes of successive years. Earlier calendar years through 2015 use TNI’s published annual return series. From 2016 we use daily closing and adjusted closing prices. Fund expenses are already reflected in performance.</p>
  <p>Daily prices come from <a href={prices}>Yahoo Finance</a>, including the <a href="https://github.com/jiaren19/market-data/tree/c19e6875396284f60e4b46f85a9772eea94d6fcd">daily market data archive</a>. We checked the closing price against <a href={'https://stockanalysis.com/etf/'+key+'/history/'}>Stock Analysis</a>. Price history reflects vendor adjustments for corporate actions. Adjusted closes approximate total returns. Holdings are dated separately and change over time.</p>
 <p>Other sources include <a href="https://fred.stlouisfed.org/series/CPIAUCNS">CPI-U, unadjusted</a> and <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yields</a> via FRED. Past performance does not predict future results.</p></details>
  <nav><a href={annualCsv} download={symbol+'-annual-returns.csv'}>Annual data ↓</a><a href={source}>{symbol} holdings ↗</a><a href={'/'+stockLinks[peer][0]+'/'}>{peer} research ↗</a><a href={'#'+key+'-return-measures'}>Back to tools ↑</a></nav>
 </section>
}
const common={prefix:key,name:symbol,shortName:symbol,risk,downloads:declineDownloads(symbol,slug),basis:<p>Daily split-adjusted price closes, excluding dividends. <a href={'#'+key+'-recovery-study'}>Compare the two recovery dates →</a></p>}
const download=<div className="xbuttons"><a href={annualCsv} download={symbol+'-returns.csv'}>Download annual returns ↓</a></div>
const Investment=createInvestment(data.profile,history)
const tenYearBalance=rates=>cash(investmentOutcome(history.map(row=>({...row,rates:row[rates]})),10000,2016,2025)[1].balance)
function Board({studyView=false,details,plain}){
    function jump(event){
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.button!==0)return
      const link=event.target.closest('a[href^="#"]')
      if(!link)return
      const board=document.getElementById(key+'-return-measures')
      let hash=link.hash
      if(hash==='#'+key+'-dividend-adjusted-return')
       hash=board?.querySelector('.x-tabs a[href$="-return"]')?.hash || hash
      if(hash!==link.hash||hash===location.hash){
        event.preventDefault()
        if(hash!==location.hash)location.hash=hash
        else if(/^#(?:qqq|spy)-(price-return|dividend-adjusted-return|inflation-adjusted-return|trading-lab|compare|drawdown|monte-carlo|custom-backtest)$/.test(hash))
         board?.scrollIntoView({block:'start',behavior:'instant'})
        else document.getElementById(hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'})
      }
    }

 const [visits,remember]=useState({})
 const tools=useFundList()
 const explore=(tab,destination,selection)=>remember(previous=>({...previous,[destination]:{
  ...selection,back:'#'+key+'-'+tab,visit:(previous[destination]?.visit||0)+1
 }}))
 const panels={
  holdings:isSpy?null:<Holdings stocks={stocks} profile={data.profile}/>,
  'price-return':<PriceReturns config={config} annual={annual(methods)} benchmark={priceBenchmark} methods={methods} downloads={null}/>,
  'dividend-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={download}/>,
  'inflation-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="real" downloads={download}/>,
  'strategy-lab':<Strategy/>,'trading-lab':<TradingLab planner={props=><Plan {...props} study={data.planner}/>} execution symbol={symbol} rows={rows} source={prices} rangeCsv={rangeCsv}/>,
  compare:studyView?<CompareStudy list={visits.compare&&!tools.custom?tools.risk:tools.compare} key={visits.compare?.visit} period={visits.compare} profile={data.profile}/>:<Compare list={visits.compare&&!tools.custom?tools.risk:tools.compare} key={visits.compare?.visit} period={visits.compare} Curve={Curve} palette={palette} FromCalculator={FromCalculator}/>,risk:<Metrics list={tools.risk} key={visits.risk?.visit} period={visits.risk}/>,fundamentals:<Fundamentals profile={data.profile} stocks={stocks}/>,calculator:<PurchaseCalculator data={tools.risk.rows} keys={tools.risk.tickers} controls={<FundTickers list={tools.risk} palette={palette} label="Risk calculator"/>} renderResults={result=><PurchaseBars result={result} palette={palette}/>} link={'#'+key+'-compare'} action={'Compare '+symbol+' with peers →'}/>,
  drawdown:<>{isSpy&&<LongHistory view="drawdown"/>}<IndexDrawdown {...common}/></>,recovery:<>{isSpy&&<LongHistory view="recovery"/>}<IndexRecovery {...common}/></>
 }
 const signup=<aside className="sf-signup" aria-label="TNI research tools and free trial">
     <MarketTools detailed ticker={symbol}/>
     <div className="sf-trial">
      <a href={requestPage} target="_blank" rel="noopener" aria-label="Start a free 15-day Prediction Lab trial in a new tab">Start free trial <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h14m-6-6 6 6-6 6"/></svg></a>
      <span>15 days · No credit card</span>
     </div>
    </aside>
 if(studyView)return <SpyStudy tools={tools} clearPeriod={()=>remember({})} {...{data,series,details,signup}} price={<Intro/>}
  board={!plain&&<ResearchBoard signup={signup} crashYear={study.peak.slice(0,4)} showHints
    Investment={(tab,onMethod)=><Investment method={tab} onMethod={onMethod} spyFrom={fund[0][0]} explore={(destination,selection)=>explore(tab,destination,selection)}/>}
    Menu={ToolHeader} symbol={symbol} compare={[peer,...peers].join(', ')} panels={panels} videoCount={0} videos={()=><Payouts fund dist={data.dist} profile={data.profile}/>}/>}
  reference={<Research plain={plain}/>}
  footer={<><RelatedResearch/><ResearchShareButtons title={title} symbol={symbol} researchType="annual"/><ArticleAuthorBio/></>}/>
 return <><div className="sf-next" onClick={jump}>
    <div className="sf-inline"><a className="xstudy" href={'#'+key+'-recovery-study'}><strong>{study.peak.slice(0,4)} crash</strong> {symbol} recovered {fmt(study.lag,0)} {unit} sooner with dividends reinvested. <span>See chart →</span></a></div>

   </div>

    {!isSpy&&signup}
    <ResearchBoard signup={isSpy?signup:undefined} crashYear={study.peak.slice(0,4)} showHints Investment={(tab,onMethod)=><Investment method={tab} onMethod={onMethod} spyFrom={fund[0][0]} explore={(destination,selection)=>explore(tab,destination,selection)}/>} Menu={Menu} symbol={symbol} compare={[peer,...peers].join(', ')} panels={panels} videoCount={0} videos={()=><Payouts fund dist={data.dist} profile={data.profile}/>}/>
 </>
}

// Reuse the article charts in both new and previously published iframes.
function embed(id){
 if(id==='compare')return <CompareEmbed data={data} Curve={Curve} StudyFrame={isSpy?PeerFrame:undefined}/>
 if(id==='annual')return <PriceReturns config={config} annual={annual(methods)} benchmark={priceBenchmark} methods={methods} downloads={null}/>
 const panel=id==='price'?<Intro/>:id==='dividends'?
   <AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={null}/>:
   <IndexDrawdown {...common} downloads={null}/>
 return <div id="board" className="xlf-embed dow-board"><div id="intro">{panel}</div></div>
}

function RelatedResearch(){
 return <section className={isSpy?"tq-library nm-library":"tq-library"} id="related-research" aria-label={'Related '+symbol+' research'}>
   <h2 id={key+'-related-research-heading'}>{isSpy?"Related research":"Related ETFs, stocks and indexes"}</h2>
   <div className={isSpy?"nm-library-groups":"industry-links"}>
     <nav aria-label="Related stocks and sectors">
       <h3>Stocks and sectors</h3>
       {links.filter(t=>!isSpy||!["QQQ","IWM","QQQM","SPY","TQQQ","QLD"].includes(t)).map(ticker=>{const [path,label]=stockLinks[ticker];return <a key={ticker} href={'/'+path+'/'}>{ticker} · {label}</a>})}
     </nav>
     <RelatedMarkets fromSpy={isSpy}/>
   </div>
 </section>
}

function Page(){
 // The initial render keeps the tables, chart images and anchors available without JavaScript.
 const [plain,setPlain]=useState(true)
 useEffect(()=>setPlain(false),[])
 const details=<details className="sf-facts">
    <summary><span>{sectorName()}</span><span>{data.profile.count.toLocaleString('en-US')} holdings</span>{isSpy&&<span className="fast-fee">{data.profile.fee}% fee</span>}<b>Fund details</b></summary>
    <div className="sf-facts-body">
     <strong>{name} · {data.profile.fee}% annual expense ratio</strong>
     <p><a href={data.profile.issuer}>{name}</a> tracks the {sectorName()} index. The annual return history starts in {startYear}. Daily trading tools begin on {date(fund[0][0])}.</p>
     <div className="xlf-dates">Research updated <time dateTime={data.profile.updatedAt}>{date(data.profile.updatedAt)}</time> · Prices through <time dateTime={series.through}>{date(series.through)}</time>{series.through!==through&&<> · Returns and risk through <time dateTime={through}>{date(through)}</time></>} · Holdings as of {date(data.profile.holdDate)}</div>
     <p className="xlf-author">Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
     <p>Price returns exclude distributions. Tap or drag across the chart, or use the arrow keys, to inspect a close.</p>
    </div>
   </details>
 if(isSpy)return <Board studyView details={details} plain={plain}/>
 return <main className="tni-annual-page xlf-page dow-board ix-fund">
  <div><article id="article">
   <section className="sf-start">
    <h1 className="tni-sp500-research-title">{title}</h1>{details}

    <div id="intro" className="tq-intro"><Intro/></div>

   </section>
   <div id="board">
    {plain?<nav id={key+'-return-measures'} className="linkbar" aria-label={symbol+' research contents'}>
      <a href={'#'+key+'-recovery-study'}>{study.peak.slice(0,4)} recovery</a><a href={'#'+key+'-chart-data'}>Chart data</a>
      <a href={'#'+key+'-holdings'}>Holdings</a><a href={'#'+key+'-price-return'}>Annual returns</a>
      <a href={'#'+key+'-fundamentals'}>Fundamentals</a>
      <a href={'#'+key+'-monte-carlo'}>Monte Carlo</a><a href="#related-research">Related research</a>
    </nav>:<Board/>}
    <Research plain={plain}/>
    <RelatedResearch/>

    <ResearchShareButtons title={title} symbol={symbol} researchType="annual"/>
    <ArticleAuthorBio/>
   </div>
  </article></div>
 </main>
}

return {Page,embed}
}

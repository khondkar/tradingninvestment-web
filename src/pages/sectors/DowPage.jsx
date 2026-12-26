import './dow.css'
import MmmDividendStory from './MmmDividendStory.jsx'
import MmmMethodology from './MmmMethodology.jsx'
import {createInvestment} from './Investment.jsx'
import {annualReturns, inflationAdjusted, investorYears} from './investment.mjs'
import sp500 from '../../data/charts/sp500AnnualReturns.json'
import Fundamentals from './DowFundamentals'
import {Holdings,Payouts} from './DowPanels'

import makeCompare from './DowCompare.jsx'
import Reference from './DowReference'
import {useState,useMemo,useEffect} from 'react'
import {sectors as publications,dowStocks} from './catalog'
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
 JPM:['jpm-stock-returns','JPMorgan Chase'], V:['v-stock-price-returns-risk-backtests','Visa'],
 AAPL:['aapl-stock-yearly-return','Apple'],MSFT:['msft-stock-returns','Microsoft'],NVDA:['nvda-returns','NVIDIA'],
 AMZN:['amzn-stock-returns','Amazon'],TSLA:['tsla-stock-returns','Tesla'],GOOGL:['googl-stock-returns','Alphabet'],
 NKE:['nke-stock-returns','Nike'],JNJ:['jnj-stock-returns','Johnson & Johnson'],
 ...Object.fromEntries(Object.entries({AVGO:'Broadcom',MU:'Micron',CSCO:'Cisco',HD:'Home Depot',WMT:'Walmart',BA:'Boeing',CAT:'Caterpillar',CVX:'Chevron',KO:'Coca-Cola',UNH:'UnitedHealth',DIS:'Disney'}).map(([ticker,label])=>[ticker,[ticker.toLowerCase()+'-stock-price-returns-risk-backtests',label]])),
 XLF:['xlf-stock-price-return-holdings-and-backtests','Financials'],
 ...Object.fromEntries([...publications,...dowStocks].map(p=>[p.symbol,[p.slug,p.name.split(' Select Sector')[0]]]))
}
export function makeStudy(data){
const {symbol,key,source,peers,study,volume,name}=data.profile
const {slug,title,related}=data.profile
const {charts:{mc,sample,checkpoints},image:crisisImage,imageAlt,cpi,current}=data
const priceBenchmark={...sp500,current_year:current}
const links=[...related,...new Set([peers[1],'XLF','XLP'])].filter(t=>stockLinks[t])
const unit=study.lag===1?'day':'days'

const {daily,shared,labels,keys}=sectorHistory(data)
const Compare=makeCompare(data)
const prices='https://finance.yahoo.com/quote/'+symbol+'/history/'
const {SPY,stocks}=data
const sectorHolding=stocks.find(f=>f.ticker===peers[1])
const fund=data[symbol], startYear=Number(fund[0][0].slice(0,4))+1
const windowYears=2026-startYear>10?10:5

const through=fund.at(-1)[0], fmt=(n,dp=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp})
const cash=(n,dp=0)=>'$'+fmt(n,dp), pct=n=>(n>0?'+':'')+fmt(n)+'%',days=(b,a)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const rows=fund.map(([d,c])=>[d,c])
const rangeCsv='Date,Open,High,Low,Close\n'+fund.map(([d,c],i)=>[d,...data.ohlc[i],c].join(',')).join('\n')
const {risk}=priceHistory(rangeCsv,{fullPrecision:true})
const methods=annualReturns(fund)
const real=inflationAdjusted(methods,fund,cpi)
const annual=arr=>{
 const data=arr.slice(0,-1).map(m=>({year:m.year,value:m.price_return}))
 const ranked=[...data].sort((a,b)=>a.value-b.value)
 return {data,current_year:{year:2026,return_pct:arr.at(-1).price_return,through_date:through},summary:{best_year:ranked.at(-1),worst_year:ranked[0],start_year:startYear,end_year:2025}}
}
const csv=lines=>'data:text/csv;charset=utf-8,'+encodeURIComponent(lines.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))
const annualCsv=csv([['Year','Price %','Total %','Real total %','Through','Real through'],...methods.map((r,i)=>[r.year,r.price_return.toFixed(4),r.total_return.toFixed(4),real[i].real.toFixed(4),r.data_through,real[i].date])])
const config={symbol,shortName:symbol,slug,name,categories:['stock','sp500','djia'],startYear,csvPath:annualCsv}
const treasury=parseTreasury(data.rates),points=riskSeries(daily,key,treasury)
const [open,high,low]=data.ohlc.at(-1)
const series={symbol,rows,through,open,high,low,volume}
const dollarPeak=Math.max(...fund.map(r=>r[2]))
function Intro(){
 return <><ArticlePrice series={series} symbol={symbol} showAll>
 <div><dt><a href={'#'+key+'-dividend-adjusted-return'}>YTD total return</a></dt><dd>{pct(methods.at(-1).total_return)}</dd></div>
 <div><dt><a href={'#'+key+'-risk'}>From peak (total)</a></dt><dd>{pct(100*(fund.at(-1)[2]/dollarPeak-1))}</dd></div>
 </ArticlePrice>
 <details className="tq-facts"><summary>Closing high {cash(risk.peakClose,2)} · {date(risk.peakDate)} · Stock details</summary>
 <p>The {name} series begins on {date(fund[0][0])}. Annual returns start with the last close of {startYear-1}. The price chart uses adjusted share units and excludes cash dividends. <a href={prices}>Historical quotes ↗</a></p></details>
 <div className="tq-actions"><strong>{symbol} vs. {peers[1]} and the market</strong><MarketTools ticker={symbol}/></div></>
}

const palette=['#067867','#3066a6','#975319','#734899','#b12f50']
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
 return <div className="curve" data-tni-chart={symbol==='MMM'?labels.join(' vs. ')+(loss?' · Drawdowns':' · Growth of '+cash(amount,amount%1?2:0))+' · '+records[0].date+' to '+records.at(-1).date:undefined}><div className="readout"><strong>{date(records[idx].date)}</strong>{keys.map((k,i)=><span style={{color:palette[i]}} key={k}>{labels[i]} <b>{label(lines[i][idx])}</b></span>)}</div>
 <svg role="img" aria-label={labels.join(' and ')+(loss?' daily drawdowns':' growth of '+cash(amount,amount%1?2:0))} viewBox={'0 0 '+W+' '+(B+40)} onPointerLeave={e=>{if(e.pointerType==='mouse')pick(null)}} onPointerMove={e=>{let b=e.currentTarget.getBoundingClientRect();pick(Math.round(Math.max(0,Math.min(1,((e.clientX-b.left)/b.width*W-L)/(R-L)))*(records.length-1)))}}>
 {[0,.25,.5,.75,1].map(f=>{let n=min+(max-min)*f;return <g key={f}><text x={L-9} y={y(n)+5} fontSize="15" textAnchor="end" fill="#425969">{!loss&&Math.abs(n)>99999?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:1}).format(n):label(n)}</text><line x1={L} x2={R} y1={y(n)} y2={y(n)} stroke="#dfd8c7"/></g>})}
 {!loss&&<line x1={L} x2={R} y1={y(amount)} y2={y(amount)} stroke="#507281" strokeDasharray="4 5"/>}
 {paths.map((p,i)=><polyline key={keys[i]} points={p} fill="none" stroke={palette[i]} strokeWidth={i===0?2.6:1.75} strokeLinejoin="round"/>)}
 <line x1={x(idx)} x2={x(idx)} y1={18} y2={B} stroke="#67879c" strokeDasharray="2 4"/>
 {lines.map((row,i)=><circle key={i} cx={x(idx)} cy={y(row[idx])} r="4" fill={palette[i]} stroke="white"/>)}
 {(compact?[0,.5,1]:[0,.25,.5,.75,1]).map(f=><text key={f} x={L+(R-L)*f} y={B+29} fontSize="16" textAnchor={f===0?'start':f===1?'end':'middle'} fill="#425969">{records[Math.round((records.length-1)*f)].date.slice(0,7)}</text>)}</svg>
 <input type="range" min={0} max={records.length-1} value={idx} onChange={e=>pick(+e.target.value)} aria-label="Inspect date"/></div>
}

function Entry({active=true}){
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
const sessions=portfolioDays(shared,keys,data.rates,'2026-12-24')
function Fan(props){return <Chart {...props} profile={{symbol,stock:true,sector:name,slug,mc,sample,labels}}/>}
const Strategy=createPortfolioLab({Fan,sessions,names:labels,History:Entry,sampleNote:sample,source:<>{symbol}, {peers[1]} and SPY use daily total returns on common sessions starting {date(shared[0].date)}.</>})
function FromCalculator({period}){
 return <div className="ti-source"><span>{cash(period.amount,period.amount%1?2:0)} · {date(period.begin)} – {date(period.through)} · Total return, dividends reinvested</span><a href={period.back}>← Back to calculator</a></div>
}
function Metrics({period}){
 const [range,set]=useState('1Y')
 return <MarketRiskPanel investment={period} points={points} range={range} setRange={set} ranges={pairRanges} ytd={true} asset={symbol} prefix={key} basis="total" page={slug} treasuryThrough={treasury.at(-1)[0]} source={<p>Daily adjusted closing prices include distributions.</p>} comparison={<a href={'#'+key+'-compare'}>Compare against SPY, {peers.join(' and ')} →</a>} note="Annualized measures use 252 trading days and three-month Treasury yields.">{period&&<FromCalculator period={period}/>}</MarketRiskPanel>
}

const firstComparison=Math.max(1994,startYear)
const sorted=methods.filter(r=>r.year>=firstComparison&&!r.is_ytd)
const end=sorted.reduce((v,r)=>v*(1+r.total_return/100),10000)
const benchmark=annualReturns(SPY,firstComparison)
const spyEnd=benchmark.slice(0,-1).reduce((v,r)=>v*(1+r.total_return/100),10000)
const mix=sorted.map((r,i)=>r.total_return-benchmark[i].total_return)
const wins=mix.filter(v=>v>0).length
const windowWins=sorted.slice(windowYears-1).map((_,i)=>{
 const roll=a=>a.slice(i,i+windowYears).reduce((x,r)=>x*(1+r.total_return/100),1)
 return [firstComparison+i,roll(sorted),roll(benchmark)]
})
const maxGap=windowWins.filter(w=>w[1]>w[2]).length
const chartRange=selectPairRange(shared,'5Y')
const chartCompare={from:chartRange[0].date,...compareAssets(chartRange,[key,'spy',...peers.map(p=>p.toLowerCase())],chartRange[0].date,through,10000)}
function Research({plain}){
 return <section className="tq-library analysis" id={key+'-recovery-study'}>
  <div className="kicker">{symbol} / Recovery</div><h2>{symbol} with and without reinvested dividends</h2>
  <p>At the {date(study.peak)} closing high, a $10,000 investment in {name} began a decline that took its value to <b>{cash(study.balance)}</b> by {date(study.low)}, including reinvested dividends. The investment needed a {fmt(100*(10000/study.balance-1),1)}% gain to break even.</p>
 <figure id={plain?key+'-drawdown':undefined}><img loading="lazy" src={crisisImage} width="1200" height="630" className="storyimage" alt={imageAlt}/>
 <figcaption id={plain?key+'-recovery':undefined}>{imageAlt}</figcaption></figure>
 <ChartEmbedAction asset={symbol} chart="study"/>
  <p>On {date(study.total)}, reinvesting distributions brought the position back to <strong>{cash(study.totalAtBreakEven)}</strong>. The original shares alone were worth {cash(study.priceBalance)}. The share price first regained its previous high on {date(study.price)}, {fmt(study.lag,0)} {unit} later.</p>
  <p>This was the deepest completed decline from a total-return high in the sample for which the share price also recovered on a later date. The price line excludes cash dividends. Both series use adjusted historical share units and omit taxes and trading costs.</p>
 <div className="xbuttons">{!plain&&<a className="xb" href={'#'+key+'-crisis-test'} onClick={()=>window.dispatchEvent(new Event('show-crisis'))}>Test your purchase date →</a>}<a download={symbol+'-recovery.png'} href={crisisImage}>{symbol==='MMM'?'Download PNG ↓':'Download chart ↓'}</a></div>
 <h2>How often did {symbol} beat SPY over {windowYears} years?</h2>
 <p>{symbol} beat SPY in {wins} of {sorted.length} complete calendar years from {firstComparison} through 2025. Across {windowYears}-year periods ending each December from {firstComparison+windowYears-1} through 2025, {symbol} finished ahead in <b>{maxGap} of {windowWins.length}</b>.</p>
 <p>With dividends reinvested, $10,000 at the end of {firstComparison-1} became <strong>{cash(end)} in {symbol}</strong> versus <strong>{cash(spyEnd)} in SPY</strong> at the end of 2025. In December {firstComparison-1} purchasing power, the {symbol} balance was worth {cash(end*cpi[(firstComparison-1)+'-12']/cpi['2025-12'])}.</p>
 <details><summary>See {windowWins.length===1?'the period':'all '+windowWins.length+' periods'}</summary><div className="tq-content tq-scroll"><table className="tq-table"><caption>Annualized total returns, measured at calendar year-end</caption><thead><tr><th>Years</th><th>{symbol}</th><th>SPY</th><th>Lead</th></tr></thead><tbody>{windowWins.map(([y,a,b])=><tr key={y}><th>{y}–{y+windowYears-1}</th><td>{pct(100*(a**(1/windowYears)-1))}</td><td>{pct(100*(b**(1/windowYears)-1))}</td><td>{fmt(100*(a**(1/windowYears)-b**(1/windowYears)))} pts</td></tr>)}</tbody></table></div></details>
  <p>{windowWins.length>1?'Adjacent periods share '+(windowYears-1)+' years of returns.':'Only one complete decade is available. That result describes one investment period.'} The comparison starts with the first full calendar year shared by {symbol} and SPY.</p>
 <Reference {...{plain,methods,real,stocks,rows,data,date,compare:chartCompare,mc,checkpoints,sample}}/>
 <h2>{symbol} questions and data</h2>
  <details><summary>How much exposure to {symbol} does {peers[1]} provide?</summary><p>On {date(sectorHolding.date)}, {symbol} accounted for {fmt(sectorHolding.weight)}% of <a href={sectorHolding.source}>{sectorHolding.ticker}</a>. That corresponds to {cash(100*sectorHolding.weight,2)} for every $10,000 held in the ETF. <a href={'#'+key+'-holdings'}>Try another investment amount →</a></p></details>
 <details><summary>Why do the risk and drawdown tabs give different losses?</summary><p>Risk uses reinvested distributions over your chosen interval. Drawdown follows split-adjusted prices from their prior closing highs, even when that high was before the selected chart window.</p></details>
 <details><summary>What does the investment calculator assume?</summary><p>{symbol==='MMM'?'Choose price, reinvested dividends or inflation-adjusted total return for a single investment. The SPY comparison uses reinvested distributions on shared dates.':<>The calculator follows {symbol} and SPY on shared dates with distributions reinvested.</>} The crisis test also shows what the original shares were worth without dividend cash. Both omit personal taxes and transaction costs.</p></details>
 {symbol==='MMM'?<MmmMethodology {...{data,methods,real,date,annualCsv}}/>:<details><summary>What period and data sources are used?</summary>
 <p>Daily {symbol} closes begin {date(fund[0][0])}. Full years start in {startYear}. The final 2026 period ends on December 23, except for real returns, which stop at November 30. Annual returns compare the final trading closes of successive years. Calculations use unrounded returns before display.</p>
  <p>Daily prices come from <a href={prices}>Yahoo Finance</a>, including the <a href="https://github.com/jiaren19/market-data/tree/c19e6875396284f60e4b46f85a9772eea94d6fcd">daily market data archive</a>. We checked the closing price against <a href={'https://stockanalysis.com/stocks/'+key+'/history/'}>Stock Analysis</a>. Price history reflects vendor adjustments for corporate actions. Adjusted closes approximate total returns. They do not track any spun-off shares held separately.</p>
 <p>Other sources include <a href="https://fred.stlouisfed.org/series/CPIAUCNS">CPI-U, unadjusted</a> and <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yields</a> via FRED. Past performance does not predict future results.</p></details>}
  <nav><a href={annualCsv} download={symbol+'-annual-returns.csv'}>Annual data ↓</a><a href={source}>{peers[1]} holdings ↗</a><a href="/spy-return-drawdown-recovery/">SPY research ↗</a><a href={'#'+key+'-return-measures'}>Back to tools ↑</a></nav>
 </section>
}
const common={prefix:key,name:symbol,shortName:symbol,risk,downloads:declineDownloads(symbol,slug),basis:<p>Daily split-adjusted price closes, excluding dividends. <a href={'#'+key+'-recovery-study'}>Compare the two recovery dates →</a></p>}
const download=<div className="xbuttons"><a href={annualCsv} download={symbol+'-returns.csv'}>Download annual returns ↓</a></div>
const Investment=createInvestment(data.profile,investorYears(methods,real,rows))
function Board(){
 const [visits,remember]=useState({})
 const explore=(tab,destination,selection)=>remember(previous=>({...previous,[destination]:{
  ...selection,back:'#'+key+'-'+tab,visit:(previous[destination]?.visit||0)+1
 }}))
 const panels={
  holdings:<Holdings stocks={stocks} profile={data.profile}/>,
  'price-return':<PriceReturns config={config} annual={annual(methods)} benchmark={priceBenchmark} methods={methods} downloads={null}/>,
  'dividend-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={download}/>,
  'inflation-adjusted-return':<AdjustedSection config={config} study={{real,risk}} methods={methods} method="real" downloads={download}/>,
  'strategy-lab':<Strategy/>,'trading-lab':<TradingLab symbol={symbol} rows={rows} source={prices} rangeCsv={rangeCsv}/>,
  compare:<Compare key={visits.compare?.visit} period={visits.compare} Curve={Curve} palette={palette} FromCalculator={FromCalculator}/>,risk:<Metrics key={visits.risk?.visit} period={visits.risk}/>,fundamentals:<Fundamentals profile={data.profile}/>,calculator:<PurchaseCalculator data={daily.filter(r=>r.spy)} keys={[key,'spy']} link={'#'+key+'-compare'} action={'Compare '+symbol+' with peers →'}/>,
  drawdown:<IndexDrawdown {...common}/>,recovery:<IndexRecovery {...common}/>
 }
 return <><div className="tq-lab-intro linkbar">{symbol==='MMM'?<a className="xstudy" href="#mmm-spinoff"><strong>After Solventum</strong> 3M restored just 9.9% of its dividend cut. <span>Check your shares →</span></a>:<a className="xstudy" href={'#'+key+'-recovery-study'}><strong>{study.peak.slice(0,4)} peak study</strong> Reinvesting dividends brought the recovery forward by {fmt(study.lag,0)} {unit} <span>See chart →</span></a>}<div><a href={'#'+key+'-custom-backtest'} onClick={()=>window.dispatchEvent(new Event('show-backtest'))}>Backtest a portfolio</a> · <a href={'#'+key+'-trading-lab'}>Trading Lab</a> · <a href="#related-research">Related research</a> · <a href={'#'+key+'-monte-carlo'}>Monte Carlo</a> · <a href={'#'+key+'-calculator'}>Investment calculator</a> · <a href={'#'+key+'-drawdown'}>Drawdowns</a> · <a href={'#'+key+'-chart-data'}>Chart data</a>{symbol==='MMM'&&<> · <a href="#mmm-methodology">Sources and methodology</a></>}</div></div>
 <ResearchBoard Investment={tab=><Investment spyFrom={SPY[0][0]} explore={(destination,selection)=>explore(tab,destination,selection)}/>} Menu={Menu} symbol={symbol} compare="Add up to four stocks or ETFs" panels={panels} videoCount={0} videos={()=><Payouts dist={data.dist} profile={data.profile}/>}/>
 </>
}

// Share the actual chart components with the three interactive iframe routes.
function embed(id){
 const panel=id==='price'?<Intro/>:id==='dividends'?
   <AdjustedSection config={config} study={{real,risk}} methods={methods} method="total" downloads={null}/>:
   <IndexDrawdown {...common} downloads={null}/>
 return <div id="board" className="xlf-embed dow-board"><div id="intro">{panel}</div></div>
}

function RelatedResearch(){
 return <section className="tq-library" id="related-research" aria-label={'Related '+symbol+' research'}>
   <h2>Related stocks, ETFs and indexes</h2>
   <div className="industry-links">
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
 useEffect(()=>{
  if(plain||symbol!=='MMM'||location.hash!=='#mmm-methodology')return
  const id=requestAnimationFrame(()=>document.getElementById('mmm-methodology')?.scrollIntoView({block:'start'}))
  return ()=>cancelAnimationFrame(id)
 },[plain])
 return <main className={'tni-annual-page xlf-page dow-board'+(symbol==='MMM'?' mmm-charts':'')} data-chart-route={symbol==='MMM'?'/'+slug+'/':undefined}>
  <div><article id="article">
   <section style={{marginBottom:30}}>
    <h1 className="tni-sp500-research-title">{title}</h1>

    <div className="xlf-dates">Research updated <time dateTime="2026-12-24">Dec 24, 2026</time> · Prices through <time dateTime={through}>{date(through)}</time></div>
    <div id="intro" className="tq-intro"><Intro/></div>
    <p className="xlf-author">Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
   </section>
   <div id="board">
    {plain?<nav id={key+'-return-measures'} className="linkbar" aria-label={symbol+' research contents'}>
      {symbol==='MMM'&&<><a href="#mmm-spinoff">Solventum and the dividend cut</a><a href="#mmm-methodology">Sources and methodology</a></>}
      <a href={'#'+key+'-recovery-study'}>{study.peak.slice(0,4)} recovery</a><a href={'#'+key+'-chart-data'}>Chart data</a>
      <a href={'#'+key+'-holdings'}>Holdings</a><a href={'#'+key+'-price-return'}>Annual returns</a>
      <a href={'#'+key+'-fundamentals'}>Fundamentals</a>
      <a href={'#'+key+'-monte-carlo'}>Monte Carlo</a><a href="#related-research">Related research</a>
    </nav>:<Board/>}
    {symbol==='MMM'&&<MmmDividendStory data={data}/>}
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

import {UtilitiesFind} from './study/UtilitiesFind.jsx'
import valuationSnapshot from './study/xlu-fundamentals.json'
import {StaticGrowth} from './study/UtilitiesGrowth'
import {NextQuestions} from './study/Utilities.jsx'
import {utilitiesStudy} from './study/utilities.mjs'
import {cloneElement,useMemo,useState} from 'react'
import {requestPage} from '../../components/home/homeLinks'
import {createInvestment} from './Investment.jsx'
import {pairedYears} from './pairedYears.mjs'
import {studyFor} from './study/registry'
import {createChartGuide} from './study/ChartGuide.jsx'
import {overview} from './study/overview.mjs'
import {Holdings as FundHoldings} from './IndexPanels.jsx'
import cpi from '../../data/market/stock-cpi.json'
import {Exposure,Expenses,Downloads,useExposure,Amount} from './study/Communication.jsx'
import {FirstLook} from './study/FirstLook.jsx'
import SectorMenu from './study/Menu.jsx'
import {StudyLinks} from './study/Flyout.jsx'
import {StudyLinks as PortfolioLinks} from './study/PortfolioStories'
import {CompareEmbed} from './CompareShare.jsx'
import makeCompare from './FundCompare.jsx'
import {createFundList,FundTickers} from './FundTickers.jsx'
import {RiskBars,PurchaseBars} from './FundMeasures.jsx'
import Plan from './plan/Plan.jsx'
import ResearchBoard from '../../components/research/ResearchBoard'
import {date} from '../../components/research/IndexRiskSections'
import {MarketTools} from '../../components/research/MarketTools'
import TradingLab from '../../components/research/TradingLab'
import MarketRiskPanel from '../../components/research/MarketRiskPanel'
import PurchaseCalculator from '../../components/research/PurchaseCalculator'
import {riskSeries} from '../../research/leveraged-etf/fundRisk'
import {pairRanges,selectPairRange} from '../../research/leveraged-etf/uproTqqqComparison'
import './dow.css'
import './IndexFund.css'
import './IndexResearch.css'
import './study/Article.css'

export function dashboard({data,charts,volume,publication,quote,series,rows,rangeCsv,treasury,prices,Curve,fmt,cash,points,daily}){
 const {symbol,key,study,peers,sector,fee,inception,nav,aum,source}=data.profile
 const {name,slug,publishedAt}=publication
 const fund=data[symbol]
 const history=pairedYears(data,cpi)
 const summary=overview(data,history,studyFor(symbol).peaks)
 const ChartGuide=createChartGuide({data,summary,points,spyPoints:riskSeries(daily,'spy',treasury),date,fmt,cash})
 const profile={...data.profile,count:data.stocks.length,holdDate:data.profile.holdDate??series.through,source:data.profile.holdings,issuer:source}
 function Menu(props){return <SectorMenu {...props} fund={data.profile}/>}
 const utility=symbol==='XLU'?utilitiesStudy(data):null
 const guided=['XLC','XLU'].includes(symbol)
 const spy=new Map(data.SPY.map(([d,close])=>[d,close]))
 if(volume.start!==fund[0][0]||volume.through!==fund.at(-1)[0]||volume.values.length!==fund.length)throw Error(symbol+' price and volume histories must align')
 const planner={volume:volume.values,spy:fund.map(([d])=>spy.get(d))}
 const Investment=createInvestment(data.profile,history)
 const Compare=makeCompare(data),useFundList=createFundList(data)
 const palette=['#067867','#3066a6','#975319','#734899','#b12f50','#097d99','#51651a']

 function Header({children,plain}){
  const details=<details className="sf-facts">
    <summary>{!utility&&<span>{sector}</span>}<span>{data.stocks.length} {guided?"stocks":"holdings"}</span><span className="fast-fee">{fee} fee</span><b>Fund details</b></summary>
    <div className="sf-facts-body">
      <strong>{name} · {fee} annual expense ratio</strong>
      <p><a href={source}>State Street</a> launched {symbol} on {inception} to track the {sector} Select Sector Index. Net asset value was {nav} per share with {cash(aum,2)} billion in assets on {date(profile.holdDate)}.</p>
      <div className="xlf-dates">Published <time dateTime={publishedAt}>{date(publishedAt)}</time> · {guided?"Prices":"Prices and holdings"} through <time dateTime={series.through}>{date(series.through)}</time></div>
      <p className="xlf-author">Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
      {utility?<p>The first full calendar year is {history[0].year}. The annual comparison uses XLU and SPY closing prices on matching dates.</p>:<p>Price returns exclude distributions. Tap or drag across the chart, or use the arrow keys, to inspect a close.</p>}
    </div>
   </details>
  if(utility)return <section id="xlu-overview" className="sf-start xc-start" tabIndex={-1}>
    <div className="xu-name fast-heading"><span>XLU &nbsp; / &nbsp; Utilities ETF</span><span className="xu-price"><strong>{cash(fund.at(-1)[1],2)}</strong> · {date(series.through)} close</span></div>
    <div className="fast-heading"><h1 className="tni-sp500-research-title">{publication.title}</h1></div>
    <div id="intro" className="xu-edition">
      <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a>
      <time dateTime={publishedAt}>Published {date(publishedAt)}</time>
      {details}
      <details className="xu-cutoffs"><summary>Data dates</summary>
       <dl>
        <div><dt>Stock weights and net assets</dt><dd>{date(profile.holdDate)}</dd></div>
        <div><dt>XLU and SPY closing prices</dt><dd>{date(series.through)}</dd></div>
        <div><dt>Inflation-adjusted returns</dt><dd>{date(history.at(-1).through[2])}</dd></div>
        <div><dt>Forward P/E and growth estimates</dt><dd>{date(valuationSnapshot.issuerDate)}</dd></div>
        <div><dt>Trailing P/E observed</dt><dd>{date(valuationSnapshot.peObserved)}</dd></div>
       </dl>
       <a href="#xlu-chart-data">View chart data and sources →</a>
      </details>
    </div>
    <div className="xu-opening">
      <p data-tni-finding="">{utility.lead.split(/(\d+\.\d+%)/).map((part,i)=>i%2?<strong key={i} style={{color:i===1?'#006d5b':'#355bbd'}}>{part}</strong>:part)}</p>

    </div>
    <UtilitiesFind study={utility} plain={plain}/>
    <PortfolioLinks symbol={symbol}/>
  </section>
  return <section className={guided?"sf-start xc-start":"sf-start"}>
    <div className="fast-heading"><h1 className="tni-sp500-research-title">{publication.title}</h1>{details}</div>
    {guided?<div className="xc-meta" id="intro">
     <span><b>{cash(fund.at(-1)[1],2)}</b> · {date(series.through)} close</span>
     <span>Holdings · {date(profile.holdDate)}</span>
     <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a>
    </div>:<FirstLook data={data} summary={summary}/>}
    {guided&&<PortfolioLinks symbol={symbol}/>}
    {!guided&&<div id="intro" className="tq-intro" data-no-chart-share="">{children}</div>}
   </section>
 }
function FromCalculator({period}){
 return <div className="ti-source"><span>{cash(period.amount,period.amount%1?2:0)} · {date(period.begin)} – {date(period.through)} · Total return, dividends reinvested</span><a href={period.back}>← Back to calculator</a></div>
}
function Metrics({period,list}){
 const [range,set]=useState('1Y')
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



function Board({panels:base,videos}){
 const [visits,remember]=useState({})
 const tools=useFundList()
 const edit=useExposure(guided)
 const explore=(tab,destination,selection)=>remember(previous=>({...previous,[destination]:{
  ...selection,back:'#'+key+'-'+tab,visit:(previous[destination]?.visit||0)+1
 }}))

 const panels={
   ...base,
   holdings:<>
    {guided?<><Exposure data={data} edit={edit}/><details className="xc-stocks">
      <summary>{symbol} price history and trading volume</summary><div className="tq-intro">{quote}</div>
    </details><details className="xc-stocks">
      <summary>Search all {data.stocks.length} equity holdings by ticker or company</summary>
      <FundHoldings profile={profile} stocks={data.stocks} edit={edit}/>
    </details></>:<FundHoldings profile={profile} stocks={data.stocks}/>}
    <details className="sector-breakdown">
      <summary>{utility?'XLU holdings full list · industries and price charts':<>All {data.stocks.length} stocks, industries and price charts</>}</summary>
      {guided?cloneElement(base.holdings,{edit}):base.holdings}
    </details>
   </>,
   'trading-lab':<TradingLab planner={props=><Plan {...props} study={planner}/>} execution symbol={symbol} rows={rows} source={prices} rangeCsv={rangeCsv}/>,
   compare:<><Compare investment={edit?.amount} amountControl={guided&&<Amount {...edit}/>} list={visits.compare&&!tools.custom?tools.risk:tools.compare} key={visits.compare?.visit} period={visits.compare} Curve={Curve} palette={palette} FromCalculator={FromCalculator}/>{guided&&<Expenses data={data} edit={edit}/>}</>,
   risk:<Metrics list={tools.risk} key={visits.risk?.visit} period={visits.risk}/>,
   calculator:<PurchaseCalculator data={tools.risk.rows} keys={tools.risk.tickers} controls={<FundTickers list={tools.risk} palette={palette} label="Risk calculator"/>} renderResults={result=><PurchaseBars result={result} palette={palette}/>} link={'#'+key+'-compare'} action={'Compare '+symbol+' with peers →'}/>
 }
 const signup=<aside id={key+'-market-tools'} className="sf-signup" aria-label="TNI research tools and free trial">
     <MarketTools detailed ticker={symbol}/>
     <div className="sf-trial">
      <a href={requestPage} target="_blank" rel="noopener" aria-label="Start a free 15-day Prediction Lab trial in a new tab">Start free trial <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h14m-6-6 6 6-6 6"/></svg></a>
      <span>15 days · No credit card</span>
     </div>
    </aside>

 return <>
   {!guided&&<div className="sf-next"><div className="sf-inline"><a className="xstudy" href={'#'+key+'-recovery-study'}><strong>{study.peak.slice(0,4)} peak</strong> {symbol} recovered {fmt(study.lag,0)} days sooner with dividends reinvested. <span>See chart →</span></a></div></div>}
   <ResearchBoard nextSteps={utility?active=><NextQuestions active={active} amount={edit.amount}/>:undefined} signup={signup} signupBelowTabs crashYear={study.peak.slice(0,4)} showHints
    Investment={(tab,onMethod)=><Investment edit={edit} method={tab} onMethod={onMethod} spyFrom={fund[0][0]} explore={(destination,selection)=>explore(tab,destination,selection)}/>}
    Menu={Menu} symbol={symbol} compare={['SPY',...peers].join(', ')} panels={panels} videoCount={0} videos={videos}/>
  </>
}
return {Header,Board,summary,ChartGuide,growth:utility&&<StaticGrowth history={history}/>,opening:guided&&<Exposure plain data={data}/>,fees:guided&&<Expenses data={data}/>,downloads:guided&&<Downloads {...{data,history,charts}}/>,links:<StudyLinks ticker={symbol} slug={slug}/>,compare:<CompareEmbed data={data} Curve={Curve}/>}
}

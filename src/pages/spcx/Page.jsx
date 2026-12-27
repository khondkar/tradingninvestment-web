import '../../pages/sectors/dow.css'
import '../../templates/AnnualReturnsResearch.css'
import '../../components/research/SoxlHoldings.css'
import '../../pages/IndustryReturnsPage.css'
import '../../components/research/TqqqSections.css'
import '../../components/research/DowReturnSections.css'
import '../../pages/xlf/xlf.css'
import '../../pages/sectors/investment.css'
import '../../pages/sectors/mmmDividends.css'
import {useEffect,useState} from 'react'
import {useResearchTabs} from '../../components/research/useResearchTabs'
import Quote from '../../components/research/ArticlePrice'
import publication from './publication.json'
import {MarketTools} from '../../components/research/MarketTools'
import Menu from '../../pages/xlf/Menu'
import RelatedMarkets from '../RelatedMarkets'
import {ArticleAuthorBio} from '../../components/research/AuthorBiography'
import {Returns,Holdings,Dividends,Fundamentals,Risk,Strategy,Compare,Recovery,Trading,sec,etf,valUrl} from './Panels'
import {Cash,Table,Tools,Tone} from './Tools'
import {data,priceData,usd,pct,date,end,last,risk,amountValue,ipo,entries,quoteUrl,stats,levels,months,tradingCsv} from './math.mjs'
import './style.css'
const {title}=publication
const ir='https://ir.spacex.com/updates/releases-details/2026/Space-Exploration-Technologies-Corp--Announces-Pricing-of-Initial-Public-Offering/default.aspx'
const tabs=[['holdings','Holdings'],['returns','Return'],['strategy-lab','Strategy lab'],['trading-lab','Trading lab'],['dividends','Dividends'],['compare','Compare'],['risk','Risk'],['fundamentals','Fundamentals'],['drawdown','Drawdown'],['recovery','Recovery']]
function Board(){
 const [tab,set]=useState('returns'),[config,update]=useState({a:0,b:end,method:1,raw:'10000'})
 const [seen,save]=useState(['returns','holdings','fundamentals','risk','dividends','compare','drawdown','recovery'])
 function open(t,scroll=false){
   set(t);save(old=>old.includes(t)?old:[...old,t])
   if(scroll)requestAnimationFrame(()=>document.getElementById('spcx-board').scrollIntoView({block:'start'}))
 }
 useEffect(()=>{
  function follow(){
   const target=location.hash.replace(/^#spcx-/,'')
   if(target==='monte-carlo'){open('strategy-lab');requestAnimationFrame(()=>document.getElementById('spcx-monte-carlo')?.scrollIntoView());return}
   if(tabs.some(([t])=>t===target))open(target,true)
   else if(!location.hash)open('returns')
   else requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView())
  }
  follow();window.addEventListener('hashchange',follow);return ()=>window.removeEventListener('hashchange',follow)
 },[])
 const panels={holdings:<Holdings/>,returns:<Returns {...{config,update}}/>,'strategy-lab':<Strategy/>,'trading-lab':<Trading/>,compare:<Compare {...{config,update}}/>,risk:<Risk config={config}/>,fundamentals:<Fundamentals/>,drawdown:<Recovery loss/>,recovery:<Recovery/>,dividends:<Dividends/>}
 const quick=useResearchTabs(id=>open(id.slice('spcx-'.length)),'spcx-'+tab)
 return <div className="tq-board" id="spcx-board">
 <Menu active={tab} label="SpaceX research" navProps={quick.nav}>
   {tabs.map(([t,label])=>{
    const link=quick.link('spcx-'+t)
    return <a key={t} {...link} onPointerEnter={link.onPointerMove} onClick={e=>{
     link.onClick(e)
     if(e.defaultPrevented && document.getElementById('spcx-board').getBoundingClientRect().top>innerHeight*.6)
       document.getElementById('spcx-board').scrollIntoView({block:'start'})
    }}>{label}</a>
   })}
 </Menu>
 <div className="dow-adjust tq-panels">{seen.map(t=><div key={t} id={t==='returns'?undefined:'spcx-'+t} hidden={t!==tab} data-tqqq-panel={t}>{panels[t]}</div>)}</div></div>
}
function Entry(){
 const [raw,change]=useState('10000'),[to,select]=useState(end)
 const amt=amountValue(raw),r=entries(amt,to)
 return <section id="spcx-ipo" className="s-content s-story">
 <div className="s-tag">SPCX &nbsp; / &nbsp; IPO STUDY</div>
 <h2>Same stock, same day. Why did one buyer lose money?</h2>
 <p>SpaceX priced its IPO at <b>$135</b>. The first public trade was <b>$150</b>, and shares closed at <b>$160.95</b> on June 12. Only investors with an IPO allocation could buy at the offer price through the offering.</p>
 <div className="tni-invest"><div className="ti-fields s-duo"><Cash value={raw} set={change}/><label>Value on<select value={to} onChange={e=>select(+e.target.value)}>{data.map(({i})=><option key={i} value={i}>{date(i)}</option>)}</select></label></div>
 {amt?<><div className="s-entries">
 <div className="s-tag">SpaceX &nbsp; / &nbsp; June 12, 2026</div>
 <h3>Three entry prices, three outcomes</h3><div className="s-plot-label">{usd(amt,amt%1?2:0)} held through {date(to)} · SPCX closed at {usd(data[to].SPCX,2)}</div>
 {r.map(o=><div className="s-ticket" key={o.key}><div><span>{o.key} <small>at {usd(o.x,2)}</small></span><strong>{usd(o.balance,amt<500?2:0)}</strong><Tone n={o.return}/></div><div><i style={{width:100*o.balance/r[0].balance+'%',background:o.return<0?'#bf503f':'#007766'}}/></div></div>)}
 <div className="s-gap">The IPO allocation ended <strong>{usd(r[0].balance-r[2].balance,2)}</strong> ahead of the first-close purchase.</div>
 </div>
 <Tools name="ipo" selector=".s-entries" title="SpaceX · The price of buying at the close" note="Source · SpaceX IPO announcement and ChartExchange · Fractional shares, before costs and taxes"/></>:<div className="ti-error" role="alert">Enter a positive amount up to $1 billion.</div>}</div>
 <p>On July 16, SpaceX closed below $135 for the first time. It spent <b>{data.filter(r=>r.SPCX<135).length} of {data.length} trading days</b> below the offer price through December 24. After the August low, the stock closed back above the IPO price on August 10. The first-close buyer was still underwater on December 24.</p>
 <p className="s-fine"><a href={ir}>SpaceX pricing announcement ↗</a> · <a href={quoteUrl}>Historical prices ↗</a> · <a href="#spcx-recovery">Test your own date →</a></p>
 </section>
}
function Article(){
 return <section className="s-content s-story">
 <h2>How much of the decline did SpaceX recover?</h2>
 <p>A $10,000 investment at the June 16 closing high fell to <b>{usd(10000*data[risk.low].SPCX/data[risk.high].SPCX)}</b> on August 5. The stock then rose {pct(last.SPCX/data[risk.low].SPCX-1).slice(1)} by December 24. That brought the investment back to <b>{usd(10000*last.SPCX/data[risk.high].SPCX)}</b>, still {pct(-risk.current).slice(1)} below its starting value.</p>
 <p><a href="#spcx-drawdown">Explore the drawdown →</a></p>
 <h2>What drove SpaceX’s earnings?</h2>
 <p>In the quarter ended September 30, Super Intelligence generated $7.56 billion of SpaceX’s $14.58 billion in revenue. Connectivity, which includes Starlink, accounted for $2.37 billion of the company’s $2.79 billion operating profit. <a href="#spcx-fundamentals">See all three businesses →</a></p>
 <h2 id="spcx-data">SpaceX chart data</h2>
 <details><summary>How did the three first-day purchases compare?</summary><Table label="First day results" cols={['Entry','Price','Dec 24 value','Return']} rows={entries(10000).map(r=>[r.key,usd(r.x,2),usd(r.balance),pct(r.return)])}/></details>
 <details><summary>Which investment did better from the first close?</summary><Table label="Total returns" cols={['Ticker','Total return','Low vs. peak']} rows={['SPCX','SPY','QQQ','NVDA','TSLA'].map(k=>{const s=stats(levels(k));return [k,pct(s.gain),pct(s.worst)]})}/></details>
 <details><summary>Monthly closes for SPCX</summary><Table cols={['Date','Close','From IPO']} rows={months.map(i=>[date(i),usd(data[i].SPCX,2),pct(data[i].SPCX/135-1)])} label="SPCX month end closes"/></details>
 <details><summary>Daily open, high, low and closing prices</summary><Table label="Daily prices in USD" cols={['2026','Open','High','Low','Close']} rows={data.toReversed().map(r=>[date(r.i,false),...[r.open,r.high,r.low,r.SPCX].map(n=>n.toFixed(2))])}/></details>
 <p><a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(tradingCsv)} download="SPCX-prices.csv">Download daily prices ↓</a></p>
 <h2 id="spcx-sources">Sources and methodology</h2>
 <p>The sample includes {data.length} daily closes from June 12 to December 24, 2026. The price chart and calculator start at the first close by default. The IPO study separately models the offer price and opening trade. All amounts use U.S. dollars.</p>
 <details><summary>Price history and benchmark data</summary>
 <p><a href={ir}>SpaceX’s offering terms</a> and <a href="https://www.nasdaq.com/newsroom/spacex-ipo-rocket-company-launches-historic-ipo">Nasdaq’s debut report</a> establish the first trading day. Prices come from <a href={quoteUrl}>ChartExchange</a> for SpaceX and <a href="https://chartexchange.com/symbol/nasdaq-tsla/historical/">TSLA</a>. We checked the latest SPCX close against <a href="https://stockanalysis.com/stocks/spcx/history/">Stock Analysis</a>. Volume is from ChartExchange and may vary by feed.</p>
 <p>For <a href="https://chartexchange.com/symbol/nyse-spy/historical/">SPY</a>, <a href="https://chartexchange.com/symbol/nasdaq-qqq/historical/">QQQ</a> and <a href="https://chartexchange.com/symbol/nasdaq-nvda/historical/">NVDA</a> we use ChartExchange from June 23 and TNI’s archived Yahoo Finance closing prices through June 22.</p></details>
 <details><summary>Price, total and inflation-adjusted returns</summary>
 <p>Price return divides the ending close by the initial close and subtracts one. Total return reinvests distributions at the closing price on each ex-dividend date after entry. Distribution histories come from Stock Analysis for <a href="https://stockanalysis.com/etf/spy/dividend/">SPY</a>, <a href="https://stockanalysis.com/etf/qqq/dividend/">QQQ</a> and <a href="https://stockanalysis.com/stocks/nvda/dividend/">NVDA</a>. No cash dividends were recorded for SpaceX or Tesla during this interval.</p>
 <p>Real returns multiply the total growth factor by the starting month’s CPI divided by the ending month’s CPI, then subtract one. Each date uses its month’s unadjusted <a href="https://fred.stlouisfed.org/series/CPIAUCNS">U.S. CPI-U</a>, available through November. Fractional shares are allowed. The calculator omits fees and taxes.</p></details>
 <details><summary>Filings, valuation and fund exposure</summary><p>The <a href={sec}>September 2026 Form 10-Q</a> provides GAAP results and business segment data. The <a href={valUrl}>valuation ratios</a> reflect the December 24 quote. The <a href={etf}>QQQ holdings snapshot</a> is dated December 25. Fund exposure uses its reported weight.</p></details>
 <details><summary>Drawdown, trading signals and simulations</summary><p>Each drawdown compares the current value with its highest prior or current close in the selected window. Recovery measures the first return to the entry value after the lowest close. Trading Lab uses daily highs and lows for exits and applies the selected slippage. Strategy Lab samples historical five-session blocks with replacement. A simulated outcome is hypothetical. The sample covers less than one year and cannot establish long-term performance.</p></details>
 </section>
}
function RelatedResearch(){
 return <section className="tq-library" id="related-research" aria-label="Related SPCX research">
   <h2>Related stocks, ETFs and indexes</h2>
   <div className="industry-links">
     <nav aria-label="Related stocks and sectors">
       <h3>Stocks and sectors</h3>
       <a href="/tsla-stock-returns/">TSLA · Tesla</a>
       <a href="/nvda-returns/">NVDA · NVIDIA</a>
       <a href="/ba-stock-price-returns-risk-backtests/">BA · Boeing</a>
       <a href="/mmm-stock-price-returns-risk-backtests/">MMM · 3M</a>
       <a href="/xli-stock-price-return-holdings-and-backtests/">XLI · Industrials</a>
       <a href="/xlk-stock-price-return-holdings-and-backtests/">XLK · Technology</a>
     </nav>
     <RelatedMarkets/>
   </div>
 </section>
}
export default function Page(){
 return <main data-no-chart-share="" className="tni-annual-page xlf-page dow-board mmm-charts sx"><div><article id="article">
 <section><h1 className="tni-sp500-research-title">{title}</h1>
 <div className="xlf-dates"><span>Nasdaq · SPCX</span> <span>June 12 – Dec 24, 2026</span></div>
 <div id="intro" className="tq-intro">
 <Quote symbol="SPCX" showAll series={priceData} source={{url:quoteUrl,label:"ChartExchange"}} footer={(first,through)=><Tools name="price" selector=".ap-chart" title={"SpaceX closing prices · "+first+" – "+through} note="Source · ChartExchange  /  Closing prices in USD"/>}>
 <div><dt><a href="#spcx-ipo">From $135 IPO</a></dt><dd className="s-up">{pct(last.SPCX/135-1)}</dd></div>
 <div><dt><a href="#spcx-risk">From closing high</a></dt><dd className="s-down">{pct(risk.current)}</dd></div>
 </Quote>
 <details className="tq-facts"><summary>Closing high $201.80 · June 16, 2026 · Stock details</summary><p>Space Exploration Technologies Corp. · Class A common stock · Nasdaq · USD. Debut returns start at the first public close of $160.95. Select the chart and use the arrow keys to inspect each day.</p></details>
 <div className="tq-actions"><strong>SPCX vs. QQQ and the market</strong><MarketTools ticker="SPCX"/></div></div>
 <p className="xlf-author">Research &amp; Analysis by <a href="https://tradingninvestment.com/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> · Quantitative Researcher · TradingNInvestment</p></section>
 <div id="board"><div className="tq-lab-intro linkbar">
 <a href="#spcx-ipo" className="xstudy"><strong>SpaceX’s first day</strong> By Dec 24, $10,000 grew to $11,493 for an IPO buyer and fell to $9,640 for a first-close buyer. <span>Test your entry →</span></a>
 <div><a href="#spcx-strategy-lab">Backtest a portfolio</a> · <a href="#spcx-trading-lab">Trading Lab</a> · <a href="#related-research">Related research</a> · <a href="#spcx-monte-carlo">Monte Carlo</a> · <a href="#spcx-returns">Investment calculator</a> · <a href="#spcx-drawdown">Drawdowns</a> · <a href="#spcx-data">Chart data</a> · <a href="#spcx-sources">Sources and methodology</a></div></div>
 <Board/><Entry/><Article/>
 <RelatedResearch/>
 <ArticleAuthorBio/></div></article></div></main>
}

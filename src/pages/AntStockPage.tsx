import {useState, type ReactNode} from 'react'
import ArticlePrice from '../components/research/ArticlePrice'
import {ArticleAuthorBio} from '../components/research/AuthorBiography'
import {MarketTools} from '../components/research/MarketTools'
import ResearchBoard from '../components/research/ResearchBoard'
import SoxlSeries from '../components/research/SoxlSeries'
import {date} from '../components/research/IndexRiskSections'
import {pct} from '../components/research/IndexReturnControls'
import TNIResearchIdentity from '../components/research/TNIResearchIdentity'
import type {QuoteSeries} from '../research/annual-returns/quoteSeries'
import {align,change,declines,monthly,offer,openingTrade,prices,purchase,realGain,risk} from '../research/antStock'
import ant from '../data/article-prices/ANT.json'
import qqq from '../data/article-prices/QQQ.json'
import spy from '../data/article-prices/SPY.json'
import cpi from '../data/market/stock-cpi.json'
import './AntStockPage.css'

const filings='https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm'
const release='https://www.anthropic.com/news/anthropic-prices-initial-public-offering'
const firstPrint='https://stockanalysis.com/news/anthropic-opens-34-percent-above-ipo-price/'
const study='/research/anthropic-ipo-debut-performance/'
const video='https://www.youtube.com/watch?v=52f_PlXMaOk'
const embed='https://www.youtube-nocookie.com/embed/52f_PlXMaOk?rel=0'
const title='Anthropic IPO: Who Really Gets the First-Day Gains?'
const history=prices(ant.rows,ant.adjusted)
const latest=history.at(-1)!, debut=history[0]
const quote:QuoteSeries={...ant,rows:history.map(p=>[p.date,p.close])}
const periods=monthly(history)
const closes=history.map(p=>p.close)
const draw=declines(closes)
const worst=draw.events[0]
const firstReturn=change(debut.close,latest.close)
const total=change(debut.adjusted,latest.adjusted)
const money=(x:number)=>x.toLocaleString('en-US',{style:'currency',currency:'USD'})
const days=(start:string,end:string)=>Math.round((Date.parse(end)-Date.parse(start))/86400000)
const level=(n:number)=>n<0?'tq-down':n>0?'tq-up':''
const palette=['#1164a3','#08796a','#ac5709']
const comparison=[align(history,qqq.rows),align(history,spy.rows)]
const matched=history.flatMap((p,i)=>{
  const q=comparison[0][i],s=comparison[1][i]
  return q&&s?[{date:p.date,ANT:p.close,QQQ:q,SPY:s}]:[]
})
const names=['ANT','QQQ','SPY'] as const
const line=(values:number[],label:string,index=0)=>({key:label,label,values,color:palette[index]})
const path=(xs:number[])=>xs.map(x=>change(xs[0],x))
const stamp=(p:number)=>date(history[p].date)
const entryPrices=[['IPO allocation',offer],['First trade',openingTrade],['First close',debut.close]] as const

function Sheet({columns,rows,caption}:{columns:string[],rows:ReactNode[][],caption:string}){
  return <div className="tq-scroll tq-long"><table className="tq-table">
    <caption>{caption}</caption>
    <thead><tr>{columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead>
    <tbody>{rows.map(([first,...rest],i)=><tr key={i}><th scope="row">{first}</th>
      {rest.map((v,k)=><td key={k}>{v}</td>)}</tr>)}</tbody>
  </table></div>
}
function Value({n}:{n:number}){return <strong className={level(n)}>{pct(n)}</strong>}
function Switch({labels,index,choose}:{labels:string[],index:number,choose:(n:number)=>void}){
  return <div className="tq-switch">{labels.map((text,i)=><button type="button" key={text} aria-pressed={i===index} onClick={()=>choose(i)}>{text}</button>)}</div>
}
function Overview(){
  return <section>
    <div><TNIResearchIdentity/></div><div>Anthropic, PBC · Nasdaq · Class A</div>
    <h1 className="tni-sp500-research-title">Anthropic (ANT) Stock Price, Returns &amp; Risk</h1>
    <div className="tq-intro">
      <ArticlePrice symbol="ANT" series={quote} showAll>
        <div><dt><a href="#ant-dividend-adjusted-return">From first close (total)</a></dt><dd>{pct(total)}</dd></div>
        <div><dt><a href="#ant-drawdown">From peak (price)</a></dt><dd>{pct(draw.series.at(-1)!)}</dd></div>
      </ArticlePrice>
      <details className="tq-facts"><summary>IPO {money(offer)} · First trade {money(openingTrade)} · First close {money(debut.close)} · Stock details</summary>
        <p>Anthropic priced its Class A shares on November 18, 2026. Public trading began on Nasdaq the following day. An allocation at the <a href={release}>offer price</a> earned <Value n={change(offer,debut.close)}/> by the close. Buying the <a href={firstPrint}>opening trade</a> returned <Value n={change(openingTrade,debut.close)}/> that day.</p>
      </details>
      <div className="tq-actions"><strong>Anthropic develops Claude, a family of AI models.</strong>
        <MarketTools ticker="ANT" label="ANT app tools"/></div>
    </div>
    <p>Research &amp; Analysis by <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> • Quantitative Researcher • TradingNInvestment</p>
  </section>
}

function Holdings(){
  return <section className="tq-content" id="ant-holdings">
    <h2>Who owns Anthropic?</h2>
    <p>Anthropic projected that Amazon and Google would together hold <strong>28% of its capital stock</strong> after the IPO and concurrent private placement. Both stakes were in Class N shares.</p>
    <Sheet caption="Selected holdings in the November 2026 IPO prospectus" columns={['Shareholder','Class N shares','Capital stock']} rows={[
      ['Amazon and affiliates','1,936,452,353',<>14.6%<i style={{width:'100%'}}/></>],
      ['Google LLC','1,774,959,745',<>13.4%<i style={{width:'91.78%'}}/></>],
    ]}/>
    <p className="tq-muted">These figures reflect the offering assumptions in <a href={filings}>Anthropic’s prospectus</a>. Holdings can change after listing.</p>
    <h3>How much voting power do public shareholders have?</h3>
    <p>Each listed Class A share carries one vote. The founders’ Class F share controls 50.1% of the vote on matters put to shareholders generally. Class A holders collectively control the other 49.9%.</p>
    <div className="tq-note">The share class matters. Amazon’s and Google’s percentages above describe economic ownership. The prospectus assigns voting power separately.</div>
  </section>
}

function Returns({adjusted=false}:{adjusted?:boolean}){
  const [view,setView]=useState(0)
  const metric=adjusted?'total':'price'
  const values=adjusted?ant.adjusted:closes
  const label='ANT '+metric+' return'
  return <section className="tq-content" id={adjusted?'ant-dividend-adjusted-return':'ant-price-return'}>
    <h2>{label} since the first close</h2>
    <p><Value n={adjusted?total:firstReturn}/> from {date(debut.date)} through {date(latest.date)}. {adjusted?'Adjusted closes include reinvested distributions.':'Closing prices exclude distributions.'}</p>
    {adjusted&&<div className="tq-note">A $10,000 purchase at the first close grew to <b>{money(10000*(1+total/100))}</b> with distributions reinvested. The price-only value was {money(10000*(1+firstReturn/100))}.</div>}
    <SoxlSeries label={label} rows={history} series={[line(path(values),adjusted?'Total return':'Price return')]}/>
    <Switch index={view} choose={setView} labels={['Monthly','Daily']}/>
    {view===0?<Sheet caption="The first month starts at the IPO day’s close. The latest month runs through the displayed date."
      columns={['Through',adjusted?'Adjusted close':'Close','Return']}
      rows={[...periods].reverse().map(r=>[date(r.end.date),money(adjusted?r.end.adjusted:r.end.close),<Value n={r[metric]}/>])}/>:
      <Sheet caption="Change from the prior trading close" columns={['Date',adjusted?'Adjusted close':'Close','Return']}
        rows={history.map((p,i)=>[date(p.date),money(values[i]),i?<Value n={change(values[i-1],values[i])}/>:'First close']).reverse()}/>}
  </section>
}

function RealReturn(){
  const [input,setInput]=useState('0')
  const valid=input!==''&&Number.isFinite(+input)&&+input>-100&&+input<=1000
  const released=periods.flatMap(p=>{
    const month=p.end.date.slice(0,7)
    // The shared CPI archive rolls forward each month, retaining only year ends.
    // Keep the listing-month CPI-U from the November 2026 BLS release.
    const value=(cpi as Record<string,number>)[month]??(month==='2026-11'?336.040:undefined)
    return value?[{...p,value}]:[]
  })
  const last=released.at(-1)
  return <section className="tq-content" id="ant-inflation-adjusted-return">
    <h2>ANT real return</h2>
    {last&&released.length>=2?<p>Through {date(last.end.date)}, purchasing power changed by <Value n={realGain(change(debut.adjusted,last.end.adjusted),change(released[0].value,last.value))}/> relative to November 2026, using monthly CPI-U.</p>:
      <p>Only the listing month has a published CPI reading in this series. A measured real return needs a second month of inflation data.</p>}
    <h3>Test a change in purchasing power</h3>
    <p>What if prices rose by this much between {date(debut.date)} and {date(latest.date)}?</p>
    <label className="ant-field">Assumed inflation for the whole period (%)
      <input type="number" step="0.1" min="-99.99" max="1000" value={input} onChange={e=>setInput(e.target.value)}/></label>
    <div className="tq-note" aria-live="polite">{valid?<>At {+input}% inflation, the <b>{pct(total)}</b> total return would be <Value n={realGain(total,+input)}/> in purchasing power. A $10,000 investment would be worth {money(10000*(1+total/100)/(1+Number(input)/100))} in listing-month dollars.</>:'Enter a percentage above −100 and up to 1,000.'}</div>
    <p className="tq-muted">This scenario divides the investment’s growth factor by the assumed rise in prices. Actual inflation uses the <a href="https://www.bls.gov/cpi/">BLS Consumer Price Index</a> with the <a href="https://www.bls.gov/news.release/archives/cpi_12102026.pdf">November 2026 base of 336.040</a>.</p>
  </section>
}
function Calculator(){
  const [amount,setAmount]=useState('10000')
  const [start,setStart]=useState(0)
  const [end,setEnd]=useState(history.length-1)
  const valid=Number.isFinite(+amount)&&+amount>0&&+amount<=1e12
  const investment=purchase(closes.slice(start,end+1),+amount)
  const option=(p:typeof debut,i:number)=><option key={p.date} value={i}>{date(p.date)}</option>
  return <section className="tq-content" id="ant-calculator">
    <h2>ANT investment calculator</h2>
    <p>Choose a purchase and sale at the daily closing price.</p>
    <div className="tq-inputs">
      <label>Investment ($)<input type="number" min=".01" step=".01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
      <label>Buy on<select value={start} onChange={e=>setStart(+e.target.value)}>{history.slice(0,end).map(option)}</select></label>
      <label>Sell on<select value={end} onChange={e=>setEnd(+e.target.value)}>{history.map((p,i)=>i>start?option(p,i):null)}</select></label>
    </div>
    <div aria-live="polite">{valid?<><div className="tq-note">Ending value <strong>{money(investment.ending)}</strong> · <Value n={investment.gain}/> · {money(investment.ending-Number(amount))} change</div>
      <Sheet caption="Historical price simulation" columns={['Purchase details','Value']} rows={[
        ['Buy price',money(closes[start])],['Shares',investment.shares.toFixed(4)],['Lowest closing value',money(investment.low)],
        ['Sell price',money(closes[end])],['With distributions reinvested',money(+amount*ant.adjusted[end]/ant.adjusted[start])],
      ]}/></>:'Enter a positive amount up to $1 trillion.'}</div>
    <p className="tq-muted">Assumes fractional shares and excludes taxes, spreads and trading fees.</p>
    <a href="#ant-entry">Compare the three IPO entry prices →</a>
  </section>
}

function Comparison({riskView=false}:{riskView?:boolean}){
  const [range,setRange]=useState(0)
  const rows=range?matched.slice(-range*5-1):matched
  const n=rows.length-1
  const series=names.map((name,i)=>line(rows.map(r=>r[name]),name,i))
  const paths=series.map(s=>({...s,values:path(s.values)}))
  const metrics=series.map(s=>risk(s.values,series[1].values))
  const p=(x:number|null)=>x===null?'—':x.toFixed(2)+'%'
  const ratio=(x:number|null)=>x===null?'—':x.toFixed(2)
  const r=metrics[0]
  return <section className="tq-content" id={riskView?'ant-risk':'ant-compare'}>
    <h2>{riskView?'How risky has ANT been?':'ANT vs. QQQ vs. SPY'}</h2>
    <div className="tq-heading"><p className="tq-muted">{date(rows[0].date)} – {date(rows[n].date)} · {n} daily returns</p>
      <Switch labels={['All','5 days','10 days']} index={range} choose={setRange}/></div>
    {riskView?<><div className="tq-note">ANT fell on <b>{r.down} of {n}</b> days. Its worst day was <Value n={r.worst}/>. Daily volatility was <strong>{p(r.dailyVol)}</strong> versus {p(metrics[1].dailyVol)} for QQQ.</div>
      <Sheet caption="Risk from matched daily price returns" columns={['Measure',...names]} rows={[
        ['Daily volatility',...metrics.map(m=>p(m.dailyVol))],
        ['Best day',...metrics.map(m=>pct(m.best))],['Worst day',...metrics.map(m=>pct(m.worst))],
        ['Average down day',...metrics.map(m=>p(m.meanLoss))],
        ['Worst 10% average',...metrics.map(m=>p(m.tail))],
        ['Max drawdown',...metrics.map(m=>pct(m.drawdown))],
        ['Beta vs. QQQ',...metrics.map(m=>ratio(m.beta))],
        ['Correlation to QQQ',...metrics.map(m=>ratio(m.correlation))],
      ]}/>
      <h3>Daily swings</h3>
      <SoxlSeries key={range} rows={rows.slice(1)} label="Daily price returns" series={series.map(s=>({...s,values:s.values.slice(1).map((v,i)=>change(s.values[i],v))}))}/>
      <p className="tq-muted">Volatility is the sample standard deviation of daily returns. The worst 10% average uses the {r.count} lowest {r.count===1?'return':'returns'}, rounding the count up. Beta measures sensitivity to QQQ. Correlation measures how closely daily moves line up.</p>
      <p>Short samples can change sharply with a single session. These figures cover the selected dates only.</p></>:<>
      <p>From the same starting close, ANT returned <Value n={paths[0].values[n]}/>, QQQ <Value n={paths[1].values[n]}/> and SPY <Value n={paths[2].values[n]}/>.</p>
      <SoxlSeries key={range} rows={rows} label="Cumulative price returns for ANT, QQQ and SPY" series={paths}/>
      <Sheet columns={['Ticker','Return','$10,000 became']} caption="Price change over the selected period" rows={paths.map(s=>[s.label,<Value n={s.values[n]}/>,money(10000*(1+s.values[n]/100))])}/>
      <p className="tq-muted">The starting point is a shared market close. Distributions are excluded. QQQ tracks the Nasdaq-100 and SPY tracks the S&amp;P 500.</p>
      <a href="#ant-risk">Compare volatility and losses →</a></>}
  </section>
}

function Decline({recovery=false}:{recovery?:boolean}){
  const end=worst.recovered
  const rebound=change(closes[worst.trough],closes[worst.peak])
  return <section className="tq-content" id={recovery?'ant-recovery':'ant-drawdown'}>
    <h2>{recovery?'How long did ANT take to recover?':'ANT drawdown from its closing high'}</h2>
    {recovery?<p>After the deepest decline, ANT needed <strong>{pct(rebound)}</strong> to break even. {end===null?'The prior closing high has yet to be regained.':<>It regained that high on <strong>{stamp(end)}</strong>, {end-worst.trough} trading sessions after the low and {days(history[worst.peak].date,history[end].date)} calendar days after the peak.</>}</p>:
      <p>ANT’s largest closing loss from a prior high was <Value n={worst.loss}/>. The price fell from <b>{money(closes[worst.peak])}</b> on {stamp(worst.peak)} to <b>{money(closes[worst.trough])}</b> on {stamp(worst.trough)}.</p>}
    <SoxlSeries rows={history} label={recovery?'Gain required to reach the prior high':'Distance from the running closing high'}
      series={[recovery?line(draw.series.map(v=>-v/(1+v/100)),'Gain needed',1):line(draw.series,'Drawdown',2)]}/>
    <Sheet caption="Closing-price declines, deepest first" columns={recovery?['Trough','Recovered','Sessions from low']:['Peak','Trough','Loss']}
      rows={draw.events.map(e=>recovery?[stamp(e.trough),e.recovered===null?'Open':stamp(e.recovered),e.recovered===null?'—':e.recovered-e.trough]:[stamp(e.peak),stamp(e.trough),<Value n={e.loss}/>])}/>
    <p className="tq-muted">Each decline starts at a closing high and ends at the first close back at or above that level. Intraday prices are excluded.</p>
    {recovery?<a href="#ant-drawdown">View drawdowns →</a>:<a href="#ant-recovery">See time to recovery →</a>}
  </section>
}

function EntryTest(){
  const [index,choose]=useState(1)
  const end=index?latest:debut
  const balances=entryPrices.map(([,v])=>10000*end.close/v)
  return <section className="tq-content tq-experiment" id="ant-entry">
    <h2>What did $10,000 buy on day one?</h2>
    <p>An IPO allocation and a purchase at the opening trade produced opposite results on the first day. Change the end date to see how much of that gap remains.</p>
    <Switch index={index} choose={choose} labels={['First close','Latest close']}/>
    <Sheet caption={'Value at the '+date(end.date)+' close of '+money(end.close)} columns={['Entry','Return','Value']}
      rows={entryPrices.map(([label,v],i)=>[<>{label}<small>{money(v)} per share</small></>,<Value n={change(v,end.close)}/>,
        <>{money(balances[i])}<i style={{width:100*balances[i]/balances[0]+'%'}}/></>])}/>
    <p>The IPO allocation bought {(10000/offer-10000/openingTrade).toFixed(2)} more shares than the opening trade. At this close, those extra shares were worth <b>{money(balances[0]-balances[1])}</b>.</p>
    <p className="tq-muted">Illustrative fractional purchases at the <a href={release}>IPO offer</a>, <a href={firstPrint}>first trade</a> and first close. Access to IPO shares was limited. Excludes distributions, fees and taxes.</p>
  </section>
}
function Film({playing}:{playing:boolean}){
  const [play,setPlay]=useState(false)
  return <article className="tq-feature">
    <header><small>Featured video · 6:55</small><a href={video} target="_blank" rel="noopener">YouTube ↗</a></header>
    <h3>{title}</h3>
    {playing||play?<iframe className="tq-player" title={title} src={embed+(play?'&autoplay=1':'')}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
      <a className="tq-poster" href={video} aria-label={'Play '+title} onClick={e=>{
        if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button!==0)return
        e.preventDefault()
        setPlay(true)
      }}>
        <img width="1280" height="720" src="/images/social/research/mega-ipo-outcomes-youtube-thumbnail.png" loading="lazy" alt="IPO returns at the offer and the opening trade"/>
        <svg aria-hidden="true" viewBox="0 0 72 52"><rect width="72" height="52" rx="13" fill="#e71926"/><path d="M30 13L51 26L30 39Z" fill="white"/></svg>
      </a>}
  </article>
}

function Library(){
  return <section className="tq-library">
    <h2>Anthropic IPO research</h2>
    <div className="tq-watch-grid"><Film playing={false}/>
      <div className="tq-study-list">
        <a href={study}><small>15 major IPOs</small><strong>Who earned the first-day gains? ↗</strong><span>Compare returns at the offer price and the opening trade.</span></a>
        <a href="#ant-entry"><small>ANT backtest</small><strong>Three ways to invest $10,000 →</strong><span>See how the same stock could produce a first-day gain or loss.</span></a>
        <a href="/ai-chip-stocks-vs-dot-com-crash/"><small>Market history</small><strong>AI chips and the dot-com crash ↗</strong><span>Compare semiconductor selloffs across two cycles.</span></a>
      </div>
    </div>
    <nav aria-label="Related market research">
      <a href="/stock-market-historical-returns/">Dow Jones returns by year</a>
      <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year history chart</a>
      <a href="/qqq-returns/">QQQ returns</a><a href="/tqqq-returns/">TQQQ research</a>
      <a href="/research/etfs/leveraged/">Leveraged ETFs</a>
    </nav>
    <EntryTest/>
    <h2>ANT stock questions</h2>
    <h3>What is Anthropic’s ticker?</h3>
    <p>Anthropic, PBC trades on Nasdaq under <strong>ANT</strong>. Its Class A shares began trading on November 19, 2026.</p>
    <h3>How much has Anthropic gained since its IPO?</h3>
    <p>Through {date(latest.date)}, the share price changed by <Value n={change(offer,latest.close)}/> from the $83 IPO offer, <Value n={change(openingTrade,latest.close)}/> from the $111.50 opening trade and <Value n={firstReturn}/> from the first close. The main chart uses closing prices.</p>
    <h3>Where do these figures come from?</h3>
    <p>TradingNInvestment calculates returns from Yahoo Finance’s daily prices for <a href="https://finance.yahoo.com/quote/ANT/history/">ANT</a>, <a href="https://finance.yahoo.com/quote/QQQ/history/">QQQ</a> and <a href="https://finance.yahoo.com/quote/SPY/history/">SPY</a>. This study covers {history.length} ANT sessions through {date(latest.date)}. The last price is a completed close.</p>
    <p>Historical calculations are for research only. A short trading history limits what these comparisons can tell us about future risk.</p>
  </section>
}

export default function AntStockPage(){
  const panels={
    holdings:<Holdings/>,'price-return':<Returns/>,'dividend-adjusted-return':<Returns adjusted/>,
    'inflation-adjusted-return':<RealReturn/>,calculator:<Calculator/>,compare:<Comparison/>,
    risk:<Comparison riskView/>,drawdown:<Decline/>,recovery:<Decline recovery/>,
  }
  return <main className="tni-annual-page ant-stock">
    <div>
      <Overview/>
      <ResearchBoard symbol="ANT" compare="QQQ, SPY, ANT" videoCount={1} panels={panels}
        videos={visible=><section className="tq-content" id="ant-video">
          <h2>ANT research video</h2>
          {visible&&<Film playing/>}
          <p>Recorded before the listing. This study follows 15 earlier IPOs and explains why the first trade matters.</p>
          <a href={study}>Read the study →</a>
        </section>}/>
      <Library/>
      <MarketTools ticker="ANT"/>
      <ArticleAuthorBio/>
    </div>
  </main>
}

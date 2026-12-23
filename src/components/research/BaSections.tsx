import ChartEmbedAction from './ChartEmbedAction'
import {useState} from 'react'
import {date} from './IndexRiskSections'
import dow from '../../data/market/dow/holdings.json'
import {benchmarks,comparison,market,rebound,stock} from '../../research/baStudy'
import {marketCapVideoUrl,marketCapEmbedUrl,marketCapPublication} from '../../research/market-cap-towers/publication'
import {money} from '../../research/leveraged-etf/tqqqStrategies'
import {createStockPanels} from './StockBoardPanels'
import PerformanceComparison from './PerformanceComparison'

// Boeing CUSIP 097023105. State Street publishes rolling holdings files.
const funds=[['SPY',0.201743],['DIA',1.92303],['XLI',2.41371],['XAR',3.017918]] as const
const holdings=[
  ...funds.map(([name,weight])=>({name,weight,date:'2026-12-21',
    path:'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-'+name.toLowerCase()+'.xlsx'})),
  {name:'Dow Jones',weight:dow.holdings.find(row=>row.ticker==='BA')!.weight,date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
]
export const {Holdings:BaHoldings}=createStockPanels({
  assets:['ba','dia','spy'],company:'Boeing',market,stock,holdings,funds:funds.map(([ticker])=>ticker),
  holdingNote:'State Street links download the latest ETF files. Their weights may differ from these dated snapshots.',
  videos:[],comparisonNote:'',
})

export function BaCompare(){
  return <section id="ba-compare" aria-label="Boeing and six ETFs">
    <PerformanceComparison dataset={comparison} defaults={benchmarks} id="ba-etfs" prefix="ba" symbol="BA"
      title="Boeing vs. six ETFs"
      introduction="Compare BA with the S&P 500 (SPY), Dow (DIA), industrials (XLI) and three aerospace and defense funds (ITA, XAR and PPA)."
      growthNote="Prices reflect reinvested dividends. Some funds also own Boeing shares."
      downloads={(custom,through)=><>
        <div className="tni-nasdaq-downloads">
          <a className="tni-nasdaq-download" href="/data/ba-comparison.csv" download="TNI-Boeing-six-ETFs.csv">Download BA and the six ETFs (CSV)</a>
          <a className="tni-nasdaq-download" href="/images/social/ba-rebound-og.png" download="TNI-Boeing-rebound.png">Download rebound chart (PNG)</a>
        </div>
        <p className="tni-nasdaq-note">Yahoo Finance adjusted closes through {through}. {custom?'The CSV covers the original seven tickers. ':''}The first date shared by all seven investments is {date(comparison.first_date)}.</p>
      </>}/>
  </section>
}

const films=[
  {title:'The Boeing 737 MAX crisis',detail:'CNBC examines the production and safety issues that followed the introduction of the 737 MAX.',url:'https://youtu.be/otCYl7_uU8Y',embed:'https://www.youtube-nocookie.com/embed/otCYl7_uU8Y'},
  {title:'Building the 777',detail:'See how Boeing assembles a widebody jet on the factory floor.',url:'https://youtu.be/oDrVQBgxsrc',embed:'https://www.youtube-nocookie.com/embed/oDrVQBgxsrc'},
  {title:'The ten largest U.S. companies by decade',detail:'TNI follows market leaders across decades.',url:marketCapVideoUrl,embed:marketCapEmbedUrl},
]
export const videoCount=films.length
export function BaVideos({visible}:{visible:boolean}){
  const [selected,select]=useState(0)
  const film=films[selected]
  return <section id="ba-video" className="tq-content">
    <h2>Boeing video research</h2>
    <p className="tq-muted">Explore the 737 MAX crisis, the 777 assembly line and a TNI study of market leaders.</p>
    {visible&&<iframe className="tq-player" title={film.title} src={film.embed} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
    {films.map((f,i)=><article key={f.url} className="tq-film">
      <button type="button" aria-pressed={i===selected} onClick={()=>select(i)}>▶ {f.title}</button>
      <p>{f.detail}</p><a href={i===2?marketCapPublication.path:'https://investors.boeing.com/'}>{i===2?'Read the study':'Boeing investor relations'} →</a> · <a href={f.url} target="_blank" rel="noopener">YouTube ↗</a>
    </article>)}
  </section>
}

export function BaCrisis(){
  const {stake,peak,low,twice,fall,gain,sessions,remaining,needed,balance,lowBuyer,withDividends,path}=rebound
  const [index,pick]=useState(0)
  const entry=path[index]
  const result=stake*twice.price/entry.price
  const lowIndex=path.indexOf(low)
  return <section className="tq-library" id="ba-rebound">
    <h2>How could Boeing gain {gain.toFixed(0)}% and still be down {(-remaining).toFixed(0)}%?</h2>
    <p>It depends on when you bought. At Boeing’s 2019 closing high, {money(stake)} bought {(stake/peak.price).toFixed(2)} shares.
      At the 2020 closing low, the same money bought {(stake/low.price).toFixed(2)} shares.
      By {date(twice.date)}, the first buyer had <strong>{money(balance(twice.price))}</strong> and the second had <strong>{money(lowBuyer)}</strong> before dividends.</p>
    <figure style={{margin:'1rem 0'}}>
      <img src="/images/social/ba-rebound-og.png" width="1200" height="630" loading="lazy" alt="Value of the original Boeing investment from the 2019 high through the 2020 rebound. The table gives each closing price and balance." style={{width:'100%',height:'auto'}}/>
      <ChartEmbedAction asset={"BA"} chart="study"/>
      <table style={{width:'100%',textAlign:'right',fontVariantNumeric:'tabular-nums',borderSpacing:'0 10px'}}>
        <caption style={{textAlign:'left',fontWeight:700}}>Value of $10,000 invested at the 2019 closing high</caption>
        <thead><tr><th scope="col" style={{textAlign:'left'}}>Date</th><th scope="col">BA close</th><th scope="col">Value</th></tr></thead>
        <tbody>{[peak,low,twice].map(row=><tr key={row.date}>
          <th scope="row" style={{textAlign:'left'}}><time dateTime={row.date}>{date(row.date)}</time></th>
          <td>${row.price.toFixed(2)}</td><td>{money(balance(row.price))}</td>
        </tr>)}</tbody>
      </table>
      <figcaption className="tq-muted">Split-adjusted closing prices, fractional shares, no additional deposits. The chart and table exclude dividends, taxes and trading costs. Reinvesting dividends would have left the first buyer with {money(withDividends)}.</figcaption>
    </figure>
    <p>BA lost {(-fall).toFixed(2)}% from the high. It then took {sessions} trading sessions to close at or above twice the low.
      That {gain.toFixed(2)}% rebound started from just {money(balance(low.price))}. Even then, BA needed another {needed.toFixed(1)}% gain to reach the old high.</p>
    <div style={{borderBlock:'1px solid #cad8dc',paddingBlock:'1rem'}}>
      <label htmlFor="ba-purchase"><strong>Move the $10,000 purchase date</strong></label>
      <p>Buy on {date(entry.date)} at ${entry.price.toFixed(2)} per share.</p>
      <input type="range" id="ba-purchase" min={0} max={path.length-1} value={index} aria-valuetext={date(entry.date)}
        style={{display:'block',width:'100%',minHeight:44,accentColor:'#006b55',cursor:'pointer',margin:0}} onChange={e=>pick(+e.target.value)}/>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {[[0,'2019 high'],[lowIndex,'2020 low']].map(([i,label])=><button key={i} type="button" aria-pressed={index===i}
          style={{background:index===i?'#0d486a':'white',color:index===i?'white':'#0d486a',border:'1px solid #0d486a',borderRadius:8,padding:'8px 15px',minHeight:44,cursor:'pointer'}} onClick={()=>pick(+i)}>{label}</button>)}
      </div>
      <p><output htmlFor="ba-purchase"><strong>{money(result)} on {date(twice.date)}</strong> ({result>stake?'+':''}{(100*(result/stake-1)).toFixed(2)}% before dividends)</output></p>
    </div>
    <p className="tq-muted">We identified both extremes in hindsight. The <a href="https://finance.yahoo.com/quote/BA/history/">daily price history</a> sets the dates.
      A <a href="https://www.sec.gov/Archives/edgar/data/1419828/000156459020028768/gs-424b2.htm">June 2020 filing</a> also reports the closing prices.
      Boeing <a href="https://investors.boeing.com/investors/investor-resources/default.aspx?section=additionalresources">suspended its common dividend</a> on March 20, 2020.</p>
    <a href="#ba-period-returns">Compare annual returns for Boeing and six ETFs →</a>
  </section>
}

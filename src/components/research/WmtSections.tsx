import ChartEmbedAction from './ChartEmbedAction'
import {useState} from 'react'
import {date} from './IndexRiskSections'
import dow from '../../data/market/dow/holdings.json'
import {benchmarks,comparison,crisisAssets,market,retailRace,stock} from '../../research/wmtStudy'
import {marketCapVideoUrl,marketCapEmbedUrl,marketCapPublication} from '../../research/market-cap-towers/publication'
import {money} from '../../research/leveraged-etf/tqqqStrategies'
import {createStockPanels} from './StockBoardPanels'
import PerformanceComparison from './PerformanceComparison'

// Walmart CUSIP 931142103. State Street publishes rolling holdings files.
const funds=[['SPY',0.853744],['DIA',1.451519],['XRT',1.497809],['XLP',10.938966]] as const
const holdings=[
  ...funds.map(([name,weight])=>({name,weight,date:'2026-12-21',
    path:'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-'+name.toLowerCase()+'.xlsx'})),
  {name:'Dow Jones',weight:dow.holdings.find(row=>row.ticker==='WMT')!.weight,date:dow.asOf,path:'/stock-market-historical-returns/#dow-holdings'},
]
export const {Holdings:WmtHoldings}=createStockPanels({
  assets:['wmt','dia','spy'],company:'Walmart',market,stock,holdings,funds:funds.map(([ticker])=>ticker),
  holdingNote:'State Street links download the latest ETF files. Their weights may differ from these dated snapshots.',
  videos:[],comparisonNote:'',
})

export function WmtCompare(){
  return <section id="wmt-compare" aria-label="Walmart and six ETFs">
    <PerformanceComparison dataset={comparison} defaults={benchmarks} id="wmt-etfs" prefix="wmt" symbol="WMT"
      title="Walmart vs. six ETFs"
      introduction="Compare WMT with the S&P 500 (SPY), Dow (DIA), retail (XRT), Russell 1000 Value (IWD), Russell 2000 Value (IWN) and consumer staples (XLP)."
      growthNote="Prices reflect reinvested dividends. Some funds also own Walmart shares."
      downloads={(custom,through)=><>
        <div className="tni-nasdaq-downloads">
          <a className="tni-nasdaq-download" href="/data/wmt-comparison.csv" download="TNI-Walmart-six-ETFs.csv">Download WMT and the six ETFs (CSV)</a>
          <a className="tni-nasdaq-download" href="/images/social/wmt-total-return-og.png" download="TNI-Walmart-2008.png">Download 2008 chart (PNG)</a>
        </div>
        <p className="tni-nasdaq-note">Yahoo Finance adjusted closes through {through}. {custom?'The CSV covers the original seven tickers. ':''}The shared history starts with XRT’s first close on June 22, 2006.
          {' '}Fund details from <a href="https://www.ssga.com/us/en/intermediary/etfs/spdr-sp-retail-etf-xrt">State Street</a> and iShares
          {' '}(<a href="https://www.ishares.com/us/products/239708/ishares-russell-1000-value-etf">IWD</a> and <a href="https://www.ishares.com/us/products/239712/ishares-russell-2000-value-etf">IWN</a>).</p>
      </>}/>
  </section>
}

const films=[
  {title:'Walmart’s early years, 1950–1990',detail:'Walmart looks back at the first stores and its early expansion.',url:'https://youtu.be/D5xKm8tf9Ks',embed:'https://www.youtube-nocookie.com/embed/D5xKm8tf9Ks'},
  {title:'Walmart in the 1990s',detail:'Walmart reviews its expansion from 1990 to 2001.',url:'https://youtu.be/R1D4rfS6Y28',embed:'https://www.youtube-nocookie.com/embed/R1D4rfS6Y28'},
  {title:'The ten largest U.S. companies by decade',detail:'TNI follows market leaders across decades.',url:marketCapVideoUrl,embed:marketCapEmbedUrl},
]
export const videoCount=films.length
export function WmtVideos({visible}:{visible:boolean}){
  const [selected,select]=useState(0)
  const film=films[selected]
  return <section id="wmt-video" className="tq-content">
    <h2>Walmart video research</h2>
    <p className="tq-muted">Two company histories from Walmart and a TNI study of market leaders.</p>
    {visible&&<iframe className="tq-player" title={film.title} src={film.embed} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
    {films.map((f,i)=><article key={f.url} className="tq-film">
      <button type="button" aria-pressed={i===selected} onClick={()=>select(i)}>▶ {f.title}</button>
      <p>{f.detail}</p><a href={i===2?marketCapPublication.path:'https://corporate.walmart.com/about/history'}>{i===2?'Read the study':'Company history'} →</a> · <a href={f.url} target="_blank" rel="noopener">YouTube ↗</a>
    </article>)}
  </section>
}

export function WmtCrisis(){
  const [wmt,spy,xrt]=crisisAssets
  return <section className="tq-library" id="wmt-2008">
    <h2>Did Walmart keep its lead after the 2008 crash?</h2>
    <p>Start with $10,000 in each investment. By the end of 2008, Walmart had grown to <strong>{money(wmt.ending)}</strong>. The XRT retail ETF had fallen to <strong>{money(xrt.ending)}</strong>. The S&amp;P 500 ETF (SPY) finished at {money(spy.ending)}.</p>
    <figure style={{margin:'1rem 0'}}>
      <img src="/images/social/wmt-total-return-og.png" width="1200" height="630" loading="lazy" alt="Walmart’s return turned negative in 2009 as the retail ETF rebounded. The table below gives both years’ returns and balances." style={{width:'100%',height:'auto'}}/>
      <ChartEmbedAction asset={"WMT"} chart="study"/>
      <table style={{width:'100%',textAlign:'right',fontVariantNumeric:'tabular-nums',borderSpacing:'0 10px'}}>
        <caption style={{textAlign:'left',fontWeight:700}}>Annual total returns and year-end value of $10,000 invested on December 31, 2007</caption>
        <thead><tr><th scope="col" style={{textAlign:'left'}}>Year</th><th scope="col">Walmart (WMT)</th><th scope="col">Retail ETF (XRT)</th></tr></thead>
        <tbody>{[
          [2008,retailRace.wmt.crashReturn,wmt.ending,retailRace.xrt.crashReturn,xrt.ending],
          [2009,retailRace.wmt.reboundReturn,retailRace.wmt.balance,retailRace.xrt.reboundReturn,retailRace.xrt.balance],
        ].map(([year,wr,wv,xr,xv])=><tr key={year}>
          <th scope="row" style={{textAlign:'left'}}>{year}</th>
          <td>{wr.toFixed(2)}%<br/>{money(wv)}</td><td>{xr.toFixed(2)}%<br/>{money(xv)}</td>
        </tr>)}</tbody>
      </table>
      <figcaption className="tq-muted">Dividends are reinvested. Each annual return starts at the previous year’s close. Both balances carry forward without additional deposits, taxes or trading costs.</figcaption>
    </figure>
    <p><strong>Walmart finished 2009 ahead by {money(retailRace.wmt.balance-retailRace.xrt.balance)}.</strong> {retailRace.firstPass&&<>XRT first pulled ahead that year at the close on {date(retailRace.firstPass)}. </>}By December 31, Walmart was back in front at {money(retailRace.wmt.balance)} versus {money(retailRace.xrt.balance)} for XRT.</p>
    <p>Why wasn’t a 77% rebound enough? XRT started 2009 with only {money(xrt.ending)}. It needed a gain of {(100*(10000/xrt.ending-1)).toFixed(1)}% just to get back to $10,000.</p>
    <a href="#wmt-period-returns">Compare every complete year across all seven investments →</a>
  </section>
}

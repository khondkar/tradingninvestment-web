import {useMemo,useState} from 'react'
import {InvestmentField,useInvestment} from './Investment'
import {median} from './math'
import {complete,end,pct,price,start} from './report'
import {toolsFor,WriterButtons} from './WriterTools'
import {InflationArt} from './InflationArt'
import {inflationCsv,inflationStory} from './inflationData'
import './InflationStudy.css'

const shortcuts:[string,number,number][]=[['All years',start,end],['1970s',1970,1979],['30Y',end-29,end],['10Y',end-9,end]]
const example=complete.find(r=>r.year===1994)!
const positive=complete.filter(r=>r.total_return>0).length
const medianYear=median(complete.map(r=>r.total_return))
const options=complete.map(r=><option key={r.year} value={r.year}>{r.year}</option>)

export default function InflationStudy(){
  const invest=useInvestment()
  const [[first,last],range]=useState([start,end])
  const s=useMemo(()=>inflationStory(first,last,invest.amount),[first,last,invest.amount])
  const selected=useMemo(()=>inflationCsv(s),[s])
  const name='TNI-inflation-'+first+'-'+last
  const {nominal,real}=s
  const mean=pct(nominal.mean),compound=pct(nominal.cagr),adjusted=pct(real.cagr)
  const lost=nominal.multiple>1&&real.multiple<1
  const explanation=lost?'Consumer prices rose faster than stocks.':
    nominal.multiple<1&&real.multiple>1?'Falling prices increased buying power despite the smaller balance.':
    s.n===1?'For one year, the average and compound rates are identical.':
    'The average gives each year equal weight. Returns compound on a changing balance.'
  return <section id="understanding-average-stock-market-return" className="mr-section ip-study" data-no-chart-share="" aria-labelledby="ip-title">
    <div className="ip-meta"><div className="mr-tag">U.S. stocks · {s.period}</div><span>Dividends reinvested</span></div>
    <h2 id="ip-title">{s.n===1?'Did stocks beat inflation in '+first+'?':
      lost?'Stocks gained '+pct(100*(nominal.multiple-1))+'. Why did buying power fall?':
      mean===compound?'What did stocks earn after inflation?':<>Why did a {mean} average return <span>compound at {compound}?</span></>}</h2>
    <div className="ip-answer">{explanation} <strong data-loss={real.cagr<0}>{s.n>1?'After inflation, buying power '+(real.cagr<0?'fell ':'grew ')+pct(Math.abs(real.cagr))+' a year.':'After inflation, stocks returned '+adjusted+'.'}</strong></div>
    <div className="ip-controls">
      <div className="ip-presets" role="group" aria-label="Date ranges">
        {shortcuts.map(([label,a,b])=><button type="button" key={label} aria-pressed={first===a&&last===b}
          aria-label={label+' ('+a+'–'+b+')'} onClick={()=>range([a,b])}>{label}</button>)}
      </div>
      <label className="ip-select"><span>From</span><select aria-label="Start year" value={first} onChange={e=>range([+e.target.value,Math.max(+e.target.value,last)])}>{options}</select></label>
      <label className="ip-select"><span>To</span><select aria-label="End year" value={last} onChange={e=>range([Math.min(+e.target.value,first),+e.target.value])}>{options}</select></label>
      <InvestmentField {...invest}/>
    </div>
    <figure className="ip-figure" data-title={s.title} data-summary={s.summary} data-note={s.note} data-period={s.period}
      data-description={s.description} data-download={name}>
      <figcaption className="mr-announce" aria-live="polite">{s.description}</figcaption>
      <InflationArt s={s} key={s.period}/>
    </figure>
    <div className="ip-actions">
      <span>Explore the line to see both values by year.</span>
      <div className="ip-files">
        <a href={selected} download={name+'.csv'} aria-label="Download inflation and balances by year as CSV">CSV ↓</a>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.ip-study')!.querySelector('.ip-figure')!,false,true)}>Share</button>
        <WriterButtons scope=".ip-study" target=".ip-figure"/>
      </div>
    </div>
    <details className="ip-data">
      <summary>How +50% and −50% leave you down 25%</summary>
      <p>A 50% gain turns $100 into $150. A 50% loss takes $75 off that larger balance. The two years average 0%, yet $75 remains. The compound annual growth rate (CAGR) is −13.40%. This happens even with zero inflation.</p>
      <p>CAGR is the constant annual rate that connects the starting and ending balances. For purchasing power, divide each year’s growth factor by its inflation factor, then compound those adjusted factors. The line shows the purchasing power of a fixed $100, measured in starting dollars. We divide $100 by the product of the annual inflation factors. A value above $100 means prices fell overall.</p>
      <p>In 1994, prices of U.S. stocks fell {pct(-example.price_return)}. Reinvesting dividends turned that into a {pct(example.total_return)} gain. With inflation at {pct(example.inflation)}, buying power fell {pct(-example.real_total_return)}. <button type="button" onClick={e=>{
        range([1994,1994]);e.currentTarget.closest('section')?.scrollIntoView()
      }}>Show 1994 ↑</button></p>
      <p>From {start} through {end}, {positive} of {complete.length} calendar years were positive with dividends reinvested. The median return was {pct(medianYear)}. Prices alone compounded at {pct(price.cagr)} a year. TNI uses reconstructed U.S. history before 1957. The chart excludes taxes and fees. <a href="#methodology-sources-verification">Sources and methods</a></p>
    </details>
  </section>
}

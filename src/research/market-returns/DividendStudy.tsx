import {useState, useMemo} from 'react'
import TableDisclosure from '../../components/research/TableDisclosure'
import {InvestmentField,useInvestment} from './Investment'
import {amountLabel} from './amount'
import {complete, end, money, nominal, pct, price} from './report'
import {dividendPath, summarize} from './math'
import {WriterButtons,toolsFor} from './WriterTools'
import {CompoundPlot,CompoundPrint} from './CompoundPlot'
import {dollars,description,multiple,delayedBalance} from './compoundMath'
import './DividendStudy.css'

type Period={n:number; price:{multiple:number};total:{multiple:number}}
const options=[10,20,30,50,100,complete.length]
const value=(v:number)=>v>0&&v<100?amountLabel(Math.round(v*100)/100):money(v)
export default function DividendStudy({periods}:{periods:Period[]}){
  const input=useInvestment(), {amount}=input
  const [n,select]=useState(complete.length)
  const [paths,setPaths]=useState(true)
  const [delay,setDelay]=useState(0)
  const [manual,changeScale]=useState<boolean|null>(null)
  const [all,expand]=useState(false)
  const log=manual??(n>=50)
  const data=useMemo(()=>{
    const years=complete.slice(-n)
    const start=years[0].year
    const annual=dividendPath(years,amount)
    const points=[{year:start-1,price:amount,total:amount,gap:0,share:0},...annual]
    const totalRate=summarize(years,'total_return').cagr
    const priceRate=summarize(years,'price_return').cagr
    return {annual,points,start,totalRate,priceRate}
  },[amount,n])
  const {annual,points,start,totalRate,priceRate}=data
  const last=annual.at(-1)!, share=last.share!, span=start+'–'+end
  const year=delay===n?'Never':String(start+delay)
  const balance=delayedBalance(points,delay)
  const ratio=multiple(last.total/last.price)
  const csv=useMemo(()=>{
    const file=['year_end,price_only_usd,dividends_reinvested_usd,difference_usd,share_of_total_pct'+
      (paths?',balance_reinvest_from_'+year.toLowerCase()+'_usd':''),
      ...points.map((d,i)=>[d.year,d.price.toFixed(2),d.total.toFixed(2),d.gap.toFixed(2),d.share!.toFixed(5),
        ...(paths?[delayedBalance(points,delay,i).toFixed(2)]:[])].join(','))]
    return 'data:text/csv;charset=utf-8,'+encodeURIComponent(file.join('\r\n'))
  },[points,year,paths,delay])
  const shown=all?annual:[...annual.slice(0,3),...annual.slice(-3)]
  const title='Growth of '+amountLabel(amount)
  const insight=paths&&delay>0?
    (delay===n?'With every dividend withdrawn, the final balance was '+value(last.price)+'.':
      'Starting reinvestment in '+year+' left '+value(balance)+' at the end of '+end+'.'):
    'Dividends and their growth accounted for '+dollars(last.gap)+' of the final '+dollars(last.total)+' ('+share.toFixed(1)+'%).'
  const note=(paths?'Each path has a different reinvestment start. Earlier dividends are withdrawn. ':'Price return excludes dividends. ')+
    (start<1957?'Pre-1957 returns are reconstructed. ':'U.S. stocks. ')+
    'Before inflation, taxes and fees. '+(log?'Log':'Linear')+' scale. '+
    'Sources · '+(start<1928?'Shiller, ':'')+'NYU Stern and Yahoo Finance.'
  return <section id="dividends-and-compounding" aria-labelledby="dc-title" className="mr-section dc-study" data-no-chart-share="">
    <div className="dc-heading">
      <div className="mr-tag">Dividends<span> and compounding</span></div>
      <span>{span} · {n} years</span>
    </div>
    <h2 id="dc-title" data-wide={title.length>20}>{title} <span>Price return vs. total return</span></h2>
    <div className="dc-options">
      <InvestmentField {...input}/>
      <div className="dc-windows" role="group" aria-label="Dividend comparison period">
        {options.map(k=><button key={k} type="button" aria-label={k===complete.length?'Full history, '+k+' years':k+' years'}
          aria-pressed={n===k} onClick={()=>{select(k);expand(false);setDelay(0)}}>{k===complete.length?'All':k+'Y'}</button>)}
      </div>
      <div className="dc-scale" role="group" aria-label="Balance scale">
        {[false,true].map(v=><button type="button" key={String(v)} aria-pressed={v===log} onClick={()=>changeScale(v)}>{v?'Log':'Linear'}</button>)}
      </div>
    </div>
    <figure className="dc-figure" data-title={'What did reinvesting dividends do to '+amountLabel(amount)+'?'}
      data-summary={insight} data-note={note} data-period={span}
      data-description={description(points,log)+' '+insight} data-download={'TNI-dividend-growth-'+start+'-'+end}>
      <figcaption className="dc-gain" aria-live="polite">
        <strong>{ratio}</strong>
        <div><b>the price-only balance</b><span title={value(last.gap)}>{dollars(last.gap)} more with dividends reinvested</span></div>
        <div className="dc-mode" role="group" aria-label="Reinvestment view">
          {[true,false].map(p=><button type="button" key={String(p)} aria-pressed={paths===p} onClick={()=>setPaths(p)}>
            <svg width="21" height="20" viewBox="0 0 22 20" stroke="currentColor" strokeWidth="1.9" fill="none" aria-hidden="true" strokeLinecap="round">
              <path d={p?'M2 14C9 14 10 2 20 2M2 14Q12 14 20 9M2 14C9 14 10 17 20 17':'M2 16L8 10L13 12L20 3M2 16L9 14L14 16L20 12'}/>
            </svg>{p?'Paths':'Gap'}</button>)}
        </div>
      </figcaption>
      <CompoundPlot key={span} points={points} log={log} delay={paths?delay:null} pick={setDelay}/>
      <CompoundPrint points={points} log={log} delay={paths?delay:null}/>
      {paths&&<div className="dc-choose">
        <div className="dc-readout">
          <label htmlFor="dc-year">{delay===n?'Reinvest':'Reinvest from'} <b>{year}</b></label>
          {delay===0?<span className="dc-cost">Each dot shows a final balance. Drag to change the start year.</span>:<span className="dc-cost">{delay<n?'After '+delay+(delay===1?' year':' years')+' of withdrawals':'With all dividends withdrawn'} · <b>{dollars(last.total-balance)} less invested</b></span>}
          <output htmlFor="dc-year" title={value(balance)}><b>{dollars(balance)}</b> in {end}</output>
        </div>
        <div className="dc-track" style={{'--dc-slots':n+1} as React.CSSProperties}>
          <input type="range" id="dc-year" min="0" max={n} value={delay} aria-label="First year to reinvest dividends"
            aria-valuetext={year+', ending balance '+value(balance)} onChange={e=>setDelay(Number(e.currentTarget.value))}/>
          <div aria-hidden="true">{[0,1,2,3,4].map(i=><span key={i}>{i===4?'Never':start+Math.round(n*i/4)}</span>)}</div>
        </div>
      </div>}
      <div className="dc-guide">
        <span>{paths?'Each line starts reinvesting in a different year. Earlier dividends are withdrawn.':'The shaded gap includes dividends and the returns they earned.'}</span>
        <span>{log?'Log scale · Equal steps show equal percentage changes.':'Linear scale · Equal steps show equal dollar changes.'}</span>
      </div>
    </figure>
    <div className="dc-bottom">
      <a href="#methodology-sources-verification">Sources &amp; method</a>
      <div className="dc-files">
        <a href={csv} download={'TNI-dividend-growth-'+span+'.csv'} aria-label="Download year-end balances as CSV">CSV<span> ↓</span></a>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.dc-study')!.querySelector('.dc-figure')!,false,true)}>Share</button>
        <WriterButtons scope=".dc-study" target=".dc-figure"/>
      </div>
    </div>
    <p className="dc-reading">Annualized returns differed by <strong>{(totalRate-priceRate).toFixed(2)} percentage points</strong>. Over {span}, {amountLabel(amount)} grew to <strong>{value(last.total)}</strong> with dividends reinvested and <strong>{value(last.price)}</strong> from price changes alone. The difference of <strong>{value(last.gap)}</strong> represents <strong>{share.toFixed(1)}%</strong> of the final balance. It includes the returns earned on reinvested dividends.{start<1957?' U.S. stock returns before 1957 are reconstructed.':''} Figures are before inflation, taxes and fees.</p>
    <TableDisclosure className="dc-tableblock" label={n+'-year return breakdown'}>
      <div className="mr-wealth" role="region" aria-label="Return breakdown" tabIndex={0}>
        <table className="mr-table dc-totals" data-tni-readable-table="data">
          <thead><tr><th>Source</th><th>Value</th><th>CAGR</th><th>Share</th></tr></thead>
          <tbody>
            <tr><th scope="row">Price return</th><td>{value(last.price)}</td><td>{pct(priceRate)}</td><td>{(100-share).toFixed(1)}%</td></tr>
            <tr><th scope="row">Reinvested dividends</th><td>+{value(last.gap)}</td><td>—</td><td>{share.toFixed(1)}%</td></tr>
            <tr><th scope="row">Total return</th><td>{value(last.total)}</td><td>{pct(totalRate)}</td><td>100%</td></tr>
          </tbody>
        </table>
      </div>
      <p className="mr-note">CAGR is the compound annual growth rate. The share of the final balance uses the unrounded difference between the two balances. The price-only series excludes all dividends.</p>
    </TableDisclosure>
    <TableDisclosure className="dc-tableblock" label="Reinvestment by year">
      <div className="mr-wealth" role="region" aria-label="Year-by-year balances" tabIndex={0}>
        <table className="mr-table dc-yearly" data-tni-readable-table="data">
          <thead><tr><th>Year</th><th>Price only</th><th>Total return</th><th>Difference</th><th>Share</th></tr></thead>
          <tbody>{shown.map((row,i)=><tr key={row.year} className={!all&&i===3?'dc-jump':''}>
            <th scope="row">{!all&&i===3&&<span aria-label="Intermediate years hidden">… </span>}{row.year}</th>
            <td>{value(row.price)}</td><td>{value(row.total)}</td><td>{value(row.gap)}</td><td>{row.share!.toFixed(1)}%</td>
          </tr>)}</tbody>
        </table>
      </div>
      <button type="button" className="dc-expand" aria-expanded={all} onClick={()=>expand(!all)}>{all?'Show summary ↑':'Show all '+n+' years ↓'}</button>
    </TableDisclosure>
    <TableDisclosure label="Compare holding periods">
      <p className="mr-note" id="dividend-return-table-description">Starting investment of {amountLabel(amount)}. The gap equals the total-return balance minus the price-only balance. All periods end in {end}.</p>
      <div className="mr-wealth" role="region" aria-label="Dividend comparison" tabIndex={0}>
        <table className="mr-table" aria-describedby="dividend-return-table-description">
          <thead><tr><th>Years</th><th>Price only</th><th>With dividends</th><th>Gap</th><th>Share of balance</th></tr></thead>
          <tbody>{periods.map(r=><tr key={r.n}>
            <th scope="row">{r.n}</th><td>{value(amount*r.price.multiple)}</td><td>{value(amount*r.total.multiple)}</td>
            <td>{value(amount*(r.total.multiple-r.price.multiple))}</td><td>{pct(100*(1-r.price.multiple/r.total.multiple))}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>Across the full {complete.length}-year reconstruction, {amountLabel(amount)} grew to {value(price.multiple*amount)} from prices alone and {value(nominal.multiple*amount)} with dividends reinvested. The gap represents {((1-price.multiple/nominal.multiple)*100).toFixed(1)}% of the final balance.</p>
    </TableDisclosure>
    <a className="mr-action" download="TNI-150-year-compounding.png" href="/images/social/sp500-150-year-compounding.png" onClick={event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      toolsFor(event.currentTarget,true)
    }}>Download the original long-term growth chart (PNG) ↓</a>
  </section>
}

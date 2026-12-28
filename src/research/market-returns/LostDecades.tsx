import {useMemo,useState} from 'react'
import {InvestmentField,useInvestment} from './Investment'
import {DecadePlot} from './DecadeArt'
import {annualized,change,decadeStory,rollingTen,calendarTen,isLoss,label} from './decadeData'
import {spoken} from './compoundMath'
import {WriterButtons,toolsFor} from './WriterTools'
import './LostDecades.css'
import TableDisclosure from '../../components/research/TableDisclosure'

export default function LostDecades(){
  const input=useInvestment()
  const [rolling,setRolling]=useState(false)
  const [year,focus]=useState<number|null>(null)
  const [onlyLosses,filter]=useState(true)
  const s=useMemo(()=>decadeStory(rolling,year,input.amount),[rolling,year,input.amount])
  const {all,focus:chosen,span,amount}=s
  const rows=onlyLosses?s.losses:all
  const title=chosen?'What ten years of stock returns bought':rolling?'When did ten years in stocks lose money?':'Which decades actually lost money?'
  const download='TNI-'+(chosen?'buying-power-'+chosen.span:rolling?'rolling-10-year-losses':'lost-calendar-decades')
  const index=chosen?all.indexOf(chosen):-1
  function setView(next:boolean){
    setRolling(next)
    focus(null)
  }
  return <section className="mr-section ld-study" aria-labelledby="ld-title" id="lost-decades" data-no-chart-share="">
    <div className="ld-cap"><div className="mr-tag">U.S. stocks</div><span>{span} · {all.length} {rolling?'rolling periods':'full decades'}</span></div>
    <h2 id="ld-title">Which decades actually lost money?</h2>
    <div className="ld-answer" aria-live="polite">{chosen?s.summary:s.headline}</div>
    <div className="ld-tools">
      <div className="ld-tabs" role="group" aria-label="Type of ten-year period">
        <button type="button" aria-pressed={!rolling} onClick={()=>setView(false)}>Calendar decades</button>
        <button type="button" aria-pressed={rolling} onClick={()=>setView(true)}>Rolling 10 years</button>
      </div>
      <InvestmentField {...input}/>
      <select className="ld-select" aria-label="Explore a ten-year period" value={year??''}
        onChange={e=>focus(e.target.value?Number(e.target.value):null)}>
        <option value="">{rolling?'Five examples':'Compare losses'}</option>
        {all.map(r=><option key={r.start} value={r.start}>{r.span}</option>)}
      </select>
    </div>
    {chosen&&<div className="ld-walk">
      <button type="button" onClick={()=>focus(null)}>← Comparison</button>
      <button type="button" disabled={index===0} onClick={()=>focus(all[index-1].start)}>‹ Previous</button>
      <button type="button" disabled={index===all.length-1} onClick={()=>focus(all[index+1].start)}>Next ›</button>
    </div>}
    <figure className="ld-figure" data-title={title} data-summary={s.summary} data-period={chosen?.span??span}
      data-download={download} data-description={s.description} data-note={s.note}>
      <figcaption className="ld-hidden">{s.description}</figcaption>
      <DecadePlot key={(rolling?'r':'c')+year} s={s} choose={focus}/>
      <div className="ld-guide">
        <span>{chosen?'Move across the chart to inspect each year.':rolling?'Columns show start years. Red marks a loss. Lines use a log scale.':'Each column is one decade. Red marks a loss.'}</span>
        <span>{chosen?'Dashed line = starting value.':'Select a period to see all ten years.'}</span>
      </div>
    </figure>
    <div className="ld-actions">
      <a href="#methodology-sources-verification">Sources &amp; method</a>
      <div className="ld-files">
        <a href={s.csv} download={download+'.csv'} aria-label="Download decade data as CSV">CSV ↓</a>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.ld-study')!.querySelector('.ld-figure')!,false,true)}>Share</button>
        <WriterButtons scope=".ld-study" target=".ld-figure"/>
      </div>
    </div>
    <p className="mr-note ld-note">Balances include reinvested dividends. CPI tracks consumer prices. Buying power is measured in each period’s starting dollars. {rolling?'Each January starts a new ten-year period. Adjacent periods share nine years.':'The '+calendarTen.length+' full calendar decades run from '+calendarTen[0].start+' through '+calendarTen.at(-1)!.end+'. Rolling 10 years covers all '+rollingTen.length+' January starts from '+rollingTen[0].start+' to '+rollingTen.at(-1)!.start+'.'}</p>
    <TableDisclosure className="ld-data" label={rolling?'Rolling 10-year returns':'Returns by decade'}>
      <div className="ld-tabs" role="group" aria-label="Show periods in table">
        <button type="button" aria-pressed={onlyLosses} onClick={()=>filter(true)}>Losses ({s.losses.length})</button>
        <button type="button" aria-pressed={!onlyLosses} onClick={()=>filter(false)}>All ({s.all.length})</button>
      </div>
      <div className="ld-scroll" role="region" aria-label="Ten-year returns" tabIndex={0}>
        <table className="mr-table">
          <thead><tr><th>Period</th><th>Balance</th><th>Buying power</th><th>Prices</th><th>Total CAGR</th><th>Real CAGR</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.start} data-loss={isLoss(r)}>
            <th scope="row"><a href="#ld-title" onClick={()=>focus(r.start)}>{label(r,rolling)}</a></th>
            <td className={r.cash<1?'mr-minus':''}>{spoken(amount*r.cash)}</td>
            <td className={r.real<1?'mr-minus':''}>{spoken(amount*r.real)}</td>
            <td>{change(r.prices)}</td>
            <td className={r.cash<1?'mr-minus':''}>{annualized(r.cash)}</td>
            <td className={r.real<1?'mr-minus':''}>{annualized(r.real)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mr-note">Prices show the cumulative change in consumer prices. CAGR is the compounded annual growth rate. A gain at the end can still hide a severe <a href="/sp-500-returns/">drawdown along the way</a>.</p>
    </TableDisclosure>
  </section>
}

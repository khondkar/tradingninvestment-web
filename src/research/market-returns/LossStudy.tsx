import {useMemo,useState} from 'react'
import {holdingResults as horizons,pct} from './report'
import {InvestmentField,useInvestment} from './Investment'
import {toolsFor,WriterButtons} from './WriterTools'
import {LossArt} from './LossArt'
import {dates,frequencyFile,history,lossStory,observed,periodsFile,yearsLabel,tail} from './lossData'
import './LossStudy.css'
import TableDisclosure from '../../components/research/TableDisclosure'

export default function LossStudy(){
  const invest=useInvestment()
  const [years,update]=useState(10)
  const [first,choose]=useState<number|null>(null)
  const row=horizons[years-1]
  const period=row.periods.find(p=>p.start===first)??row.worstReal
  const s=lossStory(row,period,invest.amount)
  const hold=(n:number)=>{update(n);choose(null)}
  const selected=useMemo(()=>periodsFile([row],invest.amount),[row,invest.amount])
  const full=useMemo(()=>periodsFile(horizons,invest.amount),[invest.amount])
  const zero=tail[0]
  return <section className="ls-study mr-section" id="rolling-loss-history" data-no-chart-share="" aria-labelledby="holding-title">
    <div className="ls-meta">
      <div className="mr-tag">U.S. stocks · {history}</div>
      <span>Dividends reinvested</span>
    </div>
    <h2 id="holding-title">How often did stocks lose money <span>over 1 to 30 years?</span></h2>
    {zero&&zero.worstReal.real_total_return>0&&<div className="ls-answer">Stocks beat inflation in all {zero.count} overlapping {zero.years}-year periods.</div>}
    <div className="ls-controls">
      <div className="ls-presets" role="group" aria-label="Holding period shortcuts">
        {[1,5,10,15,20,30].map(n=><button key={n} type="button" aria-label={yearsLabel(n)} aria-pressed={years===n} onClick={()=>hold(n)}>{n}Y</button>)}
      </div>
      <label className="ls-select"><span>Hold</span>
        <select aria-label="Years held" value={years} onChange={e=>hold(+e.target.value)}>
          {horizons.map(r=><option key={r.years} value={r.years}>{yearsLabel(r.years)}</option>)}
        </select>
      </label>
      <InvestmentField {...invest}/>
    </div>
    <figure className="ls-figure" data-title={s.title} data-summary={s.summary} data-description={s.desc}
      data-note={s.note} data-period={history} data-download={s.download}>
      <figcaption className="mr-announce" aria-live="polite">{s.desc}</figcaption>
      <LossArt s={s} hold={hold} choose={choose}/>
    </figure>
    <div className="ls-guide">
      <span>Select a point on the chart or a year on the strip.</span>
      <label className="ls-select"><span>Period</span>
        <select aria-label="Inspect an investment period" value={period.start} onChange={e=>choose(+e.target.value)}>
          {row.periods.map(r=><option key={r.start} value={r.start}>{dates(r)}</option>)}
        </select>
      </label>
      <button type="button" className="ls-worst" onClick={()=>choose(null)} disabled={period===row.worstReal}>Worst real return</button>
    </div>
    <div className="ls-actions">
      <span>Historical results. Losses remain possible.</span>
      <div className="ls-files">
        <a href={selected} download={years+'-year-periods.csv'} aria-label={'Download '+row.count+' selected periods as CSV'}>CSV ↓</a>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.ls-study')!.querySelector('.ls-figure')!,false,true)}>Share</button>
        <WriterButtons scope=".ls-study" target=".ls-figure"/>
      </div>
    </div>
    <TableDisclosure className="ls-data" label="Losses and returns by period">
      <p className="mr-note" id="holding-method">A dollar loss means the investment ended below its starting balance. A loss of buying power means it ended below that balance after inflation. Blue tiles show dollar losses. Red tiles show losses after inflation. The pale tiles show periods that broke even or gained. We reinvest dividends and exclude fees and taxes. Each period starts in January and ends in December. Consecutive 10-year periods share nine years. These historical frequencies do not predict the next period.</p>
      <div className="ls-links">
        <a href={frequencyFile} download="loss-frequency-1-to-30-years.csv">Summary CSV ↓</a>
        <a href={full} download="all-stock-market-holding-periods.csv">All {observed.toLocaleString('en-US')} periods ↓</a>
      </div>
      <div className="ls-scroll" role="region" tabIndex={0} aria-label="Loss frequency by holding period">
        <table className="mr-table mr-periods mr-holding" aria-describedby="holding-method">
          <caption>U.S. stocks · {history}</caption>
          <thead><tr>
            <th scope="col">Years<small>held</small></th>
            <th scope="col">Median<small>total / yr</small></th>
            <th scope="col">Dollar<small>losses</small></th>
            <th scope="col">Real<small>losses</small></th>
            <th scope="col">Worst real<small>per year</small></th>
          </tr></thead>
          <tbody>{horizons.map(r=><tr key={r.years} data-selected={r===row}>
            <th scope="row"><button type="button" onClick={e=>{hold(r.years);e.currentTarget.closest('section')?.scrollIntoView({block:'start'})}} aria-label={'View '+yearsLabel(r.years)}>{r.years}</button></th>
            <td>{pct(r.medianTotal)}</td><td>{r.nominalLosses} of {r.count}</td><td>{r.realLosses} of {r.count}</td>
            <td>{pct(r.worstReal.real_total_return)}<small>{dates(r.worstReal)}</small></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="ls-links"><a href="#rolling-returns">Rolling returns chart ↑</a><a href="#methodology-sources-verification">Sources and methods</a></div>
    </TableDisclosure>
  </section>
}

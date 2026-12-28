import {useMemo,useState} from 'react'
import {annualFile,end,pct} from './report'
import {type Measure,measures} from './math'
import {InvestmentField,useInvestment} from './Investment'
import {toolsFor,WriterButtons} from './WriterTools'
import {endings,horizonData,horizonStory,metrics,trailingTable} from './periodData'
import {PeriodPlot} from './PeriodPlot'
import {CurrentYear} from './AnnualExplorer'
import './PeriodStudy.css'
import TableDisclosure from '../../components/research/TableDisclosure'

export default function PeriodStudy(){
  const invest=useInvestment()
  const [last,setLast]=useState(end)
  const [mode,change]=useState<Measure>('total_return')
  const rows=useMemo(()=>horizonData(last,mode),[mode,last])
  const records=useMemo(()=>trailingTable(last),[last])
  const s=useMemo(()=>horizonStory(rows,mode,invest.amount),[rows,mode,invest.amount])
  return <section id="historical-return-summary" className="mr-section tp-study" data-no-chart-share="" aria-labelledby="tp-title">
    <div className="tp-head" id="sp500-chart-data">
      <div className="mr-tag">Trailing returns</div>
      <a href={annualFile} download>Annual data (CSV) ↓</a>
    </div>
    <h2 id="tp-title">Average stock market returns <span>over the last 10, 20, 30 and 100 years</span></h2>
    <div className="tp-tools">
      <div className="tp-modes" role="group" aria-label="Return measure">{measures.map(m=>
        <button type="button" key={m} onClick={()=>change(m)} aria-pressed={mode===m}>{metrics[m]}</button>)}</div>
      <InvestmentField {...invest}/>
      <label className="tp-year">End year
        <select value={last} aria-label="Last complete year in chart" onChange={e=>setLast(Number(e.target.value))}>
          {endings.map(y=><option key={y}>{y}</option>)}
        </select>
      </label>
    </div>
    <div className="tp-answer" aria-live="polite">{s.summary}</div>
    <figure className="tp-figure" data-title={s.title} data-summary={s.subtitle} data-period={rows[0].dots[0].first+'–'+last}
      data-note={s.note} data-download={s.download} data-description={s.description}>
      <figcaption className="mr-announce">{s.description}</figcaption>
      <PeriodPlot key={last+mode} rows={rows} amount={invest.amount} real={mode==='real_total_return'}/>
    </figure>
    <div className="tp-actions">
      <span>Select a dot to see the dates and annualized return.</span>
      <div className="tp-files">
        <a download={s.download+'.csv'} href={s.csv} aria-label="Download chart data as CSV">CSV ↓</a>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.tp-study')!.querySelector('.tp-figure')!,false,true)}>Share</button>
        <WriterButtons scope=".tp-study" target=".tp-figure"/>
      </div>
    </div>
    <TableDisclosure className="tp-details" label={'Returns over '+records.length+' holding periods'}>
      <p className="mr-note" id="period-key">All periods end in {last}. Average is the arithmetic mean of yearly returns with dividends. Price, total and real are compound annual growth rates. Total includes reinvested dividends. Real adjusts total return for inflation.</p>
      <table className="mr-table mr-periods" aria-describedby="period-key">
        <thead><tr><th>Period</th><th>Average<small>with dividends</small></th><th>Price<small>only</small></th><th>Total<small>with dividends</small></th><th>Real<small>after inflation</small></th></tr></thead>
        <tbody>{records.map(r=><tr key={r.n}>
          <th scope="row">{r.n===1?'1 year':r.n+' years'}<small>{r.n===1?last:r.first+'–'+last}</small></th>
          <td>{pct(r.total.mean)}</td><td>{pct(r.price.cagr)}</td>
          <td>{pct(r.total.cagr)}</td><td>{pct(r.real.cagr)}</td>
        </tr>)}</tbody>
      </table>
      <p className="mr-note">Each dot represents a holding period from January through December. Consecutive periods overlap. The median includes the highlighted period. Early U.S. returns include reconstructions. <a href="#methodology-sources-verification">Sources and methods</a></p>
    </TableDisclosure>
    <CurrentYear/>
  </section>
}

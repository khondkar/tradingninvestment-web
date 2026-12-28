import { InvestmentField, useInvestment } from './Investment'
import TableDisclosure from '../../components/research/TableDisclosure'
import { amountLabel } from './amount'
import { useMemo, useState } from 'react'
import HistoricalPeriodSlider from '../../components/research/HistoricalPeriodSlider'
import { measures, type Measure } from './math'
import { annualFile, date, end, latest, money, pct, rows, start } from './report'

import {AnnualPlot} from './AnnualArt'
import {annualModes,annualStory,metric,plural,signed} from './annualStory'
import {WriterButtons,toolsFor} from './WriterTools'
import './Annual.css'

const show = (v: number) => Number.isFinite(v) ? pct(v) : 'Pending'
const direction = (v: number) => v < 0 ? 'mr-minus' : ''
const presetLengths = [3, 5, 10, 20, 30, 50, 100]

export function CurrentYear() {
  if (!latest.is_ytd) return null
  const hasReal = Number.isFinite(latest.real_total_return) && latest.real_return_through
  return <aside className="mr-ytd">
    <b>{latest.year} year to date</b>
    <span>Through {date(latest.data_through)}, prices returned <strong>{pct(latest.price_return)}</strong> and total return was <strong>{pct(latest.total_return)}</strong>.{' '}
      {hasReal ? <>The latest inflation-adjusted return was <strong>{pct(latest.real_total_return)}</strong> through {date(latest.real_return_through)}, aligned with the latest CPI month.</> :
        'The real return is pending the first CPI reading of the year.'}</span>
  </aside>
}

export default function AnnualExplorer() {
  const investment=useInvestment()
  const {amount}=investment
  const [mode,setMode]=useState<Measure>('total_return')
  const [from,setFrom]=useState(start)
  const [to,setTo]=useState(latest.year)
  const [sign,setSign]=useState('All')
  const [grid,setGrid]=useState(true)
  const [target,setTarget]=useState(20)
  const [lookup,setLookup]=useState('')
  const records=[...rows].reverse().filter(r=>String(r.year).startsWith(lookup))
  const s=useMemo(()=>annualStory(from,to,mode,sign,target),[from,to,mode,sign,target])
  const {summary,period,best,worst,n,partial}=s
  const download='TNI-'+(grid?'year-grid':'timeline')+'-'+mode+'-'+from+'-'+to+'-'+sign.toLowerCase()
  const exportTitle=metric[mode]+' by year'+(sign==='All'?'':' · '+sign+' only')
  const reset=()=>{setFrom(start);setTo(latest.year);setSign('All');setTarget(20)}
  const changePeriod=(a:number,b:number)=>{setFrom(Math.min(a,b));setTo(Math.max(a,b))}
  return <section id="stock-market-returns-by-year" className="mr-section ya-section" aria-labelledby="ya-title" data-no-chart-share="">
    <div className="ya-mast"><div className="mr-tag">Annual data</div>
      <span>{period}{!!n&&' · '+n+' full '+plural(n)}</span>
    </div>
    <h2 id="ya-title">Stock market returns by year<span>, {start}–{latest.year}</span></h2>
    <div className="ya-tools">
      <div className="ya-seg ya-view" role="group" aria-label="Annual chart style">
        {[false,true].map(v=><button key={String(v)} type="button" aria-pressed={grid===v} onClick={()=>setGrid(v)}>
          <svg role="presentation" width="19" height="18" viewBox="0 0 20 18" fill="currentColor">
            {v?[0,1,2,3,4,5,6,7,8].map(i=><rect key={i} x={1+i%3*6.5} y={Math.floor(i/3)*6.5} width="5" height="5" rx="1"/>):
              <path d="M0 4h3v6H0zM4.2 10h3v6h-3zM8.4 1h3v9h-3zM12.6 10h3v4h-3zM16.8 3h3v7h-3z"/>}
          </svg>{v?'Year grid':'Timeline'}</button>)}
      </div>
      <div className="ya-seg ya-measure" role="group" aria-label="Annual return measure">
        {measures.map(k=><button type="button" key={k} aria-pressed={mode===k} onClick={()=>setMode(k)}>{annualModes[k]}</button>)}
      </div>
      <label className="ya-target">Gain <select aria-label="Gain threshold" value={target} onChange={e=>setTarget(+e.currentTarget.value)}>
        {[10,15,20,25,30,40,50].map(v=><option key={v} value={v}>{v}%+</option>)}
      </select></label>
    </div>
    {s.selected.length>0?<figure className="ya-figure" data-period={period} data-title={exportTitle} data-download={download}
       data-summary={n?s.headline:annualModes[mode]+' · Partial calendar year'} data-description={s.description} data-note={(grid?'Dark red marks losses of 20% or more. ':'')+s.note}>
      <figcaption className="ya-speak" aria-live="polite">{s.description}</figcaption>
      <AnnualPlot key={download} s={s} grid={grid}/>
      <div className="ya-caption">
        {partial&&<b><i/>{partial}</b>}
        {n>0&&<span>{s.ytd?'Counts exclude YTD. ':''}{grid?'Dark red marks losses of 20% or more.':'Select a bar to inspect a year.'}</span>}
      </div>
      <div className="ya-actions">
        <a href="#methodology-sources-verification">Sources &amp; method</a>
        <div className="ya-files">
          <a download={download+'.csv'} href={s.csv} aria-label="Download selected annual returns as CSV">CSV ↓</a>
          <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.ya-figure')!,false,true)}>Share</button>
          <WriterButtons scope=".ya-figure" target=".ya-print"/>
        </div>
      </div>
    </figure>:<p className="ya-empty" role="status">No years match this filter. <button type="button" onClick={reset}>Show all years</button></p>}
    <div className="ya-settings">
      <div className="ya-options">
        <div className="ya-presets" role="group" aria-label="Trailing full years">
          {presetLengths.map(k=><button type="button" key={k} aria-pressed={to===end&&from===end-k+1}
            onClick={()=>changePeriod(end-k+1,end)}>{k}Y</button>)}
          <button type="button" onClick={()=>{reset();setGrid(true)}}>Reset</button>
        </div>
        <div className="ya-seg ya-sign" role="group" aria-label="Filter years by sign">
          {['All','Positive','Negative'].map(k=><button key={k} type="button" aria-pressed={sign===k} onClick={()=>setSign(k)}>{k}</button>)}
        </div>
      </div>
      <HistoricalPeriodSlider minYear={start} maxYear={latest.year} startYear={from} endYear={to}
        currentYearIsYtd={latest.is_ytd} onChange={changePeriod}/>
    </div>
    {summary&&<>
      <div className="ya-facts">
        <div>Average<b>{pct(summary.mean)}</b></div>
        <div>Median<b>{pct(summary.median)}</b></div>
        <div>Up / down<b>{s.up} / {s.down}</b></div>
        <div>Best · {best.year}<b className={direction(best[mode])}>{signed(best[mode])}</b></div>
        <div>Worst · {worst.year}<b className={direction(worst[mode])}>{signed(worst[mode])}</b></div>
      </div>
      {sign==='All'&&<div className="ya-ending">
        <InvestmentField {...investment}/>
        <div><b>{amountLabel(amount)} {summary.multiple<1?'fell to':'grew to'} {money(summary.multiple*amount)}{mode==='real_total_return'?' in starting-year dollars':''}</b>
          <span>{s.full[0].year}{n>1?'–'+s.full[n-1].year:''} · {annualModes[mode]} · {pct(summary.cagr)} per year compounded</span>
        </div>
      </div>}
      <p className="mr-note ya-source">{n} full {plural(n)} · {s.note}</p>
    </>}

    <TableDisclosure label="Annual returns and inflation">
      <div className="mr-control mr-lookup">
        <label>Find a year <input type="search" inputMode="numeric" maxLength={4} placeholder="e.g. 2008" value={lookup}
          onChange={e=>setLookup(e.target.value.replace(/\D/g,''))}/></label>
        <a href={annualFile} download>Download all years (CSV) ↓</a>
      </div>
      <div className="mr-scroll" tabIndex={0} role="region" aria-label="Annual returns, newest year first">
        <table className="mr-table mr-year">
          <thead><tr><th>Year</th><th>Price</th><th>Total</th><th>Real</th><th>Inflation</th></tr></thead>
          <tbody>{records.map(row => <tr key={row.year}>
            <th scope="row">{row.year}{row.is_ytd && <small>YTD</small>}</th>
            {(['price_return','total_return','real_total_return','inflation'] as const).map(k =>
              <td key={k} className={k === 'inflation' ? '' : direction(row[k])}>{show(row[k])}
                {row.is_ytd && <small>{k === 'inflation' ? row.inflation_through || 'Pending' :
                  date(k === 'real_total_return' ? row.real_return_through : row.data_through).replace(', ' + row.year, '')}</small>}</td>)}
          </tr>)}</tbody>
        </table>
        {!records.length && <p>No matching year in {start}–{latest.year}.</p>}
      </div>
      <p className="mr-note">Total includes reinvested dividends. Real adjusts total return for inflation. Inflation is the change in consumer prices over the period shown. YTD figures are cumulative.</p>
    </TableDisclosure>
  </section>
}

import { lazy, Suspense, useMemo, useState } from 'react'
import HistoricalPeriodSlider from '../../components/research/HistoricalPeriodSlider'
import { median, measures, summarize, type Measure } from './math'
import { annualFile, date, end, latest, money, pct, rows, start } from './report'

const Chart = lazy(() => import('../../components/charts/SP500ReturnMethodChart'))
const modes = {
  total_return: 'With dividends',
  real_total_return: 'After inflation',
  price_return: 'Price only',
}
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
  const [mode, setMode] = useState<Measure>('total_return')
  const [from, setFrom] = useState(start)
  const [to, setTo] = useState(latest.year)
  const [sign, setSign] = useState('All')
  const selected = useMemo(() => rows.filter(r => r.year >= from && r.year <= to && Number.isFinite(r[mode])
    && (sign === 'All' || (sign === 'Positive' ? r[mode] > 0 : r[mode] < 0))), [from, to, sign, mode])
  const completed = selected.filter(r => !r.is_ytd)
  const values = completed.map(r => r[mode])
  const ordered = [...completed].sort((a, b) => a[mode] - b[mode])
  const low = ordered[0], high = ordered[ordered.length - 1]
  const summary = completed.length ? summarize(completed, mode) : null
  const ytd = selected.find(r => r.is_ytd)
  const through = mode === 'real_total_return' ? latest.real_return_through : latest.data_through
  const yearLabel = from === to ? String(from) : from + '–' + to
  const [lookup, setLookup] = useState('')
  const records = [...rows].reverse().filter(r => String(r.year).startsWith(lookup))

  return <section id="stock-market-returns-by-year" className="mr-section">
    <div className="mr-tag">Annual data</div>
    <h2>Stock market returns by year, {start}–{latest.year}</h2>
    <p>Pick a return measure and a range of years. Switch between up and down years to see how the size of gains and losses changed. The chart follows your selection. The annual table below keeps all three measures side by side.</p>
    <div className="mr-panel">
      <div className="mr-control">
        <div className="mr-segments" role="group" aria-label="Annual return measure">
          {measures.map(k => <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>{modes[k]}</button>)}
        </div>
        <div className="mr-segments" role="group" aria-label="Filter years by sign">
          {['All', 'Positive', 'Negative'].map(k => <button key={k} aria-pressed={sign === k} onClick={() => setSign(k)}>{k}</button>)}
        </div>
      </div>
      <div className="mr-presets"><span>Full years</span>
        {presetLengths.map(n => <button key={n} aria-pressed={to === end && from === end - n + 1}
          onClick={() => { setFrom(end - n + 1); setTo(end) }}>{n}Y</button>)}
        <button onClick={() => {setFrom(start); setTo(latest.year); setSign('All')}}>Reset</button>
      </div>
      <HistoricalPeriodSlider minYear={start} maxYear={latest.year} startYear={from} endYear={to}
        currentYearIsYtd={latest.is_ytd} onChange={(a,b) => {setFrom(Math.min(a,b));setTo(Math.max(a,b))}} />
      <div aria-live="polite">
        {summary ? <>
          <div className="mr-facts">
            <div>Average<b>{pct(summary.mean)}</b></div><div>Median<b>{pct(median(values))}</b></div>
            <div>Up / down<b>{values.filter(v => v>0).length} / {values.filter(v => v<0).length}</b></div>
            <div>Best · {high.year}<b>{pct(high[mode])}</b></div><div>Worst · {low.year}<b>{pct(low[mode])}</b></div>
          </div>
          <p className="mr-note">{completed.length} completed {completed.length === 1 ? 'year' : 'years'} · {modes[mode]}.{' '}
            {sign === 'All' && <>A $10,000 investment ended at {money(summary.multiple * 10000)}{mode === 'real_total_return' ? ' in starting-year dollars' : ''}, a compound rate of {pct(summary.cagr)} per year. </>}
            {ytd && 'The figures above exclude the partial year.'}</p>
        </> : <p>No completed years match these filters.</p>}
        {ytd && <p className="mr-note">{ytd.year} YTD through {date(through)} · {pct(ytd[mode])}</p>}
      </div>
      {selected.length > 0 && <Suspense fallback={<div className="mr-loading">Loading the annual chart…</div>}>
        <Chart mode={mode} data={selected} rangeLabel={yearLabel + (ytd ? ' YTD' : '') + (sign !== 'All' ? ' · ' + sign + ' years' : '')} />
      </Suspense>}
    </div>
    <div className="mr-control mr-lookup">
      <h3>Annual returns and inflation</h3>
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
  </section>
}

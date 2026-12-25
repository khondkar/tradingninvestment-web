import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useResearchTabs } from './useResearchTabs'
import { summarizeCompletedAnnualReturns } from '../../research/annual-returns/articleCalculations'
import { StatCard } from '../../research/annual-returns/pageShared'
import styles from './DowReturnSections.css?raw'

type Row = {
  year: number, price?: number, inflation?: number, total?: number, real?: number,
  realPrice?: number, estimated?: boolean, partial?: boolean
}
export type Method = 'total' | 'real'

export const sectionIds = (prefix: string) => ({
  drawdown: prefix + '-drawdown',
  recovery: prefix + '-recovery',
  price: prefix + '-price-return',
  total: prefix + '-dividend-adjusted-return',
  real: prefix + '-inflation-adjusted-return',
})
const tabs = [
  { key: 'price', title: 'Price return', detail: 'No dividends' },
  { key: 'total', title: 'Total return', detail: 'With dividends' },
  { key: 'real', title: 'Real return', detail: 'After inflation' },
  { key: 'drawdown', title: 'Drawdown', detail: 'Loss from peak' },
  { key: 'recovery', title: 'Recovery', detail: 'Time to regain peak' },
] as const

export function IndexNavigation({prefix, name, holdings = false, risk, compare, video, onSection}: {onSection?:(id:string)=>void, prefix: string, name: string, holdings?: boolean, risk?: boolean, compare?: string, video?: string}) {
  const holdingsTab = { key: 'holdings', title: prefix === 'sqqq' ? 'Exposure' : 'Holdings', detail: prefix === 'sqqq' ? 'Holdings & test' : prefix === 'dow' ? 'All 30 stocks' : 'Top 10 stocks' } as const
  const sections = {...sectionIds(prefix), holdings: prefix + '-holdings', risk: prefix + '-risk', compare: prefix + '-compare', video: prefix + '-video', strategy: prefix + '-strategy-lab'}
  const visibleTabs = [...(holdings ? [holdingsTab] : []), ...tabs.slice(0,3),
    ...(risk ? [{key:'risk' as const, title:'Risk', detail:'Volatility & ratios'}] : []),
    ...tabs.slice(3),
    ...(video ? [{key:'video' as const, title:'Video', detail:video}] : []),
    ...(compare ? [{key:'compare' as const, title:'Compare', detail:compare}] : []),
    ...(prefix === 'nasdaq' ? [{key:'strategy' as const, title:'Strategy Lab', detail:'Backtest · Monte Carlo · Optimizer'}] : [])]
  const defaultId = holdings && prefix !== 'nasdaq' && prefix !== 'dow' ? sections.holdings : sections.price
  const [activeId, setActiveId] = useState(defaultId)
  const quick=useResearchTabs(setActiveId,activeId)
  // A pushState change does not set :target. Mark the actual panels explicitly
  // after hydration and leave the CSS fragment fallback intact for static HTML.
  useLayoutEffect(()=>{
    const board=document.getElementById(prefix+'-return-measures')?.parentElement
    if(!board)return
    for(const {key} of visibleTabs){
      const panel=document.getElementById(sections[key])
      if(panel?.parentElement===board)panel.dataset.returnOpen=String(panel.id===activeId)
    }
    onSection?.(activeId)
  },[activeId,prefix,onSection])
  useEffect(() => {
    const syncHash = () => {
      let id = window.location.hash.slice(1)
      // Keep links to the original three Nasdaq tabs working.
      const legacy = ['nasdaq-tab-0','nasdaq-tab-1','nasdaq-tab-2'].indexOf(id)
      if (prefix === 'nasdaq' && legacy >= 0) {
        id = [sections.price, sections.recovery, sections.drawdown][legacy]
        window.location.replace('#' + id)
      }
      if (prefix === 'nvda' && (id === 'nvda-drawdown-recovery' || id === 'nvda-return-research')) {
        id = id === 'nvda-drawdown-recovery' ? sections.drawdown : sections.price
        window.location.replace('#' + id)
      }
      if (prefix === 'soxl') {
        const legacyIds: Record<string, string> = {
          'soxl-annual-returns': sections.price, 'soxl-stock-holdings': sections.holdings,
          'soxl-drawdown-recovery': sections.recovery, 'soxl-video-title': sections.video,
        }
        if (Object.hasOwn(legacyIds, id)) {
          id = legacyIds[id]
          window.location.replace('#' + id)
        }
      }
      const target=document.getElementById(id)
      const match=visibleTabs.find(tab=>sections[tab.key]===id||(
        target&&document.getElementById(sections[tab.key])?.contains(target)))
      setActiveId(match?sections[match.key]:defaultId)
      if(match&&target&&target.getClientRects().length===0)
        requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
    }
    syncHash()
    // A client-rendered section can mount after the browser resolved the
    // fragment. Reapply the anchor so the CSS :target panel is displayed.
    const anchor = window.location.hash.slice(1)
    if (Object.values(sections).includes(anchor) || anchor === prefix + '-price-distribution') {
      const target = document.getElementById(anchor)
      if (target && !target.matches(':target')) window.location.replace('#' + anchor)
    }
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [prefix, holdings, risk, compare, video])
  return <>
    <style>{styles}</style>
    <nav id={prefix + "-return-measures"} aria-label={name + " return measures"} {...quick.nav}>
      {visibleTabs.map(({ key, title, detail }) => <a key={key} {...quick.link(sections[key])}>
        <strong>{title}</strong><span>{detail}</span>
      </a>)}
    </nav>
  </>
}

export const pct = (n?: number) => n == null ? '—' : n>-100 && n<-99.995 ? n.toFixed(5)+'%' : new Intl.NumberFormat('en-US', {
  style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(n / 100)
const periodLabel = (row: Row) => row.partial ? row.year + ' YTD' : String(row.year)

export function ReturnStatistics({ method, rows, through, note, compact=false }: {
  method: Method, rows: Row[], through: string, note?: ReactNode, compact?: boolean
}) {
  const latest = rows[0]
  const lastFull = rows.find(row => !row.partial)!
  const observations = rows.flatMap(row => {
    const value = row[method]
    return value == null || row.partial ? [] : [{ year: row.year, value }]
  })
  const stats = summarizeCompletedAnnualReturns(observations)
  const firstYear = stats.completedYears[0].year
  const completed = `${stats.completedYearCount} completed calendar years`
  const currentValue = latest[method]
  const heading = method === 'total' ? 'Historical total return statistics' : 'Historical real return statistics'

  return <section aria-label={heading}>
    <h3>{heading}</h3>
    <p>The historical statistics cover {completed} ({firstYear}–{lastFull.year}). {note}</p>
    {compact?<dl className="nm-stats"><div><dt>Years covered</dt><dd>{firstYear}–{latest.year}</dd></div><div><dt>{latest.partial ? "Year to date" : "Latest year"} <small>· {through}</small></dt><dd>{pct(currentValue)}</dd></div><div><dt>Average annual return</dt><dd>{pct(stats.averageReturnPct)}</dd></div><div><dt>Median annual return</dt><dd>{pct(stats.medianReturnPct)}</dd></div><div><dt>Positive or flat years</dt><dd><small>{stats.nonNegativeCount} of {stats.completedYearCount}</small> {stats.nonNegativeRatePct.toFixed(2)}%</dd></div><div><dt>Negative years</dt><dd><small>{stats.negativeCount} of {stats.completedYearCount}</small> {stats.negativeRatePct.toFixed(2)}%</dd></div><div><dt>Best year <small>· {stats.bestYear.year}</small></dt><dd className="nm-gain">{pct(stats.bestYear.value)}</dd></div><div><dt>Worst year <small>· {stats.worstYear.year}</small></dt><dd className="nm-loss">{pct(stats.worstYear.value)}</dd></div></dl>:<div className="dow-adjust-stats">
      <StatCard label="Historical Coverage" value={`${firstYear}–${latest.year}`} detail={`Through ${through}`} />
      <StatCard label="Average Annual Return" value={pct(stats.averageReturnPct)} detail={`Arithmetic mean of ${stats.completedYearCount} years`} />
      <StatCard label="Median Annual Return" value={pct(stats.medianReturnPct)} detail={completed} />
      <StatCard label="Positive / Non-Negative Years" value={String(stats.nonNegativeCount)} detail={`${stats.nonNegativeRatePct.toFixed(2)}% of completed years`} />
      <StatCard label="Negative Years" value={String(stats.negativeCount)} detail={`${stats.negativeRatePct.toFixed(2)}% of completed years`} />
      <StatCard label="Best Year" value={pct(stats.bestYear.value)} detail={String(stats.bestYear.year)} />
      <StatCard label="Worst Year" value={pct(stats.worstYear.value)} detail={String(stats.worstYear.year)} />
      <StatCard label={latest.partial ? "Current Year Return" : "Latest Year Return"} value={pct(currentValue)} detail={`${periodLabel(latest)} · Through ${through}`}
        valueColor={currentValue == null ? undefined : currentValue >= 0 ? '#15803d' : '#b91c1c'} detailColor="#123b73" />
    </div>}
  </section>
}

export function ReturnChart({ method, history, showYearOptions = false, exportActions }: {
  method: Method; history: Row[]; showYearOptions?: boolean
  exportActions?: (rows: Row[], limit: number) => ReactNode
}) {
  const full = history.filter(row => !row.partial && row[method] != null)
  const decades = [...new Set(full.map(row => Math.floor(row.year / 10) * 10))]
  const [range, setRange] = useState('recent')
  const selected = full.filter((row, index) => {
    if (range === 'all') return true
    if (range === 'recent') return index < 10
    if (range.startsWith('year-')) return range === 'year-' + row.year
    return Math.floor(row.year / 10) * 10 === Number(range)
  })
  const limit = Math.max(10, Math.ceil(Math.max(...selected.map(row => Math.abs(row[method]!))) / 10) * 10)

  const displayRows = selected.slice().reverse()
  return (<>
    <figure className="dow-adjust-chart" data-no-chart-share={exportActions?'':undefined}>
      <figcaption>
        <strong>{method === 'total' ? 'Returns with dividends reinvested' : 'Returns after dividends and inflation'}</strong>
        <label>Chart period <select value={range} onChange={event => setRange(event.target.value)}>
          {showYearOptions && <option value="all">All years</option>}
          <option value="recent">Last 10 complete years</option>
          {decades.map(decade => <option key={decade} value={decade}>{decade}s</option>)}
          {showYearOptions && <optgroup label="Individual years">
            {full.map(({ year }) => <option key={year} value={'year-' + year}>{year}</option>)}
          </optgroup>}
        </select></label>
      </figcaption>
      <div className="dow-adjust-scale" aria-hidden="true"><span>−{limit}%</span><span>0%</span><span>+{limit}%</span></div>
      <ol aria-label="Annual returns, oldest first">
        {displayRows.map(row => {
          const value = row[method]!
          return <li key={row.year}>
            <span>{row.year}{row.estimated ? '*' : ''}</span>
            <span className="dow-adjust-track" aria-hidden="true">
              <i className={value < 0 ? 'loss' : 'gain'} style={{ width: Math.abs(value) / limit * 50 + '%' }} />
            </span>
            <b>{pct(value)}</b>
          </li>
        })}
      </ol>
      {selected.some(row => row.estimated) && <small>* Estimated using year-end dividend reinvestment.</small>}
    </figure>
    {exportActions?.(displayRows,limit)}
  </>)
}

export function ReturnTable({ method, history, caption }: { method: Method; history: Row[]; caption: string }) {
  return (
    <div className="dow-adjust-table" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Year</th>
          {method === 'total'
            ? <><th scope="col">Price return¹</th><th scope="col">With dividends</th></>
            : <><th scope="col">Inflation</th><th scope="col">Real price return¹</th><th scope="col">Real total return</th></>}
        </tr></thead>
        <tbody>{history.map(row => <tr key={row.year}>
          <th scope="row">{periodLabel(row)}{row.estimated ? '*' : ''}</th>
          {method === 'total'
            ? <><td>{pct(row.price)}</td><td><b>{pct(row.total)}</b></td></>
            : <><td>{pct(row.inflation)}</td><td>{pct(row.realPrice)}</td><td><b>{pct(row.real)}</b></td></>}
        </tr>)}</tbody>
      </table>
    </div>
  )
}

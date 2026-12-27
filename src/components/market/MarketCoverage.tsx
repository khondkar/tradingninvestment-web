import type { MarketTodaySnapshot } from '../../hooks/useMarketTodaySnapshot'
import { overviewData } from './overviewData'
import { periods } from './sectorData'
import './MarketBriefing.css'

export function MarketCoverage({snapshot}:{snapshot:MarketTodaySnapshot}){
  const v=overviewData(snapshot,false)
  const cutoff=Date.parse(snapshot.premarket?.updated_at_et||'')
  const older=[...v.early.values()].filter(q=>q.bar_start_et&&cutoff-Date.parse(q.bar_start_et)>1800000).length
  const longer=periods.slice(1).map(p=>{
    const sector=snapshot.sector_horizons?.[p.key]?.returns_by_sector
    return {name:p.short,n:Object.values(sector??{}).reduce((n,rows)=>n+Object.values(rows).filter(Number.isFinite).length,0)}
  })
  const fields=[{name:'Premarket',n:v.early.size},{name:'Day',n:v.regular.size},...longer]
  return <aside className="mb-coverage" aria-label="Market data coverage">
    <p><strong>S&amp;P 500 · {v.expected} listings.</strong> Each period includes only stocks with both prices needed to calculate a return.</p>
    <div>{fields.map(g=><span key={g.name}>{g.name} <b>{g.n||'—'}</b></span>)}</div>
    {!!older&&<small>At the premarket cutoff, {older} of {v.early.size} quotes came from before the final 30 minutes. Missing quotes are excluded.</small>}
  </aside>
}

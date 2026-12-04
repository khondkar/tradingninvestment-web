import { useMemo, useState } from "react"
import LeveragedEtfDrawdownComparison from "./LeveragedEtfDrawdownComparison"
import history from "../../data/charts/spyVsIndexDrawdowns.json"
import {episodes} from "../../data/charts/spyEpisodes.json"

const peakYears = [...new Set(episodes.map(row => row.peak.slice(0, 4)))]
const formatPeak = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"})

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86400000
export default function SpyRisk({view}: {view: "drawdown" | "recovery"}) {
  const [peak, setPeak] = useState(history.asset_summary.peak_date)
  const year = peak.slice(0, 4)
  const yearEpisodes = episodes.filter(row => row.peak.startsWith(year))
  const episode = episodes.find(row => row.peak === peak)!
  const selected = useMemo(() => {
    if (view === "drawdown") return history
    const end = episode.recovery ?? history.range.last_date
    return {...history, asset_summary: {...history.asset_summary,
      max_drawdown_pct: episode.loss, peak_date: peak, trough_date: episode.trough,
      recovery_date: episode.recovery,
      calendar_days_peak_to_trough: days(peak,episode.trough),
      calendar_days_trough_to_recovery: episode.recovery ? days(episode.trough,end) : null,
      total_calendar_days_underwater: episode.recovery ? days(peak,end) : null},
      data: history.data.filter(row => row.date >= peak && row.date <= end)}
  }, [episode, peak, view])
  return <>
    <div className="spy-risk-intro">
      <h2>{view === "recovery" ? "How long did SPY take to recover?" : "How far did SPY fall in each market decline?"}</h2>
      <p>Daily history covers {history.range.first_date} through {history.range.last_date}. Each episode starts at a closing high and ends when SPY first regains that level, including reinvested distributions.</p>
      {view === "recovery" ? <>
        <p>The financial crisis produced the deepest loss. The dot-com decline kept a peak buyer underwater for longer: someone who bought in March 2000 waited until October 2006 to break even. Select a peak to see where SPY bottomed and how long the climb back took.</p>
        <div className="spy-year-picker" role="group" aria-labelledby="spy-peak-year">
          <div id="spy-peak-year">Year of the market peak</div>
          <div className="spy-year-bar">
            {peakYears.map(value => <button key={value} type="button" aria-pressed={year === value}
              onClick={() => {
                if (value !== year) setPeak(episodes.find(row => row.peak.startsWith(value))!.peak)
              }}>{value}</button>)}
          </div>
        </div>
        <label>Explore a decline of 10% or more<select value={peak} onChange={e => setPeak(e.target.value)}>
          {yearEpisodes.map(row => <option value={row.peak} key={row.peak}>{formatPeak.format(new Date(row.peak))} peak · {row.loss.toFixed(2)}%</option>)}
        </select></label>
      </> : <p>SPY lost about 55% between October 2007 and March 2009. The 2020 crash shows how much a calendar-year figure can hide: SPY briefly lost a third of its value before finishing the year ahead. Follow the chart to compare their depth and duration.</p>}
    </div>
    <LeveragedEtfDrawdownComparison dataset={selected} view={view} />
  </>
}

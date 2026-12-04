import { useMemo, useState, type ReactNode } from "react"
import LeveragedEtfDrawdownComparison, { type LeveragedEtfDrawdownDataset } from "./LeveragedEtfDrawdownComparison"

type Episode = {peak: string; trough: string; recovery: string | null; loss: number}
type Props = {
  view: "recovery" | "drawdown"
  history: LeveragedEtfDrawdownDataset
  episodes: Episode[]
  basis: string
  articleName?: string
  explanation: ReactNode
}
const formatPeak = new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"})

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86400000
export default function RiskHistoryPanel({view, history, episodes, basis, explanation, articleName = history.asset}: Props) {
  const peakYears = [...new Set(episodes.map(row => row.peak.slice(0, 4)))]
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
  }, [episode, peak, view, history])
  return <>
    <div className="spy-risk-intro">
      <h2>{view === "recovery" ? `How long did ${articleName} take to recover?` : `How far did ${history.asset} fall in each market decline?`}</h2>
      <p>Daily history covers {history.range.first_date} through {history.range.last_date}. {basis}</p>
      {explanation}
      {view === "recovery" && <>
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
      </>}
    </div>
    <LeveragedEtfDrawdownComparison dataset={selected} view={view} />
  </>
}

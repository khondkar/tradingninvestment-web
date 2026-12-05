import history from "../../data/charts/spyVsIndexDrawdowns.json"
import {episodes} from "../../data/charts/spyEpisodes.json"
import RiskHistoryPanel from "./RiskHistoryPanel"
import { SpyResearchContext } from "./SpyArticleLinks"

export default function SpyRisk({view}: {view: "drawdown" | "recovery"}) {
  return <RiskHistoryPanel history={history} episodes={episodes} view={view}
    basis="Each episode starts at a closing high and ends when SPY first regains that level, including reinvested distributions."
    explanation={
      <>
        {view === "recovery" ?
          <p>The financial crisis produced the deepest loss. The dot-com decline kept a peak buyer underwater for longer: someone who bought in March 2000 waited until October 2006 to break even. Select a peak to see where SPY bottomed and how long the climb back took.</p> :
          <p>SPY lost about 55% between October 2007 and March 2009. The 2020 crash shows how much a calendar-year figure can hide: SPY briefly lost a third of its value before finishing the year ahead. Follow the chart to compare their depth and duration.</p>}
        <SpyResearchContext />
      </>
    } />
}

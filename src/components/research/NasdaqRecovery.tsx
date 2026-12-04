import {history, episodes} from "../../data/charts/nasdaqRecovery.json"
import RiskHistoryPanel from "./RiskHistoryPanel"

export default function NasdaqRecovery() {
  return <RiskHistoryPanel history={history} episodes={episodes} view="recovery" articleName="the Nasdaq Composite"
    basis="Each episode begins at a Nasdaq Composite closing high. Recovery is the first close back at or above that level. Both index series exclude dividends."
    explanation={<p>The Nasdaq lost 77.93% from its March 2000 peak to its October 2002 low. It first closed above the old high on April 23, 2015. Select a peak year to explore declines of at least 10%, see the path back to even, and compare it with the S&amp;P 500 over the same dates.</p>} />
}

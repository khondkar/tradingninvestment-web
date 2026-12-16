import './SpyHistory.css'
import { history, episodes } from "../../data/charts/nasdaqRecovery.json"
import RiskHistoryPanel from "./RiskHistoryPanel"

export default function NasdaqRisk({ view }: { view: "recovery" | "drawdown" }) {
  return (
    <RiskHistoryPanel
      view={view}
      history={history}
      episodes={episodes}
      articleName="the Nasdaq Composite"
      basis="Both indexes use daily closing levels and exclude dividends."
      explanation={view === "recovery" ? (
        <>
          <p>The Nasdaq gained 50% in 2003 and still ended the year about 60% below its March 2000 high. It took until April 23, 2015 for the index to close above that high again.</p>
          <p>Select a peak year, then a decline of at least 10%. The chart starts at the Nasdaq peak and follows the index to its first close back at that level, or to the latest observation if the recovery is still underway.</p>
        </>
      ) : (
        <p>The Nasdaq fell 77.93% from March 2000 to October 2002. At the bottom, each $100 of index value had shrunk to about $22. It took a gain of roughly 353% from that low to reach the old high again.</p>
      )}
    />
  )
}

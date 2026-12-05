import { lazy, type ReactNode } from "react"
import ResearchHistoryTabs from "./ResearchHistoryTabs"
import { SpyRelatedResearch } from "./SpyArticleLinks"

const SpyRisk = lazy(() => import("./SpyRisk"))
export default function SpyResearchTabs({children}: {children?: ReactNode}) {
  return <>
    <nav className="spy-research-tools" aria-label="Live market tools">
      <a href="https://app.tradingninvestment.com/prediction-lab?ticker=SPY">Prediction Lab</a>
      <a href="https://app.tradingninvestment.com/live/news">News Agent</a>
    </nav>
    <ResearchHistoryTabs asset="SPY" prefix="spy" sections={["Returns","Recovery","Drawdown"]}
      renderRisk={view => <SpyRisk view={view} />}>{children}</ResearchHistoryTabs>
    <SpyRelatedResearch />
  </>
}

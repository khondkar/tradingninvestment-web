import { lazy, type ReactNode } from "react"
import ResearchHistoryTabs from "./ResearchHistoryTabs"

const SpyRisk = lazy(() => import("./SpyRisk"))
export default function SpyResearchTabs({children}: {children?: ReactNode}) {
  return <ResearchHistoryTabs asset="SPY" prefix="spy" sections={["Returns","Recovery","Drawdown"]}
    renderRisk={view => <SpyRisk view={view} />}>{children}</ResearchHistoryTabs>
}

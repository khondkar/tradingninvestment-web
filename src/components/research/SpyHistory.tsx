import { lazy, Suspense, useState, type ReactNode } from "react"
import "./SpyHistory.css"

const SpyRisk = lazy(() => import("./SpyRisk"))
const sections = ["Returns", "Recovery", "Drawdown"] as const

export default function SpyResearchTabs({children}: {children?: ReactNode}) {
  const [current, select] = useState(0)
  return <>
    <div className="spy-research-tabs" role="tablist" aria-label="SPY historical performance">
      {sections.map((label, i) => <button key={label} type="button" role="tab" id={'spy-tab-'+i}
        aria-selected={current === i} aria-controls={'spy-panel-'+i} tabIndex={current === i ? 0 : -1}
        onClick={() => select(i)} onKeyDown={event => {
          const next = ({ArrowRight:(i+1)%3, ArrowLeft:(i+2)%3, Home:0, End:2} as Record<string,number>)[event.key]
          if (next === undefined) return
          event.preventDefault()
          select(next)
          document.getElementById('spy-tab-'+next)?.focus()
        }}>{label}</button>)}
    </div>
    {sections.map((section,i) => <section key={section} role="tabpanel" id={'spy-panel-'+i}
      aria-labelledby={'spy-tab-'+i} hidden={current !== i}>
      {section === "Returns" ? children : current === i &&
        <Suspense fallback={<p>Loading the {section.toLowerCase()} chart…</p>}>
          <SpyRisk view={section === "Recovery" ? "recovery" : "drawdown"} />
        </Suspense>}
    </section>)}
  </>
}

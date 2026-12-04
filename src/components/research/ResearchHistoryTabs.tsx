import { Suspense, useEffect, useState, type ReactNode } from "react"
import "./SpyHistory.css"

type Section = "Returns" | "Recovery" | "Drawdown"

export default function ResearchHistoryTabs({children, asset, prefix, sections, renderRisk}: {
  children?: ReactNode
  asset: string
  prefix: string
  sections: readonly Section[]
  renderRisk: (view: "recovery" | "drawdown") => ReactNode
}) {
  const [current, select] = useState(0)
  const tabCount = sections.length
  useEffect(() => {
    function openLinkedTab() {
      for (let i = 0; i < tabCount; i++) {
        const id = `${prefix}-tab-${i}`
        if (window.location.hash === "#" + id) {
          select(i)
          document.getElementById(id)?.scrollIntoView({ block: "center" })
          return
        }
      }
    }
    openLinkedTab()
    window.addEventListener("hashchange", openLinkedTab)
    return () => window.removeEventListener("hashchange", openLinkedTab)
  }, [prefix, tabCount])

  return <>
    <div className="spy-research-tabs" role="tablist" aria-label={asset+" historical performance"}>
      {sections.map((label, i) => <button key={label} type="button" role="tab" id={prefix+'-tab-'+i}
        aria-selected={current === i} aria-controls={prefix+'-panel-'+i} tabIndex={current === i ? 0 : -1}
        onClick={() => select(i)} onKeyDown={event => {
          const next = ({ArrowRight:(i+1)%sections.length, ArrowLeft:(i+sections.length-1)%sections.length, Home:0, End:sections.length-1} as Record<string,number>)[event.key]
          if (next === undefined) return
          event.preventDefault()
          select(next)
          document.getElementById(prefix+'-tab-'+next)?.focus()
        }}>{label}</button>)}
    </div>
    {sections.map((section,i) => <section key={section} role="tabpanel" id={prefix+'-panel-'+i}
      aria-labelledby={prefix+'-tab-'+i} hidden={current !== i}>
      {section === "Returns" ? children : current === i &&
        <Suspense fallback={<p>Loading the {section.toLowerCase()} chart…</p>}>
          {renderRisk(section === "Recovery" ? "recovery" : "drawdown")}
        </Suspense>}
    </section>)}
  </>
}

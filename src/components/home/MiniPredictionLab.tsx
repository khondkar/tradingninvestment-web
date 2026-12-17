import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { track } from './miniLabEvents'
import { markets } from './homeLinks'
const MarketOutlook = lazy(() => import('./MarketOutlook'))
export default function MiniPredictionLab({
  selected,
  setSelected,
}: {
  selected: number
  setSelected: (index: number) => void
}) {
  const [visible, setVisible] = useState(false)
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (window.location.hash === '#prediction-lab') {
      const ticker = new URLSearchParams(window.location.search).get('ticker')?.toUpperCase()
      const index = markets.findIndex((market) => market.ticker === ticker)
      if (index >= 0) setSelected(index)
    }
    if (typeof window.IntersectionObserver !== 'function') {
      const fallback = window.requestAnimationFrame(() => setVisible(true))
      return () => window.cancelAnimationFrame(fallback)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '160px' },
    )
    if (section.current) observer.observe(section.current)
    return () => observer.disconnect()
  }, [setSelected])
  const market = markets[selected]
  return (
    <section
      id="prediction-lab"
      ref={section}
      aria-label="Interactive Mini Lab"
    >
      <div className="market-selector">
        <div
          className="tni-mini-tabs seg"
          role="group"
          aria-label="Choose a market"
        >
          {markets.map((m, i) => (
            <button
              key={m.ticker}
              aria-pressed={i === selected}
              onClick={() => {
                setSelected(i)
                setVisible(true)
                track('mini_lab_market_selected', m.ticker)
              }}
            >
              <b>{m.ticker}</b>
              <span>{m.name}</span>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div className="tni-mini-app">
        <Suspense fallback={<p role="status">Loading ETF demo…</p>}>
          {visible ? (
            <MarketOutlook key={market.ticker} {...market} />
          ) : (
            <p role="status">Loading ETF demo…</p>
          )}
        </Suspense>
      </div>
    </section>
  )
}

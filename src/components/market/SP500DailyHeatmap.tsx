import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { HeatRow as MarketRecord } from './heatData'
import { makeHeatmapLayout } from './marketHeatmapLayout'
import './SP500DailyHeatmap.css'

import { percent as formatReturn } from './overviewData'
import { heatStyle, type Interval } from './heatData'
import type { ReactNode } from 'react'
function sectorName(name: string, width: number) {
  if (name === 'Information Technology') return 'Technology'
  if (name === 'Communication Services') return width < 193 ? 'Comms' : 'Communication'
  if (name === 'Consumer Discretionary' && width < 285) return 'Discretionary'
  if (name === 'Consumer Staples' && width < 240) return 'Staples'
  return name
}
export default function SP500DailyHeatmap({
  stocks, sector, onSelect,period,tooltip
}: {
  period:Interval
  tooltip:(stock:MarketRecord)=>ReactNode
  stocks: MarketRecord[]
  sector: string
  onSelect: (stock: MarketRecord) => void
}) {
  const [hover, setHover] = useState<{
    stock: MarketRecord; x: number; y: number
  } | null>(null)

  const host = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(950)

  useEffect(() => {
    const el = host.current
    if (!el) return

    const update = () =>
      setWidth(Math.max(250, Math.floor(el.clientWidth)))

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const visible = useMemo(
    () => sector === 'all'
      ? stocks
      : stocks.filter(s => s.sector === sector),
    [stocks, sector]
  )

  const height = sector !== 'all' ? Math.max(510, Math.min(1020, visible.length*(width < 630?13:8))) :
    width < 630 ? 3200 : width < 840 ? 1010 : Math.max(824,Math.round(width*.79))
  const tree = useMemo(
    () => makeHeatmapLayout(visible, width, height, true),
    [visible, width, height]
  )
  useEffect(() => setHover(null), [sector, stocks])

  useEffect(() => {
    const clear = () => setHover(null)
    window.addEventListener('scroll', clear, true)
    window.addEventListener('resize', clear)
    return () => {
      window.removeEventListener('scroll', clear, true)
      window.removeEventListener('resize', clear)
    }
  }, [])

  return (
    <section className="tni-hm-map-section" aria-label="Interactive sector heatmap">
      <div ref={host} className="tni-hm-map tni-hm-dynamic">
        {!visible.length && <p className="tni-hm-empty">No stock prices are available in this snapshot.</p>}
        {!!visible.length && <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}
          role="group" aria-label="S&P 500 stocks grouped by sector and sized by size of move">
          {(tree.children ?? []).map(group => {
            const gw = group.x1 - group.x0
            const average = d3.mean(group.leaves(), leaf => leaf.data.stock!.change_pct) ?? 0
            const label = sectorName(group.data.name,gw)
            const sectorTextSize = gw < 192 ? 14 : gw<240 ? 15 : 17
            return <g key={group.data.name} role="group" aria-label={group.data.name+' '+formatReturn(average)}>
              <text x={group.x0+1} y={group.y0+23} fontSize={sectorTextSize} fontWeight="700" fill="#102538">{label}</text>
              {gw >= label.length * sectorTextSize*.54 + 60 &&
                <text x={group.x1-1} y={group.y0+23} textAnchor="end" fontSize={gw<195?13:15} fontWeight="700"
                  fill={average<0?'#ac1f3a':'#00694e'}>{formatReturn(average)}</text>}
              {group.leaves().map(leaf => {
                const stock = leaf.data.stock!
                const highlighted = group.children?.[0]===leaf
                const w = leaf.x1-leaf.x0, h=leaf.y1-leaf.y0
                const inset = Math.min(1,w*.09,h*.09)
                const cx = (leaf.x1+leaf.x0)/2, cy=(leaf.y1+leaf.y0)/2
                const pct = formatReturn(stock.change_pct)
                const {background,color:fg}=heatStyle(stock.change_pct,period)
                // Allow extra space for wider uppercase characters in symbols like WDC.
                const units = .76*stock.ticker.length + .32*(stock.ticker.match(/W/g)?.length ?? 0) + .15*(stock.ticker.match(/M/g)?.length ?? 0)
                const ticker = Math.floor(Math.min(40,h*.44,(w-9)/units))
                const amount = Math.floor(Math.min(25,ticker*.83,(w-8)/(.62*pct.length),h*.28))
                const both = amount>=12 && h>=47 && ticker>=14
                const size = both?Math.min(ticker,Math.floor(h*.36)):Math.min(ticker,19)
                return <g key={stock.ticker} className="tni-hm-tile" role="button" tabIndex={0}
                  aria-label={`${stock.company} (${stock.ticker}), ${pct}, view details`}
                  onClick={()=>{setHover(null);onSelect(stock)}}
                  onKeyDown={e=>{
                    if(e.key==='Enter'||e.key===' '){e.preventDefault();setHover(null);onSelect(stock)}
                  }}
                  onMouseMove={e=>{
                    if(window.matchMedia('(hover: hover)').matches)setHover({stock,x:e.clientX,y:e.clientY})
                  }}
                  onMouseLeave={()=>setHover(null)}>
                  <rect x={leaf.x0+inset} y={leaf.y0+inset} width={w-inset*2} height={h-inset*2}
                    rx={Math.min(w*.08,h*.08,5)} fill={background} />
                  {highlighted&&w>20&&h>20&&<circle cx={leaf.x1-9} cy={leaf.y0+9} r={w>90?4:3} fill="#ffd35c" stroke="#584213" strokeWidth=".6"/>}
                  {size>=12&&<text x={cx} y={cy+(both?-amount*.64:0)} fontSize={size} fill={fg}>{stock.ticker}</text>}
                  {both&&<text className="tni-hm-tile-return" x={cx} y={cy+size*.64} fontSize={amount} fill={fg}>{pct}</text>}
                </g>
              })}
            </g>
          })}
        </svg>}
      </div>
      <div className="tni-hm-legend">Within a sector, larger tiles show bigger percentage moves.</div>
      {hover && (
        <div className="tni-hm-tooltip"
          role="tooltip"
          style={{
            left: Math.max(
              8, Math.min(hover.x + 16, window.innerWidth - 302)
            ),
            top: Math.max(
              8, Math.min(hover.y + 16, window.innerHeight - 310)
            )
          }}>
          {tooltip(hover.stock)}
        </div>
      )}
    </section>
  )
}

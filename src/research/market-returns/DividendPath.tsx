import { useId, useState } from 'react'
import { money, pct } from './report'
import { compactMoney, type RollingChart } from './rollingChart'
import { DividendEffect } from './DividendEffect'

export default function DividendPath({chart,compact}:{chart:RollingChart;compact:boolean}) {
  return compact ? <CompactPath chart={chart}/> : <DividendEffect chart={chart}/>
}

// Keep the compact chart within the height of existing third-party iframes.
function CompactPath({ chart }: { chart: RollingChart }) {
  const gradient = 'dividend' + useId().replace(/[^a-zA-Z0-9]/g,'')
  const [point, setPoint] = useState<number | null>(null)
  const { length, dividends, path, gapY } = chart
  const active = point ?? length - 1
  const row = dividends[active]
  const share = row.share == null ? '—' : pct(row.share)
  return <div className="mr-dividend-path">
    <div>
      <b>Reinvested dividends added</b>
      <div><strong title={money(row.gap)}>{compactMoney(row.gap)}</strong> by {row.year}</div>
      <small>{share} of the {compactMoney(row.total)} balance</small>
    </div>
    <div className="mr-gap-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#009d7c" stopOpacity=".37"/>
            <stop offset="1" stopColor="#34c8a4" stopOpacity=".04"/>
          </linearGradient>
        </defs>
        <path d={path + ' L100,100 Z'} fill={'url(#'+gradient+')'} />
        <path d={path} fill="none" stroke="#00735e" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <i style={{left: 100*(active+1)/length+'%', top:100*gapY(row.gap)+'%'}} />
      <div><span>Jan {dividends[0].year}</span><span>Dec {dividends[length-1].year}</span></div>
      {length > 1 && <input type="range" min={1} max={length} value={active+1}
        aria-label="Inspect dividend contribution by year" aria-valuetext={row.year + ', ' + money(row.gap) + ', ' + share}
        onChange={e => setPoint(Number(e.target.value)-1)}
        onPointerMove={e => {
          if (e.pointerType !== 'mouse') return
          const rect = e.currentTarget.getBoundingClientRect()
          setPoint(Math.max(0, Math.min(length-1, Math.round((e.clientX-rect.left)*length/rect.width)-1)))
        }}
        onPointerLeave={e => { if (e.pointerType === 'mouse') setPoint(null) }}
        onBlur={() => setPoint(null)} />}
    </div>
  </div>
}

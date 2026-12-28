import { memo, useMemo, useState } from 'react'
import { complete, pct, start } from './report'
import type { Mode, RollingChart } from './rollingChart'
import { displayDollars } from './rollingGraphic'
import { calendarRing, wheelSummary } from './returnWheel'
import './ReturnStory.css'

type DialProps = { first:number; last:number; measure:RollingChart['focus'] }
const YearDial = memo(function YearDial({ first,last,measure }:DialProps) {
  const {marks,arcs} = useMemo(()=>calendarRing(first,last,measure.key),[first,last,measure.key])
  const [point,setPoint] = useState<number|null>(null)
  const row = marks.find(m=>m.year===point)
  const count = last-first+1
  function inspect(e:React.PointerEvent<SVGSVGElement>){
    const box = e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-box.left)*400/box.width, y=(e.clientY-box.top)*400/box.height
    const r = Math.hypot(x-200,y-200)
    if(r<92 || r>200){setPoint(null);return}
    const distance=(m:typeof marks[number])=>(x-m.cx)**2+(y-m.cy)**2
    setPoint(marks.reduce((best,m)=>distance(m)<distance(best)?m:best).year)
  }
  const center = row ? pct(row.rate) : String(count)
  return <svg className="mr-year-dial" viewBox="0 0 400 400" role="slider" tabIndex={0}
    aria-label={'Inspect calendar years, '+measure.title.toLowerCase()}
    aria-valuemin={first} aria-valuemax={last}
    aria-valuenow={row?.year??last} aria-valuetext={row ? row.year+', '+pct(row.rate) : last+', '+pct(complete[last-start][measure.key])}
    onPointerMove={e=>{if(e.pointerType==='mouse')inspect(e)}} onPointerDown={inspect}
    onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setPoint(last)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse')setPoint(null)}} onBlur={()=>setPoint(null)}
    onKeyDown={e=>{
      if(e.key==='Escape'){setPoint(null);return}
      const i=row?.year??last
      const nav:Record<string,number>={ArrowLeft:i-1,ArrowDown:i-1,ArrowRight:i+1,ArrowUp:i+1,Home:first,End:last}
      if(e.key in nav){e.preventDefault(); setPoint(Math.max(first,Math.min(last,nav[e.key])))}
    }}>
    {arcs.map(({d,tone})=><path key={d} d={d} stroke={tone} strokeWidth="5.5" fill="none" strokeLinecap="round"/>)}
    {marks.map(({year,cx,cy,r,d,tone})=>d
      ? <path data-calendar-year={year} key={year} d={d} stroke={tone} strokeWidth={point===year?81:71} fill="none"/>
      : <circle data-calendar-year={year} key={year} cx={cx} cy={cy} r={r} fill={tone}
          stroke={point===year?'#061f34':'none'} strokeWidth="3"/>)}
    {row && <circle cx={row.cx} cy={row.cy} r="4.5" fill="white"/>}
    <g textAnchor="middle" fill="#0a2033" fontWeight="700" data-inspect={!!row}>
      <text x="200" y="158" fontSize={row?27:19} fill="#334e63">{row ? row.year : first===last ? first : first+'–'+last}</text>
      <text x="200" y={row?217:232} fontSize={row?(center.length>6?35:41):80} letterSpacing={row?-1.5:-4} fill={row ? (row.rate<0?'#a82941':'#005e52') : undefined}>{center}</text>
      <text x="200" y={row?249:261} fontSize={row?18:23} fill="#005e52">{row ? measure.title : count===1?'year':'years'}</text>
    </g>
  </svg>
})

type StoryProps = { chart:RollingChart; focusOn:(key:Mode)=>void }
export default function ReturnStory({chart,focusOn}:StoryProps) {
  const {current,comparison,focus,mode,length} = chart
  const {up,down,flat,multiple} = wheelSummary(chart)
  const showMultiple = mode==='all' && multiple!==null
  return <div className="mr-story">
    <div className="mr-calendar">
      <YearDial first={current.start} last={current.end} measure={focus}/>
      <div className="mr-counts">
        <span>{up} up</span><span>{down} down</span>{flat>0&&<span>{flat} flat</span>}
      </div>
      <div className="mr-calendar-label">Annual {focus.title.toLowerCase()}s</div>
    </div>
    <div className="mr-finding">
      <strong>{showMultiple?multiple:(up/length*100).toFixed(1).replace(/\.0$/,'')+'%'}</strong>
      {showMultiple ? <div>the price‑only balance<span>with dividends reinvested</span></div>
        : <div>of years were positive<span>Based on {focus.title.toLowerCase()}s</span></div>}
    </div>
    <div className="mr-outcomes">
      <div className="mr-outcome-labels" aria-hidden="true"><span>Return</span><span>Ending value</span><span>Per year</span></div>
      <div className="mr-results" role="group" aria-label="Compare ending values and annualized returns">
        {comparison.map(m=>{
          const {figure,unit}=displayDollars(m.wealth)
          const longForm=unit && unit!=='thousand'
          return <button key={m.key} type="button" aria-label={m.title} aria-pressed={mode===m.key}
            aria-description={m.exact+', '+m.rate+' per year. Select to see '+(mode===m.key?'all three returns.':'this return alone.')}
            title={m.title+' · '+m.exact} onClick={()=>focusOn(m.key)}
            style={{'--tone':m.color} as React.CSSProperties}>
            <span>{m.title}<small>{m.detail}</small></span>
            <strong>{longForm?figure:m.balance}{longForm&&<em> {unit}</em>}</strong>
            <b>{m.rate}</b>
          </button>
        })}
      </div>
      <div className="mr-result-hint">{mode==='all' ? 'Select a return to see it on its own' :
        <button type="button" onClick={()=>focusOn('all')}>Show all three</button>}</div>
    </div>
  </div>
}

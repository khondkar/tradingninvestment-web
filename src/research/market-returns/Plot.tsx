import { useId } from 'react'
import { curveMonotoneX, line as trace } from 'd3'
import { metrics, type RollingChart } from './rollingChart'
import { pct } from './report'

const tint = { price_return:'#f5ac3d', total_return:'#20b897', real_total_return:'#7393f1' }

// Interpolate through every observed annual rate, without overshooting local extrema.
const strokePath = trace<[number,number]>().curve(curveMonotoneX)

export function PlotInk({chart}: {chart:RollingChart}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g,'')
  const {lines, focus, index, barsView, bars, y, mode, x, last} = chart
  const zero = 100*y(0)
  const paths = lines.map(l => ({...l, d:strokePath(l.vertices)!}))
  const primary = paths.find(l => l.key === focus.key)
  const wide = mode !== 'all'
  return <>
    <defs>
      <linearGradient id={id+'-wash'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={zero}>
        <stop offset="0%" stopColor={tint[focus.key]} stopOpacity=".42" />
        <stop offset="62%" stopColor={tint[focus.key]} stopOpacity=".15"/>
        <stop offset="100%" stopColor={tint[focus.key]} stopOpacity=".025"/>
      </linearGradient>
      {metrics.map(m => <linearGradient key={m.key} id={id+m.key} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={m.color}/>
        <stop offset="1" stopColor={tint[m.key]}/>
      </linearGradient>)}
    </defs>
    {primary && <path d={primary.d+' L'+1000*x(last)+','+zero+' H'+1000*x(0)+' Z'} fill={'url(#'+id+'-wash)'} />}
    {paths.map(l=>{
      const main = l.key===focus.key
      return <g key={l.key}>
        {main && !wide && <path d={l.d} fill="none" stroke="white" strokeWidth={5.2} strokeOpacity=".80" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
        <path d={l.d} className={main?'mr-lead-stroke':'mr-other-stroke'} fill="none"
          stroke={l.color} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </g>
    })}
    {barsView && bars.map(bar=>{
      const selected=bar.year===chart.yearAt(index)
      const up=bar.top<y(0)
      const left=1000*bar.left, w=1000*bar.width*.94, h=100*bar.height
      const r=Math.min(w*.37,h*.22,.85)
      // Round the outer ends only, so every bar starts exactly at zero.
      const sign=up?1:-1
      const top=100*bar.top+(up?0:h)
      const d=`M${left} ${zero}V${top+sign*r}q0 ${-sign*r} ${r} ${-sign*r}h${w-2*r}q${r} 0 ${r} ${sign*r}V${zero}Z`
      return <path key={bar.year+bar.key} className="mr-column" d={d}
        fill={selected ? metrics.find(m=>m.key===bar.key)!.color : 'url(#'+id+bar.key+')'}
        opacity={selected?1:bar.key===focus.key ? .97 : .82}/>
    })}
  </>
}

export function PlotLabels({chart,inspect}:{chart:RollingChart;inspect:boolean}) {
  const {barsView,focus,lines,x,y,values,index,positions,comparison,full} = chart
  const rate=values[index]
  const px=100*x(index)
  // Leave the top of each neighboring bar visible even at a negative selection.
  const top = barsView ? Math.min(...chart.bars.filter(b=>Math.abs(b.year-chart.yearAt(index))<=4).map(b=>b.top)) : 0
  const selected = comparison.find(m=>m.key===focus.key)!
  return <>
    {!barsView && !inspect && !full && (['Best','Worst'] as const).map(type=>{
      const pos=positions[type]
      const high=type==='Best'
      const level=100*y(values[pos])
      const edge=high?level:100-level
      const color=high?focus.color:values[pos]<0?'#a72c45':'#244762'
      return <div key={type} className={'mr-turn '+(high?'mr-turn-high':'mr-turn-low')} aria-hidden="true"
        style={{'--mark-x':100*x(pos)+'%', '--edge':edge+'%', '--tone':color} as React.CSSProperties}>
        <i/><span>{high?'High':'Low'} <b>{pct(values[pos])}</b></span>
      </div>
    })}
    <div className="mr-cross" style={{left:px+'%', color:focus.color}} aria-hidden="true">
      {barsView ? <i style={{top:100*y(rate)+'%'}} /> :
        lines.map(l => <i key={l.key} style={{top:100*l.selectedY+'%', color:l.color}}/>)}
    </div>
    {barsView && !inspect && <span className="mr-column-label" aria-hidden="true"
      style={{left:'clamp(37px,'+px+'%,100% - 37px)',top:'max(29px,' + 100*top+'% - 11px)',background:focus.color}}>{selected.rate}</span>}
  </>
}

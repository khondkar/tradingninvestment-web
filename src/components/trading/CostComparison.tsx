import { useId, useState } from 'react'
import type { Program } from './fundedDirectory'
import { costNote, usd, type OptionCost } from './fundedDecisions'
import './CostComparison.css'

type Line = {plan:Program; cost:OptionCost; totals:[number,number]}
type RankProps = {lines:Line[]; first:number; size:string; edit:()=>void}
const colors=['#225cb4','#007764','#8550aa','#a56015']
const order=(lines:Line[],side:number)=>lines.map((_,i)=>i).sort((a,b)=>lines[a].totals[side]-lines[b].totals[side])

// This is an ordinal chart. Each row is one plan, never a dollar axis.
// Ties use the original plan order and are explicitly labelled.
export function CostComparison({lines,first,size,edit}:RankProps){
  const uid=useId().replace(/[^a-z0-9]/gi,'')
  const [pinned,pin]=useState<string>()
  const [hover,peek]=useState<string>()
  const active=hover??pinned
  const orderings=[order(lines,0),order(lines,1)]
  const [a,b]=orderings
  const tied=(idx:number,side:number)=>lines.some((l,j)=>j!==idx&&l.totals[side]===lines[idx].totals[side])
  const leader=(side:number)=>orderings[side][0]
  const margin=(side:number)=>Math.round(100*(lines[orderings[side][1]].totals[side]-lines[leader(side)].totals[side]))/100
  const winner=(side:number)=>lines[leader(side)].plan.name
  const verdict=(side:number)=>{
    if(margin(side)===0)return lines.length===2?'Both cost '+usd(lines[leader(side)].totals[side]):'Tie at '+usd(lines[leader(side)].totals[side])
    return winner(side)+' costs '+usd(margin(side))+' less'+(lines.length>2?' than the next plan':'')
  }
  const focus=lines.findIndex(l=>l.plan.id===active)
  const cell=(idx:number,side:number)=>{
    const {plan,totals}=lines[idx]
    return <button key={plan.id} type="button" className="cx-quote" data-faint={focus>=0&&idx!==focus}
      style={{'--firm':colors[idx]} as React.CSSProperties}
      aria-label={plan.name+', '+usd(totals[side])+' after '+(first+side)+' purchase'+(first+side===1?'':'s')+', highlight both totals'}
      aria-pressed={pinned===plan.id}
      onPointerEnter={e=>{if(e.pointerType==='mouse')peek(plan.id)}} onPointerLeave={()=>peek(undefined)}
      onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))peek(plan.id)}} onBlur={()=>peek(undefined)}
      onClick={()=>{pin(pinned===plan.id?undefined:plan.id);peek(undefined)}}>
      <span>{plan.name}</span>
      <strong>{usd(totals[side])}</strong>{tied(idx,side)&&<small>Tied</small>}
    </button>
  }
  const note=lines.map(l=>costNote(l.cost))
  return <section className="cx-story" aria-label="Cost to activate by purchase count">
    <div className="cx-head"><span>Cost to activate · {size} {lines[0].plan.market}</span><button type="button" onClick={edit}>Edit costs →</button></div>
    <div className="cx-answer" aria-live="polite">
      {[0,1].map(side=><div key={side} role="group" aria-label={side?'With '+(first+side)+' payments, '+verdict(side):'With '+first+' purchase'+(first===1?'':'s')+', '+verdict(side)}>
        <b>{first+side===1?'First try':first+side===2?'One retry':(first+side-1)+' retries'}</b>
        <strong style={{color:margin(side)===0?'#18384b':colors[leader(side)]}}>{verdict(side)}</strong>
      </div>)}
    </div>
    <div className="cx-flow" data-long={lines.some(l=>l.plan.name.length>20||l.totals.some(t=>usd(t).length>7))} style={{'--n':lines.length} as React.CSSProperties}>
      {[0,1].map(side=><div key={side} className="cx-node" data-side={side}>
        <b>Pass on try {first+side}</b>
        {orderings[side].map(i=>cell(i,side))}
      </div>)}
      <div className="cx-river" aria-hidden="true">
        <svg viewBox={'0 0 400 '+lines.length*100} preserveAspectRatio="none">
          {a.map((idx,i)=>{
            const y=i*100+50, end=b.indexOf(idx)*100+50
            const id=uid+'lane'+idx
            const curve=(d:number)=>'M0 '+(y+d)+' C152 '+(y+d)+' 248 '+(end+d)+' 400 '+(end+d)
            return <g key={idx} opacity={focus<0||idx===focus?1:.15}>
              <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0">
                {[0,.5,1].map(t=><stop key={t} offset={t} stopColor={colors[idx]} stopOpacity={t===.5 ? .42 : .9}/>)}
              </linearGradient></defs>
              <path d={curve(0)} stroke={colors[idx]} strokeWidth="25" opacity=".09" fill="none"/>
              {Array.from({length:7},(_,j)=><path d={curve((j-3)*4)} key={j} stroke={'url(#'+id+')'} strokeWidth="1.35" fill="none"/>)}
            </g>
          })}
        </svg>
      </div>
    </div>
    <p className="cx-context">One new purchase per try, plus activation once. Lowest cost first.</p>
    <details className="cx-math">
      <summary>How the fees add up</summary>
      <p className="cx-context">Entry fee × purchases + activation = total. Each purchase covers one evaluation or one month. Extra months, resets, discounts and taxes are excluded.</p>
      {lines.map(({plan,cost,totals},i)=><div key={plan.id}>
        <b>{plan.name}</b>
        {totals.map((total,k)=><span key={k}>{usd(cost.fee)} × {first+k} + {usd(cost.activation)} = <b>{usd(total)}</b></span>)}
        {note[i]&&<small>{note[i]}</small>}
      </div>)}
    </details>
  </section>
}

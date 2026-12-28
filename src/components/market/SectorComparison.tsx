import MarketTab from './MarketTab'
import { useState } from 'react'
import { brief, pct, share, type HealthData, type Horizon } from './sectorData'
import { SectorTools } from './SectorTools'

function strength(v:number,extent:number){
  const depth=Math.sqrt(Math.min(1,Math.abs(v)/extent))
  if(!v)return {backgroundColor:'#eef3f6',color:'#364e60'}
  const rgb=v>0?[0,110,89]:[176,38,68]
  const t=depth>.7?.85+.15*(depth-.7)/.3:.09+.30*depth
  return {backgroundColor:'rgb('+rgb.map(c=>Math.round(255+(c-255)*t)).join(',')+')',
    color:depth>.7?'white':v>0?'#004638':'#77182d'}
}
function Label({name}:{name:string}){
  return <><span className="sh-long">{name}</span><span className="sh-short">{brief(name)}</span></>
}
function times(groups:Horizon[]){
  const stamps=new Set(groups.map(h=>h.stamp))
  return stamps.size===1?groups[0].stamp:'Data by period · See times below'
}

export function SectorRanks({data,initial=''}:{data:HealthData;initial?:string}){
  const [selected,select]=useState(initial)
  const [hover,setHover]=useState('')
  const entries=[...data.groups].reverse()
  const rank=(n:string,i:number)=>entries[i].ranks.get(n)!
  const daily=entries[3], yearly=entries[0]
  const biggest=[...data.complete].sort((a,b)=>Math.abs(rank(b,3)-rank(b,2))-Math.abs(rank(a,3)-rank(a,2)))[0]
  const chosen=data.complete.includes(selected)?selected:biggest
  const name=data.complete.includes(hover)?hover:chosen
  const names=[...data.complete.filter(n=>n!==name),name]
  const maxRank=Math.max(...entries.map(h=>h.rows.length))
  const step=34
  const y=(i:number)=>(i-.5)*step
  const height=maxRank*step
  const path=(n:string)=>[0,1,2,3].map(i=>{
    if(!i)return 'M0 '+y(rank(n,i))
    const mid=i*100-50
    return 'C'+mid+' '+y(rank(n,i-1))+' '+mid+' '+y(rank(n,i))+' '+(i*100)+' '+y(rank(n,i))
  }).join(' ')
  function labels(horizon:Horizon,side:'left'|'right'){
    return <div className={'sh-labels sh-'+side}>{horizon.rows.map(({sector})=>
      <button type="button" key={sector} disabled={!data.complete.includes(sector)} aria-pressed={name===sector}
        aria-label={sector+', '+horizon.label+' rank '+horizon.ranks.get(sector)}
        onClick={()=>{select(sector);setHover('')}} onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(sector)}}>
        <Label name={sector}/>
      </button>)}</div>
  }
  return <section id="sector-rotation" className="sh-figure" aria-labelledby="sh-ranks">
    <div className="sh-visual">
      <div className="sh-arthead">
        <div><h2 id="sh-ranks">Where does leadership change?</h2>
          <p><strong className="sh-sel">{name}</strong> ranks <b>#{rank(name,3)}</b> for the day and <b>#{rank(name,2)}</b> for the week.</p>
        </div>
        <div className="sh-control">
          <select aria-label="Trace one sector" value={chosen} onChange={e=>{select(e.target.value);setHover('')}}>
            {[...data.complete].sort().map(s=><option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="sh-ribbon" onPointerLeave={()=>setHover('')}>
        <div className="sh-slope-head">
          {entries.map((g,i)=><div key={g.key} style={{left:(i*100/3)+'%'}}>
            <span>{g.short}</span>
            <b>{pct(g.byName.get(name)!.average_change_pct)}</b>
          </div>)}
        </div>
        {labels(yearly,'left')}
        <div className="sh-plot" style={{height}}>
          <svg viewBox={'0 0 300 '+height} width="100%" height={height} preserveAspectRatio="none" aria-hidden="true">
            {names.map(n=><path className={name===n?'is-trace':''} fill="none" key={n}
              d={path(n)} stroke={name===n?'#006e60':'#cad9e1'} strokeWidth={name===n?4:2.25}
              vectorEffect="non-scaling-stroke"/>)}
            {names.map(n=><path key={n} d={path(n)} fill="none" style={{cursor:'pointer'}} stroke="transparent" strokeWidth="14"
              vectorEffect="non-scaling-stroke" onClick={()=>select(n)} onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(n)}}/>)}
          </svg>
          {entries.map((g,i)=><div className="sh-node-col" key={g.key} style={{left:(i*100/3)+'%'}}>
            {g.rows.map(r=><button key={r.sector} type="button" disabled={!data.complete.includes(r.sector)} tabIndex={-1} aria-hidden="true"
              style={{top:y(g.ranks.get(r.sector)!)}} className={name===r.sector?'is-trace':''}
              onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(r.sector)}} onClick={()=>select(r.sector)}>
              {g.ranks.get(r.sector)}
            </button>)}
          </div>)}
        </div>
        {labels(daily,'right')}
      </div>
      <p className="sh-footnote">Rank 1 is the highest average return. Each column covers a different period ending at its latest update.</p>
    </div>
    <SectorTools title="S&P 500 sector rankings" slug="rankings" note={times(data.groups)}/>
  </section>
}

const modes=['Return','Breadth','Rank']
export function SectorMatrix({data,initial,onChoose,onSort}:{data:HealthData;initial:number;onChoose:(name:string,i:number)=>void;onSort:(i:number)=>void}){
  const [mode,changeMode]=useState(0)
  const [sort,setSort]=useState(initial)
  const [reverse,flip]=useState(false)
  const {groups,names}=data
  const metric=(g:Horizon,n:string)=>{
    const row=g.byName.get(n)
    if(!row)return undefined
    if(mode===1)return row.advancing/row.stocks
    if(mode===2)return g.ranks.get(n)
    return row.average_change_pct
  }
  const ranked=[...names].sort((a,b)=>{
    const u=metric(groups[sort],a),v=metric(groups[sort],b)
    if(u===undefined||v===undefined)return u===undefined?1:-1
    return (v-u)*(mode===2?-1:1)*(reverse?-1:1)
  })
  const allUp=names.filter(n=>groups.every(h=>(h.byName.get(n)?.average_change_pct??0)>0))
  const story=allUp.length===names.length?'All '+names.length+' sectors gained across all four periods.':allUp.length===0?'No sector gained across all four periods.':allUp.length===1?
    allUp[0]+' was the only sector up across all four periods.':allUp.length+' sectors gained across all four periods.'
  return <section className="sh-figure" id="all-periods" aria-labelledby="sh-all">
    <div className="sh-visual">
      <div className="sh-arthead">
        <div><h2 id="sh-all">Sector {['returns','breadth','rankings'][mode]}</h2>
          <p>{mode===0?story:mode===1?'Share of stocks that advanced in each sector.':'Ranked by average return within each period.'}</p>
        </div>
        <div className="sh-control sh-periods" role="group" aria-label="Compare sectors by">
          {modes.map((label,i)=><MarketTab key={label} active={mode===i}
            onSelect={()=>{changeMode(i);flip(false)}}>{label}</MarketTab>)}
        </div>
      </div>
      <div className="sh-matrix">
        <table>
          <caption className="sh-reader">Sector {modes[mode].toLowerCase()} by period</caption>
          <thead><tr><th scope="col">Sector</th>{groups.map((g,i)=><th key={g.key} scope="col"
            aria-sort={i===sort?(reverse!==(mode===2)?'ascending':'descending'):'none'}>
            <button type="button" onClick={()=>{flip(sort===i&&!reverse);setSort(i);onSort(i)}} aria-label={'Sort by '+g.label}>
              {g.short}{i===sort?<span>{reverse!==(mode===2)?'↑':'↓'}</span>:null}
            </button>
          </th>)}</tr></thead>
          <tbody>{ranked.map(n=><tr key={n}>
            <th scope="row" aria-label={n}><Label name={n}/></th>
            {groups.map((g,i)=>{
              const value=metric(g,n)
              const r=g.byName.get(n)
              if(value===undefined||!r)return <td key={g.key}>—</td>
              const style=mode===2?{backgroundColor:'hsl(205 56% '+(78+20*(value-1)/Math.max(1,g.rows.length-1))+'%)',color:'#123857'}:
                mode===1?strength(value-.5,.5):strength(value,g.maxAbs)
              return <td key={g.key} style={style} title={n+' · '+g.label+' · '+r.advancing+' up, '+r.declining+' down, '+r.unchanged+' flat'}>
                <button type="button" className="mb-cell" onClick={()=>onChoose(n,i)} aria-label={n+', '+g.range+', '+(mode===0?pct(value):mode===1?share(r.advancing,r.stocks):'rank '+value)+', see stocks'}>
                  {mode===0?pct(value):mode===1?share(r.advancing,r.stocks):'#'+value}
                </button>
              </td>
            })}
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">Sectors up</th>{groups.map(g=><td key={g.key}>{g.winners}/{g.rows.length}</td>)}</tr></tfoot>
        </table>
      </div>
      <p className="sh-footnote">{mode===0?'Color intensity reflects the size of the return within each column.':mode===1?'Green means more than half of the stocks advanced.':'Darker blue marks a higher rank.'} <span className="sh-control">Select a value to see the stocks behind it.</span></p>
      {new Set(groups.map(g=>g.stamp)).size>1&&<div className="sh-times">{groups.map(g=><span key={g.key}>{g.short} · {g.stamp}</span>)}</div>}
    </div>
    <SectorTools title={'S&P 500 sectors · '+modes[mode]} slug={'all-'+modes[mode].toLowerCase()} note={times(groups)}/>
  </section>
}

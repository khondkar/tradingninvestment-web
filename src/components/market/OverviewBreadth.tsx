import { useMemo, useState } from 'react'
import { brief, direction, share } from './sectorData'
import { type Inspect, type MarketView, type Sector, type Stock, percent, figureAttrs } from './overviewData'
import { SectorTools } from './SectorTools'

const polar=(r:number,a:number)=>[200+r*Math.sin(a),200-r*Math.cos(a)]
const turn=2*Math.PI

// Replicate the holdings article's concentric rings, with each seat bound to
// its own stock. Reduce the number of bands when fewer stocks have quotes.
function geometry(v:MarketView){
  const bands=Math.min(6,Math.max(1,Math.round(Math.sqrt(v.n/14))))
  const step=84/bands
  const rings=Array.from({length:bands},(_,i)=>101+(i+.5)*step)
  const sum=rings.reduce((s,r)=>s+r,0)
  let offset=0
  return v.sectors.filter(g=>g.n).map(g=>{
    const a=turn*offset/v.n,b=turn*(offset+=g.n)/v.n
    const gap=Math.min(.022,(b-a)*.1)
    const exact=rings.map(r=>g.n*r/sum)
    const counts=exact.map(Math.floor)
    const order=rings.map((_,i)=>i).sort((i,j)=>(exact[j]-counts[j])-(exact[i]-counts[i]))
    order.slice(0,g.n-counts.reduce((a,b)=>a+b,0)).forEach(i=>counts[i]++)
    const points=rings.flatMap((r,i)=>Array.from({length:counts[i]},(_,j)=>{
      const arc=(b-a-gap*2)/counts[i]
      const angle=a+gap+(j+.5)*arc
      const [x,y]=polar(r,angle)
      return {x,y,angle,r:Math.min(8.5,step*.37,r*arc*.43,Math.sqrt(498/v.n)*4.28)}
    })).sort((a,b)=>a.angle-b.angle)
    const path='M'+polar(190,a+gap).join(' ')+' A190 190 0 '+(b-a-gap*2>Math.PI?1:0)+' 1 '+polar(190,b-gap).join(' ')
    return {g,points,path}
  })
}
function Ring({v,active,point,inspect}:{v:MarketView;active?:Sector;point:(s?:Sector)=>void;inspect:Inspect}){
  const [stock,focus]=useState<Stock>()
  const parts=useMemo(()=>geometry(v),[v])
  const selection=stock?undefined:active
  const detail=selection??v
  const down=detail.down>detail.up
  const shareText=share(down?detail.down:detail.up,detail.n)
  return <div className="ov-ring" onPointerLeave={()=>{point();focus(undefined)}}>
    <svg viewBox="0 0 400 400" aria-hidden="true">
      {parts.map(({g,points,path})=><g key={g.name} data-sector={g.name} fill={g.color}
        opacity={active&&active.name!==g.name ? .25:1}>
        <path d={path} fill="none" stroke={g.color} strokeWidth="4" strokeLinecap="round"
          onClick={()=>inspect({sector:g.name})}
          onPointerEnter={e=>{if(e.pointerType==='mouse'){focus(undefined);point(g)}}}/>
        {points.map(({x,y,r},i)=>{
          const s=g.rows[i]
          const highlighted=s===stock
          return <g key={s.ticker} data-ticker={s.ticker}
            onPointerEnter={e=>{if(e.pointerType==='mouse'){point(g);focus(s)}}}
            onClick={()=>inspect({ticker:s.ticker})}>
            <circle cx={x} cy={y} r={r+1.4} fill="transparent"/>
            <circle cx={x} cy={y} r={highlighted?r+1:r} stroke={highlighted?'#071e30':'none'} strokeWidth="1.7"/>
          </g>
        })}
      </g>)}
    </svg>
    <button className="ov-center" onClick={()=>inspect({})} type="button" aria-label={'View all '+v.n+' quoted stocks'}>
      <span>{stock?brief(stock.sector):selection?brief(selection.name):'S&P 500'}</span>
      <strong>{stock?stock.ticker:shareText}</strong>
      <b className={'sh-'+(stock?direction(stock.change_pct):down?'down':'up')}>{stock?percent(stock.change_pct):(down?'stocks down':'stocks up')}</b>
    </button>
  </div>
}

const sorters={
  avg:(s:Sector)=>s.avg,up:(s:Sector)=>s.up/s.n,down:(s:Sector)=>s.down/s.n,
}
type Order=keyof typeof sorters
export function OverviewBreadth({v,inspect}:{v:MarketView;inspect:Inspect}){
  const [active,point]=useState<Sector>()
  const [sort,rank]=useState<Order>('avg')
  const rows=v.sectors.slice().sort((a,b)=>!a.n||!b.n?b.n-a.n:sorters[sort](b)-sorters[sort](a)||a.name.localeCompare(b.name))
  const total=rows.filter(r=>r.n).length
  const rising=rows.filter(r=>r.avg>0).length, falling=rows.filter(r=>r.avg<0).length
  const negative=falling>rising
  const lead=negative?falling:rising
  const heading=lead===total?'All '+total:lead+' of '+total
  const label=(key:Order,text:string)=><button type="button" aria-pressed={sort===key}
    aria-label={'Rank by '+text} onClick={()=>rank(key)}>{text}{sort===key?' ↓':''}</button>
  return <section {...figureAttrs(v,'breadth')} aria-label="S&P 500 market breadth">
    <div className="sh-visual ov-breadth">
      <div className="ov-wheel">
        <Ring v={v} key={v.stamp} active={active} point={point} inspect={inspect}/>
        <div className="ov-totals">
          {(['up','flat','down'] as const).map(side=><button key={side} type="button" className={'sh-'+side}
            onClick={()=>inspect({side})} aria-label={'Show '+v[side]+' stocks '+side}>
            <strong>{v[side]} <small>{side}</small></strong><span>{share(v[side],v.n)}</span>
          </button>)}
        </div>
        <p className="ov-caption">{v.n} of {v.expected} stocks quoted<span className="sh-prompt"> · Select a dot</span></p>
      </div>
      <div className="ov-sectors">
        <h2>{lead?<><em className={negative?'sh-down':'sh-up'}>{heading}</em> {total===1?'sector':'sectors'} {negative?'fell':'rose'}</>:'All sectors were flat'}</h2>
        <div className="ov-columns ov-sectorhead">
          <span>Sector</span><span>Quoted</span><span className="ov-splitlabel">Breadth</span>
          {label('up','Up')}{label('down','Down')}{label('avg','Avg.')}
        </div>
        {rows.map(s=><button className="ov-columns ov-sector" type="button" disabled={!s.n} key={s.name}
          aria-label={s.name+', '+s.n+' quoted, '+s.up+' up, '+s.down+' down, '+s.flat+' flat, average '+percent(s.avg)}
          data-pointed={active===s} onPointerEnter={e=>{if(e.pointerType==='mouse')point(s)}} onPointerLeave={()=>point(undefined)}
          onClick={()=>{point(undefined);inspect({sector:s.name})}}>
          <strong><i style={{background:s.color}}/>{brief(s.name)}</strong>
          <span className="ov-quoted">{s.n}/{s.size}</span>
          <span className="ov-split" aria-hidden="true">
            {(['up','flat','down'] as const).map(k=>s[k]>0&&<i key={k} data-dir={k} style={{flex:s[k]}}/>)}
          </span>
          <span className="sh-up">{share(s.up,s.n)}</span>
          <span className="sh-down">{share(s.down,s.n)}</span>
          <b className={'sh-'+direction(s.avg)}>{percent(s.avg)}</b>
        </button>)}
      </div>
      <p className="ov-note">One dot per quoted stock, grouped by sector. Bars show the share up, flat and down. Sector averages give each stock equal weight.</p>
    </div>
    <SectorTools title={'S&P 500 breadth · '+v.label} slug={(v.pre?'premarket':'daily')+'-breadth'} note={v.stamp}/>
  </section>
}

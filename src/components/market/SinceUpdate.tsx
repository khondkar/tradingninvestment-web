import {useState, type CSSProperties} from 'react'
import {brief, direction, share} from './sectorData'
import {money, percent} from './overviewData'
import {SectorTools} from './SectorTools'
import {drift, updateClock, type ChangeFilter, type Comparison, type ChartMove} from './updateData'
import type {HeatRow} from './heatData'
import './SinceUpdate.css'

type Props={
  comparison?:Comparison; list:ChartMove[]; rows:HeatRow[]; pre:boolean; sector:string; url:string; observed?:string
  inspect:(filter:ChangeFilter)=>void; closed:boolean; select:(row:HeatRow)=>void
}

export function SinceUpdate({comparison,list,rows,pre,sector,url,observed,inspect,closed,select}:Props){
  const [tip,hover]=useState<{x:number;y:number;r:ChartMove}>()
  const [point,highlight]=useState<string>()
  const total=list.length
  if(!total)return null
  const end=comparison?.end??observed
  const from=comparison?updateClock(comparison.start):'Previous close'
  const to=end?updateClock(end)+' ET':'Time unavailable'
  const day=end?new Date(end).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'}):''
  const latest=!pre&&closed?'Close':to
  const title=comparison?'Since the last update':'Since the previous close'
  const basis=title.toLowerCase()
  const session=pre?'Premarket':'Regular session'
  const fresh=rows.filter(r=>comparison?.stale.has(r.ticker)).length
  const unmatched=rows.length-fresh-total
  const sorted=(set:ChartMove[])=>set.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.ticker.localeCompare(b.ticker))
  const leaders=sorted(list.filter(r=>r.delta!==0)).slice(0,10)
  const ranks=new Map(leaders.map((r,i)=>[r.ticker,i+1]))
  const active=tip?.r.ticker??point
  const maximum=leaders.length?Math.abs(leaders[0].delta):1
  // A common area scale for both directions, plus a floor for tiny changes.
  const diameter=(delta:number)=>Math.sqrt(.09+.91*Math.abs(delta)/maximum)
  const up=list.filter(drift('up')), down=list.filter(drift('down')), flat=total-up.length-down.length
  const sectors=[...new Set(list.map(r=>r.sector))].map(name=>{
    const items=list.filter(r=>r.sector===name)
    const left=sorted(items.filter(drift('down'))),right=sorted(items.filter(drift('up')))
    return {name,left,right,pct:right.length/items.length,flat:items.filter(drift('flat'))}
  }).sort((a,b)=>b.pct-a.pct||a.name.localeCompare(b.name))
  // The largest movers sit nearest the center. Reserve space for the widest
  // dot in each column, using identical tracks for both sides and every sector.
  const sides=sectors.flatMap(g=>[g.left,g.right])
  const peak=Math.max(...sides.map(side=>side.length))
  const layout=(key:string,columns:number)=>{
    const depth=Math.max(1,Math.ceil(peak/columns))
    const weights=Array.from({length:columns},(_,i)=>{
      // Each side is sorted, so the first item in a column is its widest.
      const width=Math.max(...sides.map(side=>{
        const r=side[i*depth]
        return r?diameter(r.delta)+(ranks.has(r.ticker)?.32:0):0
      }))
      return Math.max(.36,width)+.21
    })
    const sum=weights.reduce((a,b)=>a+b,0)
    return {['--'+key]:depth,['--'+key+'-tracks']:weights.map(w=>w.toFixed(4)+'fr').join(' '),
      ['--'+key+'-size']:(99.5/sum).toFixed(4)+'cqi'}
  }
  const density={...layout('wide',28),...layout('mid',20),...layout('small',12)} as CSSProperties
  const fading=(r:ChartMove)=>r.change_pct>0&&r.delta<0
  const recovering=(r:ChartMove)=>r.change_pct<0&&r.delta>0
  const soft=list.filter(fading).length,bounce=list.filter(recovering).length
  const feature=soft>=bounce?fading:recovering
  const standout=Math.max(soft,bounce)
  const focus=soft>=bounce?'Above prior close, now falling':'Below prior close, now rising'
  const open=(title:string,test:ChangeFilter['test'])=>{hover(undefined);inspect({title,test,sinceUpdate:!!comparison})}
  const showStock=(r:ChartMove)=>{hover(undefined);highlight(undefined);select(r)}
  const all=(r:ChartMove)=>Number.isFinite(r.delta)
  const side=(items:ChartMove[],sign:'down'|'up',name:string)=>{
    const count=items.length
    const label=brief(name)+' · '+count+' '+sign
    return <button type="button" key={sign} className={'up-side up-'+sign} disabled={!count}
      aria-label={'Show '+label+' '+basis} onClick={()=>open(label,drift(sign,name))}
      onPointerLeave={()=>hover(undefined)}>
      <b>{count}</b>
      <span className="up-dots" aria-hidden="true">
        {items.map(r=><i key={r.ticker} data-stock={r.ticker} data-rank={ranks.get(r.ticker)}
          data-active={active===r.ticker||undefined}
          onPointerEnter={e=>{if(e.pointerType==='mouse')hover({x:e.clientX,y:e.clientY,r})}}
          onPointerLeave={()=>hover(undefined)}><span style={{'--diameter':diameter(r.delta)} as CSSProperties}/></i>)}
      </span>
    </button>
  }
  const heading=(n:number,sign:'down'|'up'|'flat')=><button type="button" className={'up-total up-'+sign}
    disabled={!n} onClick={()=>open(sign==='flat'?'Unchanged':'Moved '+sign,drift(sign))} aria-label={'See '+n+' '+sign+' '+basis}>
    <strong>{n}</strong><span>{sign==='up'?'↑ Up':sign==='down'?'↓ Down':'Flat'}<small>{share(n,total)}</small></span>
  </button>
  return <section className="sh-figure up-card" id="since-update" data-share-base={url}
    data-metric={'Price change since '+(comparison?from+' ET':'the previous close')+' · '+session}>
    <div className="sh-visual">
      <div className="up-heading">
        <div><h2>{title}</h2>
        <p>{sector?brief(sector):'S&P 500'} · {session}{day&&' · '+day}</p></div>
        <div className="up-time"><b>{comparison&&<>{from}{latest==='Close'?' ET':''} <span>→</span> </>}{latest}</b>
          <small>{comparison?(comparison.replay?'Historical replay':total+' matched stocks · saved quotes'):total+' stocks quoted'}</small></div>
      </div>
      <div className="up-score">
        {heading(down.length,'down')}{heading(flat,'flat')}{heading(up.length,'up')}
      </div>
      {!!leaders.length&&<div className="up-leaders">
        <div className="up-key">
          <h3><i aria-hidden="true"/>{leaders.length===10?'Top 10 movers':'Biggest moves'}</h3>
          <span><span className="up-scale" aria-hidden="true"><i/><i/><i/></span>Larger % move</span>
        </div>
        <div className="up-ranks">
          {leaders.map((r,i)=><button key={r.ticker} type="button" data-leader={r.ticker}
            className={'up-'+direction(r.delta)} data-active={active===r.ticker||undefined}
            aria-label={'Number '+(i+1)+', '+r.ticker+', '+brief(r.sector)+', '+percent(r.delta)+' '+basis+'. Show prices'}
            onPointerEnter={e=>{if(e.pointerType==='mouse')highlight(r.ticker)}} onPointerLeave={()=>highlight(undefined)}
            onFocus={()=>highlight(r.ticker)} onBlur={()=>highlight(undefined)} onClick={()=>showStock(r)}>
            <small>{i+1}</small><b>{r.ticker}</b><strong>{percent(r.delta)}</strong>
          </button>)}
        </div>
      </div>}
      <div className="up-lines" style={density}>
        {sectors.map(g=><div className="up-lane" key={g.name}>
          {side(g.left,'down',g.name)}
          <button type="button" className="up-sector" onClick={()=>open(brief(g.name),r=>r.sector===g.name)}
            aria-label={'Show '+g.name+' · '+g.left.length+' down, '+g.right.length+' up, '+g.flat.length+' flat '+basis}>
            {brief(g.name)}
            {!!g.flat.length&&<span className="up-unchanged" aria-hidden="true">{g.flat.map(r=><i key={r.ticker} data-stock={r.ticker}
              onPointerEnter={e=>{if(e.pointerType==='mouse')hover({x:e.clientX,y:e.clientY,r})}}
              onPointerLeave={()=>hover(undefined)}/>)}</span>}
          </button>
          {side(g.right,'up',g.name)}
        </div>)}
      </div>
      {comparison&&!!standout&&<button type="button" className="up-story" onClick={()=>open(focus,feature)}>
        <strong className={soft>=bounce?'sh-down':'sh-up'}>{standout}</strong>
        <span>{standout===1?'stock':'stocks'} {soft>=bounce?'fell':'rose'} after {from} but {standout===1?'was':'were'} still <b>{soft>=bounce?'above':'below'} the previous close.</b></span>
        <b className="sh-control">See stocks →</b>
      </button>}
      <div className="up-foot"><p>One dot per stock · {comparison?<>{total} of {rows.length} compared{fresh?' · '+fresh+' without a newer quote':''}{unmatched?' · '+unmatched+' without a prior match':''}.{comparison.replay?' Earlier prices reconstructed from five-minute bars.':''}</>:
        <>Changes use the previous close.{(pre||!closed)&&' The chart switches to changes between updates when two matching quotes are available.'}</>}</p>
        <button type="button" className="sh-control" onClick={()=>open(comparison?'All matched stocks':'All quoted stocks',all)}>View all {total} →</button>
      </div>
    </div>
    {tip&&<div className="up-tip" role="tooltip" style={{left:Math.max(6,Math.min(tip.x-106,innerWidth-241)),top:tip.y>136?tip.y-126:tip.y+16}}>
      <b>{ranks.has(tip.r.ticker)?'#'+ranks.get(tip.r.ticker)+' ':''}{tip.r.ticker} <span className={'sh-'+direction(tip.r.delta)}>{percent(tip.r.delta)}</span></b>
      <span>{money(tip.r.prior)} → {money(tip.r.price)}</span>
      <small>{comparison?'vs. prior close '+percent(tip.r.change_pct):'Previous close → '+latest}</small>
    </div>}
    <SectorTools title={(sector?brief(sector):'S&P 500')+' · '+session} slug={(pre?'premarket':'regular')+(comparison?'-since-update':'-since-close')} note={day+' · '+(pre?'Cutoff ':'Saved at ')+to}/>
  </section>
}

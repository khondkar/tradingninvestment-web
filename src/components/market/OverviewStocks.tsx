import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { direction } from './sectorData'
import { barTime, money, percent, type Inspect, type Filter, type MarketView, type Stock } from './overviewData'

type Target=Parameters<Inspect>[0]
const options:Filter[]=['all','up','flat','down','missing']
const labels={all:'All',up:'Up',flat:'Flat',down:'Down',missing:'No quote'}
const date=(ts?:string)=>ts?new Date(ts).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}):''
function Quote({q,title,when,extent}:{q?:Stock;title:string;when?:string;extent:number}){
  const end=50+48*(q?.change_pct??0)/extent
  return <div className="ov-quote">
    <div><b>{title}</b><small>{when}</small></div>
    {q?<><div className={'ov-range sh-'+direction(q.change_pct)}>
      <strong>{percent(q.change_pct)}</strong>
      <div aria-hidden="true"><i style={{left:Math.min(50,end)+'%',width:Math.abs(end-50)+'%'}}/><b style={{left:end+'%'}}/></div>
    </div>
      <dl>
        <div><dt>Previous close</dt><dd>{money(q.previous_close)}</dd></div>
        <div><dt>{q.bar_start_et?'Premarket price':'Regular price'}</dt><dd>{money(q.price)}</dd></div>
      </dl>
      {q.bar_start_et&&<small>Last available bar · {barTime(q)}</small>}
    </>:<p>No quote available</p>}
  </div>
}

export function OverviewStocks({v,target,close,pmTime,dailyTime,extra,origin}:{
  origin?:string;extra?:(ticker:string)=>ReactNode
  v:MarketView;target:Target;close:()=>void;pmTime?:string;dailyTime:string
}){
  const modal=useRef<HTMLDialogElement>(null)
  const [ticker,pick]=useState(target.ticker)
  const [sector,setSector]=useState(target.sector||'')
  const [side,setSide]=useState<Filter>(target.side||'all')
  const [q,search]=useState('')
  const [top,limit]=useState(!!target.top)
  const [bySector,group]=useState(false)
  const selected=ticker?v.listed.get(ticker):undefined
  const early=selected&&v.early.get(selected.ticker)
  const regular=selected&&v.regular.get(selected.ticker)
  const extent=Math.max(Math.abs(early?.change_pct??0),Math.abs(regular?.change_pct??0),.0001)
  const focus=useRef<HTMLButtonElement|null>(null)
  const scroll=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const dialog=modal.current!
    const previous=document.activeElement as HTMLElement
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    if(target.search)dialog.querySelector('input')?.focus()
    return ()=>{dialog.close();document.body.style.overflow=overflow;previous?.focus({preventScroll:true})}
  },[target.search])
  useEffect(()=>{
    if(bySector)scroll.current?.scrollTo(0,0)
    if(ticker)modal.current?.querySelector<HTMLButtonElement>('.ov-back')?.focus()
    else if(focus.current?.isConnected)focus.current.focus()
  },[ticker,bySector])
  const query=q.trim().toLowerCase()
  const filtered=[...v.listed.values()].filter(s=>(!sector||sector===s.sector)&&
    (!query||[s.company,s.sector,s.ticker].join(' ').toLowerCase().includes(query)))
  const stocks=filtered.filter(r=>{
    const s=v.current.get(r.ticker)
    return side==='all'?(!!s||!!query):s?side===direction(s.change_pct):side==='missing'
  }).sort((a,b)=>{
    const x=v.current.get(a.ticker),y=v.current.get(b.ticker)
    if(!x||!y)return Number(!!y)-Number(!!x)||a.ticker.localeCompare(b.ticker)
    return (side==='down'?1:-1)*(x.change_pct-y.change_pct)||a.ticker.localeCompare(b.ticker)
  })
  const clear=()=>{search('');setSide('all');setSector('');limit(false);group(false)}
  const body=scroll.current
  function back(){
    if(ticker){pick(undefined);if(target.ticker)clear()}
    else if(bySector)group(false)
    else if(sector){setSector('');group(true)}
    else close()
  }
  return <dialog className="ov-dialog" ref={modal} aria-labelledby="ov-dialog-title"
      onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="ov-modal">
      <div className="ov-toolbar">
        <button type="button" className="ov-back" onClick={back}>← {ticker?'Stock list':bySector?'Stocks':sector?'Sectors':(origin||'Overview')}</button>
        <button type="button" aria-label="Close details" onClick={close}>×</button>
      </div>
      {selected&&<section className="ov-detail">
        <span>{selected.sector}</span>
        <h2 id="ov-dialog-title">{selected.ticker}</h2>
        <h3>{selected.company}</h3>
        {extra?.(selected.ticker)}
        <Quote q={early} title="Premarket" when={date(pmTime)} extent={extent}/>
        <Quote q={regular} title="Regular session" when={date(dailyTime)} extent={extent}/>
        <p>Both bars use the same scale. The center marks the previous close for each session. Missing quotes are excluded.</p>
      </section>}
      <section hidden={!!selected}>
        <h2 id={selected?undefined:'ov-dialog-title'}>{sector||'S&P 500 stocks'}</h2>
        <p>{v.label} · {v.stamp}</p>
        <div className="ov-searchrow">
          <input type="search" placeholder="Search stocks" aria-label="Search ticker, company or sector" value={q}
            onChange={e=>{search(e.target.value);limit(false);group(false);body?.scrollTo(0,0)}}/>
          <button type="button" aria-pressed={bySector} onClick={()=>{group(!bySector);setSector('');search('')}}>{bySector?'Stocks':'By sector'}</button>
        </div>
        <div className="ov-filter">
          {options.map(k=><button type="button" key={k} aria-pressed={k===side}
            onClick={()=>{setSide(k);limit(false);body?.scrollTo(0,0)}}>{labels[k]}</button>)}
        </div>
        <div className="ov-result-head">
          <b>{bySector?'Sector':(top?'Top '+Math.min(stocks.length,10)+' of ':'')+stocks.length+' stocks'}</b>
          {bySector?<span>{side==='all'?'Quoted':labels[side]}</span>:<>
            {side!=='missing'&&side!=='flat'&&stocks.length>10&&<button type="button" onClick={()=>{limit(!top);body?.scrollTo(0,0)}}>{top?'View all':'Top 10'}</button>}
            <span>Change</span></>}
        </div>
        <div className="ov-results" ref={scroll}>
          {bySector?v.sectors.map(s=><button key={s.name} type="button" onClick={()=>{setSector(s.name);group(false);limit(false);body?.scrollTo(0,0)}}>
            <span>{s.name}</span><b>{side==='missing'?s.size-s.n:side==='all'?s.n:s[side]}/{s.size} ›</b></button>)
          :(top?stocks.slice(0,10):stocks).map(s=>{
            const quote=v.current.get(s.ticker)
            return <button key={s.ticker} type="button" data-symbol={s.ticker} onClick={e=>{focus.current=e.currentTarget;pick(s.ticker)}}>
              <span><b>{s.ticker}</b> {s.company}</span><strong className={'sh-'+direction(quote?.change_pct??0)}>{quote?percent(quote.change_pct):'No quote'}</strong>
            </button>
          })}
          {!bySector&&!stocks.length&&<p>No stocks match. <button type="button" onClick={clear}>Clear filters</button></p>}
        </div>
      </section>
    </div>
  </dialog>
}

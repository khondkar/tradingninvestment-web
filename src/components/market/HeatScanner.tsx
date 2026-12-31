import MarketTab from './MarketTab'
import { useState } from 'react'
import { brief, direction, share } from './sectorData'
import { percent, type MarketView } from './overviewData'
import { flowLabels, type HeatRow } from './heatData'
import { SectorTools } from './SectorTools'

type Pick = (r:HeatRow)=>void
export function Rotation({pairs,filter,choose,closed,date,url,sector}:{
  pairs:HeatRow[][];filter:number;choose:(key:number)=>void;closed:boolean;date:string;url:string;sector:string
}){
  const [hover,point]=useState(-1)
  const n=pairs.map(p=>p.length)
  const [held,down,up,slid]=n
  const total=held+down+up+slid
  if(!total)return null
  const a=held+down,b=held+up
  const active=hover===-1?filter:hover
  const describe=(i:number)=>flowLabels[i]+' · '+n[i]+' stocks · '+share(n[i],i<2?a:total-a)+' of premarket '+(i<2?'gainers':'losers')
  const k=158/total,gap=16
  const from=[0,held*k,a*k+gap,(a+up)*k+gap], to=[0,b*k+gap,held*k,(b+down)*k+gap]
  const colors=['#00876e','url(#flip-down)','url(#flip-up)','#c32e52']
  const side=(top:number)=> <div className="hm-end">
    <div className="sh-up"><strong>{top}</strong> up</div>
    <div className="sh-down"><strong>{total-top}</strong> down</div>
  </div>
  const title=sector?brief(sector):'S&P 500'
  return <section id="reversals" className="sh-figure hm-reversal" data-share-base={url} data-metric="Same-day non-flat pairs · vs. prior close">
    <div className="sh-visual">
      <h2>What changed after the open?</h2>
      <p className="hm-insight">{title} · <b className="sh-up">{up} turned positive</b> and <b className="sh-down">{down} turned negative</b> by {closed?'the close':'the regular session snapshot'}.</p>
      <div className="hm-flow">
        <div className="hm-flow-head"><strong>Premarket</strong><span>{total} matched stocks</span><strong>{closed?'At the close':'Regular'}</strong></div>
        <div className="hm-flow-plot">
          {side(a)}
          <svg viewBox="0 0 640 176" preserveAspectRatio="none" aria-label="Stock moves between sessions" role="group">
            <defs>{['up','down'].map((dir,i)=><linearGradient key={dir} id={'flip-'+dir}>
              <stop offset="0%" stopColor={i?'#00876e':'#c32e52'}/><stop offset="100%" stopColor={i?'#c32e52':'#00876e'}/>
            </linearGradient>)}</defs>
            {[0,3,1,2].map(i=>{
              if(!n[i])return null
              const l=from[i]+1,r=to[i]+1,h=n[i]*k
              return <g key={i} role="button" tabIndex={0} aria-label={describe(i)} aria-pressed={filter===i}
                  onPointerEnter={e=>{if(e.pointerType==='mouse')point(i)}} onPointerLeave={()=>point(-1)}
                  onFocus={()=>point(i)} onBlur={()=>point(-1)} onClick={()=>{point(-1);choose(i)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}}}>
                <path d={`M8 ${l} C312 ${l},328 ${r},632 ${r} v${h} C328 ${r+h},312 ${l+h},8 ${l+h} Z`} fill={colors[i]}
                  opacity={active===i?.96:active!==-1?.18:i===1||i===2?.87:.45} stroke="#fff" strokeWidth="1.2"/>

              </g>
            })}
            {[a,b].map((num,i)=><g key={i}>
              <rect x={i?630:0} y={1} width="10" height={num*k} rx="3" fill="#007960"/>
              <rect x={i?630:0} y={num*k+gap+1} width="10" height={(total-num)*k} rx="3" fill="#c32e52"/>
            </g>)}
          </svg>
          {hover>=0&&<span className="mb-pop sh-control" role="tooltip">{describe(hover)}</span>}
          {side(b)}
        </div>
      </div>
      <div className="hm-flow-select">
        {pairs.map((rows,i)=><button type="button" disabled={!rows.length} key={i} aria-pressed={filter===i} onPointerEnter={e=>{if(e.pointerType==='mouse')point(i)}} onPointerLeave={()=>point(-1)} onClick={()=>{point(-1);choose(i)}}>
          <strong className={i%2?'sh-down':'sh-up'}>{rows.length}</strong>
          <span>{flowLabels[i]} <span className="sh-control">↘</span></span>
          <small>{share(n[i],i<2?a:total-a)} of early {i<2?'gainers':'losers'}</small>
        </button>)}
      </div>
      <p className="hm-caption">Both readings use the same previous close. Flat and missing quotes are excluded. <span className="sh-control">Select a group to see its stocks.</span></p>
    </div>
    <SectorTools title={title+' · Premarket to '+(closed?'close':'regular')} slug="session-changes" note={date}/>
  </section>
}

type Scope='All'|'Up'|'Down'|'Flat'
export function Scanner({v,rows,select,filter,clear,changes}:{
  changes?:{label:string;from?:string;replay:boolean}
  v:MarketView;rows:HeatRow[];select:Pick;filter:number;clear:()=>void
}){
  const [query,search]=useState('')
  const [scope,side]=useState<Scope>('All')
  const [sort,order]=useState({key:'move',asc:!!changes&&rows.every(r=>r.change_pct<=0)})
  const [limit,count]=useState(10)
  const q=query.trim().toLowerCase()
  const value=(r:HeatRow,key:string)=>key==='early'?v.early.get(r.ticker)?.change_pct:key==='day'?v.regular.get(r.ticker)?.change_pct:r.change_pct
  const visible=rows.filter(r=>(scope==='All'||direction(r.change_pct)===scope.toLowerCase())&&
    (!q||[r.ticker,r.company,r.sector].some(s=>s.toLowerCase().includes(q))))
    .sort((a,b)=>{
      const x=value(a,sort.key),y=value(b,sort.key)
      if(x===undefined||y===undefined)return Number(x===undefined)-Number(y===undefined)||a.ticker.localeCompare(b.ticker)
      const d=sort.key==='name'?a.ticker.localeCompare(b.ticker):x-y
      return (sort.asc?d:-d)||a.ticker.localeCompare(b.ticker)
    })
  const col=(key:string,label:string)=><button type="button" aria-label={'Sort by '+label} onClick={()=>{order({key,asc:sort.key===key?!sort.asc:key==='name'});count(10)}}>
    {label}{sort.key===key?(sort.asc?' ↑':' ↓'):''}</button>
  const [preLabel,dayLabel]=['Premarket','Daily']
  const long=!(v.label===preLabel||v.label==='Regular session')
  const amount=(n?:number)=>n===undefined?<span>—</span>:<b className={'sh-'+direction(n)}>{percent(n)}</b>
  return <section className="sh-figure hm-scanner" id="scanner">
    <div className="hm-scantitle"><h2>Stock scanner</h2>
      <label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/></svg>
        <input type="search" aria-label="Find a stock in the scanner" placeholder="Ticker or company" value={query} onChange={e=>{search(e.target.value);count(10)}}/></label></div>
    <div className="hm-scanrow">
      <div className="sh-periods" role="group" aria-label="Filter by direction">
        {(['All','Up','Down','Flat'] as const).map(s=><MarketTab key={s} active={scope===s} onSelect={()=>{side(s);order({key:'move',asc:s==='Down'});count(10)}}>{s}</MarketTab>)}
      </div>
        <span aria-live="polite">{visible.length} stocks · {changes?.from?(changes.replay?'Replay · ':'')+'Since '+changes.from+' ET':changes?v.label+' vs. previous close':v.label==='Regular session'?'Daily':v.label}</span>
    </div>
    {filter!==-1&&<button type="button" className="hm-tag" onClick={clear}>{flowLabels[filter]} ×</button>}
    {changes&&<button type="button" className="hm-tag" onClick={clear}>{changes.label} ×</button>}
    <div className="hm-col">{col('name','Stock')}<span>Sector</span>{changes?.from?<>
      {col(v.pre?'early':'day',v.pre?preLabel:dayLabel)}{col('move','Since update')}
    </>:<>{col(long?'day':v.pre?'move':'early',long?dayLabel:preLabel)}
      {col(long?'move':v.pre?'day':'move',long?(v.label==='Year to date'?'YTD':v.label==='Month to date'?'MTD':v.label):dayLabel)}</>}</div>
    {visible.slice(0,limit).map(r=><button key={r.ticker} type="button" className="hm-stock" onClick={()=>select(r)}>
      <span><strong>{r.ticker}</strong><small>{r.company}</small></span><span>{brief(r.sector)}</span>
      {amount(value(r,long||(changes?.from&&!v.pre)?'day':'early'))}{amount(value(r,long||changes?.from?'move':'day'))}
    </button>)}
    {!visible.length&&<p className="hm-empty">No matching stocks. Try another filter or ticker.</p>}
    <div className="hm-more">
      {limit<visible.length?<button type="button" onClick={()=>count(limit+25)}>Show {Math.min(25,visible.length-limit)} more ↓</button>:
        limit>10?<button type="button" onClick={()=>{count(10);document.getElementById('scanner')?.scrollIntoView()}}>Show fewer ↑</button>:<span/>}
      <button type="button" onClick={()=>document.getElementById('heatmap-view')?.scrollIntoView()}>Back to heatmap ↑</button>
    </div>
    <small>{changes?.from?'Up, down and flat apply to the change since the last update. Select a stock for both prices.':changes?'Changes use the previous close. Select a stock for both prices.':'Rows use the selected period and sector. A dash means no matching quote.'}</small>
  </section>
}

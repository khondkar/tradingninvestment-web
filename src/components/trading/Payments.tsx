import {ScannerHome} from './ScannerBar'
import {useState,useRef,useEffect,useMemo,type ComponentProps} from 'react'
import {type PayoutChart} from './FundedPayouts'
import {PayoutHistory} from './PayoutHistory'
import {FirmTrendChart} from './FirmTrendChart'
import {historyFirms,pairFor,type TrendView} from './firmTrends'
import {payoutWindow,rankedListings,periodNames,listingByName,payoutNote,methodology,type WindowKey,type Evidence} from './payoutEvidence'
import {hrefFor,root,type Program} from './fundedDirectory'
import {payoutOverview,usePayoutVisit} from './Discovery'
import {research} from './fundedMetrics'
import {PayoutTerms} from './FundedPricing'
import {TrendDetails} from './ResearchTools'

type Props=ComponentProps<typeof PayoutChart>
const colors=['#007968','#2A64AE','#7652B6','#C67216','#BF4765','#b4c6d4']
const numeric=(v:number)=>v.toLocaleString('en-US')
const pretty=(v:number,count:boolean)=>(count?'':'$')+numeric(v)
const compact=(v:number,count:boolean)=>(count?'':'$')+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(v)
const percent=(v:number,total:number)=>total?v>0&&v/total<0.0005?'<0.1%':(100*v/total).toFixed(1)+'%':'—'
const clean=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const n5=5
const tau=2*Math.PI
const pt=(r:number,a:number)=>[180+r*Math.sin(a),180-r*Math.cos(a)].map(x=>Number(x.toFixed(3)))
const asDate=(s:string)=>new Date(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
type Slice={id:string,name:string,amount:number,count:number}
const value=(s:Slice,byCount:boolean)=>byCount?s.count:s.amount
const add=(data:Slice[],id:string,name:string):Slice=>({id,name,amount:data.reduce((v,r)=>r.amount+v,0),count:data.reduce((v,r)=>r.count+v,0)})
export function payoutRanking(rows:Program[],period:WindowKey,query:string,filters:boolean,byCount:boolean){
  const exact=listingByName(query),target=clean(query)
  const source=rankedListings(period)
  const lines=source.flatMap(r=>{
    const plans=rows.filter(p=>r.programIds.includes(p.id))
    if(exact&&r.id!==exact.id)return []
    if(!plans.length&&(filters||!!query.trim()&&(!target||!clean(r.brand).includes(target))))return []
    return [{id:r.id,name:r.brand,amount:r.totalUSD,count:r.transactions,r,plans}]
  })
  if(byCount)lines.sort((a,b)=>b.count-a.count)
  const slices:Slice[]=lines.slice(0,n5)
  if(lines.length>n5)slices.push(add(lines.slice(n5),'other','Other '+(lines.length-n5)))
  return {lines,slices,total:add(lines,'total',byCount?'Transfers':'Tracked USD'),size:source.length}
}

// The outer arcs use the exact proportions. Interior dots are texture, not units.
function arcPath(radius:number,start:number,end:number){
  const span=end-start
  const to=(angle:number)=>'A '+radius+' '+radius+' 0 0 1 '+pt(radius,angle).join(' ')
  return 'M '+pt(radius,start).join(' ')+' '+(span>Math.PI?to(start+span/2)+' ':'')+to(end)
}
function geometry(data:Slice[],total:number,count:boolean){
  let start=0
  return data.map((s,i)=>{
    const span=tau*value(s,count)/total,end=start+span
    const dots:string[]=[]
    for(let row=0;row<6;row++){
      const radius=112+row*10.1
      const gutter=data.length===1?0:1.8/radius
      const n=Math.max(0,Math.round(radius*(span-2*gutter)/10.05))
      if(n&&span*radius>6){
        const rad=Math.min(3.8,(span-2*gutter)*radius/n*.39)
        for(let j=0;j<n;j++){
          const [x,y]=pt(radius,start+gutter+(j+.5)*(span-2*gutter)/n)
          dots.push('M'+(x-rad).toFixed(2)+' '+y+'a'+rad+' '+rad+' 0 1 0 '+2*rad+' 0a'+rad+' '+rad+' 0 1 0 '+(-2*rad)+' 0')
        }
      }
    }
    const color=i>=n5?(s.id==='other'?colors[n5]:'#148691'):colors[i]
    const part={id:s.id,color,dots:dots.join(''),edge:arcPath(173,start,end),target:arcPath(140,start,end)}
    start=end
    return part
  })
}
function csvContents(rows:Evidence[],period:WindowKey){
  const {asOf}=payoutWindow(period)
  const table=[['Listing','Tracked USD','Transfers','Period','Through UTC','Source'],...rows.map(r=>[r.brand,r.totalUSD,r.transactions,periodNames[period],asOf,r.profile])]
  const csv=table.map(row=>row.map(s=>'"'+String(s).replace(/"/g,'""')+'"').join(',')).join('\r\n')
  return csv
}
async function chartBlob(slices:Slice[],total:Slice,period:WindowKey,byCount:boolean,filtered:boolean,size:number){
  const {asOf}=payoutWindow(period)
  const canvas=document.createElement('canvas')
  canvas.width=2400;canvas.height=1540
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Canvas unavailable')
  const navy='#10263a',teal='#00695b',muted='#50667a'
  const print=(text:string,x:number,y:number,font:number,weight=600,color=navy,align:CanvasTextAlign='left',width=1100)=>{
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+' '+font+'px "Segoe UI",Arial,sans-serif'
    ctx.fillText(text,x,y,width)
  }
  const rule=(x:number,y:number,w:number)=>{ctx.fillStyle='#dbe4ea';ctx.fillRect(x,y,w,1)}
  ctx.scale(2,2)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1200,770)
  print('FUNDED ACCOUNTS    /    ON-CHAIN TRANSFERS',48,56,20,700,teal)
  print(periodNames[period]+'  ·  '+asDate(asOf),1152,56,20,600,muted,'right')
  print(pretty(value(total,byCount),byCount)+(byCount?' transfers':' tracked')+' across '+size+(filtered?' matching':'')+(size===1?' listing':' listings'),48,119,42,700)
  const sum=value(total,byCount)
  ctx.save();ctx.translate(45,164);ctx.scale(1.25,1.25)
  geometry(slices,sum,byCount).forEach(({color,dots,edge})=>{
    ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=3.5
    ctx.fill(new Path2D(dots));ctx.stroke(new Path2D(edge))
  })
  ctx.restore()
  print(byCount?'Transfers':'Tracked USD',270,352,20,600,muted,'center')
  print(compact(sum,byCount),270,407,52,700,navy,'center',244)
  print(byCount?compact(total.amount,false)+' tracked':numeric(total.count)+' transfers',270,442,19,650,teal,'center',220)
  print('Listing',555,203,18,600,muted)
  print(byCount?'Transfers':'USD',1045,203,18,600,muted,'right')
  print('Share',1152,203,18,600,muted,'right')
  slices.forEach((s,i)=>{
    const y=249+i*61
    rule(555,y-31,597)
    ctx.fillStyle=colors[i];ctx.beginPath();ctx.arc(564,y,8,0,tau);ctx.fill()
    print(s.name,586,y+7,21,600,navy,'left',267)
    print(pretty(value(s,byCount),byCount),1045,y+7,21,700,navy,'right',182)
    print(percent(value(s,byCount),sum),1152,y+7,20,600,muted,'right')
  })
  print('Wallet transfers can include expenses. Bank and card payments are excluded. These totals cannot establish payout odds.',48,658,18,500,muted)
  rule(48,690,1104)
  const logo=new Image()
  logo.src='/favicon.svg'
  try{await logo.decode();ctx.drawImage(logo,48,710,34,34)}catch{/* The wordmark still identifies the source. */}
  print('TradingNInvestment',94,734,20,700)
  print('Source  ·  Payout Junction   /   '+asDate(asOf)+' at '+asOf.slice(11,16)+' UTC',1152,734,17,600,muted,'right')
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('Image unavailable')),'image/png'))
}
function ExportMenu({lines,slices,total,period,byCount,filtered}:{lines:ReturnType<typeof payoutRanking>['lines'];slices:Slice[];total:Slice;period:WindowKey;byCount:boolean;filtered:boolean}){
  const [image,setImage]=useState('')
  const [csv,setCsv]=useState('')
  const [failed,fail]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const key=period+'-'+payoutWindow(period).asOf.slice(0,10)
  const body=csvContents(lines.map(l=>l.r),period)
  useEffect(()=>{
    const url=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}))
    setCsv(url)
    return ()=>URL.revokeObjectURL(url)
  },[body])
  useEffect(()=>()=>{if(image)URL.revokeObjectURL(image)},[image])
  const show=async()=>{
    fail(false);dialog.current?.showModal()
    try{
      const blob=await chartBlob(slices,total,period,byCount,filtered,lines.length)
      if(dialog.current?.open)setImage(URL.createObjectURL(blob))
    }catch{fail(true)}
  }
  return <div className="np-exports">
    <button aria-label="Preview payout chart as PNG" onClick={show}>↓ PNG</button>
    <a aria-label="Download payout data as CSV" download={'tracked-transfers-'+key+'.csv'} href={csv}>↓ CSV</a>
    <dialog ref={dialog} className="np-preview" aria-label="Payout chart preview" onClose={()=>setImage('')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <div className="np-exportbar"><ScannerHome compact/>
          <button onClick={()=>dialog.current?.close()}>← Back</button>
          {image&&<a href={image} download={'funded-transfers-'+(byCount?'count':'usd')+'-'+key+'.png'}>Save PNG ↓</a>}
        </div>
        {image?<img src={image} alt={'Tracked wallet transfers for '+lines.length+' listings, '+periodNames[period]+'. '+pretty(total.amount,false)+' across '+numeric(total.count)+' transfers.'}/>:<p role="status">{failed?'Chart export unavailable. Please try CSV.':'Preparing chart…'}</p>}
      </div>
    </dialog>
  </div>
}
function Arrow({up=false}:{up?:boolean}){
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={up?'M5 13l5-5 5 5':'M7 5l5 5-5 5'}/></svg>
}
export function Payments({rows,query='',planFilters=false,clear,compareShare,selected=[],toggle,periodChoice:period='all',onPeriod,trends=false,onTrends,byCount=false,countBy}:Props&{byCount:boolean;countBy:(next:boolean)=>void}){
  const [expanded,expand]=useState(false)
  const [active,select]=useState('')
  const [hover,preview]=useState('')
  const [ruleQuery,filterRules]=useState('')
  const where=useRef<HTMLButtonElement|null>(null)
  const record=usePayoutVisit()
  const [previousPair,rememberPair]=useState(typeof trends==='object'?trends:null)
  const [moves,sortMoves]=useState('gain')
  const panel=useRef<HTMLElement>(null)
  const {lines,total,slices,size}=payoutRanking(rows,period,query,planFilters,byCount)
  const amount=value(total,byCount)
  const scope=lines.length!==size
  const shown=hover||active
  const focus=slices.find(s=>s.id===shown)??lines.find(s=>s.id===shown)??total
  const index=slices.findIndex(s=>s.id===focus.id)
  const chosen=focus!==total
  const individual=chosen&&index===-1
  const visibleSlices=individual?[...slices.slice(0,n5),focus,add(lines.slice(n5).filter(r=>r.id!==focus.id),'other','Others')]:slices
  const fingerprint=visibleSlices.map(s=>s.id+':'+value(s,byCount)).join('|')
  const paths=useMemo(()=>amount?geometry(visibleSlices,amount,byCount):[],[fingerprint,byCount,amount])
  const {asOf,source}=payoutWindow(period)
  const top=add(lines.slice(0,n5),'top','Top five')
  const subject=byCount?'transfers':'tracked dollars'
  const matchedRules=rows.filter(p=>(p.name+' '+research[p.id].plan).toLowerCase().includes(ruleQuery.trim().toLowerCase()))
  useEffect(()=>{select('');preview('');expand(false);filterRules('');where.current=null;rememberPair(null)},[query,period,byCount,planFilters])
  useEffect(()=>{if(typeof trends==='object')rememberPair(trends)},[trends])
  const highlight=(id:string)=>{if(matchMedia('(hover:hover)').matches)preview(id)}
  const chartQuery=(next:TrendView)=>{
    const q=new URLSearchParams(payoutOverview(globalThis.location?.search??''))
    // Build correct new-tab links even before the parent's URL effect runs.
    if(period==='all')q.delete('period');else q.set('period',period)
    if(byCount)q.set('rank','count');else q.delete('rank')
    if(query)q.set('listing',query);else q.delete('listing')
    if(next===true)q.set('history','1')
    if(typeof next==='object'){q.set('trend',next.firm);q.set('peer',next.peer)}
    return q.toString()
  }
  const jump=(next:TrendView,button?:HTMLButtonElement)=>{
    if(button)where.current=button
    const query=chartQuery(next)
    if(location.search.slice(1)!==query)try{record?.(query)}catch{/* The scanner also runs from a local file. */}
    preview('');onTrends?.(next)
    requestAnimationFrame(()=>{
      const to=panel.current?.querySelector<HTMLAnchorElement>('.np-tabs [aria-current]')
      panel.current?.scrollIntoView({block:'start'})
      to?.focus({preventScroll:true})
    })
  }
  const choose=(id:string,ring=false)=>{
    preview('')
    rememberPair(null)
    if(id==='other'){
      select(expanded?'':'other');expand(!expanded)
      if(expanded||ring)requestAnimationFrame(()=>document.querySelector('.np-ranking')?.scrollIntoView({block:'start'}))
      return
    }
    select(active===id?'':id)
    if(ring)requestAnimationFrame(()=>document.getElementById('nx-line-'+id)?.scrollIntoView({block:'nearest'}))
  }
  const rules=(p:Program)=><details key={p.id} className="np-plan">
    <summary>{p.name} · {research[p.id].plan}</summary>
    <PayoutTerms p={p}/>
    <div className="np-actions"><a href={hrefFor(p)}>All program rules →</a>
      {toggle&&<button type="button" aria-pressed={selected.includes(p.id)} onClick={()=>toggle(p.id)}>{selected.includes(p.id)?'✓ Selected':'+ Compare plan'}</button>}</div>
  </details>
  const eligible=lines.filter(l=>historyFirms.some(r=>l.id===r.id))
  const primary=eligible.find(l=>l.id===active)
  const first=primary??eligible[0]
  const comparison=typeof trends==='object'?trends:previousPair??(first?pairFor(first.id):null)
  const tab=(title:string,next:TrendView,current:boolean,icon:string)=>
    <a href={root+'?'+chartQuery(next)+'#verified-payouts'} aria-current={current?'page':undefined}
      onClick={e=>{
        if(e.button||e.altKey||e.metaKey||e.shiftKey||e.ctrlKey)return
        e.preventDefault()
        if(current)panel.current?.scrollIntoView({block:'start'})
        else jump(next)
      }}>
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icon}/></svg>
      {title}
    </a>
  return <section id="verified-payouts" className={'np-root'+(trends?' np-history fa-proof-chart':'')} ref={panel} tabIndex={-1} aria-label="Payout analytics">
    <nav className="np-tabs" aria-label="Payout charts">
      {tab('Overview',false,!trends,'M21 12a9 9 0 1 1-9-9v9z M16 3.8A9 9 0 0 1 20.2 8H16z')}
      {comparison?tab('Compare firms',comparison,typeof trends==='object','M3 6l6 3 6-4 6 2 M3 17l6-3 6 5 6-4'):
        <a aria-disabled="true" role="link" title="Clear the search to compare firms with monthly records">Compare firms</a>}
      {tab('Market history',true,trends===true,'M3 4v16h18 M6 15l5-6 4 3 6-8')}
    </nav>
    {trends?<>
      {typeof trends==='object'?<FirmTrendChart pair={trends} select={next=>onTrends?.(next)}/>:<PayoutHistory/>}
    </>:<>
    <div className="np-intro">
      <div><h2>Verified payouts</h2>
      <div className="np-time">On-chain transfers through <time dateTime={asOf}>{asDate(asOf)}</time></div></div>
      <div className="np-period" role="group" aria-label="Time period">
        {(['7d','30d','all'] as const).map(k=><button key={k} aria-pressed={period===k} onClick={()=>onPeriod?.(k)}>{periodNames[k]}</button>)}
      </div>
    </div>
    {(query||planFilters)&&<div className="np-scope"><span role="status">{lines.length} of {size} listings{query?' for “'+query+'”':''}</span><button onClick={clear}>Clear filters</button></div>}
    {amount>0?<div className="np-canvas">
      <div className="np-visual">
        <div className="np-ring">
          <svg viewBox="0 0 360 360" aria-hidden="true" onMouseLeave={()=>preview('')}>
            {paths.map(({id,color,target,dots,edge})=><g key={id} data-dim={chosen&&id!==focus.id} fill={color} onMouseEnter={()=>highlight(id)} onClick={()=>choose(id,true)}>
              <path d={dots}/><path d={edge} stroke={color} fill="none" strokeWidth="3.5"/>
              <path d={target} fill="none" stroke="transparent" strokeWidth="70" pointerEvents="stroke"/>
            </g>)}
          </svg>
          <div className="np-center">
            <span>{focus.name}</span>
            <strong>{chosen?percent(value(focus,byCount),amount):compact(amount,byCount)}</strong>
            <b style={{color:chosen&&index>=0&&index<n5?colors[index]:undefined}}>{chosen?compact(value(focus,byCount),byCount):byCount?compact(total.amount,false)+' tracked':numeric(total.count)+' transfers'}</b>
          </div>
        </div>
        <div className="np-readout" role="status">{chosen?<><b>{pretty(focus.amount,false)}</b> · {numeric(focus.count)} transfers</>:lines.length>n5?<><b>Top five</b> · {percent(value(top,byCount),amount)} of {subject}</>:<><b>{pretty(total.amount,false)}</b> · {numeric(total.count)} transfers</>}</div>
      </div>
      <div className="np-ranking">
        <div className="np-sort"><b>{lines.length} {lines.length===1?'listing':'listings'}</b>
          <div role="group" aria-label="Rank listings by">{['USD','Transfers'].map((label,j)=><button key={label} aria-pressed={byCount===!!j} onClick={()=>countBy(!!j)}>{label}{byCount===!!j?' ↓':''}</button>)}</div>
        </div>
        {[0,...(expanded?[n5]:[])].map(offset=><div key={offset}>
        {offset===n5&&<div className="np-rest">Remaining {lines.length-n5} listings</div>}
        <ol start={offset+1}>{lines.slice(offset,offset?undefined:n5).map(({id,r,plans,...s},j)=>{
          const i=j+offset
          const isOpen=active===id
          return <li key={id} id={'nx-line-'+id} data-active={focus.id===id} onMouseEnter={()=>highlight(id)} onMouseLeave={()=>preview('')}>
            <button className="np-row" aria-expanded={isOpen} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))preview(id)}} onBlur={()=>preview('')} onClick={()=>choose(id)}>
              <i style={{background:i>=n5&&focus.id===id?'#148691':colors[Math.min(i,n5)]}}/><span>{s.name}</span>
              <strong>{pretty(byCount?s.count:s.amount,byCount)}</strong><Arrow up={isOpen}/>
            </button>
            {isOpen&&<div className="np-detail">
              <div>{percent(byCount?s.count:s.amount,amount)} of {scope?'matching ':''}{subject} · {byCount?pretty(s.amount,false):numeric(s.count)+' transfers'}</div>
              <div className="np-actions">
                {historyFirms.some(f=>f.id===id)&&<button id={'nx-history-'+id} onClick={e=>jump(pairFor(id),e.currentTarget)}>Monthly trend →</button>}
                <a href={r.profile} target="_blank" rel="noopener noreferrer">Check source ↗</a>
              </div>
              {plans.length?<><div className="np-kicker">Payout rules by plan</div>{plans.map(rules)}</>:<p>No linked program in this directory.</p>}
            </div>}
          </li>
        })}</ol>
        {lines.length>n5&&<button className="np-show" onMouseEnter={()=>{if(!expanded)highlight('other')}} onMouseLeave={()=>preview('')} aria-expanded={expanded}
          onClick={()=>choose('other')}>
          <i style={{background:colors[n5]}}/><span>{offset?'Show top five':'Other '+(lines.length-n5)}</span><b>{expanded?'Collapse':'See all '+lines.length}</b><Arrow up={expanded}/>
        </button>}
        </div>)}
      </div>
    </div>:<div className="np-empty"><h3>No tracked transfers found for this search</h3><p>Payment history is unknown. A missing record does not mean the firm paid zero.</p>
      {period!=='all'&&<button onClick={()=>onPeriod?.('all')}>Check all time →</button>}</div>}
    <div className="np-warning">Payout Junction tracks wallet transfers, including possible business expenses. Bank and card payments are excluded. These totals cannot establish a trader’s payout odds.</div>
    <div className="np-tools">
      {compareShare&&<button onClick={compareShare}>Compare profit splits <Arrow/></button>}
      {!!lines.length&&<ExportMenu lines={lines} slices={slices} total={total} period={period} byCount={byCount} filtered={scope}/>}
    </div>
    <TrendDetails ids={lines.map(r=>r.id)} jump={jump} sort={moves} choose={sortMoves} returning={!!where.current?.id.startsWith('ut-trend-')}/>
    {!!rows.length&&<details className="np-disclosure" key={query+'-rules'} open={!lines.length}>
      <summary>When can I withdraw?</summary>
      <div className="np-rules">
        {rows.length>5&&<input type="search" aria-label="Filter payout rules" value={ruleQuery} onChange={e=>filterRules(e.target.value)} placeholder="Find a firm or plan"/>}
        {matchedRules.length?matchedRules.map(rules):<p>No plans match this search.</p>}
      </div>
    </details>}
    <details className="np-disclosure">
      <summary>What does verified mean?</summary>
      <p>{payoutNote}</p>
      <p>Each listed brand or business line counts once. Transfers can repeat for the same recipient. The ring shows the share of {subject} among {scope?'matching':'all tracked'} listings. The dots illustrate the segments. Payment amounts for individual plans are unknown.</p>
      <p>{periodNames[period]} · <time dateTime={asOf}>{asDate(asOf)} at {asOf.slice(11,16)} UTC</time> · <a href={source} target="_blank" rel="noopener noreferrer">Payout Junction ↗</a> · <a href={methodology} target="_blank" rel="noopener noreferrer">Tracking method ↗</a></p>
    </details>
    </>}
  </section>
}

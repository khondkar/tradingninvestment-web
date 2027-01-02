import {ScannerHome} from './ScannerBar'
import {useEffect,useMemo,useRef,useState,type ComponentProps} from 'react'
import {dateLabel,firmCount,hrefFor,root,type Program} from './fundedDirectory'
import {analysisFor} from './firmAnalysis'
import {fullWeightReviews,reviewDate,reviewFor,reviewKey,summarizeScores} from './reviewEvidence'
import {payoutFor} from './payoutEvidence'
import {Link} from './Discovery'
import {scoreBand,scoreBands} from './ScannerViews'
import type {ReviewTable} from './FundedReviews'

const sites=['Trustpilot','Prop Firm Match','Myfxbook']
const colors=['#007b69','#3765c4','#934ea6']
const markets=['Futures','Forex/CFD','Crypto','Stocks']
const sorts=['Sort by','Biggest gap','Highest score','Lowest score','Most sites','A to Z']
const minimum=20
export const reviewDefaults={pick:'',sector:'',sites:'',band:'',order:'',minReviews:''}
type Filters=typeof reviewDefaults
type Rating=ReturnType<typeof reviewFor>
type Source=Rating['sources'][number]
type Listing={p:Program,r:Rating,gap:number|null,standard?:Rating}
type Props=ComponentProps<typeof ReviewTable>&{query:string;filters:Filters;update:(next:Filters)=>void;clear:()=>void}
const keys=Object.keys(reviewDefaults) as (keyof Filters)[]
export function readReviews(params:URLSearchParams){
  const get=(key:keyof Filters)=>params.get(key)||''
  const valid=(key:keyof Filters,choices:string[])=>choices.includes(get(key))?get(key):''
  return {pick:/^[a-z0-9-]{1,100}$/.test(get('pick'))?get('pick'):'',sector:valid('sector',markets),minReviews:valid('minReviews',[String(minimum)]),
    sites:valid('sites',['0','1','2','3','multi']),band:valid('band',scoreBands.map((_,i)=>String(i))),order:valid('order',sorts.slice(1))}
}
export function syncReviews(params:URLSearchParams,f:Filters|undefined,query:string){
  if(f)params.set('view','reviews')
  for(const k of keys)if(f?.[k])params.set(k,f[k]);else params.delete(k)
  if(f&&query)params.set('find',query);else params.delete('find')
}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const fmt=(n:number)=>n.toLocaleString('en-US')
const score=(r:Rating)=>r.score===null?'Unrated':r.score.toFixed(r.sourceCount>1?2:1)
const count=(n:number,word:string)=>fmt(n)+' '+word+(n===1?'':'s')
const rated=(r:Rating)=>r.sources.filter(s=>s.weight>0)
const share=(s:Source,r:Rating)=>100*s.weight/r.sources.reduce((a,b)=>a+b.weight,0)
const weight=(s:Source,r:Rating)=>s.weight?Number(share(s,r).toFixed(1))+'%':s.score!==null?'0%':'—'
function missing(s:Source){
  if(s.status==='withheld')return 'Rating withheld'
  if(s.status==='closed')return 'Reviews closed'
  if(s.below)return 'Under '+s.below+' reviews'
  return 'No published score'
}
export function listings(rows:Program[],q:string){
  const terms=q.split(/\s+(?:vs\.?|versus|and)\s+|[,;+&]/i).map(norm).filter(Boolean)
  const ids=new Set(rows.filter(p=>!terms.length||terms.some(t=>norm(p.name+' '+p.market).includes(t)||norm(p.companyId).includes(t))).map(reviewKey))
  const seen=new Set<string>()
  const result:Listing[]=[]
  for(const item of rows){
    const id=reviewKey(item)
    if(!ids.has(id)||seen.has(id))continue
    seen.add(id)
    const p=rows.find(x=>x.id===id)??item,r=reviewFor(p)
    const values=rated(r).map(s=>s.score!)
    const gap=values.length>1?Math.round(10*(Math.max(...values)-Math.min(...values)))/10:null
    result.push({p,r,gap})
  }
  return result
}
// A reader may remove small samples. Preserve the published score and count
// for every source, even when the selected view gives it no vote.
export function largerSamples(item:Listing):Listing{
  const standard=item.standard??item.r
  const result=summarizeScores(standard.sources.map(s=>({score:s.count!==null&&s.count>=minimum?s.score:null,count:s.count})))
  const sources=standard.sources.map((s,i)=>({...s,weight:result.sources[i].weight}))
  const values=sources.filter(s=>s.weight>0).map(s=>s.score!)
  return {p:item.p,standard,r:{...standard,...result,sources},
    gap:values.length>1?Number((Math.max(...values)-Math.min(...values)).toFixed(1)):null}
}
export function filterReviews(data:Listing[],f:Filters){
  const visible=f.minReviews===String(minimum)?data.map(largerSamples):data
  const rows=visible.filter(({r})=>(!f.sector||r.market===f.sector)
    &&(!f.sites||(f.sites==='multi'?r.sourceCount>1:r.sourceCount===Number(f.sites)))
    &&(!f.band||scoreBand(r.score)===Number(f.band)))
  if(f.order==='Biggest gap')rows.sort((a,b)=>(b.gap??-1)-(a.gap??-1))
  if(f.order==='Highest score')rows.sort((a,b)=>(b.r.score??-1)-(a.r.score??-1))
  if(f.order==='Lowest score')rows.sort((a,b)=>(a.r.score??6)-(b.r.score??6))
  if(f.order==='Most sites')rows.sort((a,b)=>b.r.sourceCount-a.r.sourceCount)
  if(f.order==='A to Z')rows.sort((a,b)=>a.p.name.localeCompare(b.p.name))
  return rows
}

export function insight({r,gap,standard}:Listing){
  const scores=rated(r).sort((a,b)=>a.count!-b.count!)
  if(standard&&standard.sourceCount>r.sourceCount){
    const removed=standard.sourceCount-r.sourceCount
    if(!scores.length)return 'No site with a score reached '+minimum+' reviews. The standard rating is '+score(standard)+' out of 5.'
    return 'Excluding '+count(removed,'site')+' with fewer than '+minimum+' reviews '+(standard.score===r.score?'leaves the rating unchanged at '+score(r):'changes the rating from '+score(standard)+' to '+score(r))+'.'
  }
  if(!scores.length)return r.withheld?'Trustpilot withheld its rating. Neither of the other sites had a published score.':'We found no published rating on any of the three sites.'
  const thin=scores[0]
  if(scores.length===1)return 'Only '+thin.platform+' published a score, based on '+count(thin.count!,'review')+'.'+(r.withheld?' Trustpilot withheld its rating.':'')
  if(r.weighted)return thin.platform+'’s '+thin.score!.toFixed(1)+' comes from '+(thin.count===1?'one review':count(thin.count!,'review'))+'. It accounts for '+weight(thin,r)+' of the combined rating.'
  if(!gap)return (scores.length===2?'Both sites':'All three sites')+' give the same rating.'+(r.smallSample?' '+thin.platform+' has '+count(thin.count!,'review')+'.':'')
  const sorted=[...scores].sort((a,b)=>a.score!-b.score!)
  return 'Ratings range from '+sorted[0].score!.toFixed(1)+' on '+sorted[0].platform+' to '+sorted.at(-1)!.score!.toFixed(1)+' on '+sorted.at(-1)!.platform+'.'
}
function Mark({i,thin=false}:{i:number;thin?:boolean}){
  return <i aria-hidden="true" className={'rv-mark rv-m'+i} style={thin?{backgroundColor:'white',border:'2.5px solid '+colors[i]}:{backgroundColor:colors[i]}}/>
}
const star='M12 1.1 15.36 8l7.57 1.11-5.47 5.3 1.29 7.53L12 18.38l-6.75 3.56 1.29-7.53-5.47-5.3L8.64 8Z'
function Stars({s,i}:{s:Source;i:number}){
  const width=128,height=24
  return <svg className="rv-stars" width={width} height={height} viewBox="0 0 128 24" aria-hidden="true">
    {[0,1,2,3,4].map(k=><g key={k} transform={'translate('+26*k+' 0)'} strokeLinejoin="round">
      <path d={star} fill="#e1e8eb" stroke="#e1e8eb"/>
      <svg width={Math.max(0,Math.min(1,s.score!-k))*24} height="24" overflow="hidden"><path d={star} fill={colors[i]} stroke={colors[i]}/></svg>
    </g>)}
  </svg>
}
function RatingBreakdown({item}:{item:Listing}){
  const {r,standard}=item
  const [peek,highlight]=useState(-1)
  const source=r.sources[peek]
  const included=rated(r)
  let angle=0
  return <div className="rv-breakdown" onMouseLeave={()=>highlight(-1)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))highlight(-1)}}>
    <div className="rv-ring" role="img" aria-label={(standard?'20 or more reviews per site. ':'')+(r.score===null?'No qualifying rating':score(r)+' out of 5, '+count(r.sourceCount,'site')+'. Rating weights. '+included.map(s=>s.platform+' '+weight(s,r)).join(', '))}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="84" fill="none" stroke="#edf2f4" strokeWidth="17"/>
        {r.sources.map((s,i)=>{
          if(!s.weight)return null
          const pct=share(s,r)
          const start=angle
          angle+=pct
          const gap=included.length>1?Math.min(.85,pct*.22):0
          return <circle key={i} cx="100" cy="100" r="84" pathLength="100" fill="none" stroke={colors[i]} strokeWidth={i===peek?23:17}
            strokeDasharray={(pct-gap)+' 100'} strokeDashoffset={-start-gap/2} transform="rotate(-90 100 100)"
            opacity={source?.weight&&peek!==i ? .32 : 1} onMouseEnter={()=>highlight(i)} onMouseLeave={()=>highlight(-1)}/>
        })}
      </svg>
      <div aria-hidden="true">
        <small>{source?source.platform:standard?'20+ per site':r.sourceCount>1?'Combined':r.sourceCount===1?'One site':'No score'}</small>
        <b style={source?{color:colors[peek]}:undefined}>{source?source.score?.toFixed(1)??'—':r.score===null?'—':score(r)}</b>
        <span>{source?source.weight?weight(source,r)+' weight':'Excluded':r.sourceCount?'out of 5':'Unrated'}</span>
      </div>
    </div>
    <div className="rv-lead" aria-live="polite" aria-atomic="true">
      <strong>{r.sourceCount===0?'No eligible rating':r.sourceCount===1?'One source only':count(r.sourceCount,'site')+' · '+item.gap!.toFixed(1)+' pt gap'}</strong>
      <p>{insight(item)}{r.withheld&&r.sourceCount>1?' Trustpilot withheld its rating.':''}</p>
    </div>
    <div className="rv-sites">
      <div className="rv-labels"><span>Review site</span><span>Rating</span><span>Reviews</span><span>Weight</span></div>
      {r.sources.map((s,i)=><div className="rv-source" key={s.platform} data-highlight={peek===i||undefined}
        onMouseEnter={()=>highlight(i)} onMouseLeave={()=>highlight(-1)} onFocus={()=>highlight(i)}>
        <span><Mark i={i} thin={!!s.count&&s.count<minimum}/><span>
          {s.source?<a href={s.source} target="_blank" rel="noreferrer" aria-label={'Read '+s.listing+' reviews on '+s.platform}>{s.platform} <small aria-hidden="true">↗</small></a>:s.platform}
          {s.snapshot&&<time dateTime={s.snapshot}>{s.listing!==item.p.name?s.listing+' · ':''}{dateLabel(s.snapshot)}</time>}
        </span></span>
        {s.score!==null?<><span className="rv-grade"><Stars s={s} i={i}/><strong>{s.score.toFixed(1)}</strong></span>
          <span className="rv-count">{fmt(s.count!)}{s.count!<minimum&&<small>{s.weight?'Small sample':'Excluded'}</small>}</span>
          <span className="rv-weight">{weight(s,r)}</span></>:<span className="rv-missing">{missing(s)}</span>}
      </div>)}
    </div>
  </div>
}
function Method({item}:{item:Listing}){
  const {r,standard}=item
  const used=rated(r)
  const sum=used.reduce((v,s)=>v+s.weight,0)
  return <details className="rv-method"><summary>How we calculate ratings</summary>
    <div className="rv-recipe">
      <div>
        {standard&&<p><b>20+ reviews per site</b> excludes scores based on fewer than 20 reviews. Select All sites to see the standard rating.</p>}
        <p>Each site gets equal weight once it has {fullWeightReviews} reviews. Below that, each review adds a tenth of a full vote. We round the combined score once to two decimals.</p>
        <p>With one site, we keep its score. Missing, closed and withheld ratings carry no weight. We flag samples under 20. Displayed weights can differ from 100% in total due to rounding.</p>
        <p>Profiles can cover several plans. Reviewers may overlap across sites, so we keep counts separate. We haven’t verified individual reviewers.</p>
      </div>
      <div><b>{used.length>1?'Calculation for '+item.p.name:'Sources for '+item.p.name}</b>
        {used.length>1&&<p className="rv-math">({used.map(s=>s.score!.toFixed(1)+' × '+s.weight.toFixed(1)).join(' + ')}) ÷ {sum.toFixed(1)} ≈ {score(r)}</p>}
        {r.sources.map(s=><div key={s.platform} className="rv-vote"><span>{s.platform}<small>{s.snapshot?s.listing+' · '+dateLabel(s.snapshot):'No matching profile'}</small></span><strong>{weight(s,r)}</strong></div>)}
      </div>
    </div>
  </details>
}
// Stagger nearby markers vertically while keeping the exact horizontal position of each rating.
export function positions(r:Rating,minSpace=.45){
  const dots=r.sources.map((s,i)=>({i,x:s.weight?s.score??0:0,y:0})).filter(d=>d.x>0).sort((a,b)=>a.x-b.x)
  for(let i=0;i<dots.length;){
    let end=i+1
    while(end<dots.length&&dots[end].x-dots[end-1].x<=minSpace)end++
    for(let j=i;j<end;j++)dots[j].y=(j-i-(end-i-1)/2)*14
    i=end
  }
  return dots
}
const pct=(v:number)=>(v-1)*25+'%'
function Spread({r}:{r:Rating}){
  const dots=positions(r)
  return <span aria-hidden="true" className="rv-track">
    {[1,2,3,4,5].map(v=><i key={v} style={{left:pct(v)}}/>)}
    {!dots.length?<span>Unrated</span>:<>
      {dots.length>1&&<svg width="100%" height="48" viewBox="0 0 400 48" preserveAspectRatio="none"><polyline fill="none" stroke="#9fb6c4" strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={dots.map(d=>(d.x-1)*100+','+(24+d.y)).join(' ')}/></svg>}
      {dots.map(d=><span key={d.i} className="rv-spot" style={{left:pct(d.x),marginTop:d.y}}><Mark i={d.i} thin={r.sources[d.i].count!<20}/></span>)}
    </>}
  </span>
}
function Download({items,active}:{items:Listing[];active:Listing}){
  const [png,setPng]=useState(''),[error,setError]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const header=['Listing','Market','Score out of 5','Sites','Gap','Platform','Profile','Platform score','Reviews','Weight before normalization','Status','Date','URL','Minimum reviews per site','Standard score','Included','Share of rating (%)']
  const csv=[header,...items.flatMap(({p,r,gap,standard})=>r.sources.map(s=>[p.name,r.market,r.score,r.sourceCount,gap,s.platform,s.listing,s.score,s.count,s.weight,s.status,s.snapshot,s.source,standard?minimum:1,(standard??r).score,s.weight?'Yes':'No',s.weight?Number(share(s,r).toFixed(1)):0]))]
    .map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
  const [csvUrl,setCsvUrl]=useState('')
  useEffect(()=>{const u=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));setCsvUrl(u);return ()=>URL.revokeObjectURL(u)},[csv])
  async function preview(){
    setError(false);dialog.current?.showModal()
    try{
      const url=await drawChart(active,items)
      if(dialog.current?.open)setPng(url)
    }catch{setError(true)}
  }
  return <div className="rv-download"><button onClick={preview} aria-label="Preview ratings chart as PNG">↓ PNG</button><a href={csvUrl} download="firm-reviews.csv" aria-label="Download filtered reviews as CSV">↓ CSV</a>
    <dialog ref={dialog} className="rv-dialog" aria-label="Ratings chart preview" onClose={()=>setPng('')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div><div className="rv-tools"><ScannerHome compact/><button onClick={()=>dialog.current?.close()}>← Back</button>{png&&<a href={png} download={'reviews-'+active.r.id+'.png'}>Save PNG ↓</a>}</div>
        {png?<img src={png} alt={active.p.name+' review scores and comparison chart'}/>:<p>{error?'Chart unavailable. You can still download the CSV.':'Preparing chart…'}</p>}</div>
    </dialog>
  </div>
}
async function drawChart(active:Listing,items:Listing[]){
  const {p,r}=active
  const shown=[active,...items.filter(x=>x.r.id!==r.id)].slice(0,8)
  const w=1080,h=474+shown.length*62,canvas=document.createElement('canvas')
  canvas.width=w*2;canvas.height=h*2
  const c=canvas.getContext('2d')!
  c.scale(2,2);c.fillStyle='white';c.fillRect(0,0,w,h)
  const ink='#10263a',sub='#52697a',teal='#00695b',left=410,right=864
  function label(s:string,x:number,y:number,size:number,bold=600,color=ink,align:CanvasTextAlign='left',max=985){
    c.font=bold+' '+size+'px Arial, sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,max)
  }
  function mark(i:number,x:number,y:number,thin=false){
    c.save();c.translate(x,y);c.fillStyle=colors[i];c.beginPath()
    if(i===0)c.arc(0,0,8,0,Math.PI*2)
    else {if(i===2)c.rotate(Math.PI/4);c.rect(-7,-7,14,14)}
    if(thin){c.fillStyle='#fff';c.strokeStyle=colors[i];c.lineWidth=3;c.fill();c.stroke()}else c.fill()
    c.restore()
  }
  label('FIRM REVIEWS   /   '+r.market.toUpperCase()+(active.standard?'   /   20+ REVIEWS PER SITE':''),46,49,20,700,teal)
  label('Checked '+dateLabel(reviewDate),1034,49,20,500,sub,'right')
  label(p.name,46,112,46,700,ink,'left',774)
  let cursor=-Math.PI/2
  const ringX=935,ringY=151
  function arc(start:number,end:number,color:string){
    c.beginPath();c.arc(ringX,ringY,77,start,end);c.strokeStyle=color;c.lineWidth=15;c.stroke()
  }
  arc(0,2*Math.PI,'#edf2f4')
  r.sources.forEach((s,i)=>{
    if(!s.weight)return
    const span=share(s,r)*Math.PI/50
    const gap=r.sourceCount>1?Math.min(.025,span/6):0
    arc(cursor+gap,cursor+span-gap,colors[i])
    cursor+=span
  })
  label(score(r),ringX,ringY+5,r.score===null?26:40,700,ink,'center')
  if(r.sourceCount)label('out of 5',ringX,ringY+33,17,550,sub,'center')
  const line=insight(active)
  c.font='500 21px Arial, sans-serif'
  let split=line.lastIndexOf(' ')
  while(split>0&&c.measureText(line.slice(0,split)).width>760)split=line.lastIndexOf(' ',split-1)
  if(c.measureText(line).width>760&&split>0){
    label(line.slice(0,split),46,151,21,500,sub)
    label(line.slice(split+1),46,180,21,500,sub)
  }else label(line,46,155,21,500,sub)
  r.sources.forEach((s,i)=>{
    const x=46+i*337
    mark(i,x+10,246);label(s.platform,x+32,253,22)
    label(s.score!==null?s.score.toFixed(1)+'   ·   '+count(s.count!,'review'):missing(s),x,285,21,600,colors[i])
    if(s.snapshot)label(dateLabel(s.snapshot)+(s.weight?'  ·  '+weight(s,r)+' weight':s.score!==null?'  ·  Excluded':''),x,313,18,500,sub)
  })
  label(shown.length===1?'Review site ratings':'How the ratings compare',46,365,24,700)
  for(let i=0;i<5;i++){
    const x=left+(right-left)*i/4
    label(String(i+1),x,365,19,600,sub,'center')
    c.fillStyle='#e4eaef';c.fillRect(x,379,1.5,shown.length*62)
  }
  label('Score',1034,365,19,600,sub,'right')
  shown.forEach(({r,p},i)=>{
    const y=410+i*62,pts=positions(r,.17),loc=(n:number)=>left+(n-1)*(right-left)/4
    c.fillStyle='#e4eaef';c.fillRect(46,y-31,988,1)
    label(p.name,46,y+7,21,650,i?ink:teal,'left',330)
    if(pts.length>1){
      c.beginPath();c.strokeStyle='#a6bbc9';c.lineWidth=4
      for(const d of pts)c.lineTo(loc(d.x),y+d.y*1.36)
      c.stroke()
    }
    for(const d of pts)mark(d.i,loc(d.x),y+d.y*1.36,r.sources[d.i].count!<20)
    label(score(r),1034,y+7,22,700,ink,'right')
  })
  c.fillStyle='#dce6ea';c.fillRect(46,h-94,988,1)
  const logo=new Image();logo.src='/favicon.svg';try{await logo.decode();c.drawImage(logo,46,h-65,36,36)}catch{/* Keep the wordmark in offline previews. */}
  label('TradingNInvestment',94,h-40,21,700)
  label(active.standard?'Sites with fewer than 20 reviews are excluded from this comparison.':'Hollow marks indicate fewer than 20 reviews. Sites with fewer than 10 get less weight.',1034,h-53,17,500,sub,'right',695)
  label('Ring segments show site weights. Ratings do not verify payouts.',1034,h-28,17,500,sub,'right')
  return canvas.toDataURL('image/png')
}
export function ReviewLens({rows,selected,toggle,query,filters:f,update,clear}:Props){
  const data=useMemo(()=>listings(rows,query),[rows,query])
  const items=useMemo(()=>filterReviews(data,f),[data,f])
  const [limit,show]=useState(8)
  const lead=useRef<HTMLDivElement>(null)
  const active=items.find(x=>x.r.id===f.pick)??items[0]
  const change=(patch:Partial<Filters>)=>{show(8);update({...f,pick:'',...patch})}
  const pick=(id:string,move=false)=>{
    update({...f,pick:id})
    if(move){
      lead.current?.focus({preventScroll:true})
      lead.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  const offset=items.indexOf(active)
  const {p,r}=active||{}
  const payout=p&&payoutFor(p.id)
  const setMinimum=(minReviews:string)=>{
    if(f.minReviews===minReviews)return
    show(8)
    const next={...f,pick:r?.id??'',minReviews}
    // Keep the selected firm in view. Relax a filter only if the new score no longer matches it.
    if(r&&!filterReviews(data,next).some(x=>x.r.id===r.id)){
      const listing=data.find(x=>x.r.id===r.id)!
      if(!filterReviews([listing],{...next,band:''}).length)next.sites=''
      if(!filterReviews([listing],{...next,sites:''}).length)next.band=''
    }
    update(next)
  }
  const multi=items.filter(x=>x.r.sourceCount>=2).length
  const filtered=Boolean(f.sector||f.sites||f.band||f.minReviews||query)
  const both=items.some(x=>x.r.sourceCount)
  return <section className="rv-study" aria-label="Firm reviews">
    <div className="rv-top">
      <div className="rv-mode" role="group" aria-label="Minimum reviews per site">
        <button aria-pressed={!f.minReviews} onClick={()=>setMinimum('')}>All sites</button>
        <button aria-pressed={!!f.minReviews} onClick={()=>setMinimum(String(minimum))}>20+ reviews per site</button>
      </div>
      {active&&<Download items={items} active={active}/>}
    </div>
    {active?<><div className="rv-hero" ref={lead} tabIndex={-1}>
      <div className="rv-title">
        <h2><label>{p.name}{items.length>1&&<><small aria-hidden="true">⌄</small><select aria-label="Choose a firm" value={r.id} onChange={e=>pick(e.target.value)}>{items.map(x=><option key={x.r.id} value={x.r.id}>{x.p.name} · {x.r.market}</option>)}</select></>}</label></h2>
        <span>{r.market}</span>
        {items.length>1&&<div className="rv-steps">{[-1,1].map(n=><button key={n} aria-label={n<0?'Previous firm':'Next firm'} onClick={()=>pick(items[(offset+n+items.length)%items.length].r.id)}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n<0?'M12 5l-5 5 5 5':'M8 5l5 5-5 5'}/></svg></button>)}</div>}
      </div>
      <RatingBreakdown key={r.id+'-'+f.minReviews} item={active}/>
    </div>
    <div className="rv-actions">
      {analysisFor(p.companyId)&&<a href={root+p.companyId+'/'}>Read {analysisFor(p.companyId)?.name} review →</a>}
      <a href={hrefFor(p)}>Rules &amp; plans ↗</a>
      {payout&&<Link to={{view:'payouts',query:new URLSearchParams({view:'payouts',listing:payout.brand}).toString()}} label={'View tracked payouts for '+payout.brand}>Payouts →</Link>}
      <button aria-pressed={selected.includes(p.id)} onClick={()=>toggle(p.id)}>{selected.includes(p.id)?'✓ Selected':'+ Compare'}</button>
      <Method item={active}/>
    </div>
    <p className="rv-caution">The ring shows each site’s weight in the score. Reviews don’t verify payouts.</p>
    </>:<div className="rv-empty" role="status"><h2>{data.length?'No firms match these filters':'No matching firm'}</h2><p>Try a shorter name or clear the filters to see all firms.</p><button onClick={clear}>Show all firms</button></div>}
    <section className="rv-board" aria-label="Compare review scores">
      <div className="rv-heading"><h3>{f.minReviews?'Ratings with 20+ reviews per site':'How ratings compare'}</h3><div className="rv-tools">
        <select aria-label="Market" value={f.sector} onChange={e=>change({sector:e.target.value})}><option value="">All markets</option>{markets.map(m=><option key={m}>{m}</option>)}</select>
        <select aria-label="Number of review sites" value={f.sites} onChange={e=>change({sites:e.target.value,band:e.target.value==='0'?'':f.band})}><option value="">All sites</option><option value="multi">2+ sites</option>{[3,2,1,0].map(n=><option key={n} value={n}>{n?count(n,'site'):'Unrated'}</option>)}</select>
        <select aria-label="Rating range" value={f.band} onChange={e=>change({band:e.target.value,sites:f.sites==='0'?'':f.sites})}><option value="">All scores</option>{scoreBands.map((b,i)=><option key={i} value={i}>{b.label}</option>)}</select>
        <select aria-label="Sort reviews" value={f.order} onChange={e=>change({order:e.target.value})}>{sorts.map((s,i)=><option key={s} value={i?s:''}>{s}</option>)}</select>
      </div></div>
      <div className="rv-context" role="status"><span>{count(firmCount(items.map(x=>x.p)),'firm')} · {count(items.length,'listing')}{multi>0?' · '+multi+' rated on multiple sites':''}</span>{filtered&&<button onClick={clear}>Clear all</button>}</div>
      {active&&<>
        {both&&<><div className="rv-key">{sites.map((name,i)=><span key={name}><Mark i={i}/>{name}</span>)}</div>
        <p className="rv-tip">{multi?'A wider gap means the sites disagree more. ':''}{items.some(x=>x.r.smallSample)&&'Hollow marks mean fewer than 20 reviews. '}Select a firm for details.</p></>}
        <div className="rv-axis"><span>Firm</span><span>{both&&[1,2,3,4,5].map(n=><b key={n}>{n}</b>)}</span><span>Score</span></div>
        {items.slice(0,limit).map(({p,r})=><button key={r.id} className="rv-row" aria-pressed={r.id===active.r.id} onClick={()=>pick(r.id,true)}
          aria-label={p.name+' · '+r.market+' · '+score(r)+' · '+rated(r).map(s=>s.platform+' '+s.score).join(', ')}>
          <span className="rv-name">{p.name}<small>{r.market}</small></span>
          <Spread r={r}/>
          <span className="rv-end">{r.score===null?'—':score(r)}<small>{r.sourceCount?count(r.sourceCount,'site'):''}</small></span>
          {r.sourceCount>0&&<span className="rv-values" aria-hidden="true">{r.sources.map((s,i)=>s.weight?<span key={i}><Mark i={i}/>{s.score!.toFixed(1)}</span>:null)}</span>}
        </button>)}
        {items.length>limit&&<button className="rv-more" onClick={()=>show(limit+12)}>Show {Math.min(12,items.length-limit)} more ↓</button>}
        <p className="rv-foot">We list each firm once per market. A rating can cover several plans. Reviews describe trader experiences and can’t verify payouts.</p>
      </>}
    </section>
  </section>
}

import {ScannerHome} from './ScannerBar'
import {useEffect,useRef,useState,type CSSProperties,type MouseEventHandler} from 'react'
import {dateLabel,hrefFor,type Program} from './fundedDirectory'
import programs from './funded-programs.json'
import {research} from './fundedMetrics'
import {checked,dealData,sourcePage,offerDate,offerCaveat} from './fundedDeals'
import {DealCheck,offerExample} from './ResearchTools'

type Offer=ReturnType<typeof dealData>['offers'][number]
type Status=Offer['status']
type Filters={source:'all'|'propscorer'|'missing'|'priced';status:Status|'All';offer:string;expanded:boolean}
type Props={query:string;filters:Filters;update:(f:Filters)=>void;clear:()=>void;selected:string[];toggle:(id:string)=>void;compare?:MouseEventHandler<HTMLButtonElement>}
const groups={
  Verified:{color:'#007b69',slug:'verified',note:'The firm published the offer. Check eligibility and the final price at checkout.'},
  'Not verified':{color:'#396ab4',slug:'unverified',note:'We couldn’t confirm these exact terms with the firm.'},
  'Previously verified':{color:'#92560d',slug:'recheck',note:'The firm advertised these terms earlier. Confirm them again before paying.'},
  Expired:{color:'#be5039',slug:'expired',note:'The listed deadline has passed. These offers are here for reference.'},
}
const order=Object.keys(groups) as Status[]
const clean=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const numberOf=(n:number,noun:string)=>n+' '+noun+(n===1?'':'s')
const percent=(k:number,n:number)=>n?(100*k/n).toFixed(1).replace(/\.0$/,'')+'%':'—'
const firmCount=(offers:Offer[])=>new Set(offers.map(o=>o.firmId||o.brand)).size
const ink='#10273a',muted='#516879',quiet='#e3ebef'
export const dealDefaults:Filters={source:'all',status:'All',offer:'',expanded:false}
export function readDeals(params:URLSearchParams):Filters{
  const src=params.get('dealSource'),offer=params.get('offer')||''
  return {source:src==='propscorer'||src==='missing'||src==='priced'?src:'all',
    expanded:params.get('allOffers')==='1',
    status:order.find(k=>groups[k].slug===params.get('dealStatus'))||'All',
    offer:/^[a-z0-9-]{1,180}$/.test(offer)?offer:''}
}
export function syncDeals(params:URLSearchParams,f?:Filters){
  const values={dealSource:f&&f.source!=='all'?f.source:'',dealStatus:f&&f.status!=='All'?groups[f.status].slug:'',offer:f?.offer,allOffers:f?.expanded?'1':''}
  for(const [key,value] of Object.entries(values))if(value)params.set(key,value);else params.delete(key)
}

// The same company can have separate FX and futures profiles and reuse the same code.
function planFor(id:string|null,brand=''){
  const plans=programs.filter(p=>p.companyId===id)
  return plans.find(p=>clean(p.name)===clean(brand))||plans.find(p=>p.id===id)||plans[0]
}
export function dealStudy(query:string,f:Filters,data=dealData()){
  const term=clean(query.replace(/\b(?:show|me|all|the|for|deals?|coupons?|promo(?:tion)?|codes?|discounts?|offers?)\b/gi,' '))
  const matches=(...fields:(string|undefined|null)[])=>!term||fields.some(s=>s&&clean(s).includes(term))
  const all=data.offers.map(o=>({
    ...o,plan:planFor(o.firmId,o.brand),price:offerExample(o),
    key:slug(o.brand+'-'+(o.code||'terms')+'-'+(o.endsOn||'open'))
  })).filter(o=>matches(o.brand,o.firmId,o.plan?.name,o.price?.plan,o.code,o.detail,o.propScorer?'PropScorer':''))
  const missing=data.firms.filter(r=>!r.offers).map(r=>planFor(r.firmId)).filter((p):p is Program=>
    !!p&&matches(p.name,p.companyId)).sort((a,b)=>a.name.localeCompare(b.name))
  const directory=all.filter(o=>o.propScorer)
  const priced=all.filter(o=>o.price)
  const scope=f.source==='missing'?[]:f.source==='propscorer'?directory:f.source==='priced'?priced:all
  const parts=order.map(status=>({status,...groups[status],items:scope.filter(o=>o.status===status)
    .sort((a,b)=>Number(!!b.price)-Number(!!a.price)||a.brand.localeCompare(b.brand))})).filter(p=>p.items.length)
  const dots=parts.flatMap(p=>p.items)
  const rows=dots.filter(o=>f.status==='All'||f.status===o.status)
  const index=rows.findIndex(o=>o.key===f.offer)
  const verified=all.filter(o=>o.status==='Verified').length
  return {dots,parts,rows,index,missing,all:all.length,verified,priced:priced.length,directory:directory.length,date:data.statusAsOf}
}
type Study=ReturnType<typeof dealStudy>
type Item=Study['dots'][number]
export function dotLayout(n:number){
  if(!n)return []
  const layers=Math.ceil(n/36)
  const radii=Array.from({length:layers},(_,i)=>layers===1?135:159-i*(layers===2?36:55/(layers-1)))
  const sum=radii.reduce((a,b)=>a+b,0)
  let left=n
  return radii.flatMap((r,j)=>{
    const count=j===layers-1?left:Math.round(n*r/sum)
    left-=count
    return Array.from({length:count},(_,i)=>{
      const a=(i+.5)/count,angle=2*Math.PI*a
      return {a,x:180+r*Math.sin(angle),y:180-r*Math.cos(angle),size:Math.min(41,Math.PI*2*r/count*.76,layers===1?42:layers===2?28:20)}
    })
  }).sort((a,b)=>a.a-b.a)
}
// With only a few matches, give the whole sector to one offer, including its tap target.
const useSlices=(n:number)=>n<=14
function sector(i:number,n:number){
  const gap=n===1?0:.004
  const edge=(r:number,d:number)=>Array.from({length:49},(_,j)=>{
    const t=d>0?j/48:1-j/48,angle=Math.PI*2*(i/n+gap+t*(1/n-2*gap))
    return (50+r*Math.sin(angle))+'% '+(50-r*Math.cos(angle))+'%'
  })
  return 'polygon('+[...edge(45,1),...edge(30,-1)].join(',')+')'
}
function breakdown(s:Study,f:Filters){
  let start=0
  return s.parts.map(p=>{
    const portion=p.items.length/s.dots.length,gap=Math.min(.008,portion*.25)
    const segment={...p,start:start+gap/2,length:portion-gap,active:f.status==='All'||p.status===f.status}
    start+=portion
    return segment
  })
}
function headline(s:Study,f:Filters){
  if(f.source==='missing')return numberOf(s.missing.length,'firm')+' without an offer on file'
  if(f.status==='All')return numberOf(s.rows.length,'offer')+' from '+numberOf(firmCount(s.rows),'firm')
  if(f.status==='Not verified')return numberOf(s.rows.length,'unverified offer')
  if(f.status==='Previously verified')return numberOf(s.rows.length,'offer')+' to recheck'
  return numberOf(s.rows.length,f.status.toLowerCase()+' offer')
}
function featured(s:Study,f:Filters){
  return f.status!=='All'?f.status:s.parts.find(p=>p.status==='Verified')?.status??s.parts[0]?.status
}
function DealChart({s,f,update}:{s:Study;f:Filters;update:Props['update']}){
  const [over,preview]=useState(''),[hover,highlight]=useState<Status>()
  const [cursor,move]=useState('')
  const positions=dotLayout(s.dots.length)
  const slice=useSlices(s.dots.length)
  const segments=breakdown(s,f),item=s.rows.find(o=>o.key===over)
  const main=hover??featured(s,f)
  const count=segments.find(p=>p.status===main)?.items.length||0
  const tabStop=s.rows.find(o=>o.key===cursor)??s.rows[0]
  return <div className="dl-chart">
    <div className="dl-wheel" data-slices={slice} role="group" aria-label="Offers by status. Arrow keys move between offers. Enter opens the selected offer."
      onPointerLeave={()=>preview('')} onPointerCancel={()=>preview('')} onBlur={()=>preview('')}>
      <svg viewBox="0 0 360 360" aria-hidden="true">
        {segments.map(p=><circle key={p.status} cx="180" cy="180" r="176" fill="none" strokeWidth="3.5"
          stroke={p.active?p.color:quiet} strokeLinecap="round" pathLength="1" transform="rotate(-90 180 180)"
          strokeDasharray={p.length+' 1'} strokeDashoffset={-p.start}/>)}
      </svg>
      <div className="dl-centre" aria-hidden="true">
        {item?<><strong>{item.brand}</strong><span style={{color:groups[item.status].color}}>{item.code||item.status}</span></>:
          <><b>{percent(count,s.dots.length)}</b><span style={{color:groups[main].color}}>{main}</span></>}
      </div>
      {s.dots.map((o,i)=>{
        const {x,y,size}=positions[i],enabled=f.status==='All'||o.status===f.status
        const style=(slice?{clipPath:sector(i,s.dots.length),'--tone':enabled?groups[o.status].color:quiet}:
          {left:x/3.6+'%',top:y/3.6+'%','--tone':enabled?groups[o.status].color:quiet,
          '--diameter':size/Math.max(27,size+5)*100+'%',width:Math.max(27,size+5)/3.6+'%'}) as CSSProperties & {'--tone':string}
        if(!enabled)return <span className="dl-dot" key={o.key} style={style} aria-hidden="true"/>
        return <button type="button" key={o.key} className="dl-dot" style={style} aria-haspopup="dialog"
          aria-label={[o.brand,o.status,o.code,o.detail].filter(Boolean).join(', ')} tabIndex={tabStop===o?0:-1}
          data-dim={!!hover&&hover!==o.status} data-active={item===o}
          onPointerEnter={e=>{if(e.pointerType!=='touch')preview(o.key)}} onPointerLeave={()=>preview('')}
          onFocus={e=>{move(o.key);if(e.currentTarget.matches(':focus-visible'))preview(o.key)}}
          onClick={()=>{preview('');update({...f,offer:o.key})}}
          onKeyDown={e=>{
            const index=s.rows.indexOf(o)
            const next=({ArrowRight:index+1,ArrowDown:index+1,ArrowLeft:index-1,ArrowUp:index-1,Home:0,End:s.rows.length-1} as Record<string,number>)[e.key]
            if(next===undefined)return
            e.preventDefault()
            const ring=e.currentTarget.parentElement!
            ring.querySelectorAll<HTMLButtonElement>('button.dl-dot')[(next+s.rows.length)%s.rows.length]?.focus()
          }}/>
      })}
    </div>
    <div className="dl-legend">
      <h2 aria-live="polite">{headline(s,f)}</h2>
      <div className="dl-break" role="group" aria-label="Filter offers by status">
        {segments.map(p=><button key={p.status} type="button" aria-pressed={f.status===p.status} style={{'--tone':p.color} as CSSProperties}
          onPointerEnter={e=>{if(e.pointerType==='mouse'&&p.active)highlight(p.status)}} onPointerLeave={()=>highlight(undefined)}
          onClick={()=>{highlight(undefined);update({...f,status:f.status===p.status?'All':p.status,offer:''})}}>
          <span><i/>{p.status}</span><b>{p.items.length}</b><span>{percent(p.items.length,s.dots.length)}</span>
          <span aria-hidden="true">{f.status===p.status?'✓':'›'}</span>
        </button>)}
      </div>
      <p>{f.status==='All'?'Choose a status to filter, or a '+(slice?'slice':'dot')+' to open an offer.':groups[f.status].note}</p>
    </div>
  </div>
}

function PlanLinks({plan,selected,toggle}:{plan:Program}&Pick<Props,'selected'|'toggle'>){
  const picked=selected.includes(plan.id)
  return <div className="dl-actions">
    <a href={hrefFor(plan)}>Firm profile →</a>
    <button aria-pressed={picked} aria-label={'Compare base plan for '+plan.name+' · '+research[plan.id].plan} onClick={()=>toggle(plan.id)}>{picked?'✓ Selected':'+ Compare base plan'}</button>
  </div>
}
function Coupon({code}:{code:string}){
  const [label,set]=useState('Copy code')
  return <button type="button" className="dl-copy" onClick={async()=>{
    try{await navigator.clipboard.writeText(code);set('Copied')}catch{set('Select to copy')}
  }}><strong>{code}</strong><span aria-live="polite">{label}</span></button>
}
function PublishedEntry({price}:{price:NonNullable<Item['price']>}){
  return <span className="dl-entry">
    <strong>${price.deal}</strong>
    <small>was <s>${price.list}</s></small>
  </span>
}
function OfferTerms({o}:{o:Item}){
  // Preserve the firm's wording and highlight only exact amounts for the same plan.
  if(!o.price)return <p>{o.detail}</p>
  const {deal,list}=o.price
  return <p className="dl-terms">{o.detail.split(/(\$\d+(?:\.\d+)?K?)/g).map((part,i)=>
    part==='$'+deal?<strong key={i}>{part}</strong>:part==='$'+list?<s key={i}>{part}</s>:part
  )}</p>
}
function OfferDialog({s,filters,update,selected,toggle,compare}:{s:Study}&Pick<Props,'filters'|'update'|'selected'|'toggle'|'compare'>){
  const ref=useRef<HTMLDialogElement>(null)
  const o=s.rows[s.index]
  const close=()=>update({...filters,offer:''})
  const step=(delta:number)=>update({...filters,offer:s.rows[(s.index+delta+s.rows.length)%s.rows.length].key})
  useEffect(()=>{
    const modal=ref.current!
    modal.showModal()
    return ()=>modal.close()
  },[])
  useEffect(()=>{if(ref.current)ref.current.scrollTop=0},[o.key])
  const metrics=o.plan&&research[o.plan.id].metrics
  const source=o.official||metrics?.fee?.source||metrics?.evaluation?.source
  return <dialog ref={ref} aria-labelledby="dl-name" className="dl-modal" onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}
    onKeyDown={e=>{if(e.target instanceof HTMLInputElement)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}}}>
    <div className="dl-body">
      <div className="dl-between dl-cap"><ScannerHome compact/><span className="dl-badge" style={{color:groups[o.status].color}}>{o.status}</span>
        <button type="button" className="dl-close" aria-label="Close offer" onClick={close}>×</button></div>
      <div aria-live="polite">
        <h2 id="dl-name">{o.brand}</h2>
        <OfferTerms o={o}/>
        {o.code&&(o.status==='Verified'?<Coupon code={o.code} key={o.key}/>:<strong className="dl-ref">Listed code · {o.code}</strong>)}
        <div className="dl-date">{offerDate(o)}{o.endsOn?' · '+(o.status==='Expired'?'Ended ':'Ends ')+dateLabel(o.endsOn):' · No deadline listed'}</div>
        <p className="dl-caveat">{offerCaveat(o)||groups[o.status].note}</p>
        <DealCheck o={o} key={o.key}/>
        <div className="dl-actions">
          {source&&<a href={source} target="_blank" rel="noopener noreferrer">{o.official?'Firm terms':'Check firm'} ↗</a>}
          {o.listing&&<a href={o.listing} target="_blank" rel="noopener noreferrer">PropScorer ↗</a>}
        </div>
        {o.plan&&<PlanLinks plan={o.plan} selected={selected} toggle={toggle}/>}
        {o.plan&&compare&&selected.length>0&&<div className="dl-actions dl-compare-now">
          <span>{selected.length===4&&!selected.includes(o.plan.id)?'Remove a plan first':selected.length+' of 4 selected'}</span>
          <button type="button" onClick={compare}>{selected.length===1?'Compare with…':'Compare '+selected.length} →</button>
        </div>}
      </div>
      {s.rows.length>1&&<div className="dl-between dl-pager"><button onClick={()=>step(-1)}>← Previous</button>
        <span>{s.index+1} of {s.rows.length}</span><button onClick={()=>step(1)}>Next →</button></div>}
    </div>
  </dialog>
}

function exportRows(s:Study){
  const cells=[['Firm','Status','Offer','Code','Deadline','Checked','Last confirmed','Last failed check','Check issue','Status as of','Firm terms','Directory listing','Example plan','Regular entry USD','Discounted entry USD'],
    ...s.rows.map(o=>[o.brand,o.status,o.detail,o.code,o.endsOn,o.checkedAt,o.lastConfirmedAt,o.lastAttemptAt,o.checkIssue,s.date,o.official,o.listing,o.price?.plan,o.price?.list,o.price?.deal])]
  return cells.map(row=>row.map(v=>'"'+(v||'').replaceAll('"','""')+'"').join(',')).join('\r\n')
}
async function chartPNG(s:Study,f:Filters,query:string){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')!
  canvas.width=2400;canvas.height=1580;c.scale(2,2)
  c.fillStyle='white';c.fillRect(0,0,1200,790)
  function text(str:string,x:number,y:number,size:number,color=ink,align:CanvasTextAlign='left',max=1090,weight=700){
    c.fillStyle=color;c.font=weight+' '+size+'px Arial, sans-serif';c.textAlign=align;c.fillText(str,x,y,max)
  }
  const focus=featured(s,f),parts=breakdown(s,f)
  text('PROP FIRM DEALS',52,60,23,groups.Verified.color)
  text([f.source==='priced'?'Published price pairs':f.source==='propscorer'?'PropScorer':'All sources',query.trim(),'Checked '+dateLabel(checked)].filter(Boolean).join(' · '),1148,60,21,muted,'right',810)
  text(headline(s,f),52,130,53)
  c.save();c.translate(50,161);c.scale(1.23,1.23)
  const rad=(a:number)=>2*Math.PI*(a-.25)
  for(const p of parts){
    c.strokeStyle=p.active?p.color:quiet;c.lineWidth=3.5;c.lineCap='round'
    c.beginPath();c.arc(180,180,176,rad(p.start),rad(p.start+p.length));c.stroke()
  }
  const n=s.dots.length
  dotLayout(n).forEach(({x,y,size},i)=>{
    const o=s.dots[i],color=f.status==='All'||o.status===f.status?groups[o.status].color:quiet
    if(useSlices(n)){
      const gap=n===1?0:.004
      c.lineWidth=54;c.strokeStyle=color;c.lineCap='butt';c.beginPath();c.arc(180,180,135,rad(i/n+gap),rad((i+1)/n-gap));c.stroke()
    }else{c.fillStyle=color;c.beginPath();c.arc(x,y,size/2,0,2*Math.PI);c.fill()}
  })
  text(percent(parts.find(p=>p.status===focus)?.items.length||0,s.dots.length),180,188,45,ink,'center',163)
  text(focus,180,216,18,groups[focus].color,'center',180)
  c.restore()
  text('Status',558,228,21,muted);text('Offers',952,228,21,muted,'right');text('Share',1145,228,21,muted,'right')
  parts.forEach((p,i)=>{
    const y=296+i*83
    c.fillStyle=quiet;c.fillRect(558,y-47,590,1)
    c.fillStyle=p.color;c.beginPath();c.arc(568,y-10,10,0,Math.PI*2);c.fill()
    text(p.status,597,y,27,p.active?ink:muted,'left',286);text(String(p.items.length),952,y,34,p.active?p.color:muted,'right')
    text(percent(p.items.length,s.dots.length),1145,y,28,muted,'right')
  })
  text('One '+(useSlices(n)?'slice':'dot')+' per offer. Shares use '+numberOf(n,'matching offer')+'.'+(f.status==='All'?'':' The selected status is highlighted.'),52,647,22,muted,'left',1090,500)
  text('Previously verified offers need a fresh check. Always confirm the price at checkout.',52,679,22,muted,'left',1090,500)
  c.fillStyle=quiet;c.fillRect(52,708,1096,2)
  const logo=new Image();logo.src='/favicon.svg';await logo.decode()
  c.drawImage(logo,52,730,37,37);text('TradingNInvestment',102,757,23)
  text('Status as of '+dateLabel(s.date),1148,757,21,muted,'right')
  return canvas.toDataURL('image/png')
}
function Downloads({s,f,query}:{s:Study;f:Filters;query:string}){
  const [img,set]=useState(''),modal=useRef<HTMLDialogElement>(null)
  async function preview(){
    modal.current?.showModal()
    try{const data=await chartPNG(s,f,query);if(modal.current?.open)set(data)}catch{set('error')}
  }
  return <div className="dl-actions">
    <button aria-label="Preview deals chart as PNG" onClick={preview}>↓ PNG</button>
    <a download="prop-firm-deals.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+exportRows(s))} aria-label="Download matching offers as CSV">↓ CSV</a>
    <dialog className="dl-modal dl-image" ref={modal} aria-label="Deals chart preview" onClose={()=>set('')} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <div><div className="dl-between"><ScannerHome compact/><button onClick={()=>modal.current?.close()}>← Back</button>
        {img.startsWith('data:')&&<a href={img} download="prop-firm-deals.png">Save PNG ↓</a>}</div>
        {img.startsWith('data:')?<img src={img} alt={headline(s,f)}/>:<p>{img?'Chart unavailable. You can still download the CSV.':'Preparing chart…'}</p>}</div>
    </dialog>
  </div>
}
function Result({o,open}:{o:Item;open:()=>void}){
  return <article className="dl-row">
    <button className="dl-open" type="button" aria-haspopup="dialog" onClick={open}>
      <span className="dl-title"><strong>{o.brand}</strong>
        <small className="dl-badge" style={{color:groups[o.status].color}}>{o.status}</small>
      </span>
      <span className="dl-brief">
        {o.price?o.price.plan:o.detail}
        <small>{offerDate(o)}{o.endsOn?' · '+(o.status==='Expired'?'Ended ':'Ends ')+dateLabel(o.endsOn):''}</small>
      </span>
      {o.price?<PublishedEntry price={o.price}/>:<span className="dl-code">{o.code||'Terms'}</span>}
      <span className="dl-go" aria-hidden="true">›</span>
    </button>
  </article>
}

function StatusRing({s}:{s:Study}){
  return <svg className="dl-ring" viewBox="0 0 40 40" aria-hidden="true">
    {breakdown(s,dealDefaults).map(p=><circle key={p.status} cx="20" cy="20" r="16" fill="none"
      stroke={p.color} strokeWidth="6" pathLength="1" transform="rotate(-90 20 20)"
      strokeDasharray={p.length+' 1'} strokeDashoffset={-p.start}/>)}
  </svg>
}

export function Deals({query,filters:f,update,selected,toggle,clear,compare}:Props){
  const s=dealStudy(query,f)
  const [chart,showChart]=useState(false)
  const [filters,showFilters]=useState(false)
  const more=f.expanded
  const change=(next:Filters)=>{showFilters(false);update({...next,expanded:false})}
  const none=f.source==='missing'||(f.source==='all'&&f.status==='All'&&!s.all&&!!s.missing.length)
  const count=none?s.missing.length:s.rows.length
  // Keep the small set of paired prices together without expanding the full directory.
  const limit=count<=8?count:Math.min(8,Math.max(6,s.rows.filter(o=>o.price).length))
  const standard=f.source==='all'&&f.status==='All'&&!none
  const extra=none||f.source==='propscorer'||(f.status!=='All'&&f.status!=='Verified')
  return <section className="dl-study" aria-label="Prop firm deals">
    <div className="dl-between dl-heading">
      <div className="dl-switch" role="group" aria-label="Offer coverage">
        <button aria-pressed={standard} onClick={()=>change(dealDefaults)}>All <b>{s.all}</b></button>
        <button aria-pressed={!none&&f.source==='all'&&f.status==='Verified'} onClick={()=>change({...dealDefaults,status:'Verified'})}>Verified <b>{s.verified}</b></button>
        {s.priced||f.source==='priced'?<button aria-pressed={!none&&f.source==='priced'} onClick={()=>change({...dealDefaults,source:'priced'})}>With prices <b>{s.priced}</b></button>:
          <button aria-pressed={!none&&f.status==='Previously verified'} onClick={()=>change({...dealDefaults,status:'Previously verified'})}>Earlier <b>{s.parts.find(p=>p.status==='Previously verified')?.items.length??0}</b></button>}
        <button aria-expanded={filters} aria-controls="dl-options" data-active={extra} onClick={()=>showFilters(!filters)}>More</button>
      </div>
      {!!s.dots.length&&<button type="button" className="dl-chart-toggle" aria-expanded={chart}
        aria-controls="dl-coverage" onClick={()=>showChart(!chart)}><StatusRing s={s}/>Chart</button>}
    </div>
    <div id="dl-options" role="group" aria-label="More offer filters" hidden={!filters}>
      {(['Not verified','Previously verified','Expired'] as const).map(status=><button key={status}
        aria-pressed={f.source==='all'&&f.status===status} onClick={()=>change({...dealDefaults,status})}>{status}</button>)}
      <button aria-pressed={f.source==='propscorer'} onClick={()=>change({...dealDefaults,source:'propscorer'})}>PropScorer · {s.directory}</button>
      <button aria-pressed={none} onClick={()=>change({...dealDefaults,source:'missing'})}>No offer on file · {s.missing.length}</button>
    </div>
    <div id="dl-coverage" hidden={!chart||!s.dots.length}>
      {s.dots.length>0&&<DealChart key={query+f.source+f.status} {...{s,f,update:change}}/>}
      {s.rows.length>0&&<Downloads s={s} f={f} query={query}/>}
    </div>
    <div className="dl-between dl-results">
      <p role="status">{!count?none?'No matching firms':f.source==='priced'?'No matching offers with both prices':'No matching offers':none?numberOf(count,'firm')+' without offers':
        f.source==='priced'?numberOf(count,'offer')+' with regular and discounted entry fees.':
        extra?(f.source==='propscorer'?'PropScorer · ':'')+headline(s,f):
        f.status==='Verified'?'Firm-published offers. Confirm the price at checkout.':
        f.status==='All'&&!s.priced?'Earlier offers need a fresh check. Only verified offers count toward savings examples.':
        s.priced?'Entry fees shown first. Activation may cost extra.':headline(s,f)}</p>
      {(query||extra)&&<button onClick={()=>{showFilters(false);clear()}}>Reset filters</button>}
    </div>
    {!count&&<div className="dl-empty">
      {f.offer&&<p>That offer isn’t in this selection.</p>}
      {!standard&&s.all>0?<button onClick={()=>change(dealDefaults)}>{s.all===1?'Show matching offer':'See all '+s.all+' matching offers'} →</button>:
        <p>Try a different firm or coupon code.</p>}
    </div>}
    {f.offer&&s.index<0&&count>0&&<p role="alert">That offer is no longer in this selection. Check its status or reset the filters.</p>}
    {none&&count>0&&<p>We haven’t recorded a promotion for these firms. Check their pricing before you buy.</p>}
    {count>0&&<div className="dl-list">
      {none?s.missing.slice(0,more?undefined:limit).map(plan=><article key={plan.id} className="dl-between dl-missing"><strong>{plan.name}</strong><PlanLinks {...{plan,selected,toggle}}/></article>):
        s.rows.slice(0,more?undefined:limit).map(o=><Result key={o.key} o={o} open={()=>update({...f,offer:o.key})}/>)}
      {count>limit&&<button className="dl-more" aria-expanded={more} onClick={()=>update({...f,expanded:!more})}>{more?'Show fewer ↑':'See all '+count+(none?' firms':' offers')+' ↓'}</button>}
    </div>}
    <details className="dl-note"><summary>How we check offers</summary>
      <p>With prices shows verified examples where the firm lists both the regular and discounted entry fee for the same account. These figures exclude activation, renewals, add-ons and taxes. Open an offer to see conditions and check the total.</p>
      <p>Each dot or slice represents one offer. A firm can have several offers. The percentages use all offers matching your search and source. The separate list of firms without offers doesn’t affect the chart.</p>
      <p>Verified means we matched the terms to a firm announcement. Previously verified means the latest check failed or the confirmation is seven days old. We exclude those offers from savings examples. Not verified means we have no firm confirmation. We haven’t tested checkout.</p>
      <p>As of {dateLabel(s.date)}, offers past their stated deadline are marked expired. We use UTC calendar dates. Offers can end earlier.</p>
      <p>Codes may be referral codes. Confirm the plan, deadline, renewal price and eligibility with the firm. Scanner prices exclude discounts.</p>
      <a href={sourcePage} target="_blank" rel="noopener noreferrer">PropScorer directory ↗</a>
    </details>
    {s.index>=0&&<OfferDialog {...{s,filters:f,update,selected,toggle,compare}}/>}
  </section>
}

import {ScannerHome} from './ScannerBar'
import {useState,useRef,useEffect} from 'react'
import {dateLabel,root,reviewed,value,type Program} from './fundedDirectory'
import {getMetric,research} from './fundedMetrics'
import {featured} from './fundedRules'
import {attemptCost,usd} from './fundedDecisions'
import guides from './funded-guides.json'
import {Link,PlanLinks} from './Discovery'
import {FirmTransfers} from './FirmTransfers'
import {payoutFor,payoutPeriod,payoutWindow} from './payoutEvidence'

const notes:Record<string,{question:string}>=guides
const green='#007968',rust='#b85032',ink='#10273a',sub='#506777'
export const featureDefaults={focus:'topstep',phase:1,market:'',month:4}
type Spot=typeof featureDefaults
type Props={rows:Program[];spot:Spot;update:(v:Spot)=>void;selected:string[];toggle:(id:string)=>void}
export function readSpot(p:URLSearchParams){
  const focus=p.get('spotlight')||'',market=p.get('group')||''
  return {focus:featured.includes(focus)?focus:featureDefaults.focus,phase:p.get('stage')==='2'?2:1,
    market:['Futures','Forex/CFD'].includes(market)?market:'',month:/^[1-6]$/.test(p.get('bills')||'')?Number(p.get('bills')):4}
}
export function syncSpot(p:URLSearchParams,s:Spot|undefined,query:string){
  const fields={spotlight:s&&s.focus!==featureDefaults.focus?s.focus:'',group:s?.market,stage:s?.phase===2?'2':'',bills:s&&s.month!==4?String(s.month):'',lookup:s?query:''}
  for(const [k,v] of Object.entries(fields))if(v)p.set(k,v);else p.delete(k)
}
export function readLimits(target:string,maxLoss:string){
  // Only pair explicitly sized amounts, or phase percentages with an overall percentage.
  const amount=(s:string)=>s.match(/^\$([\d,]+) · (?:current )?\$(\d+)K(?: evaluation)?$/)
  const t=amount(target),l=amount(maxLoss)
  if(t&&l&&t[2]===l[2]){
    const base=Number(t[2])*1000
    const gain=Number(t[1].replaceAll(',','')),loss=Number(l[1].replaceAll(',',''))
    if(!base||!(gain>0&&loss>0))return null
    return {targets:[100*gain/base],loss:100*loss/base,base}
  }
  const phases=target.match(/^(\d+)% (?:then |phase 1; )(\d+)%(?: phase 2)?$/)
  const limit=maxLoss.match(/^(\d+)%(?: of initial balance)?$/)
  if(!phases||!limit||![phases[1],phases[2],limit[1]].every(n=>Number(n)>0))return null
  return {targets:[Number(phases[1]),Number(phases[2])],loss:Number(limit[1]),base:null}
}
export function profiles(rows:Program[]){
  return featured.flatMap(id=>{
    const p=rows.find(x=>x.id===id)
    if(!p)return []
    const limits=readLimits(value(id,'target'),value(id,'maxLoss'))
    const rule=value(id,'drawdown')
    const type=/^static/i.test(rule)?'Static':/^intraday/i.test(rule)?'Intraday':/^(?:eod|end-of-day)/i.test(rule)?'End of day':'See terms'
    return [{p,id,limits,rule,type,plan:research[id].plan,question:notes[id].question,href:root+id+'/#'+id+'-example'}]
  })
}
type Profile=ReturnType<typeof profiles>[number]
type Limits=NonNullable<Profile['limits']>
const ratio=(n:number)=>Number(n.toFixed(2))+'×'
const cash=(n:number)=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
const pct=(v:number)=>v+'%'
const amount=(v:number,b:number|null)=>b?cash(b*v/100):pct(v)
function meaning(type:string){
  if(type==='Intraday')return 'The loss floor can rise during a trade, even before you lock in a profit.'
  if(type==='End of day')return 'The loss floor can rise after the session closes. You can still breach it during the day.'
  if(type==='Static')return 'The overall loss floor stays fixed. A separate daily limit can stop you sooner.'
  return 'Check how the loss floor changes before trading.'
}
const point=(a:number,r:number)=>[240+r*Math.sin(a*Math.PI/180),224-r*Math.cos(a*Math.PI/180)]
const arc=(a:number,b:number,r:number)=>'M'+point(a,r).join(' ')+' A'+[r,r,0,0,1,...point(b,r)].join(' ')
const wedge=(a:number,b:number)=>arc(a,b,184)+' L'+point(b,122).join(' ')+' A122 122 0 0 0 '+point(a,122).join(' ')+' Z'
export function TargetFan({loss,target,scale}:{loss:number;target:number;scale:number}){
  const step=90/scale
  return <svg className="ft-fan" viewBox="0 0 480 240" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label={'Initial maximum loss '+pct(loss)+', profit target '+pct(target)+'. Target is '+ratio(target/loss)+' the loss limit.'}
    fontFamily="Arial, sans-serif" textAnchor="middle">
    {[-1,1].map(side=>{
      const total=side<0?loss:target,c=side<0?rust:green
      return <g key={side}>
        {Array.from({length:scale},(_,i)=>{
          const a=(side===1?i:-i-1)*step
          return <path key={i} d={wedge(a+.48,a+step-.48)} fill={i<total?c:'#e7edf0'} opacity={i<total?1-.24*i/total:1}/>
        })}
        <path d={arc(side===-1?-total*step+.4:.4,side===-1?-.4:total*step-.4,191)} fill="none" stroke={c} strokeWidth="3.5" strokeLinecap="round"/>
        {Array.from({length:3},(_,i)=>{
          const val=(i+1)*scale/3,[x,y]=point(side*val*step,216)
          return <text key={i} x={x} y={y+6} fontSize="16" fontWeight="600" fill={sub}>{val}%</text>
        })}
      </g>
    })}
    <text x="240" y="19" fontSize="16" fontWeight="600" fill={sub}>0</text>
    <path d="M240 31v76" stroke="#fff" strokeWidth="5"/>
    <text x="238" y="183" fontSize="60" letterSpacing="-3.4" fontWeight="700" fill={ink}>{ratio(target/loss)}</text>
    <text x="240" y="212" fontSize="17" fontWeight="600" fill={sub}>Target ÷ loss limit</text>
  </svg>
}
const fields=[['target','Profit target'],['maxLoss','Initial loss limit'],['drawdown','Drawdown rule'],['dailyLoss','Daily loss rule']] as const
function Sources({entry}:{entry:Profile}){
  return <details className="ft-sources" id="ft-sources"><summary>Rules &amp; sources</summary>
    <p>The chart divides the selected phase’s profit target by the initial maximum loss. Each segment represents one percentage point of the starting balance. A lower ratio alone doesn’t mean a plan is easier to pass.</p>
    {fields.map(([k,label])=>{
      const m=getMetric(entry.id,k)
      return m?<div key={k}><strong>{label}</strong><span>{m.value}</span><a href={m.source} target="_blank" rel="noreferrer">{dateLabel(reviewed(entry.id,k))} ↗</a></div>:null
    })}
  </details>
}

export function monthCosts(){
  const a=attemptCost('topstep','$50K'),b=attemptCost('topstep','$50K',true)
  if(!a?.monthly||!b?.monthly||a.renewal===null||b.renewal===null)return null
  const series=Array.from({length:6},(_,i)=>{
    const standard=a.fee+i*a.renewal!+a.activation,other=b.fee+i*b.renewal!+b.activation
    return {standard,other,savings:other-standard}
  })
  return {a,b,series}
}
function CostExample({month,change}:{month:number;change:(m:number)=>void}){
  const costs=monthCosts()
  if(!costs)return null
  const {a,b,series}=costs
  const {standard,other,savings}=series[month-1]
  const firstCheaper=series.findIndex(row=>row.savings>0)
  return <details className="ft-billing" id="ft-monthly">
    <summary>{firstCheaper>0?'Pass in month '+(firstCheaper+1)+'? Standard costs '+usd(series[firstCheaper].savings)+' less.':'When does Topstep Standard cost less?'}</summary>
    <p>On the $50K plan, Standard costs {usd(a.fee)} per month plus {usd(a.activation)} at activation. The other plan costs {usd(b.fee)} per month with no activation fee.</p>
    <div className="ft-months" role="group" aria-label="Cheaper plan by month of passing">
      {series.map((row,i)=><button key={i} data-standard={row.savings>0} aria-pressed={month===i+1} onClick={()=>change(i+1)}>
        Month {i+1}<span>{row.savings===0?'Tie':row.savings>0?'Standard':'No activation'}</span><small>{row.savings===0?'Same cost':'Save '+usd(Math.abs(row.savings))}</small>
      </button>)}
    </div>
    <p role="status"><b>{!savings?'Both plans cost the same':(savings>0?'Standard saves ':'No activation fee saves ')+usd(Math.abs(savings))} in month {month}.</b> Standard totals {usd(standard)}. The no-activation plan totals {usd(other)}.</p>
    <small>Assumes you activate once after passing. Excludes resets and optional extras.</small>
    <a href={root+'topstep/#topstep-example'}>Check the calculation ↗</a>
  </details>
}
function recentTransfers(id:string){
  const r=payoutFor(id)
  return r?payoutPeriod(r,'30d'):null
}
const recentStamp=payoutWindow('30d').asOf
function TransferValue({r}:{r:ReturnType<typeof recentTransfers>}){
  return <span className="ft-transfer" data-has-amount={!!r} title={r?r.brand+' · '+cash(r.totalUSD)+' in 30 days':'No 30-day record'}>
    {r?r.totalUSD.toLocaleString('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2}):'—'}
  </span>
}
function dataCSV(all:Profile[]){
  const cols=['Firm','Market','Plan','Phase','Example balance USD','Target %','Initial loss limit %','Target / limit','Drawdown','Target checked','Loss checked','Drawdown checked','Target source','Loss source','Drawdown source']
  cols.push('Payout Junction listing','Listing wallet USD in 30 days (once per listing)','Listing transfers in 30 days','30-day snapshot UTC','Payout source')
  const seen=new Set<string>()
  const transferFields=(id:string)=>{
    const listing=payoutFor(id),r=recentTransfers(id)
    const first=r&&!seen.has(r.id)
    if(r)seen.add(r.id)
    return [listing?.brand,first?r.totalUSD:null,first?r.transactions:null,recentStamp,listing?.profile]
  }
  const data=all.flatMap(({p,id,limits:l,plan,rule})=>(l?.targets??[null]).map((n,i)=>[
    p.name,p.market,plan,i+1,l?.base,n,l?.loss,n&&l?n/l.loss:null,rule,
    ...fields.slice(0,3).map(([k])=>reviewed(id,k)),...fields.slice(0,3).map(([k])=>getMetric(id,k)?.source),...transferFields(id)
  ]))
  return [cols,...data].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
}
async function renderImage(svg:SVGSVGElement,entry:Profile,l:Limits,phase:number){
  const canvas=document.createElement('canvas')
  canvas.width=2160;canvas.height=1672
  const c=canvas.getContext('2d')!
  c.scale(2,2);c.fillStyle='white';c.fillRect(0,0,1080,836)
  const text=(s:string,x:number,y:number,size:number,color=ink,align:CanvasTextAlign='left',weight=700,w=960)=>{
    c.fillStyle=color;c.font=weight+' '+size+'px Arial, sans-serif';c.textAlign=align;c.fillText(s,x,y,w)
  }
  const img=new Image(),logo=new Image()
  const copy=svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width','1440');copy.setAttribute('height','720')
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy))
  logo.src='/favicon.svg'
  await Promise.all([img.decode(),logo.decode()])
  const target=l.targets[phase-1]
  text('PROFIT TARGET VS. LOSS LIMIT   /   '+entry.p.market.toUpperCase(),50,54,21,green)
  text(l.targets.length>1?'Phase '+phase+' of '+l.targets.length:'Single phase',1030,54,21,sub,'right')
  text(entry.p.name,50,116,48)
  text(entry.plan,50,155,25,sub,'left',500)
  c.drawImage(img,162,180,756,378)
  text('Initial loss limit',293,600,25,sub,'center')
  text('Profit target',787,600,25,sub,'center')
  const figure=(v:number)=>amount(v,l.base)+(l.base?'  ·  '+pct(v):'')
  text(figure(l.loss),293,650,42,rust,'center')
  text(figure(target),787,650,42,green,'center')
  text('Each segment = 1% of starting balance. '+entry.type+' loss floor. Other rules apply.',540,709,21,sub,'center',500)
  c.fillStyle='#dde6eb';c.fillRect(50,740,980,1)
  c.drawImage(logo,50,766,40,40);text('TradingNInvestment',102,794,23)
  text('Target checked '+dateLabel(reviewed(entry.id,'target'))+'   ·   Loss limit checked '+dateLabel(reviewed(entry.id,'maxLoss')),1030,793,19,sub,'right',500,620)
  return canvas.toDataURL('image/png')
}
function Exports({all,entry,phase}:{all:Profile[];entry:Profile;phase:number}){
  const [src,setSrc]=useState(''),[error,fail]=useState(false),[csv,setCsv]=useState('')
  const ref=useRef<HTMLDialogElement>(null)
  const rows=dataCSV(all)
  useEffect(()=>{
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows],{type:'text/csv;charset=utf-8'}))
    setCsv(url)
    return ()=>URL.revokeObjectURL(url)
  },[rows])
  async function preview(){
    fail(false);ref.current?.showModal()
    try{
      const img=await renderImage(document.querySelector<SVGSVGElement>('.ft-fan')!,entry,entry.limits!,phase)
      if(ref.current?.open)setSrc(img)
    }catch{fail(true)}
  }
  return <div className="ft-save">
    {entry.limits&&<button onClick={preview} aria-label="Preview target chart as PNG">↓ PNG</button>}
    <a aria-label="Download all displayed plans and phases as CSV" href={csv} download="featured-firm-limits.csv">↓ CSV</a>
    <dialog ref={ref} className="ft-dialog" aria-label="Target chart preview" onClose={()=>setSrc('')} onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
      <div><div className="ft-utils"><ScannerHome compact/><button onClick={()=>ref.current?.close()}>← Back</button>
      {src&&<a download={entry.id+'-targets-phase-'+phase+'.png'} href={src}>Save PNG ↓</a>}</div>
      {src?<img src={src} alt={entry.p.name+' profit target and initial loss limit'}/>:<p>{error?'Unable to draw chart. The CSV is still available.':'Preparing chart…'}</p>}</div>
    </dialog>
  </div>
}
function Fan({l,phase,scale}:{l:Limits;phase:number;scale:number}){
  const target=l.targets[phase-1]
  return <div className="ft-figure">
    <TargetFan target={target} loss={l.loss} scale={scale}/>
    <div className="ft-key">{[l.loss,target].map((n,i)=>
      <div key={i}><span>{i?'Profit target':'Initial loss limit'}</span>
        <b>{amount(n,l.base)}{l.base&&<small>{' '+pct(n)}</small>}</b>
      </div>)}
    </div>
  </div>
}
function Bars({limits:l,scale}:{limits:Limits|null;scale:number}){
  if(!l)return <span>See terms</span>
  return <span className="ft-bars">
    <span>{pct(l.loss)}</span><i><i style={{width:l.loss*100/scale+'%'}}/></i>
    <i><i style={{width:l.targets[0]*100/scale+'%'}}/></i><span>{pct(l.targets[0])}</span>
  </span>
}
export function featuredSelection(rows:Program[],spot:Spot){
  const profilesHere=profiles(rows)
  const group=profilesHere.filter(x=>!spot.market||x.p.market===spot.market)
  const items=group.length?group:profilesHere
  const current=items.find(x=>x.id===spot.focus)??items[0]
  return {profilesHere,group,items,current}
}
export function FeaturedLens({rows,spot,update,selected,toggle}:Props){
  const {profilesHere,group,items,current}=featuredSelection(rows,spot)
  const head=useRef<HTMLDivElement>(null)
  if(!current)return null
  const {p,id,limits:l,plan,type,href}=current
  const index=items.indexOf(current)
  const phase=l?.targets[spot.phase-1]?spot.phase:1
  const scale=3*Math.ceil(Math.max(12,...profilesHere.flatMap(e=>e.limits?[e.limits.loss,...e.limits.targets]:[]))/3)
  const choose=(focus:string,jump=false)=>{
    update({...spot,focus,phase:1})
    if(jump){
      head.current?.focus({preventScroll:true})
      head.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  const isSelected=selected.includes(id)
  return <section className="ft-study" aria-label="Featured firms">
    <div className="ft-top">
      <h2>Profit target vs. loss limit</h2>
      <Exports all={items} entry={current} phase={phase}/>
    </div>
    <div className="ft-stage" tabIndex={-1} ref={head}>
      <div className="ft-intro">
        <div className="ft-cap"><span>{p.market} · {l?.targets.length===2?'Two steps':'One step'}</span>
          {items.length>1&&<div className="ft-arrows">{[-1,1].map(n=><button key={n} aria-label={n<0?'Previous featured firm':'Next featured firm'} onClick={()=>choose(items[(index+n+items.length)%items.length].id)}>
            <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n<0?'M12 5l-5 5 5 5':'M8 5l5 5-5 5'}/></svg>
          </button>)}</div>}
        </div>
        <h3 aria-live="polite"><label>{p.name}{items.length>1&&<><svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg><select value={id} aria-label="Choose featured firm" onChange={e=>choose(e.target.value)}>
          {items.map(x=><option key={x.id} value={x.id}>{x.p.name}</option>)}
        </select></>}</label></h3>
        <p>{plan}</p>
        {l&&l.targets.length>1&&<div className="ft-switch" role="group" aria-label="Evaluation phase">
          {l.targets.map((n,i)=><button key={i} aria-pressed={phase===i+1} onClick={()=>update({...spot,focus:id,phase:i+1})}>Phase {i+1} · {pct(n)}</button>)}
        </div>}
      </div>
      {l?<Fan l={l} phase={phase} scale={scale}/>:<div>Check the firm’s terms for the target and loss limit.</div>}
      <div className="ft-reason">
        {l&&<p aria-live="polite">{l.targets.length>1?'Phase '+phase+' requires ':'The plan requires '}<b>{(l.targets[phase-1]/l.loss).toLocaleString('en-US',{style:'currency',currency:'USD'})} in profit</b> for every $1 of initial loss allowance.</p>}
        <p><strong>{type==='Static'?'Fixed floor':type==='Intraday'?'Intraday trailing':type==='End of day'?'End-of-day trailing':'Loss rule'}</strong> · {meaning(type)}</p>
        <div className="ft-links">
          <a href={root+id+'/'} id={'ft-open-'+id}>Read {p.name} guide →</a><button aria-pressed={isSelected} onClick={()=>toggle(id)}>{isSelected?'✓ Selected':'+ Compare'}</button>
        </div>
      </div>
    </div>
    <PlanLinks p={p} includeRules hasTransferCard/>
    <div className="ft-foot"><span>Each segment = 1% of the starting balance</span><Sources entry={current} key={id}/></div>
    <FirmTransfers record={payoutFor(id)} link={(query,children,label)=><Link to={{view:'payouts',query}} label={label}>{children}</Link>}/>
    {id==='topstep'?<CostExample month={spot.month} change={month=>update({...spot,month})}/>:<a className="ft-worked" href={href}>{current.question} <span>→</span></a>}
    <div className="ft-title"><h4>Featured firms <small>{items.length}</small></h4>
      <div className="ft-switch" role="group" aria-label="Featured markets">
        {['','Futures','Forex/CFD'].map(m=><button key={m} disabled={!!m&&!profilesHere.some(x=>x.p.market===m)}
          aria-pressed={m===(group.length?spot.market:'')} onClick={()=>update({...spot,market:m,phase:1})}>{m||'All'}</button>)}
      </div>
    </div>
    <p className="ft-hint">Select a firm for its chart and payout history. Transfers cover listed wallets over 30 days through <time dateTime={recentStamp}>{dateLabel(recentStamp.slice(0,10))}</time>. A dash means no matched data.</p>
    <div className="ft-axis"><span>Firm</span><span><b>Loss limit</b><b>Target</b></span><span>Loss floor</span><span>Transfers</span><span>Guide</span></div>
    {items.map(x=>{
      const recent=recentTransfers(x.id)
      const label=recent?', '+recent.brand+' 30-day wallet transfers '+cash(recent.totalUSD):', 30-day wallet transfers unknown'
      return <div key={x.id} className="ft-line" data-current={id===x.id}>
      <button onClick={()=>choose(x.id,true)} aria-pressed={id===x.id} aria-label={x.p.name+(x.limits?', loss limit '+pct(x.limits.loss)+', profit target '+pct(x.limits.targets[0]):'')+', '+x.type+label}>
        <span>{x.p.name}<small>{x.p.market}</small></span>
        <Bars limits={x.limits} scale={scale}/><span className="ft-type">{x.type}</span>
        <TransferValue r={recent}/>
      </button>
      <a id={'ft-guide-'+x.id} href={root+x.id+'/'} aria-label={'Read '+x.p.name+' guide'} title={x.question}>Guide</a>
    </div>})}
    <p className="ft-note">We chose these firms based on search interest and tracked payout volume. The order is editorial. Check each plan’s daily loss, consistency and payout rules before comparing.</p>
  </section>
}

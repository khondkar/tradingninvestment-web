import {ScannerHome} from './ScannerBar'
import {ComparisonPrompt} from './ComparisonPrompt'
import {useEffect,useRef,useState,type ComponentProps} from 'react'
import {sizes,reviewed,dateLabel,hrefFor,differentSize} from './fundedDirectory'
import {RuleLink} from './Discovery'
import {modelNote,priceGap,usd} from './fundedDecisions'
import {getMetric,research} from './fundedMetrics'
import {PlanDetails,type QuickPrices} from './QuickPrices.tsx'
import {priceDefaults,priceList,priceMarkets,sortNames,type PriceFilters,type PriceRow,type PriceSort} from './quickPrices'
type Props=ComponentProps<typeof QuickPrices>&{keys:string[];setKeys:(keys:string[])=>void}
type Quote=PriceRow&{cost:NonNullable<PriceRow['cost']>;activation:number;total:number}
const priced=(row:PriceRow):row is Quote=>row.total!==null&&!!row.cost&&row.activation!==null
const common=['$25K','$50K','$100K','$150K']
const ink='#10263a',green='#007967',blue='#465ebb',muted='#52697b'
const colors=[green,blue]
const tries=[1,2,3]
const round=(v:number)=>Math.round(v*100)/100
const name=(row:PriceRow)=>row.p.name+' · '+row.label
const keyOf=(row:PriceRow)=>row.p.id+(row.cost?.alternate?'-alternate':'')
const bill=(row:Quote,n:number)=>row.cost.totals[n-1]
const howMany=(n:number)=>n===1?'1 try':n+' tries'
const quoteFields=(r:PriceRow)=>r.cost?.alternate?['activationOption','billing']:['fee','billing','activation']
const dates=(rows:PriceRow[])=>[...new Set(rows.flatMap(r=>quoteFields(r).map(k=>reviewed(r.p.id,k)).filter(Boolean)))].sort()
const range=(rows:PriceRow[])=>{
  const days=dates(rows)
  return days.length===0?'Review dates unavailable':days.length===1?'Reviewed '+dateLabel(days[0]):'Reviews from '+dateLabel(days[0])+' to '+dateLabel(days.at(-1)!)
}
const unique=(xs:string[])=>[...new Set(xs)]
const requests=(query:string)=>query.split(/[,;&+]|\b(?:vs\.?|versus|and)\b/i).map(x=>x.trim()).filter(s=>/[a-z0-9]/i.test(s))
export function priceCoverage(programs:Props['programs'],f:PriceFilters,query:string){
  const names=unique(requests(query))
  if(!names.length)return {unpriced:[],alternative:undefined}
  const pricedAt=(term:string,size:string)=>priceList(programs,{...f,size},term).complete>0
  const unpriced=names.filter(term=>!pricedAt(term,f.size))
  const alternative=unpriced.length?['$50K','$100K','$25K','$150K'].find(size=>size!==f.size&&names.every(term=>pricedAt(term,size))):undefined
  return {unpriced,alternative}
}
// Anchor the chart to the same pair across attempts and table sorts.
export function offerPair(rows:PriceRow[],keys:string[],query:string){
  const offers=rows.filter(priced).sort((a,b)=>bill(a,1)-bill(b,1)||a.entry-b.entry||keyOf(a).localeCompare(keyOf(b)))
  const chosen=unique(keys).flatMap(k=>offers.filter(row=>keyOf(row)===k))
  const first=chosen[0]??offers[0]
  if(!first)return []
  const rest=offers.filter(r=>r!==first)
  const named=requests(query).length>1
  const lowEntry=[...rest].sort((a,b)=>a.entry-b.entry||bill(a,1)-bill(b,1))[0]
  const second=chosen[1]??(named?rest.find(r=>r.p.companyId!==first.p.companyId):
    lowEntry&&lowEntry.entry<first.entry?lowEntry:rest[0])
  return second?[first,second]:[first]
}
export function verdict(pair:Quote[],n:number){
  const [a,b]=pair
  const diff=b?round(bill(a,n)-bill(b,n)):0
  const k=diff>0?1:0, winner=pair[k]
  const text=!b?usd(bill(a,n)):!diff?'Same cost':usd(Math.abs(diff))+' less'
  return {text,winner,tied:!!b&&!diff,color:!b||diff?colors[k]:ink}
}
const shortName=(r:Quote,pair:Quote[])=>pair.length===2&&pair[0].p.name===pair[1].p.name?r.label:r.p.name
function displayName(r:Quote,pair:Quote[]){
  if(pair.length===2&&pair[0].p.name===pair[1].p.name){
    if(r.p.id==='topstep')return r.cost.alternate?'Topstep’s no-activation plan':'Topstep Standard'
    return r.label
  }
  return r.p.name
}
const passes=['the first try','the second try','the third try']
export function priceStory(pair:Quote[],n:number){
  const [a,b]=pair
  const {winner,tied,color,text}=verdict(pair,n)
  const lead=tied?'Both plans cost ':displayName(winner,pair)+' costs '
  const amount=tied?usd(bill(a,n)):text
  if(!b)return {lead,amount,why:usd(a.entry)+' per try'+(a.activation?' plus '+usd(a.activation)+' to activate.':', with no upfront activation fee.'),color}
  const cheap=a.entry<b.entry?a:b,expensive=cheap===a?b:a
  const entry=round(expensive.entry-cheap.entry),extra=round(cheap.activation-expensive.activation)
  let why=''
  if(entry>0&&extra>0){
    const label=displayName(cheap,pair)
    const firstWin=tries.find(t=>bill(cheap,t)<bill(expensive,t))
    if(tied)why='The '+usd(extra)+' difference in activation fees exactly offsets the entry savings.'
    else if(winner===cheap)why='By '+passes[n-1]+', the lower entry fee saves '+usd(round(n*entry))+', enough to cover the extra '+usd(extra)+' at activation.'
    else if(firstWin)why=label+' becomes cheaper on '+passes[firstWin-1]+' because each entry costs '+usd(entry)+' less.'
    else why=label+' charges '+usd(cheap.entry)+' per try, then '+usd(cheap.activation)+' to activate.'
  }else if(!entry){
    why=extra?'Both charge '+usd(a.entry)+' per try. The difference is the activation fee.':'Both charge '+usd(a.entry)+' per try'+(a.activation?' and '+usd(a.activation)+' to activate.':', with no upfront activation fee.')
  }else if(!extra){
    why=(a.activation?'Both charge '+usd(a.activation)+' to activate.':'Neither plan charges an upfront activation fee.')+' Each extra try increases the gap by '+usd(entry)+'.'
  }else{
    why='You pay '+usd(entry)+' less per try and '+usd(-extra)+' less to activate.'
  }
  return {lead,amount,why,color}
}
// Each block represents one payment. Use one zero baseline for every plan and attempt.
export function feeBlocks(pair:Quote[]){
  const max=Math.max(1,...pair.flatMap(r=>r.cost.totals))
  const unit=221/max
  return tries.map(t=>pair.map((r,j)=>{
    const total=bill(r,t)
    const x=(t-.5)*180+(pair.length===1?0:(j?36:-36))
    const entries=tries.slice(0,t).map(k=>({fee:r.entry,top:round(r.entry*k),activation:false}))
    const pieces=r.activation?[...entries,{fee:r.activation,top:total,activation:true}]:entries
    return {x,total,y:266-total*unit,pieces:pieces.filter(p=>p.fee>0).map(p=>({...p,y:266-p.top*unit,h:p.fee*unit}))}
  }))
}
function FeeColumns({pair,n}:{pair:Quote[];n:number}){
  const data=feeBlocks(pair)
  const width=pair.length===1?84:58
  return <svg className="pr-columns" xmlns="http://www.w3.org/2000/svg" width="540" height="278" viewBox="0 0 540 278" aria-hidden="true" fontFamily="Segoe UI,Arial,sans-serif">
    <defs>
      {colors.map((color,i)=><pattern key={i} id={'pr-hatch-'+i} width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill={i?'#e4e9fb':'#ddf3ef'}/>
        <path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke={color} strokeOpacity=".76" strokeWidth="2"/>
      </pattern>)}
    </defs>
    <rect x={(n-1)*180+4} y="0" width="172" height="278" rx="16" fill="#f2f6f9"/>
    {[1,2,3].map(i=><path key={i} d={'M 6 '+(266-i*55.25)+'h528'} stroke="#d8e2e9" strokeDasharray="3 5"/>)}
    <path d="M6 266h528" stroke="#bbccd7" strokeWidth="1.2"/>
    {data.map((set,i)=>set.map(({x,y,total,pieces},j)=>{
      const label=usd(total),active=n===i+1
      const size=label.length<5?23:21
      const available=pair.length===1?138:68
      return <g key={i+':'+j}>
        {pieces.map((p,k)=>{
          const gap=k?Math.min(2.6,p.h*.18):0
          const inner=usd(p.fee)
          const annotate=p.activation&&p.h>36&&active&&inner.length<=6
          return <g key={k}>
            <rect x={x-width/2} y={p.y} width={width} height={p.h-gap} rx={Math.min(5,p.h*.14)}
              fill={p.activation?'url(#pr-hatch-'+j+')':colors[j]} opacity={active?1:.86}/>
            {annotate&&<g>
              <rect x={x-width/2+2} y={p.y+p.h/2-14} width={width-4} height="26" rx="6" fill="white"/>
              <text x={x} y={p.y+p.h/2+5} textAnchor="middle" fontSize={inner.length>4?15:18} fontWeight="700" fill={colors[j]}>{inner}</text>
            </g>}
          </g>
        })}
        <text x={x} y={y-10} textAnchor="middle" fill={colors[j]} fontSize={size} fontWeight={active?760:670}
          textLength={label.length*size*.57>available?available:undefined} lengthAdjust="spacingAndGlyphs"
          stroke={active?'#f2f6f9':'white'} strokeWidth="4" paintOrder="stroke" letterSpacing="-.6">{label}</text>
      </g>
    }))}
  </svg>
}
function csvData(rows:PriceRow[],f:PriceFilters){
  const table=[['Firm','Plan','Market','Size','Purchases','Entry per purchase (USD)','Activation (USD)','Through activation (USD)','Deferred (USD)','Billing','Entry source','Activation source','Review window'],...rows.map(r=>{
    const [first,,last]=quoteFields(r)
    return [r.p.name,r.label,r.p.market,f.size,f.attempts,r.entry,r.activation??'',r.total??'',r.cost?.deferred??'',r.cost?r.cost.monthly?'Monthly':'One-time':r.quote,getMetric(r.p.id,first)?.source||'',getMetric(r.p.id,last||first)?.source||'',range([r])]
  })]
  return table.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')
}
async function pngData(svg:SVGSVGElement,pair:Quote[],f:PriceFilters){
  const canvas=document.createElement('canvas')
  canvas.width=2400;canvas.height=1500
  const ctx=canvas.getContext('2d')!
  const img=new Image(),logo=new Image()
  const clone=svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width','1620');clone.setAttribute('height','834')
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone))
  logo.src='/favicon.svg'
  await img.decode()
  ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,1200,750)
  const print=(s:string,x:number,y:number,sz:number,w=600,c=ink,align:CanvasTextAlign='left',max=1100)=>{
    ctx.fillStyle=c;ctx.font=w+' '+sz+'px "Segoe UI", Arial,sans-serif';ctx.textAlign=align;ctx.fillText(s,x,y,max)
  }
  const line=(x:number,y:number,width:number)=>{ctx.fillStyle='#dae5eb';ctx.fillRect(x,y,width,1)}
  const n=f.attempts,result=priceStory(pair,n)
  print('COST THROUGH ACTIVATION',50,56,20,720,green)
  print(f.size+'  ·  '+(f.market==='All'?'All markets':f.market)+'  ·  '+howMany(n),1150,56,21,650,muted,'right')
  const text=result.lead+result.amount
  const sz=Math.min(48,Math.floor(1100/(text.length*.54)))
  print(text,50,123,sz,740,ink)
  print(result.why,50,167,23,540,muted)
  line(50,198,1100)
  pair.forEach((r,j)=>{
    const y=258+j*179+(pair.length===1?75:0)
    ctx.fillStyle=colors[j];ctx.beginPath();ctx.arc(59,y-8,8,0,Math.PI*2);ctx.fill()
    print(r.p.name,80,y,25,690,ink,'left',350)
    print(r.label,80,y+31,18,530,muted,'left',356)
    print(usd(bill(r,n)),80,y+84,40,720,colors[j])
    print(usd(r.entry)+' × '+n+' + '+usd(r.activation)+' activation',80,y+116,20,560,ink,'left',360)
    if(r.cost.deferred)print(usd(r.cost.deferred)+' due later, excluded',80,y+140,17,520,muted)
  })
  ctx.drawImage(img,464,219,685,353)
  tries.forEach(t=>print(howMany(t),464+685*(t-.5)/3,602,21,t===n?750:540,t===n?ink:muted,'center'))
  print('Each solid block is one entry payment. Stripes show activation. Excludes discounts, renewals, resets and later fees.',50,642,18,520,muted)
  line(50,665,1100)
  try{await logo.decode();ctx.drawImage(logo,50,687,36,36)}catch{}
  print('TradingNInvestment',96,712,20,700)
  print('USD list prices  ·  '+range(pair),1150,712,17,580,muted,'right')
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No image')),'image/png'))
}
function PriceExport({pair,rows,f}:{pair:Quote[];rows:PriceRow[];f:PriceFilters}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [img,setImg]=useState(''),[csv,setCsv]=useState(''),[err,setErr]=useState(false)
  const data=csvData(rows,f)
  const filename='evaluation-costs-'+f.size.slice(1)+'-'+f.attempts+'-tries'
  useEffect(()=>{const link=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));setCsv(link);return ()=>URL.revokeObjectURL(link)},[data])
  useEffect(()=>()=>{if(img)URL.revokeObjectURL(img)},[img])
  async function show(){
    setErr(false);dialog.current?.showModal()
    try{
      const blob=await pngData(document.querySelector<SVGSVGElement>('.pr-columns')!,pair,f)
      if(dialog.current?.open)setImg(URL.createObjectURL(blob))
    }catch{setErr(true)}
  }
  return <div className="pr-downloads">
    {!!pair.length&&<button aria-label="Preview cost chart as PNG" onClick={show}>↓ PNG</button>}
    {!!rows.length&&<a href={csv} download={filename+'.csv'} aria-label="Download all matching prices as CSV">↓ CSV</a>}
    <dialog className="pr-modal" ref={dialog} aria-label="Cost chart preview" onClose={()=>setImg('')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div><div className="pr-toolbar"><ScannerHome compact/><button onClick={()=>dialog.current?.close()}>← Back</button>{img&&<a href={img} download={filename+'.png'}>Save PNG ↓</a>}</div>
      {img?<img alt={pair.map(q=>name(q)+' '+usd(q.total)).join(' vs ')+' for '+howMany(f.attempts)} src={img}/>:<p>{err?'Unable to draw this chart. The CSV is available.':'Preparing chart…'}</p>}</div>
    </dialog>
  </div>
}

export function Prices({programs,filters:f,change,query,clear,compare,keys,setKeys}:Props){
  const [pinButton,setPinButton]=useState<HTMLButtonElement|null>(null)
  const [peek,hover]=useState(0),[more,expand]=useState(false)
  const {rows,missing,complete}=priceList(programs,f,query)
  const {unpriced,alternative}=priceCoverage(programs,f,query)
  const offers=rows.filter(priced),pair=offerPair(rows,keys,query)
  const pins=unique(keys).flatMap(key=>rows.filter(row=>keyOf(row)===key))
  const pinnedPlans=unique(pins.map(q=>q.p.id)).length
  const n=peek||f.attempts
  const status=pair.length?priceStory(pair,n):null
  const update=(next:Partial<PriceFilters>)=>{hover(0);change({...f,...next})}
  const reset=()=>{clear();change(priceDefaults);setKeys([]);hover(0);expand(false)}
  const showList=more?rows:rows.slice(0,5)
  const max=Math.max(1,...offers.map(r=>r.total))
  const sorted=[...offers].sort((a,b)=>name(a).localeCompare(name(b)))
  const lowest=offers.length?Math.min(...offers.map(r=>r.total)):null
  const subset=pins.length>2?pins:pair.length?pair:pins
  const sameProgram=pair.length===2&&pair[0].p.id===pair[1].p.id
  const example=!pins.length&&!query&&pair.length===2
  const explain=example?(pair[1].entry<pair[0].entry?'Lowest first-try total vs. lowest entry fee':'The two lowest first-try totals'):''
  useEffect(()=>expand(false),[query,f.size,f.market,f.zero])
  const send=(e:Parameters<NonNullable<Props['compare']>>[0],chosen:PriceRow[])=>{
    const ids=unique(chosen.map(q=>q.p.id))
    compare?.(e,ids,chosen.some(r=>r.cost?.alternate)&&!chosen.some(r=>r.p.id==='topstep'&&!r.cost?.alternate))
  }
  const pin=(r:PriceRow,button:HTMLButtonElement|null=null)=>{
    setPinButton(button)
    const key=keyOf(r)
    if(keys.includes(key)){setKeys(pins.map(keyOf).filter(k=>k!==key));return}
    if(pins.length>=4)return
    setKeys([...pins.map(keyOf),key])
  }
  return <section className="pr-study" aria-label="Evaluation price comparison">
    <div className="pr-filters">
      <div className="pr-sizes" role="group" aria-label="Account size">
        {common.map(size=><button key={size} aria-pressed={f.size===size} onClick={()=>update({size})}>{size}</button>)}
        <select aria-label="More account sizes" value={common.includes(f.size)?'':f.size} onChange={e=>update({size:e.target.value})}>
          <option value="" disabled>More</option>{sizes.filter(s=>!common.includes(s)).map(s=><option key={s}>{s}</option>)}
        </select>
      </div>
      <select className="pr-market" aria-label="Price market" value={f.market} onChange={e=>update({market:e.target.value})}>
        {priceMarkets.map(m=><option key={m} value={m}>{m==='All'?'All markets':m}</option>)}
      </select>
      <label><input type="checkbox" checked={f.zero} onChange={e=>update({zero:e.target.checked})}/>$0 activation</label>
      <button onClick={reset}>Reset</button>
    </div>
    {!!unpriced.length&&<div className="pr-mismatch" role="status">
      <span>No complete {f.size} price for <b>{unpriced.join(', ')}</b> with these filters.</span>
      {alternative&&<button onClick={()=>{setKeys([]);update({size:alternative})}}>{requests(query).length===2?'Compare both at ':'Try '}{alternative} →</button>}
    </div>}
    {status?<div className="pr-feature">
      <div className="pr-summary" aria-live="polite" aria-atomic="true">
        <div>Cost through activation <span>·</span> {howMany(n)}</div>
        <h2>{status.lead}<strong style={{color:status.color}}>{status.amount}</strong></h2>
        <p>{status.why}</p>
      </div>
      <div className="pr-take">
        <div className="pr-caption">{offers.length>1?'Choose plans':'Selected plan'}</div>
        <div className="pr-pair">
          {pair.map((r,j)=><div className="pr-offer" key={j}>
            <i style={{background:colors[j]}}/>
            <div><label>
              <b>{r.p.name}</b>
              {offers.length>1&&<><svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m4 7 5 5 5-5"/></svg>
                <select aria-label={'Change plan '+(j+1)} value={keyOf(r)} onChange={e=>{
                  const next=pair.map(keyOf),value=e.target.value
                  if(next.includes(value))next.reverse()
                  else next[j]=value
                  setKeys(next)
                }}>
                  {sorted.map(o=><option key={keyOf(o)} value={keyOf(o)}>{name(o)} · {usd(o.total)}</option>)}
                </select></>}
            </label>
            <small>{r.label}</small></div>
            <strong style={{color:colors[j]}}>{usd(bill(r,n))}</strong>
            <span className="pr-sum">{usd(r.entry)} × {n} + {usd(r.activation)} activation{r.cost.deferred?' · '+usd(r.cost.deferred)+' later':''}</span>
          </div>)}
        </div>
        {explain&&<div className="pr-usage">{explain}</div>}
      </div>
      <div className="pr-figure">
        <div className="pr-mobile-key" aria-hidden="true">{pair.map((r,j)=><span key={j}><i style={{background:colors[j]}}/>{shortName(r,pair)}</span>)}</div>
        <div className="pr-legend">
          <span><i/>Entry per try</span>
          {pair.some(r=>r.activation>0)?<span><i className="pr-stripe"/>Activation</span>:<span>No upfront activation fee</span>}
        </div>
        <div className="pr-graph" role="group" aria-label="Total cost by attempt in US dollars" onMouseLeave={()=>hover(0)}>
          <FeeColumns pair={pair} n={n}/>
          <div className="pr-steps">{tries.map(t=><button key={t} aria-pressed={t===f.attempts} aria-label={howMany(t)}
            aria-description={pair.map(r=>name(r)+' '+usd(bill(r,t))).join(', ')}
            onPointerEnter={e=>{if(e.pointerType==='mouse')hover(t)}}
            onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))hover(t)}} onBlur={()=>hover(0)}
            data-preview={n===t} onClick={()=>update({attempts:t})}><span>{howMany(t)}</span></button>)}</div>
        </div>
      </div>
    </div>:<div className="pr-empty">
      <h2>{rows.length?'Entry prices only':'No matching prices'}</h2>
      <p>{rows.length?'The activation fee or billing terms could not be confirmed.':'Try another account size or market, or clear the search.'}</p>
      <button onClick={reset}>Reset to $50K futures →</button>
    </div>}
    {status&&<div className="pr-model">
        <div>Each solid block is one entry payment. {pair.some(r=>r.activation>0)?'Stripes show the activation fee paid once after passing. ':''}Totals exclude discounts, resets, renewals and later fees.</div>
      <details><summary>Sources &amp; assumptions</summary><p>{modelNote}</p>
        {pair.map(r=><div key={keyOf(r)}><b>{name(r)}</b><PlanDetails row={r} tries={f.attempts} size={f.size}/></div>)}
      </details>
    </div>}
    {!!rows.length&&<>
      <div className="pr-tools">
        {compare&&subset.length>0&&<button className="pr-compare" onClick={e=>send(e,subset)}>{pins.length>2?'Compare '+unique(pins.map(p=>p.p.id)).length+' programs':sameProgram?'Explore program costs':pair.length===1?'Simulate costs':'Compare rules & costs'} →</button>}
        <PriceExport rows={rows} pair={pair} f={f}/>
      </div>
      {sameProgram&&<div className="pr-small">Both prices are fee options for one program. Switch options in the cost simulator.</div>}
      <section className="pr-prices" aria-label="All matching evaluation prices">
        <div className="pr-heading"><div><h3>{rows.length} {rows.length===1?'price':'prices'} for {f.size}</h3>
          <span role="status">{lowest!==null?<><b>{usd(lowest)}</b> lowest total · {howMany(f.attempts)}</>:'No complete totals'}{rows.length>complete?' · '+(rows.length-complete)+' entry only':''}</span>
        </div>
        {keys.length>0?<button onClick={()=>setKeys([])}>Clear pins{pins.length?' ('+pins.length+')':''}</button>:<small>Pin two plans to chart them</small>}</div>
        {pins.length>0&&<div className="pr-pins">
          {pins.map(r=><button key={keyOf(r)} onClick={()=>pin(r)}>{r.p.name}{r.p.id==='topstep'?' · '+r.label:''} ×</button>)}
          <span>{pins.length===4?'Four pins selected':pins.length>2?'Chart shows the first two priced plans.':pins.length===1?'Pin one more to compare.':'Add up to two more in the simulator.'}</span>
          {!!compare&&<button onClick={e=>send(e,pins)}>Compare pinned →</button>}
        </div>}
        <div className="pr-th pr-grid">
          <span>Firm &amp; plan</span>
          {(Object.keys(sortNames) as PriceSort[]).map(k=><button key={k} aria-pressed={f.sort===k} onClick={()=>update({sort:k})}>{k==='entry'&&f.attempts>1?'Per try':sortNames[k]}{f.sort===k?' ↑':''}</button>)}
        </div>
        {showList.map(r=>{
          const key=keyOf(r),pinned=keys.includes(key),cost=r.cost
          return <div className="pr-line" key={key} data-pinned={pinned}>
            <button className="pr-pin" aria-label={(pinned?'Unpin ':'Pin ')+name(r)} aria-pressed={pinned} disabled={!pinned&&pins.length>=4} onClick={e=>pin(r,e.currentTarget)}><span>{pinned?'✓':'+'}</span></button>
            <details>
              <summary className="pr-grid">
                <div className="pr-plan"><b>{r.p.name}</b><small>{r.label}{f.market==='All'?' · '+r.p.market:''}</small></div>
                <div><span>{usd(r.entry)}</span><small>{cost?.monthly||r.quote.includes('/month')?'monthly':cost||r.quote.includes('one-time')?'one-time':'check billing'}</small></div>
                <div>{r.activation===null?'—':usd(r.activation)}{cost?.deferred&&<small>+{usd(cost.deferred)} later</small>}</div>
                <div className="pr-total">{r.total===null?'—':usd(r.total)}
                  {priced(r)&&<span aria-hidden="true" className="pr-track"><i style={{width:r.entry*f.attempts/max*100+'%'}}/><i style={{width:r.activation/max*100+'%'}}/></span>}
                </div>
              </summary>
              <PlanDetails row={r} tries={f.attempts} size={f.size}/>
              {!differentSize(research[r.p.id].plan,f.size)&&!r.cost?.alternate&&<RuleLink p={r.p}/>}
            </details>
          </div>
        })}
        {rows.length>5&&<button className="pr-all" aria-expanded={more} onClick={()=>{expand(!more);if(more)document.querySelector('.pr-prices')?.scrollIntoView({block:'start'})}}>{more?'Show first five ↑':'See all '+rows.length+' prices ↓'}</button>}
        <div className="pr-small">USD list prices · {range(rows)}. Open a row for terms and sources. A dash means unknown.</div>
      </section>
    </>}
    {pins.length>0&&compare&&<ComparisonPrompt local names={pins.map(r=>r.p.name)} trigger={pinButton}
      action={pinnedPlans===1?'View costs':'Compare '+pinnedPlans}
      clear={()=>setKeys([])} compare={e=>{setPinButton(null);send(e,pins)}}/>}
    {!!missing.length&&<details className="pr-missing"><summary>{missing.length} other evaluations without a matching {f.zero?'$0 activation ':''}quote</summary>
      <div>{missing.map(p=><a key={p.id} href={hrefFor(p)}>{p.name} · {priceGap(p.id,f.size)||'Check activation'} →</a>)}</div>
    </details>}
  </section>
}

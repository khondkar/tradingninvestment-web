import { useEffect, useState } from 'react'
import { root,dateLabel } from './fundedDirectory'
import routes from './funded-catalog-routes.json'
import index from './funded-option-index.json'
import type { Offer } from './AccountCatalog'
import { aliases,byline,initialRows,method,noteFor,origin,payoutScope,sources,transfersFor,unique,type Brand } from './catalogResearch'
import './CatalogGuide.css'
import {FeeEvidence,feeSources,hasGap,listedFee} from './FeeEvidence'
import {lookupNames,findFirmName} from './firmSearch'
import {catalogReading,defaultOption as selectDefault,optionOrder as order} from './fundedReader'
import {ReadingNote} from './FundedReading'

const plain=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const amount=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:4})
const fee=(x:number|null|undefined,currency:string)=>x==null?'Unknown':currency==='USD'?'$'+amount(x):currency==='EUR'?'€'+amount(x):amount(x)+' '+currency
const label=(r:Offer)=>r.plan+(r.variant?' · '+r.variant:'')
const dataLink=(id:string)=>root+'?view=prices&catalog=1&offer_brand='+id
const fullList=[...index.firms,...index.profileOnly].map(r=>({name:r.name,id:r.id,count:'count' in r?r.count:0,
  terms:[r.name,aliases[r.id]||'',...lookupNames[r.id]??[]].filter(Boolean).map(plain)})).sort((a,b)=>a.name.localeCompare(b.name,'en'))
const clean=(s:string)=>plain(s.replace(/\s+(?:fees?|reviews?|deals?|discount code|rules|payouts?|payout rules|drawdown rules|funded account)$/i,''))
export function exactCatalog(query:string){
  const q=clean(query)
  const id=findFirmName(q)
  return q?routes.find(r=>r.id===id||plain(r.title)===q||plain(aliases[r.id]||'')===q):undefined
}
export function BrowseFirms({query}:{query:string}){
  const q=clean(query)
  const found=q?fullList.filter(f=>f.terms.some(t=>t.includes(q))):fullList
  const exact=q?found.find(f=>f.terms.includes(q)):undefined
  if(query.trim()&&(!q||!found.length||q.length<2))return null
  const visible=exact?[exact]:found
  const links=<div className="cg-links">{visible.map(f=><a key={f.id} href={root+f.id+'/'}>
    <strong>{!q&&aliases[f.id]||f.name}</strong><span>{exact?'Fees and rules':f.count?f.count+' option'+(f.count===1?'':'s'):'Firm guide'} →</span>
  </a>)}</div>
  return q&&visible.length<=5?<div className="cg-find" role="navigation" aria-label="Firm pages">{links}</div>:
    <details className="cg-find" key={q}><summary>{q?found.length+' matching firms':'Browse all '+fullList.length+' firms'}</summary>{links}</details>
}
const value=(r:Offer,k:'target'|'drawdown'|'daily')=>{
  const raw=String(r[k]??'').trim()
  if(!raw||/^not stated$/i.test(raw))return 'Not stated'
  if(r.firmId==='clarity-traders')return raw.replace(/\b\d+\b(?!%)/g,n=>n+'%')
  if(/^\d+(\.\d+)?(?:\s|$)/.test(raw)&&!/[€$%]/.test(raw))return raw+' (unit unclear)'
  return raw
}
const listed=(r:Offer)=>r.status==='conflict'?'Check price':fee(r.price,r.currency)+(r.billing==='monthly'?' / mo':'')
const onDate=(rows:Offer[])=>{
  const dates=rows.map(o=>o.date).sort()
  return dateLabel(dates[0])+(dates.at(-1)===dates[0]?'':' – '+dateLabel(dates.at(-1)!))
}
function peerOptions(all:Offer[],selected:Offer){
  const same=all.filter(r=>r.currency===selected.currency&&r.billing===selected.billing)
  const size=same.filter(r=>r.size===selected.size)
  const compareSizes=size.length===1
  const rows=compareSizes?same.filter(r=>label(r)===label(selected)):size
  return {rows,compareSizes}
}
function Caption({r}:{r:Offer}){
  return <a href={r.source} target="_blank" rel="noopener noreferrer">{index.providers[r.provider].name.split(' (')[0]} · {dateLabel(r.date)} ↗</a>
}
function Figure({all,pick,active}:{all:Offer[];pick:(o:Offer)=>void;active:Offer}){
  const {rows,compareSizes}=peerOptions(all,active)
  const priced=rows.filter(r=>r.status!=='conflict')
  const max=Math.max(...priced.map(o=>o.price),1)
  const heading=compareSizes?label(active):amount(active.size)+' nominal size'
  const unit=active.currency+(active.billing==='monthly'?' per month':' one-time')
  const barName=(r:Offer)=>compareSizes?amount(r.size):label(r)
  const [code,setCode]=useState(false)
  const embed=typeof location!=='undefined'&&new URLSearchParams(location.search).get('embed')==='fees'
  const src=origin+root+active.firmId+'/?option='+encodeURIComponent(active.id)+'&embed=fees'
  const [warning,warn]=useState(false)
  const [preview,show]=useState<{src:string;id:string}|null>(null)
  const filename=active.firmId+'-fees.png'
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.src)},[preview])
  useEffect(()=>{
    const selected=document.querySelector<HTMLElement>('.cg-bars button[aria-pressed=true]')
    const box=selected?.parentElement
    if(box&&selected){
      const offset=selected.getBoundingClientRect().top-box.getBoundingClientRect().top
      if(offset<0||offset+selected.offsetHeight>box.clientHeight)box.scrollTop+=offset-box.clientHeight/2+selected.offsetHeight/2
    }
  },[active.id])
  function save(){
    try{
      const cv=document.createElement('canvas'),ctx=cv.getContext('2d')!
      cv.width=1800;cv.height=(290+rows.length*74)*1.5;ctx.scale(1.5,1.5)
      ctx.fillStyle='#fff';ctx.fillRect(0,0,1200,cv.height)
      const txt=(s:string,x:number,y:number,size=22,color='#10283c',weight=600)=>{
        ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial';ctx.fillText(s,x,y,1150-x)
      }
      txt(active.firm+' · Listed entry fees',48,72,44)
      txt(heading+' · '+unit+' · '+onDate(rows),48,116,24,'#50657a')
      rows.forEach((r,i)=>{
        const y=174+i*74
        ctx.save();ctx.beginPath();ctx.rect(44,y-35,410,54);ctx.clip()
        ctx.fillStyle='#10283c';ctx.font='600 22px Arial';ctx.fillText(barName(r),48,y,396);ctx.restore()
        if(r.status!=='conflict'){
          ctx.fillStyle=active.id===r.id?'#007364':'#87bdb5';ctx.fillRect(480,y-16,448*r.price/max,15)
        }
        txt(listed(r),959,y,22)
      })
      const end=183+74*rows.length
      txt('Entry only. Other charges may apply. Disputed prices are excluded from bar lengths.',48,end,19,'#50657a')
      txt('TradingNInvestment   /   '+sources(rows).map(s=>s.name).join(' · '),48,end+59,20)
      cv.toBlob(file=>{
        if(!file){warn(true);return}
        const src=URL.createObjectURL(file)
        show({src,id:active.id});warn(false)
        const a=document.createElement('a')
        a.href=src;a.download=filename;document.body.append(a);a.click();a.remove()
      },'image/png')
    }catch{warn(true)}
  }
  return <section className="cg-figure" id="fees">
    <div className="cg-heading"><h2>Entry fees</h2><div><button type="button" onClick={save}>↓ PNG</button><button type="button" aria-expanded={code} onClick={()=>setCode(!code)}>Embed</button></div></div>
    {code&&<label className="cg-embed">Embed this chart after publication<textarea readOnly onFocus={e=>e.target.select()} value={'<iframe title="'+active.firm+' entry fees" src="'+src.replace(/&/g,'&amp;')+'" width="100%" height="640" loading="lazy"></iframe>'}/></label>}
    {preview?.id===active.id&&<div className="cg-preview">
      <div className="cg-heading"><a download={filename} href={preview.src}>Save PNG</a><button type="button" onClick={()=>show(null)}>Close preview</button></div>
      <img src={preview.src} alt={active.firm+' entry fee comparison for '+heading}/>
    </div>}
    {warning&&<p role="alert">Your browser could not save the PNG. Try the data download below.</p>}
    <div className="cg-grid">
      <div>
        <p>{heading} · {unit}</p>
        <div className="cg-bars" aria-label="Select an account to see its rules">{rows.map(r=>
          <button type="button" key={r.id} aria-pressed={active.id===r.id} onClick={()=>pick(r)}>
            <span>{barName(r)}</span><b>{listed(r)}</b>
            <i aria-hidden="true">{r.status!=='conflict'&&<u style={{width:100*r.price/max+'%'}}/>}</i>
          </button>)}</div>
        <small>Listed fees · {onDate(rows)}. Bars start at zero. Additional charges may apply.</small>
      </div>
      <div className="cg-focus" aria-live="polite">
        <small>{label(active)} · {amount(active.size)} nominal</small>
        <strong>{listed(active)}</strong>
        <dl>{[['Activation',listedFee(active,'activation')],['Profit target',value(active,'target')],['Daily loss',value(active,'daily')],['Drawdown',value(active,'drawdown')],['Trader share',active.split||'Not stated']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <Caption r={active}/>
      </div>
    </div>
    {embed&&<a href={origin+root+active.firmId+'/'} target="_blank" rel="noopener noreferrer">TradingNInvestment · Full guide ↗</a>}
  </section>
}

function Rules({item:r}:{item:Offer}){
  const checks=feeSources(r)
  const fields=[
    ['Markets',r.markets?.replaceAll('|',' · ')],['Funded stage',r.funding],['Platform',r.platform],['Profit target',value(r,'target')],
    ['Daily loss',value(r,'daily')],['Drawdown',value(r,'drawdown')],['Loss calculation',r.method],
    ['Trading days',r.days],['Consistency',r.consistency],['Trader share',r.split],['Payout conditions',r.payout],
    ['Activation fee',listedFee(r,'activation')],['Reset fee',fee(r.reset,r.currency)]
  ]
  return <div className="cg-terms">
    {hasGap(r)&&<FeeEvidence row={r}/>}
    <dl>{fields.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'Not stated'}</dd></div>)}</dl>
    {r.termSources?.map(s=><p key={s.url+s.date}><a href={s.url}>Firm source · {s.fields.join(', ')} · {dateLabel(s.date)} ↗</a></p>)}
    {r.note&&<p>{r.note}</p>}
    {!hasGap(r)&&checks.map((o,i)=><p key={i}><a href={o.source} target="_blank" rel="noopener noreferrer">{index.providers[o.provider].name} · {dateLabel(o.date)} ↗</a> · {fee(o.price,o.currency)} {o.billing}</p>)}
  </div>
}
export function CatalogGuide({brand}:{brand:Brand}){
  const [input,update]=useState(()=>initialRows(brand.id))
  const [failed,fail]=useState(false)
  const [id,setId]=useState('')
  const [embed,setEmbed]=useState(false)
  useEffect(()=>{
    function sync(){
      const p=new URLSearchParams(location.search)
      setId(p.get('option')||'');setEmbed(p.get('embed')==='fees')
    }
    sync();window.addEventListener('popstate',sync)
    const ctrl=new AbortController()
    if(!input.length){
      const embedded=document.getElementById('tni-preview-options')
      const load=embedded?Promise.resolve(JSON.parse(embedded.textContent||'{}')):fetch(index.url,{signal:ctrl.signal}).then(r=>r.json())
      load.then(d=>{
        const rows=d.options.filter((o:Offer)=>o.firmId===brand.id)
        if(!ctrl.signal.aborted){if(rows.length)update(rows);else fail(true)}
      }).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
    }
    return ()=>{window.removeEventListener('popstate',sync);ctrl.abort()}
  },[brand.id,input.length])
  if(!input.length)return <p role="status">{failed?'Options unavailable. ':'Loading account options… '}<a href={root}>Return to scanner</a></p>
  const all=[...input].sort(order)
  const active=all.find(r=>r.id===id)??selectDefault(all)
  const note=noteFor(brand.id),paid=transfersFor(brand.id)
  const url=origin+brand.path
  const providers=sources(all)
  const dates=all.map(o=>o.date).sort()
  const disputed=all.filter(o=>o.status==='conflict').length
  const sizes=unique(all.map(o=>o.size))
  const latest=[dates.at(-1)!,note?.checkedAt||'',paid?.asOf.slice(0,10)||''].sort().at(-1)!
  const eligibility=brand.id==='nys-markets'?'https://nysmarkets.com/about':''
  const citations=unique([...(eligibility?[eligibility]:[]),...all.flatMap(o=>(o.termSources||[]).map(s=>s.url)),...providers.map(p=>p.url),...all.flatMap(o=>[o.source,...o.checks.map(r=>r.source)]),...(note?[note.source]:[]),...(paid?[paid.profile,paid.methodology]:[])])
  const json={'@context':'https://schema.org','@type':'WebPage','@id':url+'#guide',url,name:brand.metaTitle,description:brand.description,
    author:byline,isPartOf:{'@type':'CollectionPage',url:origin+root},mainEntity:{'@type':'Dataset',name:brand.title+' account options',url,description:method,
      creator:byline,dateModified:latest,temporalCoverage:dates[0]+'/'+dates.at(-1),citation:citations,subjectOf:{'@type':'WebPage',url:url+'#fa-methodology'},
      distribution:{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:url+'programs.json'}},
    breadcrumb:{'@type':'BreadcrumbList',itemListElement:[{name:'Funded accounts',item:origin+root},{name:brand.title,item:url}].map((a,i)=>({'@type':'ListItem',position:i+1,...a}))}}
  function pick(r:Offer){
    setId(r.id)
    const link=new URL(location.href);link.searchParams.set('option',r.id)
    if(location.protocol!=='file:')history.replaceState(history.state,'',link)
  }
  const selector=<label className="cg-select">Account
    <select value={active.id} onChange={e=>pick(all.find(r=>r.id===e.currentTarget.value)!)}>
      {all.map(r=><option value={r.id} key={r.id}>{amount(r.size)} · {label(r)} · {listed(r)}</option>)}
    </select></label>
  if(embed)return <article className="cg cg-standalone"><h1>{brand.title}</h1>{selector}<Figure all={all} pick={pick} active={active}/></article>
  return <article className="cg">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(json).replaceAll('<','\\u003c')}}/>
    <script id="tni-firm-options" type="application/json" dangerouslySetInnerHTML={{__html:JSON.stringify(all).replaceAll('<','\\u003c')}}/>
    <header><div className="cg-label">Funded accounts · {unique(all.flatMap(o=>o.markets?.split('|')??[])).join(' / ')}</div>
      <h1>{brand.title} fees and rules</h1>
      <p className="cg-sub">By <a href="/about/#kamal-khondkar" rel="author">Kamal Khondkar</a> · Catalog data from {onDate(all)}</p>
      <nav aria-label="Guide sections"><a href="#fees">Entry fees</a><a href="#terms">Loss limits</a><a href="#payout">Payouts</a><a href="#all-options">{all.length} {all.length===1?'option':'options'}</a><a href="#fa-methodology">Sources</a></nav>
    </header>
    {eligibility?<p className="cg-warning"><b>U.S. residents are excluded.</b> <a href={eligibility}>NYS Markets restrictions ↗</a> · Checked Jan 1, 2027</p>:
      /^no\b/i.test(active.us||'')&&<p className="cg-warning">The catalog flags U.S. restrictions on this option. <a href={active.source}>Check eligibility with the firm ↗</a></p>}
    <ReadingNote data={catalogReading(all,active)} brand={{id:brand.id,name:brand.title}}/>
    {note?<section className="cg-note"><h2>{note.question}</h2><p>{note.answer}</p><small><a href={note.source}>{note.label} ↗</a> · Checked {dateLabel(note.checkedAt)}</small></section>:
      <p className="cg-note">{brand.title} has {all.length} listed {all.length===1?'configuration':'configurations'} covering {sizes.length===1?'a nominal size of '+amount(sizes[0]):sizes.length+' nominal sizes from '+amount(sizes[0])+' to '+amount(sizes.at(-1)!)}. These are dated third-party listings. Check current terms with the firm before purchasing.</p>}
    {disputed>0&&<p className="cg-warning">Sources disagree on {disputed} {disputed===1?'price':'prices'}. Open each affected option to compare the dated quotes.</p>}
    {selector}
    <Figure all={all} pick={pick} active={active}/>
    <section id="terms"><h2>Loss limits and trading rules</h2>
      <p>{label(active)} · {amount(active.size)} nominal · <a href={dataLink(brand.id)}>Compare account options →</a></p>
      <Rules item={active}/>
    </section>
    <section id="payout"><h2>When can I request a payout?</h2>
      <p><b>{label(active)}</b> · {active.payout||'The catalog does not specify the payout schedule.'}</p>
      <p>Trader share · {active.split||'Not stated'} &nbsp; <Caption r={active}/></p>
      {paid?<div className="cg-payment"><small>Tracked transfers · {paid.brand} · All time through {dateLabel(paid.asOf.slice(0,10))}</small>
        <strong>{fee(paid.totalUSD,'USD')}</strong><p>{amount(paid.transactions)} transfers · {paid.methods.join(', ')}</p>
        <p>{payoutScope}</p>{brand.id==='vest-markets'&&<p>Vest also operates an exchange. Payout Junction screens for exchange withdrawals when attributing these transfers.</p>}
        <a href={paid.profile}>Payout Junction · {paid.brand} ↗</a> · <a href={paid.methodology}>Tracking method ↗</a></div>:
        <p>No matching transfer history in this snapshot. Actual payouts are unknown.</p>}
      <a href={root+'?view=payouts'}>Explore payout analytics →</a>
    </section>
    <section id="all-options"><div className="cg-heading"><h2>All account options</h2><a href={brand.path+'programs.json'} download>↓ JSON</a></div>
      <p>Open a plan for its loss limits, payout rules and dated sources.</p>
      <table><caption>{brand.title} · Nominal sizes and entry fees · {onDate(all)}</caption><thead><tr><th scope="col">Plan</th><th scope="col">Size</th><th scope="col">Entry</th></tr></thead>
        <tbody>{all.map(r=><tr key={r.id} id={'option-'+r.id}><th scope="row"><details><summary>{label(r)}</summary>
          <button type="button" onClick={()=>{pick(r);document.getElementById('fees')?.scrollIntoView()}}>Show in chart ↑</button>
          <Rules item={r}/></details></th><td>{amount(r.size)}</td><td>{listed(r)}</td></tr>)}</tbody>
      </table>
    </section>
    <section id="fa-methodology"><h2>How we checked the data</h2>
      <p>{method} Sizes are nominal account labels. A price match does not verify payout conditions, trading rules or eligibility.</p>
      <p>TNI grouped the source rows by firm, plan and size. The chart compares listed entry fees with the same currency and billing interval, before promotions, resets and any separate activation costs.</p>
      <p>Only the selected size is compared across plans. If it has one option, the chart shows sizes for that plan. Missing fees remain unknown.{note?' The rule explained above was checked separately against the linked firm page.':''}</p>
      <p>Confirm residency, platform and purchase eligibility directly with the firm. The absence of a restriction in this catalog does not establish eligibility.</p>
      <p>Sources · {providers.map(p=><span key={p.url}><a href={p.url}>{p.name} ↗</a> · </span>)}<a href={index.providers.mint.license}>CC BY 4.0 ↗</a></p>
      <p>Independent trader reviews and promotional offers are outside this profile. A missing record says nothing about service quality or discount availability.</p>
      <nav><a href={root}>← Scanner home</a><a href={dataLink(brand.id)}>{aliases[brand.id]?'Compare '+aliases[brand.id]+' fees':'Compare options'}</a><a href={root+'?view=deals'}>All deals</a></nav>
    </section>
  </article>
}

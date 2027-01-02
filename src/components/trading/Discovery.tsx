import {ScannerHome} from './ScannerBar'
import {createPortal} from 'react-dom'
import {createContext,useContext,useEffect,useRef,useState,type ComponentProps,type MouseEvent,type ReactNode} from 'react'
import {TabIcon} from './ScannerViews'
import {Library,viewSearch} from './SavedPlans'
import {dateLabel,hrefFor,reviewed,root,sizes,type Program} from './fundedDirectory'
import {getMetric,research} from './fundedMetrics'
import {kinds,rulesFor} from './fundedRules'
import {payoutFor} from './payoutEvidence'
import {FirmTransfers} from './FirmTransfers'
import {priceDefaults,priceList,priceMarkets,updatePriceUrl} from './quickPrices'
import programs from './funded-programs.json'
import market from './funded-payout-history.json'

// Keep the same query contract for ordinary links, new tabs, saved searches and browser Back.
const tasks=[
  ['payouts','Payout analytics','Payout analytics'],
  ['match','Find a plan','What fits my budget?'],
  ['prices','Costs','What will I pay?'],
  ['rules','Rules','What can fail me?']
] as const
const browse=[['all','Programs'],['featured','Featured'],['deals','Deals'],['reviews','Reviews']] as const
type View=(typeof tasks[number]|typeof browse[number])[0]
type Tabs={active:View;plan?:Program}&Pick<ComponentProps<typeof Library>,'filters'|'fit'>
type Route={view:View;query:string}
const routes=createContext<{recent:Partial<Record<View,string>>;go?:(e:MouseEvent<HTMLAnchorElement>,next:Route)=>void;record?:(query:string)=>void}>({recent:{}})
export const usePayoutVisit=()=>useContext(routes).record
// The main tab always returns to the ranking. Retain the period, search and sort.
export function payoutOverview(query:string){
  const q=new URLSearchParams(query)
  q.set('view','payouts')
  for(const k of ['history','trend','peer'])q.delete(k)
  return q.toString()
}
const queryFor=(view:View,fields:Record<string,string>={})=>new URLSearchParams({view,...fields}).toString()
const directoryKey='scannerVisit'
export function ScannerWorkspace({children}:{children:ReactNode}){
  const [screen,open]=useState(0)
  const visit=useRef(globalThis.history?.state?.[directoryKey])
  const recent=useRef<Partial<Record<View,string>>>({})
  useEffect(()=>{
    const restore=()=>{
      // Leave hash-only navigation (including the $50K examples) to its own handler.
      const id=history.state?.[directoryKey]
      if(visit.current===id)return
      visit.current=id
      open(n=>n+1)
    }
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[])
  function record(query:string,before?:string){
    const target=new URL(location.href)
    target.search=query
    target.hash=''
    const id=(visit.current??0)+1
    const prev=new URL(location.href)
    if(before!==undefined)prev.search=before
    history.replaceState({...history.state,[directoryKey]:visit.current??0},'',prev)
    history.pushState({[directoryKey]:id},'',target)
    visit.current=id
  }
  function go(e:MouseEvent<HTMLAnchorElement>,next:Route){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    const nav=document.getElementById('ds-navigation')
    const active=nav?.dataset.current as View
    const before=nav?.dataset.before||location.search.slice(1)
    const leaveChart=active==='payouts'&&next.view==='payouts'&&document.getElementById('verified-payouts')?.classList.contains('np-history')
    if(active===next.view&&!leaveChart&&e.currentTarget.getAttribute('aria-current')){
      e.preventDefault()
      const content=document.getElementById('fa-response')
      content?.focus({preventScroll:true})
      content?.scrollIntoView({block:'start'})
      return
    }
    try{
      // Some browsers disallow pushState on file: pages. The native href still works there.
      record(leaveChart?payoutOverview(before):next.query,active==='all'?before:undefined)
    }catch{return}
    e.preventDefault()
    if(active)recent.current[active]=before
    open(n=>n+1)
    requestAnimationFrame(()=>{
      const nav=document.getElementById('ds-navigation')
      if(!nav)return
      if(leaveChart){
        const panel=document.getElementById('verified-payouts')
        panel?.scrollIntoView({block:'start'})
        panel?.querySelector<HTMLElement>('.np-tabs [aria-current]')?.focus({preventScroll:true})
        return
      }
      if(next.view==='payouts'||next.view==='reviews'||nav.getBoundingClientRect().top<60)nav.scrollIntoView({block:'start'})
      nav.querySelector<HTMLElement>('[aria-current="page"]')?.focus({preventScroll:true})
    })
  }
  return <routes.Provider key={screen} value={{recent:recent.current,go,record}}>{children}</routes.Provider>
}
export function Link({to,children,active,label}:{to:Route;children:ReactNode;active?:boolean;label?:string}){
  const {go}=useContext(routes)
  return <a href={root+'?'+to.query} data-scanner-route={to.view} aria-current={active?'page':undefined} aria-label={label}
    onClick={e=>go?.(e,to)}>{children}</a>
}
// Use the same complete monthly dollar observations as Market history.
const recentTotals=market.history_to_date.slice(-12).map(m=>m.usd)
const low=Math.min(...recentTotals),range=Math.max(...recentTotals)-low||1
const points=recentTotals.map((v,i)=>[2+40*i/Math.max(1,recentTotals.length-1),18-14*(v-low)/range])
function Mark({name}:{name:View|'saved'}){
  if(name==='payouts')return <svg className="ds-pulse" width="44" height="22" viewBox="0 0 44 22" fill="none" aria-hidden="true">
    <path d={'M'+points.join(' L')+' V21 H2 Z'} fill="currentColor" opacity=".11"/>
    <polyline points={points.join(' ')} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="42" cy={points.at(-1)?.[1]} r="2" fill="currentColor"/>
  </svg>
  if(name!=='rules'&&name!=='saved')return <TabIcon name={name}/>
  const path=name==='rules'?'M12 3 3.5 6v5c0 5.2 3.8 8.6 8.5 10.5 4.7-1.9 8.5-5.3 8.5-10.5V6L12 3Z M12 8v4m0 3h.01':
    'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4z'
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true"><path d={path}/></svg>
}
export function rulesRoute(id:string):Route{
  return {view:'rules',query:queryFor('rules',{rulePlan:id})}
}
export function RuleLink({p}:{p:Program}){
  return <Link to={rulesRoute(p.id)}>Check {p.name} rules →</Link>
}
export function ScannerTabs({active,filters,fit,plan}:Tabs){
  const [library,showLibrary]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  const {recent}=useContext(routes)
  // Keep the same route in reach when readers scroll past the tools, without
  // taking another row of screen space or showing the shortcut twice at the top.
  const [shortcut,setShortcut]=useState<HTMLElement|null>(null)
  useEffect(()=>{
    setShortcut(null)
    if(active==='payouts'||typeof IntersectionObserver==='undefined')return
    const tools=document.querySelector('#ds-navigation .ds-tasks')
    const slot=document.getElementById('fa-quick')
    if(!tools||!slot)return
    const observer=new IntersectionObserver(([item])=>{
      setShortcut(!item.isIntersecting&&item.boundingClientRect.bottom<=0?slot:null)
    })
    observer.observe(tools)
    return ()=>observer.disconnect()
  },[active])
  const route=(view:View):Route=>{
    if(view==='payouts')return {view,query:payoutOverview(active==='payouts'?globalThis.location?.search??'':recent.payouts??'')}
    if(view==='rules'&&active!=='rules'){
      const exact=plan??programs.find(p=>p.name.toLowerCase()===filters.query.trim().toLowerCase())
      if(exact)return rulesRoute(exact.id)
    }
    return {view,query:recent[view]||queryFor(view)}
  }
  // Directory filters are normally only serialized on save. Preserve them when changing views as well.
  const before=active==='all'?viewSearch('all',filters).query:undefined
  return <nav className="ds-navigation" id="ds-navigation" aria-label="Scanner views" data-current={active} data-before={before}>
    {shortcut&&active!=='payouts'&&createPortal(
      <Link to={route('payouts')} label="Open payout analytics"><Mark name="payouts"/>Payout analytics</Link>,shortcut)}
    <div className="ds-tasks">
      {tasks.map(([key,label,question])=><Link key={key} to={route(key)} active={key===active} label={key==='payouts'?label:label+' · '+question}>
        <Mark name={key}/>{key==='payouts'?<span>{label}</span>:<><span className="ds-long">{question}</span><span className="ds-short">{label}</span></>}
      </Link>)}
    </div>
    <div className="ds-browse">
      {browse.map(([key,label])=><Link key={key} to={route(key)} active={key===active}>{label}</Link>)}
      <button type="button" aria-haspopup="dialog" ref={trigger} onClick={()=>showLibrary(true)}><Mark name="saved"/>Saved</button>
    </div>
    {library&&<Library view={active} filters={filters} fit={fit} close={()=>{showLibrary(false);requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}))}}/>}
  </nav>
}

// Only link to a price chart when the exact profiled program has a quote at that size.
// A transfer belongs to a listing, never to a specific plan or an individual trader.
export function planRoutes(p:Program){
  const evidence=payoutFor(p.id)
  const payout:Route|undefined=evidence?{view:'payouts',query:queryFor('payouts',{listing:evidence.brand})}:undefined
  const size=research[p.id].plan.match(/\$[\d.]+[KM]\b/)?.[0]??priceDefaults.size
  const filters={...priceDefaults,market:p.market,size}
  const fees=sizes.includes(size)&&priceMarkets.includes(p.market)&&priceList([p],filters,p.name).complete>0
  const q=new URLSearchParams({view:'prices'})
  updatePriceUrl(q,filters,p.name)
  const price:Route|undefined=fees?{view:'prices',query:q.toString()}:undefined
  return {price,payout,size}
}
export function PlanLinks({p,includeRules=false,hasTransferCard=false}:{p:Program;includeRules?:boolean;hasTransferCard?:boolean}){
  const {price,payout,size}=planRoutes(p)
  return <nav className="ds-links" aria-label={'Explore '+p.name}>
    {includeRules&&<Link to={rulesRoute(p.id)}>Failure rules</Link>}
    {price?<Link to={price}>{size} costs</Link>:<a href={hrefFor(p)}>Plan fees ↗</a>}
    {payout&&!hasTransferCard?<Link to={payout}>Payout evidence</Link>:includeRules?
      <Link to={{view:'rules',query:queryFor('rules',{rulePlan:p.id,ruleType:'pay'})}}>Payout terms</Link>:null}
  </nav>
}

const topics=[['hard','Account failure'],['pause','Pauses & strikes'],['pay','Payouts'],['other','Other rules']] as const
type Section=typeof topics[number][0]
export type RuleSearch={id:string;type:Section}
const byName=[...programs].sort((a,b)=>a.name.localeCompare(b.name))
const normalize=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'')
export function searchPlans(query:string){
  const terms=query.split(/\s+/).map(normalize).filter(Boolean)
  return byName.filter(p=>{
    const text=normalize(p.name+' '+research[p.id].plan+' '+p.market)
    return terms.every(term=>text.includes(term))
  })
}
function PlanPicker({current,choose}:{current?:Program;choose:(id:string)=>void}){
  const [query,search]=useState('')
  const [shown,show]=useState(false)
  const picker=useRef<HTMLDialogElement>(null)
  const entries=shown?searchPlans(query):[]
  function close(){
    picker.current?.close()
    show(false);search('')
  }
  return <div className="ds-picker">
    <span>Firm and plan</span>
    <button type="button" aria-haspopup="dialog" aria-expanded={shown} onClick={()=>{
      show(true);picker.current?.showModal()
      picker.current?.querySelector('input')?.focus()
    }}>
      <strong>{current?current.name+' · '+research[current.id].plan:'Choose a program'}</strong>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
    </button>
    <dialog ref={picker} aria-labelledby="ds-choose" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===picker.current)close()}}>
      <div>
        <header><ScannerHome compact/><h3 id="ds-choose">Choose a plan</h3><button type="button" onClick={close} aria-label="Close plan search">×</button></header>
        <input type="search" aria-label="Find a firm or plan" placeholder="Search by firm, plan or market" value={query} maxLength={100}
          onChange={e=>{search(e.currentTarget.value);const list=picker.current?.querySelector('ul');if(list)list.scrollTop=0}}
          onKeyDown={e=>{if(e.key==='Enter'&&entries.length===1){e.preventDefault();choose(entries[0].id);close()}
            if(e.key==='ArrowDown'){e.preventDefault();picker.current?.querySelector<HTMLButtonElement>('li button')?.focus()}}}/>
        <small role="status">{entries.length===1?'1 plan':entries.length+' plans'}{!entries.length?' · Try a shorter name.':''}</small>
        <ul>{entries.map(p=><li key={p.id}><button type="button" aria-pressed={current?.id===p.id} onClick={()=>{choose(p.id);close()}}>
          <b>{p.name}</b><span>{p.market} · {research[p.id].plan}</span>
        </button></li>)}</ul>
      </div>
    </dialog>
  </div>
}
export function readRules(q:URLSearchParams):RuleSearch{
  const requested=q.get('rulePlan')
  return {id:requested===null?'topstep':programs.find(p=>p.id===requested)?.id??'',
    type:topics.find(([key])=>key===q.get('ruleType'))?.[0]??'hard'}
}
export function syncRules(q:URLSearchParams,current?:RuleSearch){
  q.delete('rulePlan');q.delete('ruleType')
  if(!current)return
  q.set('rulePlan',current.id)
  if(current.type!=='hard')q.set('ruleType',current.type)
}
const headings={hard:'What can fail my account?',pause:'When does trading stop temporarily?',pay:'When can I request a payout?',other:'What else should I check?'}
const match={hard:['hard'],pause:['pause','soft'],pay:['gate'],other:['review']}
const details={
  hard:[['maxLoss','Maximum loss'],['drawdown','Drawdown'],['dailyLoss','Daily loss']],
  pause:[['dailyLoss','Daily loss'],['restrictions','Other restrictions']],
  pay:[['payout','Eligibility'],['payoutLimits','Limits and buffers'],['split','Trader share'],['consistency','Consistency']],
  other:[['holding','Overnight and weekend'],['news','News trading'],['restrictions','Restrictions'],['consistency','Consistency']]
}
export function RuleAnswers({current,update,selected,toggle}:{current:RuleSearch;update:(v:RuleSearch)=>void;selected:string[];toggle:(id:string)=>void}){
  const {id,type}=current
  const p=programs.find(x=>x.id===id)
  const events=rulesFor(id).filter(r=>match[type].includes(r.kind))
  return <section className="ds-rules" aria-label="Plan rules">
    <div className="ds-choice">
      <PlanPicker current={p} choose={id=>update({id,type})}/>
      {p&&<button type="button" aria-pressed={selected.includes(id)} onClick={()=>toggle(id)}>{selected.includes(id)?'✓ Selected':'+ Compare'}</button>}
    </div>
    {!p?<p role="status">This program is unavailable. Choose a listed plan to see its rules.</p>:<>
      <div className="ds-facets" role="group" aria-label="Rule topics">
        {topics.map(([key,label])=><button key={key} type="button" aria-pressed={type===key} onClick={()=>update({id,type:key})}>{label}</button>)}
      </div>
      <div aria-live="polite" aria-atomic="true" className="ds-question"><h2>{headings[type]}</h2><span>{p.name} · {research[id].plan}</span></div>
      {type==='pay'&&<div className="ds-plan-transfers"><FirmTransfers record={payoutFor(id)} link={(query,children,label)=><Link to={{view:'payouts',query}} label={label}>{children}</Link>}/></div>}
      {events.map((r,i)=><article key={id+type+i} className="ds-outcome" data-kind={r.kind}>
        <div><small>{kinds[r.kind]} · {r.stage}</small><h3>{r.trigger}</h3></div>
        <span aria-hidden="true">→</span>
        <div><p>{r.result}</p><a href={r.source} target="_blank" rel="noopener noreferrer">Source · <time dateTime={r.checkedAt}>{dateLabel(r.checkedAt)}</time> ↗</a></div>
      </article>)}
      {!events.length&&<p className="ds-unknown" role="status">No confirmed {type==='hard'?'account failure':type==='pay'?'pass or payout':type==='pause'?'pause or strike':'additional'} consequence on file. Check with the firm before relying on these terms.</p>}
      <dl>{details[type].map(([field,label])=>{
        const m=getMetric(id,field)
        return <div key={field}><dt>{label}</dt><dd>{m?.value||'Unconfirmed'}</dd>
          {m?.source&&<dd><a href={m.source} target="_blank" rel="noopener noreferrer">{dateLabel(reviewed(id,field))} ↗</a></dd>}</div>
      })}</dl>
      <div className="ds-footer"><a href={root+p.companyId+'/#rules-'+id}>Full rules for {p.name} ↗</a><PlanLinks p={p}/></div>
      <p className="ds-note">Terms depend on the plan and stage. A missing rule does not imply permission. Tracked transfers cannot establish a future payout.</p>
    </>}
  </section>
}

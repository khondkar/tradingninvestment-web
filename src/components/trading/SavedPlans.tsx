import {ScannerHome} from './ScannerBar'
import {useEffect,useState,useRef} from 'react'
import {createPortal} from 'react-dom'
import programs from './funded-programs.json'
import {root,hrefFor,sizes,type Program,type Filters,emptyFilters} from './fundedDirectory'
import {research} from './fundedMetrics'
import {usd,type Fit} from './fundedDecisions'
import {ProgramComparison,sections,type ComparisonStart,type CompareSection} from './ProgramComparison'

const storeKey='tni.funded.saved.v1'
const plan=(id:string)=>programs.find(p=>p.id===id)
const sorted=[...programs].sort((a,b)=>a.name.localeCompare(b.name))
const maxSaved=40
type SavedCompare={type:'compare';ids:string[];start:ComparisonStart}
type Item=SavedCompare|{type:'plan';id:string}|{type:'search';query:string;label:string}
const name=(p:Program)=>p.name+' · '+research[p.id].plan
const budgetOK=(s:string)=>s===''||/^(?:\d{1,9}(\.\d{0,2})?|\.\d{1,2})$/.test(s)
const itemKey=(o:Item)=>o.type==='plan'?o.id:o.type==='search'?o.query:JSON.stringify(o)
function allowed(o:Item){
  if(!o||typeof o!=='object')return false
  if(o.type==='search')return typeof o.label==='string'&&typeof o.query==='string'&&o.query.length<=3000
  if(o.type==='plan')return !!plan(o.id)
  if(o.type!=='compare'||!Array.isArray(o.ids)||!o.ids.length||o.ids.length>4||new Set(o.ids).size!==o.ids.length)return false
  const s=o.start
  return !!s&&sections.includes(s.section)&&typeof s.budget==='string'&&budgetOK(s.budget)&&Number.isInteger(s.attempts)&&s.attempts!>=1&&s.attempts!<=6&&
    (s.size===''||sizes.includes(s.size!))&&o.ids.every(id=>{
      const pick=s.selections?.[id]
      return !!plan(id)&&(!pick||(pick.size===''||sizes.includes(pick.size))&&typeof pick.alternate==='boolean'&&(!pick.alternate||id==='topstep'))
    })
}
export function loadItems():Item[]{
  const raw=JSON.parse(localStorage.getItem(storeKey)||'[]')
  if(!Array.isArray(raw))throw Error('Invalid library')
  return raw.filter(allowed).slice(0,maxSaved)
}
function update(o:Item,remove=false){
  try{
    const old=loadItems(),next=old.filter(x=>itemKey(x)!==itemKey(o)||x.type!==o.type)
    if(!remove){
      if(next.length>=maxSaved)return 'Remove a saved item first'
      if(!allowed(o))return 'Check the selections'
      next.unshift(o)
    }
    localStorage.setItem(storeKey,JSON.stringify(next))
    return remove?'Removed':'Saved'
  }catch{return 'Storage unavailable'}
}
export function readDirectory(route:URLSearchParams):Filters{
  const f={...emptyFilters}
  for(const key of Object.keys(f) as (keyof Filters)[]){
    const s=route.get('dir_'+key)
    if(s!==null&&s.length<=200)Object.assign(f,{[key]:typeof f[key]==='boolean'?s==='1':s})
  }
  return f
}
export function syncDirectory(q:URLSearchParams,filters?:Filters){
  for(const key of [...q.keys()])if(key.startsWith('dir_'))q.delete(key)
  if(filters){
    for(const k of Object.keys(emptyFilters) as (keyof Filters)[]){
      if(filters[k]!==emptyFilters[k])q.set('dir_'+k,filters[k]===true?'1':String(filters[k]))
    }
  }
}
export function viewSearch(view:string,filters:Filters,fit?:Fit&{once?:boolean}):Extract<Item,{type:'search'}>{
  const q=new URLSearchParams(typeof location==='undefined'?'':location.search)
  for(const key of ['guide','firm','compare','account'])q.delete(key)
  q.set('view',view)
  syncDirectory(q,view==='all'?filters:undefined)
  q.sort()
  const label=({match:'Find a plan',prices:'Prices',rules:'Rules',reviews:'Firm reviews',payouts:'Payouts',featured:'Featured',deals:'Deals',all:'Programs'} as Record<string,string>)[view]
  const info=view==='match'&&fit?[fit.budget&&budgetOK(fit.budget)?usd(+fit.budget):'Any budget',fit.size||'Any size',fit.nasdaq?'NQ/MNQ':fit.market,fit.eod?'EOD':'',fit.once?'One-time':'',fit.zero?'$0 activation':'',fit.attempts>1?fit.attempts+' tries':'']:[
    filters.query||plan(q.get('rulePlan')||'')?.name||q.get('pick')||q.get('trend')||q.get('offer')||'',q.get('ruleType'),
    view==='all'&&filters.market!=='All'?filters.market:'',view==='all'?filters.size:q.get('size'),
    q.get('period'),q.get('dealStatus'),view==='deals'&&q.get('dealSource')==='priced'?'With prices':'',
    q.get('order'),q.get('sector'),q.get('rank')==='count'?'Transfers':''
  ]
  return {type:'search',query:q.toString(),label:[label,...info].filter(Boolean).join(' · ').slice(0,150)}
}
export function SaveComparison({selection,section,size,attempts,budget,alternate,start,modified}:{selection:Program[];section:CompareSection;size:string;attempts:number;budget:string;alternate:boolean;start:ComparisonStart;modified:boolean}){
  const [message,set]=useState('')
  const data:SavedCompare={type:'compare',ids:selection.map(p=>p.id),start:{section,size,attempts,budget,alternate,period:start.period,
    selections:Object.fromEntries(selection.map(p=>[p.id,{size:size||start.selections?.[p.id]?.size||'',alternate:p.id==='topstep'&&alternate}]))}}
  useEffect(()=>{set('')},[JSON.stringify(data),modified])
  return <button type="button" className="ut-save" disabled={modified} title={modified?'Reset custom costs before saving':'Save these plans, sizes, budget and tab in this browser'} aria-live="polite" onClick={()=>set(update(data))}>{modified?'Custom costs':message||'Save'}</button>
}
function SavedDialog({view,filters,fit,close}:{view:string;filters:Filters;fit?:Parameters<typeof viewSearch>[2];close:()=>void}){
  const [list,setList]=useState<Item[]>([])
  const [msg,report]=useState('')
  const [id,choose]=useState('')
  const [restore,open]=useState<SavedCompare>()
  const ref=useRef<HTMLDialogElement>(null)
  const reload=()=>{try{setList(loadItems())}catch{report('Storage unavailable in this browser.')}}
  useEffect(()=>{
    const d=ref.current!
    reload();d.showModal()
    return ()=>d.close()
  },[])
  const store=(item:Item,remove=false)=>{report(update(item,remove));reload()}
  const current=viewSearch(view,filters,fit)
  return <><dialog ref={ref} className="ut-dialog" aria-labelledby="ut-saved" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="ut-panel">
      <div className="ut-line"><ScannerHome compact/><h2 id="ut-saved">Saved items</h2><button onClick={close} aria-label="Close saved items">Close ×</button></div>
      <p>Saved only in this browser. Reopening a plan uses the prices in the current scanner.</p>
      {fit&&!budgetOK(fit.budget)?<p>Check your budget before saving.</p>:<button onClick={()=>store(current)}>Save this search and its filters</button>}
      <label>Favorite plan<select value={id} onChange={e=>choose(e.target.value)}><option value="">Choose a firm and plan</option>
        {sorted.map(p=><option key={p.id} value={p.id}>{name(p)}</option>)}</select></label>
      {id&&<button onClick={()=>{store({type:'plan',id});choose('')}}>Save {plan(id)!.name}</button>}
      <p role="status">{msg}</p>
      {!list.length&&<p>Save a comparison from the Compare window. Your favorites, searches and comparisons will appear here.</p>}
      {list.map((item,i)=><div className="ut-line" key={i}><div>
        {item.type==='plan'?<a href={hrefFor(plan(item.id)!)}>{name(plan(item.id)!)} ↗</a>:item.type==='search'?<a href={root+'?'+new URLSearchParams(item.query)}>{item.label} →</a>:
          <button onClick={()=>open(item)}>{item.ids.map(i=>plan(i)!.name).join(' vs ')} · {item.start.section} →</button>}
        {item.type==='compare'&&<p>{[item.start.size,item.start.budget&&usd(+item.start.budget),item.start.attempts===1?'1 try':item.start.attempts+' tries'].filter(Boolean).join(' · ')}</p>}
      </div><button onClick={()=>store(item,true)} aria-label={'Remove saved item '+(i+1)}>Remove</button></div>)}
    </div>
  </dialog>
  {restore&&<ProgramComparison chosen={restore.ids.map(i=>plan(i)!)} start={restore.start} change={ids=>open({...restore,ids})} close={()=>open(undefined)}/>}</>
}
export function Library(props:Parameters<typeof SavedDialog>[0]){
  return createPortal(<SavedDialog {...props}/>,document.querySelector('#tni-fund-study .etfApp')!)
}

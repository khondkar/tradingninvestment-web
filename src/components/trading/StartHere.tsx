import {ScannerHome} from './ScannerBar'
import {useEffect,useRef,useState} from 'react'
import programs from './funded-programs.json'
import {dateLabel,latest,reviewed} from './fundedDirectory'
import {getMetric,research} from './fundedMetrics'
import {rulesFor,kinds} from './fundedRules'
import {defaultFit,shortlist,costNote,usd} from './fundedDecisions'
import {ReviewFlag} from './FundedDecisions.tsx'

// Named $50K futures examples only. Never silently attach the rules for one size to another.
const scope=programs.filter(p=>/\$50K\b/.test(research[p.id].plan))
const priced=shortlist(scope,{...defaultFit,budget:''})
const plans=priced.eligible.filter(x=>!x.cost.alternate)
const find=(id:string)=>plans.find(x=>x.p.id===id)
type Row=typeof plans[number]
const views=['Costs','Failure rules','Payouts'] as const
type View=typeof views[number]
type State={budget:string;view:View;selected:string[];pair:boolean;expanded:string}
const seed:State={budget:'',view:'Costs',selected:[],pair:false,expanded:''}
const example=['topstep','tradeify']
const knownBudget=(str:string)=>/^\d{0,6}(\.\d{0,2})?$/.test(str)&&str!=='.'
const match=(x:Row,budget:string)=>budget===''||x.total<=Number(budget)
const fromHash=():State|null=>{
  if(typeof location==='undefined'||!location.hash.startsWith('#futures?'))return null
  const q=new URLSearchParams(location.hash.slice(9))
  const amount=q.get('budget')??''
  const budget=knownBudget(amount)?amount:''
  const selected=Array.from(new Set((q.get('plans')??'').split(',').filter(id=>{
    const item=find(id)
    return item&&match(item,budget)
  }))).slice(0,2)
  return {budget,selected,view:views.find(t=>t===q.get('view'))??'Costs',pair:q.get('compare')==='1'&&selected.length===2,expanded:q.get('open')??''}
}
function address(s:State){
  const q=new URLSearchParams()
  if(s.budget)q.set('budget',s.budget)
  if(s.view!=='Costs')q.set('view',s.view)
  if(s.selected.length)q.set('plans',s.selected.join(','))
  if(s.pair)q.set('compare','1')
  if(s.expanded)q.set('open',s.expanded)
  return '#futures?'+q.toString()
}
function Icon({name}:{name:string}){
  const paths:Record<string,string>={
    cost:'M4 6h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6c0-1 .6-1.6 2-2l12-2v4 M21 11h-6v4h6 M17.5 13h.1',
    compare:'M3 5h7v14H3z M14 5h7v14h-7z',
    rule:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6z M8.5 11.5l2.5 2.6L16 9',
    back:'M20 12H4m7-7-7 7 7 7',x:'m6 6 12 12M18 6 6 18',check:'M4 12l5 5 11-11',plus:'M4 12h16M12 4v16'
  }
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden="true"><path d={paths[name]}/></svg>
}
function Source({id,field,label}:{id:string;field:string;label:string}){
  const m=getMetric(id,field)
  if(!m?.source)return null
  return <a href={m.source} target="_blank" rel="noopener noreferrer">{label} · {dateLabel(reviewed(id,field))} ↗</a>
}
function Terms({id,view,full=true}:{id:string;view:View;full?:boolean}){
  if(view==='Failure rules'){
    const breaches=rulesFor(id).filter(r=>r.kind==='hard')
    if(!breaches.length)return <p>Failure rules need confirmation.</p>
    return <>{breaches.slice(0,full?undefined:1).map((r,i)=><div className="nx-term" key={i}>
      <small>{kinds[r.kind]} · {r.stage}</small><strong>{r.trigger}</strong>
      {full&&<><p>{r.result}</p><a href={r.source} target="_blank" rel="noopener noreferrer">Rule · {dateLabel(r.checkedAt)} ↗</a></>}
    </div>)}</>
  }
  const fields=view==='Payouts'?[['payout','Eligibility'],['payoutLimits','Limits'],['split','Trader share']]:[['drawdown','Drawdown'],['maxLoss','Maximum loss'],['target','Profit target']]
  return <>{fields.slice(0,full?undefined:1).map(([key,label])=>
    <div className="nx-term" key={key}><small>{label}</small><p>{getMetric(id,key)?.value||'Unconfirmed'}</p>
      {full&&<Source id={id} field={key} label="Source"/>}</div>)}</>
}
function Breakdown({row,max}:{row:Row;max:number}){
  const {cost}=row
  return <div className="nx-money">
    <div className="nx-bar" aria-hidden="true"><i style={{width:100*cost.fee/max+'%'}}/><i style={{width:100*cost.activation/max+'%'}}/></div>
    <p>{usd(cost.fee)} {cost.monthly?'first month':'entry'} + {usd(cost.activation)} activation</p>
    {costNote(cost)&&<p>{costNote(cost)}</p>}
  </div>
}
function Sources({id}:{id:string}){
  return <div className="nx-sources"><Source id={id} field="fee" label="Entry"/><Source id={id} field="activation" label="Activation"/><ReviewFlag id={id}/></div>
}
function Method(){
  return <details className="nx-method"><summary>Which plans and fees count?</summary>
    <p>{plans.length} named $50K futures plans have a comparable USD entry and activation price. We use the profiled fee option only. Alternate fees and other account sizes are available in the full scanner.</p>
    <p>Each total assumes passing on the first try with one purchase or one month of fees, plus upfront activation. It excludes renewals, resets, add-ons, discounts, trading costs, taxes and deductions from withdrawals. A lower fee does not establish eligibility or payout reliability.</p>
    <p>Directory update · {dateLabel(latest)}. Sources have individual review dates. Check the firm’s latest terms before paying.</p></details>
}
export function StartHere(){
  const [s,set]=useState<State|null>(fromHash)
  const sheet=useRef<HTMLDialogElement>(null)
  const body=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement|null>(null)
  const top=useRef(0)
  const last=useRef<State|null>(null)
  const freshPair=useRef(false)
  const opened=!!s
  const pair=!!s?.pair
  useEffect(()=>{if(s)last.current=s},[s])
  useEffect(()=>{
    const sync=()=>{
      const state=fromHash()
      const prev=last.current
      if(state&&!state.pair&&prev?.pair&&prev.budget===state.budget){
        state.selected=freshPair.current?[]:prev.selected
        if(freshPair.current)state.expanded=''
        freshPair.current=false
        last.current=state
        history.replaceState(history.state,'',address(state))
      }
      set(state)
    }
    window.addEventListener('popstate',sync)
    window.addEventListener('hashchange',sync)
    return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync)}
  },[])
  useEffect(()=>{
    if(!opened)return
    const d=sheet.current!
    d.showModal()
    return ()=>{d.close();trigger.current?.focus({preventScroll:true})}
  },[opened])
  useEffect(()=>{
    if(!opened)return
    const pane=body.current!
    pane.scrollTop=pair?0:top.current
    pane.querySelector('h2')?.focus({preventScroll:true})
  },[opened,pair])
  const save=(next:State|null,push=false)=>{
    const url=next?address(next):location.pathname+location.search
    const depth=history.state?.navDepth??0
    if(push)history.pushState({...history.state,navFrom:s&&!s.pair?'list':'',navDepth:depth+1},'',url)
    else history.replaceState({...history.state,navDepth:next?depth:0},'',url)
    set(next)
  }
  const launch=(btn:HTMLButtonElement,changes:Partial<State>)=>{
    trigger.current=btn
    if(changes!==last.current)top.current=0
    save({...seed,...changes},true)
  }
  const reset=()=>{
    const n=history.state?.navDepth
    if(n===1&&history.state?.navFrom==='list'&&pair){
      window.addEventListener('popstate',()=>save(null),{once:true})
      history.back()
    }else if(n===1||n===2)history.go(-n)
    else save(null)
  }
  const prompts=<details className="ds-examples"><summary>$50K examples</summary><div className="nx-launch" role="group" aria-label="Explore $50K futures plans">
    <span>$50K futures{last.current&&<button onClick={e=>launch(e.currentTarget,last.current!)}>Resume {last.current.pair?'comparison':'list'} →</button>}</span>
    <button onClick={e=>launch(e.currentTarget,{budget:'200'})}><Icon name="cost"/>What fits $200?</button>
    <button onClick={e=>launch(e.currentTarget,{selected:example,pair:true})}><Icon name="compare"/>Compare plans</button>
    <button onClick={e=>launch(e.currentTarget,{view:'Failure rules'})}><Icon name="rule"/>What can fail me?</button>
  </div></details>
  if(!s)return prompts
  const results=plans.filter(x=>match(x,s.budget))
  const chosen=s.selected.map(id=>find(id)!)
  const update=(changes:Partial<State>)=>save({...s,...changes})
  const choose=(id:string)=>{
    const ids=s.selected.includes(id)?s.selected.filter(k=>k!==id):[...s.selected,id]
    if(ids.length<=2)update({selected:ids})
  }
  const limits=(budget:string)=>{
    if(!knownBudget(budget))return
    update({budget,selected:s.selected.filter(id=>match(find(id)!,budget)),expanded:''})
  }
  const compare=()=>{
    top.current=body.current!.scrollTop
    save({...s,pair:true},true)
  }
  const returnList=()=>{
    if(history.state?.navFrom==='list')history.back()
    else update({pair:false})
  }
  const newPair=()=>{
    top.current=0
    if(history.state?.navFrom==='list'){freshPair.current=true;history.back()}
    else update({pair:false,selected:[],expanded:''})
  }
  const changeView=(view:View)=>{
    update({view,expanded:''})
    body.current!.scrollTop=0
  }
  const max=Math.max(1,...(pair?chosen:results).map(r=>r.total))
  const gap=pair?Math.round(100*Math.abs(chosen[0].total-chosen[1].total))/100:0
  const cheaper=pair&&chosen[0].total<chosen[1].total?chosen[0]:chosen[1]
  const heading=pair?s.view==='Costs'?(gap?<>{cheaper.p.name} costs <em>{usd(gap)} less</em> on the first try.</>:'Both plans cost the same on the first try.'):s.view==='Failure rules'?'What could end each account?':'When can you request a payout?':
    s.view==='Costs'?'What fits my budget?':s.view==='Failure rules'?'What can fail my account?':'When can I get paid?'
  const nextView=views[(views.indexOf(s.view)+1)%views.length]
  return <>{prompts}<dialog className="nx-sheet" ref={sheet} aria-label="$50K futures plan explorer" onCancel={e=>{e.preventDefault();pair?returnList():reset()}}>
    <div className="nx-shell">
      <header><button onClick={pair?returnList:reset}><Icon name="back"/>{pair?'Back to plans':'Back to scanner'}</button>
        <span>$50K futures</span><ScannerHome compact/><button aria-label="Close and return to scanner" onClick={reset}><Icon name="x"/></button></header>
      <div className="nx-body" ref={body} onScroll={e=>{if(!pair)top.current=e.currentTarget.scrollTop}}>
        <h2 tabIndex={-1}>{heading}</h2>
        {pair?<p className="nx-hint">{s.selected.join(',')===example.join(',')&&history.state?.navFrom!=='list'?'Example pair · ':''}Same account size. {s.view==='Costs'?'One entry payment plus upfront activation.':'Terms apply to the named plans. Confirm the latest rules with each firm.'}</p>:
        <div className="nx-settings">
          <label>Max cost <span>$<input aria-label="Maximum cost in USD" type="text" inputMode="decimal" placeholder="Any" value={s.budget} onChange={e=>limits(e.target.value.replace(/[$,]/g,''))}/></span></label>
          <button aria-pressed={!s.budget} onClick={()=>limits('')}>Any budget</button>
          <span role="status">{results.length} of {plans.length} plans</span>
        </div>}
        <div className="nx-tabs" role="group" aria-label="Review the same plans">{views.map(v=><button key={v} aria-pressed={v===s.view} onClick={()=>changeView(v)}>{v}</button>)}</div>
        {s.view==='Costs'?<div className="nx-key"><span>Entry</span><span>Activation</span><small>First try · USD</small></div>:<p className="nx-hint">{s.view==='Failure rules'?'Recorded hard breaches only. Missing terms need confirmation.':'Review payout conditions before comparing profit shares.'}</p>}
        {pair?<div className="nx-pair">{chosen.map((r,i)=><article key={r.p.id}>
          <label><select aria-label={'Change plan '+(i+1)} value={r.p.id} onChange={e=>update({selected:s.selected.map((id,k)=>i===k?e.target.value:id)})}>
            {results.filter(t=>t.p.id===r.p.id||!s.selected.includes(t.p.id)).map(t=><option value={t.p.id} key={t.p.id}>{t.p.name}</option>)}
          </select></label>
          <p className="nx-plan">{research[r.p.id].plan}</p>
          {s.view==='Costs'?<><b className="nx-total">{usd(r.total)}</b><Breakdown row={r} max={max}/><Sources id={r.p.id}/></>:<Terms view={s.view} id={r.p.id}/>}
        </article>)}</div>:
        <div className="nx-list">
          {!results.length&&<div className="nx-empty"><strong>No listed plan fits this amount.</strong>{plans.length>0&&<button onClick={()=>limits(String(plans[0].total))}>See the lowest recorded total · {usd(plans[0].total)}</button>}</div>}
          {results.map(r=>{
            const id=r.p.id,checked=s.selected.includes(id),expanded=s.expanded===id
            return <article key={id} data-picked={checked}>
              <button className="nx-pick" disabled={!checked&&chosen.length===2} aria-label={'Select '+r.p.name+' for comparison'} aria-pressed={checked} onClick={()=>choose(id)}><Icon name={checked?'check':'plus'}/></button>
              <button className="nx-name" aria-expanded={expanded} onClick={()=>update({expanded:expanded?'':id})}><b>{r.p.name}</b><span>{research[id].plan}</span><small>{expanded?'Hide details −':'Details +'}</small></button>
              <div className="nx-info">{s.view==='Costs'?<Breakdown row={r} max={max}/>:<Terms id={id} view={s.view} full={expanded}/>}</div>
              <b className="nx-price">{usd(r.total)}{s.view!=='Costs'&&<small>first try</small>}</b>
              {expanded&&<div className="nx-full">{s.view==='Costs'?<Terms id={id} view={s.view}/>:<Breakdown row={r} max={max}/>}<Sources id={id}/></div>}
            </article>
          })}
        </div>}
        <Method/>
      </div>
      {pair?<footer><button onClick={newPair}>New pair</button><button className="nx-primary" onClick={()=>changeView(nextView)}>{nextView==='Failure rules'?'Check failure rules':nextView==='Costs'?'Compare costs':'Check payouts'} →</button></footer>:
      <footer><div className="nx-picked" role="status">{chosen.length===0?'Select two plans to compare':chosen.map(r=><button key={r.p.id} onClick={()=>choose(r.p.id)} aria-label={'Remove '+r.p.name}><span>{r.p.name}</span> ×</button>)}</div>
        <button className="nx-primary" disabled={chosen.length!==2} onClick={compare}>Compare {chosen.length}/2 →</button></footer>}
    </div>
  </dialog></>
}

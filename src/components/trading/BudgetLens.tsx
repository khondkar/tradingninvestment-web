import {ScannerHome} from './ScannerBar'
import {useEffect,useRef,useState,useMemo,type ComponentProps,type CSSProperties} from 'react'
import {defaultFit,shortlist,priceGap,usd,costNote,type Fit} from './fundedDecisions'
import {Cite,QuoteSources,ReviewFlag,labelFor,type Finder} from './FundedDecisions.tsx'
import {dateLabel,differentSize,firmCount,hrefFor,reviewed,sizes,value,type Program} from './fundedDirectory'
import {research,getMetric} from './fundedMetrics'
import {Reviews} from './FundedReviews'
import {activationFor} from './fundedRules'
import {Matches,MatchPrompt,type Preferences} from './PlanMatch'

type Props=ComponentProps<typeof Finder>
type Choice=ReturnType<typeof shortlist>['eligible'][number]
const tries=[1,2,3]
const markets=['Futures','Forex/CFD','Crypto']
const nItems=(n:number,s:string)=>n+' '+s+(n===1?'':'s')
const attempt=(n:number)=>n===1?'1 try':n+' tries'
const keyOf=({p,cost}:Choice)=>p.id+'-'+cost.size+(cost.alternate?'-alt':'')
const valid=(s:string)=>s===''||/^(?:\d{1,9}(?:\.\d{0,2})?|\.\d{1,2})$/.test(s)
const facts=(r:Choice)=>r.cost.alternate?['activationOption','billing']:['fee','activation','billing']
const cents=(n:number)=>Math.round(n*100)
const colors=['#037e6b','#355eac','#8051a8']
const columns=(count:number,max:number)=>Math.max(1,Math.ceil(count/Math.max(1,Math.ceil(count/max))))
export function readBudget(p:URLSearchParams):Preferences{
  const budget=p.get('budget')??defaultFit.budget
  const raw=(p.get('size')||'').replace(/^\$/,'').toUpperCase()
  const size=raw==='ANY'?'':sizes.includes('$'+raw)?'$'+raw:defaultFit.size
  const market=p.get('market')??defaultFit.market,nasdaq=p.get('nq')==='1'
  return {budget:budget==='any'?'':valid(budget)?budget:defaultFit.budget,size,nasdaq,
    market:nasdaq?'Futures':market==='any'?'':markets.includes(market)?market:defaultFit.market,
    attempts:tries.includes(Number(p.get('tries')))?Number(p.get('tries')):1,
    eod:p.get('eod')==='1',zero:p.get('zero')==='1',...(p.get('once')==='1'?{once:true}:{})}
}
export function syncBudget(p:URLSearchParams,f?:Preferences){
  for(const k of ['budget','size','market','tries','eod','zero','nq','once'])p.delete(k)
  if(!f)return
  p.set('view','match')
  if(f.budget!==defaultFit.budget&&valid(f.budget))p.set('budget',f.budget||'any')
  if(f.size!==defaultFit.size)p.set('size',f.size.slice(1)||'any')
  if(f.market!==defaultFit.market)p.set('market',f.market||'any')
  if(f.attempts!==1)p.set('tries',String(f.attempts))
  if(f.nasdaq)p.set('nq','1')
  if(f.zero)p.set('zero','1')
  if(f.eod)p.set('eod','1')
  if(f.once)p.set('once','1')
}
export function evaluateBudget(rows:Program[],fit:Preferences){
  const {eligible,unpriced}=shortlist(rows,{...fit,budget:'',attempts:1})
  const all=fit.once?eligible.filter(r=>!r.cost.monthly):eligible
  const cap=fit.budget===''?Infinity:cents(Number(fit.budget))
  const scenarios=tries.map(n=>{
    const ordered=all.map(x=>({...x,total:x.cost.totals[n-1]})).sort((a,b)=>a.total-b.total)
    const inside=ordered.filter(x=>cents(x.total)<=cap)
    return {n,ordered,inside,next:ordered[inside.length],min:ordered[0]?.total,firms:firmCount(inside.map(x=>x.p))}
  })
  const active=scenarios[fit.attempts-1]
  const highest=Math.max(1,...all.map(x=>x.cost.totals[2]))
  const scale=highest<=300?50:highest<=1500?100:500
  const ceiling=Math.max(300,Math.ceil(highest/scale)*scale)
  return {all,scenarios,active,unpriced,ceiling}
}
type Study=ReturnType<typeof evaluateBudget>
const within=(r:Choice,n:number,f:Fit)=>!f.budget||cents(r.cost.totals[n-1])<=cents(+f.budget)
const priceRange=(rows:Choice[])=>{
  if(!rows.length)return ''
  return usd(rows[0].total)+(rows[0].total!==rows.at(-1)!.total?' to '+usd(rows.at(-1)!.total):'')
}
export function budgetExample(rows:Program[]){
  const inputs={view:'match',market:'Futures',budget:'200',size:'50K',tries:'2'}
  const fit=readBudget(new URLSearchParams(inputs))
  const study=evaluateBudget(rows,fit)
  return {inputs,result:summary(fit,study).headline}
}
function summary(f:Fit,s:Study){
  const {inside,firms,min}=s.active
  if(!s.all.length)return {headline:'No complete prices',line:'Try another account size or remove a filter.'}
  if(!inside.length)return {headline:'No options within '+usd(+f.budget),line:'The lowest total for '+attempt(f.attempts)+' is '+usd(min)+', '+usd((cents(min)-cents(+f.budget))/100)+' above your budget.'}
  const options=nItems(inside.length,'option')
  return {headline:options+(f.budget?' within '+usd(+f.budget):' with known prices'),
    line:nItems(firms,'firm')+' · '+priceRange(inside)+' at list price, including activation'}
}
function budgetCSV(study:Study,f:Fit){
  const labels=['Firm','Plan','Market','Account size','Budget USD','Entry per try USD','Monthly','Upfront activation USD','Deferred fee USD','1 try USD','2 tries USD','3 tries USD','Selected tries','Selected total USD','Within budget','Notes','Fee date','Fee URL','Activation date','Activation URL']
  const rows=study.active.ordered.map(r=>{
    const {p,cost:c}=r,key=c.alternate?'activationOption':'fee',other=c.alternate?'activationOption':'activation'
    return [p.name,labelFor(p,c),p.market,c.size,f.budget,c.fee,c.monthly,c.activation,c.deferred,...c.totals,f.attempts,r.total,within(r,f.attempts,f),costNote(c),reviewed(p.id,key),getMetric(p.id,key)?.source,reviewed(p.id,other),getMetric(p.id,other)?.source]
  })
  return [labels,...rows].map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
}
function dates(study:Study){
  const dates=study.all.flatMap(r=>facts(r).filter(k=>getMetric(r.p.id,k)).map(k=>reviewed(r.p.id,k))).sort()
  return dates.length?'Price checks · '+dateLabel(dates[0])+(dates[0]===dates.at(-1)?'':' – '+dateLabel(dates.at(-1)!)):''
}
function description(f:Preferences){
  return [f.size||'All sizes',f.market||'All markets',f.zero?'No activation fee':'',f.eod?'End-of-day drawdown':'',f.nasdaq?'NQ / MNQ':'',f.once?'One-time entry':''].filter(Boolean).join(' · ')
}
async function capture(s:Study,f:Fit){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')!
  const cols=columns(s.all.length,35),rows=Math.ceil(s.all.length/cols)
  const pitch=Math.min(33,744/cols),rowHeight=Math.max(116,rows*pitch+44)
  const height=512+3*rowHeight
  canvas.width=2400;canvas.height=height*2;c.scale(2,2)
  const ink='#10273a',teal='#006b5e',sub='#4d6579'
  c.fillStyle='#fff';c.fillRect(0,0,1200,height)
  function label(text:string,x:number,y:number,size:number,color=ink,weight=600,align:CanvasTextAlign='left',max=1090){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px Arial, sans-serif';c.fillText(text,x,y,max)
  }
  const line=(y:number)=>{c.fillStyle='#dce6ea';c.fillRect(54,y,1092,1)}
  const {headline,line:deck}=summary(f,s)
  label('BUDGET FINDER',54,58,22,teal,700)
  label(description(f),1146,58,22,sub,600,'right',840)
  label(headline+' · '+attempt(f.attempts),54,137,50,ink,700)
  label(deck,54,188,26,sub,500)
  label('The same dot tracks one option across all three rows. Filled dots fit the budget.',54,254,22,sub,500)
  label('Options',54,309,20,sub)
  label('Lowest total',1146,309,20,sub,600,'right')
  s.scenarios.forEach(({n,inside,min},i)=>{
    const y=327+i*rowHeight,cy=y+rowHeight/2
    if(n===f.attempts){c.fillStyle='#f0f5f7';c.beginPath();c.roundRect(38,y,1124,rowHeight,16);c.fill()}
    else line(y)
    label(attempt(n),54,cy-13,22,sub,600)
    label(String(inside.length)+' / '+s.all.length,54,cy+30,36,colors[i],700)
    s.all.forEach((r,j)=>{
      const x=598+(j%cols-(cols-1)/2)*pitch,py=cy+(Math.floor(j/cols)-(rows-1)/2)*pitch
      c.beginPath();c.arc(x,py,pitch*.365,0,Math.PI*2)
      if(within(r,n,f)){c.fillStyle=colors[i];c.fill()}else{c.lineWidth=2;c.strokeStyle='#b4c6d2';c.stroke()}
    })
    label(usd(min),1146,cy+10,30,ink,700,'right',165)
  })
  line(height-185)
  label('One purchase or subscription payment per try, then one activation after passing.',54,height-138,23,sub,500)
  label('Excludes renewals, resets, discounts, add-ons, taxes and fees charged at payout.',54,height-103,21,sub,500)
  const logo=new Image();logo.src='/favicon.svg';await logo.decode()
  c.drawImage(logo,54,height-71,38,38);label('TradingNInvestment',106,height-43,23,ink,700)
  label(dates(s),1146,height-43,20,sub,500,'right',728)
  return canvas.toDataURL('image/png')
}
function ExportBudget({s,f}:{s:Study;f:Fit}){
  const [img,setImg]=useState(''),[error,fail]=useState(false),[href,setHref]=useState('')
  const modal=useRef<HTMLDialogElement>(null)
  const csv=useMemo(()=>budgetCSV(s,f),[s,f])
  useEffect(()=>{
    const link=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}))
    setHref(link);return ()=>URL.revokeObjectURL(link)
  },[csv])
  async function preview(){
    fail(false);modal.current?.showModal()
    try{const url=await capture(s,f);if(modal.current?.open)setImg(url)}catch{fail(true)}
  }
  return <div className="bf-export"><button onClick={preview} aria-label="Preview budget chart as PNG">↓ PNG</button>
    <a href={href} download="budget-options.csv" aria-label="Download cost comparisons as CSV">↓ CSV</a>
    <dialog className="bf-modal" aria-label="Budget chart preview" ref={modal} onClose={()=>setImg('')} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <div><div className="bf-tools"><ScannerHome compact/><button onClick={()=>modal.current?.close()}>← Back</button>{img&&<a href={img} download="budget-finder.png">Save PNG ↓</a>}</div>
        {img?<img src={img} alt={summary(f,s).headline+' for '+attempt(f.attempts)}/>:<p>{error?'Unable to draw this chart. The CSV is still available.':'Preparing chart…'}</p>}</div>
    </dialog></div>
}
type Update=(patch:Partial<Preferences>)=>void
function BudgetGraphic({s,f,change}:{s:Study;f:Fit;change:Update}){
  const [peek,hover]=useState<number>()
  const current=peek==null?undefined:s.all[peek]
  const {headline,line}=summary(f,s),next=s.active.next
  const cols=columns(s.all.length,35),mobile=columns(s.all.length,16)
  return <div className="bf-chart">
    <div className="bf-caption">
      <div role="status"><h2>{headline}</h2><p>{line}</p></div>
      {next&&<button className="bf-next" onClick={()=>change({budget:String(next.total)})}>Try {usd(next.total)} →</button>}
    </div>
    <div className="bf-axis">
      <span>Options</span><span>{current?current.p.name+' · '+labelFor(current.p,current.cost):'One dot per option. Filled dots fit your budget.'}</span>
      <span>{current?'Plan cost':'Lowest total'}</span>
    </div>
    <div className="bf-bands" role="group" aria-label="Choose how many tries to budget for" onPointerLeave={()=>hover(undefined)}>
      {s.scenarios.map(({n,inside,min})=>{
        const active=f.attempts===n
        return <button key={n} type="button" className="bf-band" aria-pressed={active} onFocus={()=>hover(undefined)} onClick={()=>change({attempts:n})}
          style={{'--accent':colors[n-1]} as CSSProperties} aria-label={attempt(n)+', '+inside.length+' of '+s.all.length+' fit, minimum '+usd(min)}>
          <span className="bf-try">{attempt(n)} <b>{inside.length} <small>/ {s.all.length}</small></b></span>
          <span className="bf-dots" aria-hidden="true" onPointerLeave={()=>hover(undefined)}
            style={{'--cols':cols,'--narrow':mobile} as CSSProperties}>
            {s.all.map((item,i)=><span key={keyOf(item)} data-hit={within(item,n,f)} data-peek={i===peek}
              onPointerEnter={e=>{if(e.pointerType==='mouse')hover(i)}}><i/></span>)}
          </span>
          <span className="bf-min">{usd(current?current.cost.totals[n-1]:min)}</span>
        </button>
      })}
    </div>
    <p className="bf-note">Choose a row to see matching plans. Each try costs one entry payment. Activation is charged once after passing. Discounts and resets are excluded.</p>
  </div>
}

function OptionRow({r,f,selected,picks,toggle}:{r:Choice;f:Fit}&Pick<Props,'selected'|'picks'|'toggle'>){
  const {p,cost:c,total}=r
  const picked=selected.includes(p.id)&&picks[p.id]?.size===c.size&&picks[p.id]?.alternate===c.alternate
  const rest=f.budget===''?null:(cents(+f.budget)-cents(total))/100
  const note=[costNote(c),p.id==='the-trading-pit'?'The USD list price includes $129 activation. Check whether the $0 offer applies.':p.id==='funded-family-one'?'TruTik list price. Other platforms can differ.':p.id==='funded-futures-network'?'STEADY list price from the firm. A directory quotes $5 more. Check your platform.':''].filter(Boolean).join(' ')
  const sameTier=!differentSize(research[p.id].plan,c.size)
  const before=cents(c.fee)*f.attempts/100
  return <article className="bf-offer">
    <div className="bf-row">
      <div><h4>{p.name}</h4><small>{labelFor(p,c)}</small></div>
      <span className="bf-part"><small>Entry</small>{usd(before)}{f.attempts>1&&<small>{f.attempts} × {usd(c.fee)}</small>}</span>
      <span className="bf-part"><small>Activation</small>{usd(c.activation)}</span>
      <div className="bf-price"><b>{usd(total)}</b><small>{rest===null?'Total':rest===0?'Exact budget':usd(rest)+' left'}</small></div>
      <button aria-pressed={picked} onClick={()=>toggle(p.id,{size:c.size,alternate:c.alternate})}>{picked?'✓ Selected':selected.includes(p.id)?'Use this option':'+ Compare'}</button>
    </div>
    {sameTier&&<p className="bf-risk">{[value(p.id,'target')&&'Target '+value(p.id,'target'),value(p.id,'maxLoss')&&'Loss limit '+value(p.id,'maxLoss')].filter(Boolean).join(' · ')}</p>}
    {note&&<p className="bf-warning">{note}</p>}
    <details className="bf-terms" id={'bf-'+keyOf(r)}>
      <summary><span className="bf-math">{usd(c.fee)} × {f.attempts} + {usd(c.activation)} activation</span><span>Fees, rules &amp; sources</span></summary>
      <p><b>{usd(c.fee)} × {f.attempts} + {usd(c.activation)} = {usd(total)}.</b> {c.monthly?'One subscription payment per try. '+(c.renewal===null?'Renewal price unconfirmed.':'Each extra month adds '+usd(c.renewal)+'.'):'One new evaluation per try. Paid resets may cost less.'}</p>
      {!sameTier?<p>This quote covers {c.size}. The rules in our profile cover {research[p.id].plan}.</p>:<>
        <p><b>Drawdown</b> · {value(p.id,'drawdown')||'Unconfirmed'}</p>
        {value(p.id,'dailyLoss')&&<p><b>Daily limit</b> · {value(p.id,'dailyLoss')}</p>}
        <p><b>Payout</b> · {value(p.id,'payout')||'Unconfirmed'}</p>
      </>}
      <Reviews p={p}/><ReviewFlag id={p.id}/><QuoteSources p={p} cost={c}/>
      {f.nasdaq&&<Cite id={p.id} field="instruments" label="NQ / MNQ"/>}
      <a href={hrefFor(p)}>All rules for {p.name} →</a>
    </details>
  </article>
}

export function BudgetLens({rows,fit:f,setFit,selected,toggle,exit,more,show,picks,ownSearch=true}:Props & {fit:Preferences;ownSearch?:boolean}){
  const change:Update=patch=>{show(false);setFit({...f,...patch})}
  const s=useMemo(()=>evaluateBudget(rows,f),[rows,f])
  const {all,active,unpriced}=s,limit=f.budget===''?s.ceiling:Number(f.budget)
  const isValid=valid(f.budget)
  const sliderMax=Math.max(s.ceiling,isValid?Math.ceil(limit):0)
  const available=f.size&&!sizes.includes(f.size)?[f.size,...sizes]:sizes
  const [resetID,reset]=useState(0)
  const [rules,setRules]=useState(false)
  const terms=[f.zero?'$0 activation':'',f.once?'One-time entry':'',f.eod?'EOD':'',f.nasdaq?'NQ/MNQ':''].filter(Boolean)
  return <><section className="bf-study" aria-label="Budget finder">
    <div className="bf-head">
      <h3>Find a plan</h3>
      <div className="bf-head-actions"><button onClick={()=>{show(false);setFit(defaultFit);reset(n=>n+1);setRules(false)}}>Reset</button>
        {isValid&&all.length>0&&<ExportBudget s={s} f={f}/>}</div>
    </div>
    {ownSearch&&<MatchPrompt key={resetID} apply={next=>{show(false);setFit(next)}}/>}
    <div className="bf-form">
      <div className="bf-amount">
        <label htmlFor="bf-limit">Your budget</label>
        <span className="bf-input"><span>$</span><input id="bf-limit" type="text" inputMode="decimal" value={f.budget} placeholder="Any" maxLength={14}
          aria-invalid={!isValid} onChange={e=>change({budget:e.target.value.trim().replace(/^\$/,'').replace(/(\d),(?=\d{3}\b)/g,'$1')})}/></span>
        <input type="range" min={0} max={sliderMax} step="1" value={isValid?limit:0} aria-label="Adjust total budget in dollars"
          aria-valuetext={isValid&&f.budget!==''?usd(+f.budget):'Any budget'} style={{'--pos':(isValid?limit/sliderMax*100:0)+'%'} as CSSProperties}
          onChange={e=>change({budget:String(Math.round(Number(e.target.value)))})}/>
      </div>
      <label>Account size<select value={f.size} onChange={e=>change({size:e.target.value})}><option value="">Any size</option>{available.map(size=><option key={size}>{size}</option>)}</select></label>
      <label>Market<select value={f.market} onChange={e=>change({market:e.target.value,nasdaq:false})}><option value="">Any market</option>{markets.map(m=><option key={m}>{m}</option>)}</select></label>
      <label>Tries<select value={f.attempts} onChange={e=>change({attempts:Number(e.target.value)})}>{tries.map(n=><option value={n} key={n}>{n}</option>)}</select></label>
    </div>
    <button type="button" className="pm-rules" aria-expanded={rules} onClick={()=>setRules(!rules)}>
      <b>Rules</b><span>{terms.length?terms.join(' · '):'Activation fee, billing, drawdown & Nasdaq'}</span><i aria-hidden="true">{rules?'−':'+'}</i>
    </button>
    {rules&&<div className="bf-toggles">
      <label><input type="checkbox" checked={f.zero} onChange={e=>change({zero:e.target.checked})}/> No activation fee</label>
      <label><input type="checkbox" checked={!!f.once} onChange={e=>change({once:e.target.checked})}/> One-time entry</label>
      <label><input type="checkbox" checked={f.eod} onChange={e=>change({eod:e.target.checked})}/> End-of-day drawdown</label>
      <label><input type="checkbox" checked={f.nasdaq} onChange={e=>change({nasdaq:e.target.checked,market:'Futures'})}/> Nasdaq (NQ/MNQ)</label>
    </div>}
  </section>
  {isValid&&!!active.inside.length&&<Matches inside={active.inside} fit={f} rows={rows}/>}
  <section className="bf-study" aria-label="Budget scenarios and plan details">
    {!isValid?<p role="alert" className="bf-warning">Enter a positive dollar amount or zero, with up to two decimal places. Clear the field for any budget.</p>:<>
      {!!all.length?<BudgetGraphic s={s} f={f} change={change}/>:<div className="bf-empty" role="status">
        <h2>No complete prices for this combination</h2>
        <p>Try another account size or market. We leave out options with missing fees.</p>
        <button onClick={()=>change({market:'',size:'',zero:false,eod:false,nasdaq:false,once:false})}>Clear market, size and rule filters →</button>
      </div>}
      {unpriced.length>0&&<details className="bf-info" id="bf-unknown">
        <summary>{nItems(unpriced.length,'plan')} excluded from totals · See why</summary>
        <p>Only reviewed evaluations with a comparable USD entry and activation price appear in the chart. A missing fee can change your total.</p>
        {unpriced.map(p=>{
          const gap=f.size?priceGap(p.id,f.size):'No complete fee pair for the available sizes'
          const activation=f.size?activationFor(p.id,f.size):''
          const entry=value(p.id,'fee')
          return <div className="bf-excluded" key={p.id}><a href={hrefFor(p)}>{p.name} · {research[p.id].plan} →</a>
            <p>{gap}{entry?' · '+entry:''}{activation?' · Activation '+activation:' · Activation unconfirmed'}</p></div>
        })}
      </details>}
      {!!active.inside.length&&<div className="bf-list">
        <div className="bf-heading"><h3>Within budget <small>{active.inside.length}</small></h3><span>{attempt(f.attempts)} · Lowest total first</span></div>
        <div className="bf-gridhead"><span>Firm &amp; plan</span><span>Entry</span><span>Activation</span><span>Total</span><span/></div>
        {active.inside.slice(0,more?undefined:5).map(r=><OptionRow key={keyOf(r)} {...{r,f,selected,picks,toggle}}/>)}
        {active.inside.length>5&&<button className="bf-more" onClick={()=>show(!more)}>{more?'Show fewer ↑':'See all '+active.inside.length+' options ↓'}</button>}
      </div>}
      <details className="bf-info" id="bf-method"><summary>What does the budget include?</summary>
        <p>We use USD list prices for evaluations. Each try starts with a new purchase or one month of a subscription. We assume you pass on the last try and pay any upfront activation fee once.</p>
        <p>The total excludes extra months, resets, discounts, taxes, trading fees, data and add-ons. Charges deducted at payout appear separately. A paid reset may cost less than starting again.</p>
        <p>Different sizes and fee choices count separately. A price within your budget doesn’t establish eligibility or guarantee a payout. Confirm the rules with the firm.</p>
        {f.nasdaq&&<p>Only plans that list NQ or MNQ are included.</p>}
        <p>{dates(s)}</p>
      </details>
    </>}
    <button className="bf-back" onClick={exit}>← All programs</button>
  </section></>
}

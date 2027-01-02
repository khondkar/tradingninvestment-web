import {useRef,useState} from 'react'
import {sizes,hasEod,differentSize,value,type Program} from './fundedDirectory'
import {research} from './fundedMetrics'
import {type Fit,type shortlist,usd,costNote} from './fundedDecisions'
import {Cite,QuoteSources,labelFor} from './FundedDecisions.tsx'
import {ProgramComparison} from './ProgramComparison'
import {RuleLink} from './Discovery'

type Option=ReturnType<typeof shortlist>['eligible'][number]
export function directoryMatch(q:string){
  // Leave ordinary firm, tier and rule lookups in the directory.
  if(!/\b(?:budget|under|up to|afford|spend|tries|attempts?|retries|retry|have)\b|\$\s*\d+(?:\.\d+)?\b(?!\s*[km]\b|,\d{3})/i.test(q))return null
  const parsed=readQuestion(q).fit
  return parsed&&(parsed.budget!==''||parsed.attempts>1||parsed.nasdaq)?parsed:null
}
export type Preferences=Fit & {once?:boolean}
type Result={fit:Preferences;error?:never}|{error:string;fit?:never}
const sample='$300 budget, $50K Nasdaq futures, EOD, no activation fee'
const asSize=(n:number)=>sizes.find(k=>Number(k.slice(1,-1))*(k.endsWith('M')?1e6:1000)===n)
const invalid='Try a dollar budget, an account size or a market. You can also use the controls below.'
// Parse only the criteria the scanner can actually enforce. A request replaces the
// filters, so anything unspecified stays unrestricted, except for the one-try default.
export function readQuestion(text:string):Result{
  let q=text.toLowerCase().trim().replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/[–—]/g,'-')
  if(!q||q.length>250)return {error:invalid}
  if(/\b(?:instant|no eval\w*|without (?:an? )?(?:eval\w*|challenge))\b/.test(q))return {error:'This finder compares evaluations. Open All programs to explore instant funding.'}
  if(/[-−]\s*\$?\d|\$\s*-\d|[€£¥%]|\d,\d|[<>]|\d\s*(?:to|-)\s*\$?\d/.test(q))return {error:'Use one USD budget and one account size, such as $200 for a $50K account.'}
  const take=(pattern:RegExp)=>{const found=pattern.test(q);q=q.replace(pattern,' ');return found}
  const nasdaq=take(/\b(?:m?nq|nasdaq(?:[- ]?100)?)\b/g)
  const futures=take(/\bfutures?\b/g)||nasdaq
  const fx=take(/\b(?:forex|fx|cfds?)\b/g),crypto=take(/\bcrypto\b/g)
  if(Number(futures)+Number(fx)+Number(crypto)>1)return {error:'Choose one market at a time.'}
  const market=futures?'Futures':fx?'Forex/CFD':crypto?'Crypto':''
  const eod=take(/\b(?:eod|end[ -]of[ -]day)(?:\s+trailing)?(?:\s+drawdowns?)?\b/g)
  const zero=take(/(?:\b(?:no|zero|without(?: an?)?)|\$0(?:\.00)?)[ -]+activation(?:[ -]+fees?)?\b|\bactivation(?: fees?)?[ -]+(?:free|\$?0)\b/g)
  const once=take(/\b(?:one[ -]time(?: (?:payment|fee|purchase)s?)?|no monthly(?: (?:fee|subscription|payment)s?)?|non[ -]recurring)\b/g)
  const counts:number[]=[]
  q=q.replace(/\b(one|two|three|\d+)\s+(tr(?:y|ies)|attempts?|retries|retry)\b/g,(_,num,what)=>{
    counts.push((Number(num)||['','one','two','three'].indexOf(num))+(what.startsWith('ret')?1:0));return ' '
  })
  if(counts.length>1||counts.some(n=>![1,2,3].includes(n)))return {error:'Choose one, two or three total tries. One retry means two tries.'}
  const attempts=counts[0]??1
  const amounts:string[]=[],tiers:number[]=[]
  q=q.replace(/\b(?:up to|budget(?: of| is)?|at most|have|spend|afford|max(?:imum)?|under)\s*:?\s*\$?\s*(\d+(?:\.\d+)?)\b(?!\.\d)(?:\s*([km])\b)?/g,(term,n,unit)=>{
    if(unit)n=String(+n*(unit==='k'?1000:1e6))
    // "Under" is a strict cap. Use an inclusive cap one cent lower in the controls.
    amounts.push(term.startsWith('under')&&Number(n)>0&&/^\d+(?:\.\d{1,2})?$/.test(n)?(Number(n)-.01).toFixed(2):term.startsWith('under')?'invalid':n);return ' '
  })
  q=q.replace(/\$?\s*\b(\d+(?:\.\d+)?)\s*([km])?\s*(?:usd|dollars?)?\s*budget\b/g,(_,n,u)=>{amounts.push(u?String(+n*(u==='k'?1000:1e6)):n);return ' '})
  q=q.replace(/\$?\s*\b(\d+(?:\.\d+)?)\s*([km])\b/g,(_,n,u)=>{tiers.push(+n*(u==='k'?1000:1e6));return ' '})
  q=q.replace(/\$?\s*\b(\d+(?:\.\d+)?)\b/g,(term,n,i)=>{
    if(+n>=2000&&(asSize(+n)||/^\s*(?:account|evaluation)\b/.test(q.slice(i+term.length))))tiers.push(+n)
    else amounts.push(n)
    return ' '
  })
  if(tiers.length>1||amounts.length>1)return {error:'Use one budget and one account size, for example $200 budget, $50K futures.'}
  const size=tiers.length?asSize(tiers[0]):''
  if(size===undefined)return {error:'That account size is unavailable. Choose a listed size below.'}
  const budget=amounts[0]??''
  if(budget&&!/^\d{1,9}(?:\.\d{1,2})?$/.test(budget))return {error:'Enter a positive USD budget or zero, with up to two decimal places.'}
  const unknown=q.replace(/\b(?:i|my|me|a|an|the|is|are|show|find|want|need|have|has|can|you|please|would|like|prefer|with|and|or|for|of|on|in|to|at|any|best|lowest|cost|cheap|cheapest|only|fits?|trading|trade|funded|accounts?|plans?|prop|firms?|challenges?|evaluations?|budget|size|market|usd|dollars?|total|fees?|entry|that|which|what|get|pay|spend|up)\b/g,' ').replace(/[\s.,?!:·/()&+]/g,'')
  if(unknown)return {error:'Some terms aren’t supported. Use budget, size, market, tries, NQ, EOD, one-time entry or no activation fee.'}
  if(!market&&!budget&&!size&&!zero&&!eod&&!once&&!counts.length)return {error:invalid}
  return {fit:{market,budget,size,nasdaq,eod,zero,attempts,...(once?{once:true}:{})}}
}

export function MatchPrompt({apply}:{apply:(f:Preferences)=>void}){
  const [draft,write]=useState(''),[error,warn]=useState('')
  const input=useRef<HTMLInputElement>(null)
  function ask(text:string){
    const result=readQuestion(text)
    if(!result.fit){warn(result.error);input.current?.focus();return}
    apply(result.fit);warn('');write('')
  }
  return <div className="pm-prompt">
    <form role="search" aria-label="Find an evaluation plan" onSubmit={e=>{e.preventDefault();ask(draft)}}>
      <input type="search" ref={input} placeholder="Your budget and trading rules" aria-label="Describe your budget and trading rules" maxLength={250} value={draft} aria-invalid={!!error} aria-describedby={error?'pm-error':undefined} onChange={e=>{write(e.target.value);warn('')}}/>
      <button type="submit" aria-label="Find matching plans">→</button>
    </form>
    {error?<p id="pm-error" role="alert">{error} Your filters are unchanged.</p>:<button className="pm-example" type="button" onClick={()=>ask(sample)}>Try $300 · $50K Nasdaq · EOD · $0 activation</button>}
  </div>
}

// Preserve the calculator's order and exact rate, including alternate activation paths.
export function topMatches(inside:Option[]){
  const seen=new Set<string>(),result:Option[]=[]
  for(const row of inside){
    if(seen.has(row.p.companyId))continue
    result.push(row);seen.add(row.p.companyId)
    if(result.length===3)break
  }
  return result
}
type MatchProps={inside:Option[];fit:Preferences;rows:Program[]}
export function Matches({inside,fit:f,rows}:MatchProps){
  const list=topMatches(inside)
  const [ids,select]=useState<string[]|null>(null)
  const button=useRef<HTMLButtonElement>(null)
  if(!list.length)return null
  const total=Math.max(1,...list.map(r=>r.total))
  const selections=Object.fromEntries(list.map(({p,cost})=>[p.id,{size:cost.size,alternate:cost.alternate}]))
  const n=f.attempts
  return <>
    <section className="pm-result" aria-label="Matching evaluations">
      <div className="pm-title">
        <div><h3>{list.length>1?'Lowest totals':'Lowest total'}</h3><p>One per firm · {n===1?'1 try':n+' tries'} + activation</p></div>
        {list.length>1&&<button type="button" ref={button} onClick={()=>select(list.map(r=>r.p.id))}>Compare {list.length} →</button>}
      </div>
      <div className="pm-list">{list.map(({p,cost:c,total:price})=>{
        const rest=f.budget===''?null:(Math.round(+f.budget*100)-Math.round(price*100))/100
        const same=!differentSize(research[p.id].plan,c.size)
        return <details key={p.id+'-'+c.size+'-'+c.alternate} className="pm-plan">
          <summary><span className="pm-name"><strong>{p.name}</strong><small>{!f.market?p.market+' · ':''}{c.size} · {c.monthly?'Monthly':'One-time'}{hasEod(p.id,c.size)?' · EOD':''}</small></span>
            <span className="pm-track" aria-hidden="true"><i style={{width:100*c.fee*n/total+'%'}}/><i style={{width:100*c.activation/total+'%'}}/></span>
            <span className="pm-val"><strong>{usd(price)}</strong><small>{rest===null?usd(c.activation)+' activation':rest?usd(rest)+' left':'Exact budget'}</small></span>
          </summary>
          <div className="pm-why"><b>{p.market} · {labelFor(p,c)}</b>
            <p>{usd(c.fee)} × {n} + {usd(c.activation)} activation = <b>{usd(price)}</b>. {c.monthly?'One subscription month per try.':'One purchase per try.'} {costNote(c)}</p>
            {same?<p>Drawdown · {value(p.id,'drawdown')||'Unconfirmed'}</p>:<p>Confirm the drawdown rules for this size with the firm.</p>}
            {f.nasdaq&&<p>Listed instruments · {value(p.id,'instruments')}</p>}
            <QuoteSources p={p} cost={c}/>
            {same&&<Cite id={p.id} field="drawdown" label="Drawdown"/>}
            {f.nasdaq&&<Cite id={p.id} field="instruments" label="Instruments"/>}
            {same&&!c.alternate&&<RuleLink p={p}/>}
          </div>
        </details>
      })}</div>
      <div className="pm-meta"><span>Entry</span>{list.some(r=>r.cost.activation>0)?<span>Activation</span>:<small>$0 activation</small>}<small>List prices · No discounts or resets</small></div>
    </section>
    {ids&&<ProgramComparison chosen={ids.map(id=>rows.find(p=>p.id===id)!)} change={select} start={{section:'Budget',size:f.size,budget:f.budget,attempts:n,selections}} close={()=>{
      select(null)
      requestAnimationFrame(()=>button.current?.focus({preventScroll:true}))
    }}/>}
  </>
}

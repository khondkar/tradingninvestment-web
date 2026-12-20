import {useState, useMemo, type FormEvent, type ChangeEvent, type PointerEvent} from 'react'
import {
  type Side, type QuoteInput, type Entry, type Priced,
  optionValue, solveIV, closeBook, asOfClose, closeSource, daysApart, moveDays, tidyNum,
  validNum, quoteRow, quoteMath, calcGreeks, exitPL, checkQuote, makeEntered, entryCost, entryBE, acChartSize,
  defaultExpiry, defaultStrike, stockDefault, rateDate, contractCount,
} from '../../research/antOptions'
import type {AntMarket} from '../../research/antMarket'
import './AntOptions.css'

const money=(x:number)=>x.toLocaleString('en-US',{style:'currency',currency:'USD'})
const showDay=(day:string,year=true)=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:year?'numeric':undefined})
const signedCash=(n:number)=>(n>.0049?'+':'')+money(Math.abs(n)<.005?0:n)
const plainCash=(n:number)=>Number.isInteger(n)?n.toLocaleString('en-US',{currency:'USD',style:'currency',maximumFractionDigits:0}):money(n)
const ivText=(v:number|null)=>v==null?'—':(100*v).toFixed(2)+'%'
const chgText=(n:number)=>(n>0?'+':'')+n.toFixed(1)+'%'
const countStr=(n?:number)=>n==null?'—':n.toLocaleString('en-US')
const paintCash=(n:number)=>n<-.0049?'ac-neg':n>.0049?'ac-pos':''
const fmtQuote=(p:number)=>p==null?'—':Math.abs(p*100-Math.round(p*100))>1e-8?'$'+p.toFixed(3):money(p)

function SideChoice({kind,choose}:{kind:Side,choose:(kind:Side)=>void}){
  return <div className="ac-sides" role="group" aria-label="Contract type">{(['call','put'] as const).map(c=><button key={c} type="button" aria-pressed={kind===c} onClick={()=>choose(c)}>{c==='call'?'Calls':'Puts'}</button>)}</div>
}
function QuoteEntry({market,start,apply,cancel}:{market:AntMarket,start:Priced,apply:(q:Priced)=>void,cancel:()=>void}){
  const [form,edit]=useState<QuoteInput>(start.entered?start:{
    at:market.through,exp:start.exp>market.through?start.exp:'',s:market.spot,k:start.k,
    bid:'',ask:'',kind:start.kind,rate:market.rate??'',
  })
  const [error,fail]=useState('')
  const field=(key:Exclude<keyof QuoteInput,'kind'>,label:string,type='number',example='')=><label>{label}
    <input type={type} value={form[key]} step={type==='number'?'any':undefined} inputMode={type==='number'?'decimal':undefined} placeholder={example} onChange={e=>{edit({...form,[key]:e.target.value});fail('')}}/>
  </label>
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const error=checkQuote(form)
    if(error){fail(error);return}
    apply(makeEntered(form))
  }
  return <form className="ac-manual ac-box" onSubmit={save} noValidate>
    <div className="ac-row"><h3>Use a broker quote</h3><button type="button" onClick={()=>{cancel();chainFocus('ant-pricing')}}>Cancel</button></div>
    <p>Use the stock price and option quotes from the same time. Your inputs stay in this tab.</p>
    {!start.entered&&<p>ANT closed at {money(market.spot)} on {showDay(market.through)}. {market.rate!=null&&market.rateDate?
      <>The <a href="https://fred.stlouisfed.org/series/DGS3MO">3-month Treasury rate</a> was {market.rate.toFixed(2)}% on {showDay(market.rateDate)}.</>:
      'Enter a rate for your quote date.'}</p>}
    <div className="ac-inputs">
      <SideChoice kind={form.kind} choose={kind=>{edit({...form,kind,bid:'',ask:''});fail('')}}/>
      {field('at','Quote date','date')}{field('exp','Expiration','date')}
      {field('s','ANT price ($)','number','Stock price')}{field('k','Strike ($)')}
      {field('bid','Bid ($)','number','Per share')}{field('ask','Ask ($)','number','Per share')}
      {field('rate','Annual rate (%)')}
    </div>
    {error&&<div className="ac-error" role="alert">{error}</div>}
    <button type="submit" className="ac-main">Analyze quote →</button>
  </form>
}
function chainFocus(id:string){
  requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'}))
}
export default function AntOptions({market}:{market:AntMarket}){
  const [kind,side]=useState<Side>('call'),[exp,expire]=useState(defaultExpiry),[k,chooseK]=useState(()=>defaultStrike(defaultExpiry))
  const [userQuote,replaceQuote]=useState<Priced|null>(null),[editing,edit]=useState(false)
  const [expanded,expand]=useState(false),[how,choose]=useState<Entry>('ask')
  const [paid,enter]=useState(''),[number,setNumber]=useState('1')
  const [version,resetSim]=useState(0)
  const quotes=useMemo(()=>closeBook[exp].map(row=>quoteMath(quoteRow(row,kind,exp))),[kind,exp])
  const q=userQuote||quotes.find(x=>x.k===k)||quotes[0]
  const source=closeSource(exp), label=plainCash(q.k)+' '+q.kind
  function switchContract(){choose('ask');enter('');expand(false);resetSim(i=>i+1)}
  function pickK(n:number){if(expanded)chainFocus("ant-contract");if(n!==k){chooseK(n);switchContract()}else expand(false)}
  function changeDate(e:ChangeEvent<HTMLSelectElement>){
    const date=e.target.value
    if(!closeBook[date].some(x=>x[0]===k))chooseK(defaultStrike(date))
    expire(date);switchContract()
  }
  function restart(){replaceQuote(null);edit(false);side('call');expire(defaultExpiry);chooseK(defaultStrike(defaultExpiry));setNumber('1');switchContract()}
  const cost=entryCost(q,how,paid),n=Number(number)
  const entryError=!validNum(number,1,1000)||!Number.isInteger(n)?'Use 1 to 1,000 whole contracts.':
    how==='paid'&&(!validNum(paid,.001,50000)||+paid!==tidyNum(+paid,3))?'Enter the premium per share with up to three decimal places.':''
  const be=entryBE(q,cost), outlay=cost*100*n, move=(be/q.s-1)*100
  const selectedIV=useMemo(()=>entryError?null:solveIV(q.s,q.k,q.days,cost,q.r,q.kind),[q,cost,entryError])
  return <section id="ant-pricing" className="ac" aria-label="ANT option pricing">
    <header className="ac-header">
      <div className="ac-row">
        <h2>ANT options</h2><div className="ac-links"><button type="button" onClick={restart}>Reset</button></div>
      </div>
      {!q.entered&&market.through>asOfClose&&<p className="ac-label">Latest ANT close {money(market.spot)} · {showDay(market.through)}. The examples below use historical quotes.</p>}
      <div className="ac-row ac-stamp">
        <span><strong>ANT {money(q.s)}</strong> · {showDay(q.at)} · {q.entered?'Your quote':<a href={source[1]} target="_blank" rel="noopener noreferrer">{source[0]} snapshot ↗</a>}</span>
        <div className="ac-quote-actions">
          <a href="https://finance.yahoo.com/quote/ANT/options/" target="_blank" rel="noopener noreferrer"
            aria-label="View ANT option quotes on Yahoo Finance (opens in a new tab)"
            title="View the ANT option chain in a new tab. Quotes may be delayed.">
            Option quotes on Yahoo Finance <span aria-hidden="true">↗</span>
          </a>
          {!editing&&<button type="button" className="ac-outline" onClick={()=>edit(true)}>{q.entered?'Edit my quote':'Enter my quote'}</button>}
        </div>
      </div>
    </header>
    {editing?<QuoteEntry market={market} start={q} cancel={()=>edit(false)} apply={x=>{
       const same=x.kind===q.kind&&x.exp===q.exp&&x.k===q.k
       replaceQuote(x);edit(false)
       if(same&&how==='paid'){expand(false);resetSim(i=>i+1)}else switchContract()
       chainFocus("ant-pricing")
    }}/>:<>
    <div className={'ac-pair'+(q.entered?' ac-personal':'')}>
      {!q.entered?<section className={'ac-chain ac-box'+(expanded?' ac-expanded':'')}>
        <div className="ac-pickers">
          <SideChoice kind={kind} choose={t=>{if(t!==kind){side(t);switchContract()}}}/>
          <label>Expiration<select value={exp} onChange={changeDate}>{Object.keys(closeBook).map(date=><option value={date} key={date}>{showDay(date)} · {daysApart(date,asOfClose)}d</option>)}</select></label>
          <label className="ac-strike">Strike<select value={k} onChange={e=>pickK(+e.target.value)}>{quotes.map(item=><option key={item.k} value={item.k}>{plainCash(item.k)}</option>)}</select></label>
        </div>
        <button type="button" className="ac-expand" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Hide quotes −':'Compare '+quotes.length+' strikes +'}</button>
        <div className="ac-prices">
          <div className="ac-quote-row ac-labels" aria-hidden="true"><span>Strike</span><span>Bid</span><span>Ask</span><span>Mid IV</span></div>
          {quotes.map(item=><button className="ac-quote-row" key={item.k} type="button" aria-pressed={item.k===k}
           aria-label={plainCash(item.k)+' '+item.kind+', bid '+money(item.bid)+', ask '+money(item.ask)+', midpoint IV '+ivText(item.iv)} onClick={()=>pickK(item.k)}>
            <strong>{plainCash(item.k)}</strong><span>{item.bid.toFixed(2)}</span><span>{item.ask.toFixed(2)}</span><span>{ivText(item.iv)}</span>
          </button>)}
          <div className="ac-hint">Select a strike. Quotes are per share.</div>
        </div>
      </section>:<section className="ac-box ac-yours">
        <h3>Your ANT quote</h3><strong>{label} · {showDay(q.exp)}</strong>
        <div>{q.days} days to expiration</div>
        <p>Bid {money(q.bid)} · Ask {money(q.ask)}<br/>Midpoint IV {ivText(q.iv)}</p>
        <button type="button" className="ac-outline" onClick={restart}>Return to saved chain</button>
      </section>}
      <section className="ac-trade" id="ant-contract">
        <div className="ac-ticket">
          <div className="ac-row"><div><h3>ANT {label}</h3></div>
            <span>{showDay(q.exp)} · {q.days}d</span></div>
          <div className="ac-key" aria-live="polite">
            <div><span>Cost &amp; max loss</span><strong>{entryError?'—':plainCash(tidyNum(outlay))}</strong></div>
            <div><span>Break-even at expiry</span><strong>{entryError?'—':be<0?'Unreachable':fmtQuote(be)}</strong></div>
          </div>
          {!entryError&&<div className="ac-line">{be<0?'Even a drop to $0 would leave a loss at expiration.':<>A profit requires ANT to finish <b>{q.kind==='call'?'above':'below'} {fmtQuote(be)}</b> <span>({chgText(move)} from {money(q.s)}).</span></>}</div>}
        </div>
        <div className="ac-setup">
          <div className="ac-row"><b>Entry per share</b><label className="ac-count">Contracts<input value={number} type="number" min="1" max="1000" step="1" inputMode="numeric" onChange={e=>setNumber(e.target.value)}/></label></div>
          <div className="ac-presets" role="group" aria-label="Entry premium">
            {(['bid','mid','ask','paid'] as const).map((id,i)=><button type="button" key={id} disabled={id==='bid'&&q.bid===0} aria-pressed={how===id}
              onClick={()=>{if(id==='paid'&&!paid)enter(String(cost));choose(id)}}>
              {['Bid','Mid','Ask','My price'][i]}<b>{id==='paid'?(paid&&+paid>0?fmtQuote(+paid):'Edit'):fmtQuote(q[id])}</b>
            </button>)}
          </div>
          {how==='paid'&&<label className="ac-cost">Price paid per share ($)<input type="number" step=".01" min=".001" value={paid} inputMode="decimal" onChange={e=>enter(e.target.value)}/></label>}
          {entryError?<div className="ac-error" role="alert">{entryError}</div>:<>
            <div className="ac-live"><span>{q.bid?'Profit/loss at the bid':'No bid available'}</span><strong className={paintCash(q.bid-cost)}>{q.bid?signedCash((q.bid-cost)*100*n):'—'}</strong></div>
            <div className="ac-note">{q.bid?'Sale at '+fmtQuote(q.bid)+' · ':''}{n} × 100 shares · Before fees. {how==='mid'||how==='bid'?'A fill at this price is uncertain.':''}</div>
            <button className="ac-jump" type="button" onClick={()=>chainFocus("ant-scenario")}>Test a target price <span>↓</span></button>
          </>}
        </div>
      </section>
    </div>
    <div hidden={!!entryError}><ScenarioPanel key={version} q={q} n={entryError?1:n} cost={entryError?q.ask:cost} be={entryError?entryBE(q,q.ask):be} selectedIV={selectedIV}/></div>
    <details className="ac-details"><summary>Quote sources and pricing assumptions</summary>
      <p>Saved bids and asks cover {contractCount} contracts from {showDay(asOfClose)}. The source for each expiration appears above. These are end-of-day snapshots. Enter a matching stock price and broker quote to analyze another contract.</p>
      <p>The archived <a href="https://stockanalysis.com/stocks/ant/history/">ANT close</a> was {money(stockDefault)}. The archive uses the <a href="https://fred.stlouisfed.org/series/DGS3MO">{showDay(rateDate)} three-month Treasury yield</a> as an approximation. We assume zero dividends, a flat continuously compounded rate, calendar days over 365 and one long option position with a 100-share multiplier. The calculator excludes fees, taxes, early assignment and exit slippage.</p>
      <p>Each row has its own implied volatility (IV) from the midpoint. Prices use an <a href="https://www.optionseducation.org/advancedconcepts/black-scholes-formula">American option model</a> with early exercise, averaging 320 and 321 tree steps. The IV solver searches up to 500%. Some prices allow no unique solution. No bid, ask, midpoint or theoretical price guarantees a fill.</p>
      <p>The chart assumes the same scenario IV across stock prices. It values the option on the chosen date and shows its intrinsic value at expiration. Dates use whole calendar days and can include market holidays. The comparison assumes a sale at the model value before expiration. Actual prices and spreads can differ.</p>
    </details>
    </>}
  </section>
}


type Position = { q:Priced, cost:number, n:number, be:number }
function ScenarioPanel({q,cost,n,be,selectedIV}:Position & {selectedIV:number|null}){
  const [target,setTarget]=useState(String(tidyNum(Math.max(.01,q.entered?q.s*(q.kind==='call'?1.065:.935):Math.round(q.s)+(q.kind==='call'?10:-10)))))
  const [left,setLeft]=useState(q.days===28?15:Math.max(1,Math.floor(q.days/2)))
  const [inputIV,setIV]=useState(q.iv?String(tidyNum(q.iv*100)):'')

  const [view,toggleView]=useState('graph')
  const baseVol=q.iv?String(tidyNum(q.iv*100)):''
  const vol=+inputIV/100, x=+target, date=moveDays(q.exp,-left)
  const validX=validNum(target,0,1000000)
  const validVol=validNum(inputIV,.01,500)
  const simulation=validX&&validVol?exitPL(q,cost,n,x,left,vol):null
  const end=validX?exitPL(q,cost,n,x,0,0):null
  const greeks=useMemo(()=>calcGreeks(q),[q])
  const [low,high]=acChartSize(q,be)
  const changeTarget=(value:number)=>setTarget(String(tidyNum(+value)))
  const projected=(amt:ReturnType<typeof exitPL>|null,txt:string,color:string)=><div className={'ac-output '+color}>
    <span>{txt}</span>
    <strong className={amt?paintCash(amt.net):''}>{amt?signedCash(amt.net):'—'}</strong>
    <small>{amt?fmtQuote(amt.value)+' per share':'Check inputs'}</small>
  </div>
  const ivAt=validVol?optionValue(q.s,q.k,q.days,vol,q.r,q.kind):null
  return <>
    <section className="ac-what" id="ant-scenario">
      <div className="ac-row">
        <h3>What if ANT moves?</h3>
        <button className="ac-back" type="button" onClick={()=>chainFocus("ant-pricing")}>↑ {n} × {plainCash(q.k)} {q.kind} at {fmtQuote(cost)}</button>
      </div>
      <div className="ac-scenario">
        <div className="ac-params">
          <label>ANT target ($)<input aria-label="ANT target price" value={target} type="number" step=".01" min="0" inputMode="decimal" onChange={e=>setTarget(e.target.value)}/></label>
          <label>Check value on<select value={left} onChange={e=>setLeft(+e.target.value)}>{Array.from({length:q.days},(_,index)=>q.days-index).map(d=><option key={d} value={d}>{showDay(moveDays(q.exp,-d),q.days>=365)} · {d}d left</option>)}</select></label>
          <label>Scenario IV (%)<input type="number" step=".01" min=".01" max="500" inputMode="decimal" value={inputIV} onChange={e=>setIV(e.target.value)}/></label>
        </div>
        <div className="ac-tools">
          <div>{[-10,-5,0,5,10].map(m=><button key={m} type="button" aria-pressed={validX&&x===tidyNum(q.s*(1+m/100))} onClick={()=>changeTarget(q.s*(1+m/100))}>{m===0?'Spot':(m>0?'+':'')+m+'%'}</button>)}</div>
          {q.iv&&<button type="button" className="ac-revert" onClick={()=>setIV(baseVol)}>Use mid IV {ivText(q.iv)}</button>}
        </div>
        {!validX&&<div className="ac-error" role="alert">Enter a target from $0 to $1,000,000.</div>}
        {!validVol&&<div className="ac-error" role="alert">{q.iv?'Enter an IV from 0.01% to 500%.':'This midpoint has no unique IV within the model. Enter a scenario IV to estimate a value before expiration.'}</div>}
        <div aria-live="polite" className="ac-outcomes">
          {projected(simulation,showDay(date,false)+' · Model estimate','ac-early')}
          {projected(end,showDay(q.exp,false)+' · At expiration','ac-expiry')}
        </div>
        {simulation&&end&&<div className="ac-insight">
          {simulation.net>0&&end.net<0?<><b>Same stock price, different outcome.</b> At {plainCash(x)}, the option still has {money(simulation.value-end.value)} per share of time value on {showDay(date,false)}. That disappears by expiration.</>:
          <>{plainCash(x)} is {chgText((x/q.s-1)*100)} from {money(q.s)}. With {left} {left===1?'day':'days'} left, the model includes {money(Math.max(0,simulation.value-end.value))} per share of time value.</>}
        </div>}
        {simulation&&<><div className="ac-row ac-controls">
          <div className="ac-sides" role="group" aria-label="Scenario display">{['graph','table'].map(t=><button type="button" key={t} aria-pressed={view===t} onClick={()=>toggleView(t)}>{t==='graph'?'Chart':'Table'}</button>)}</div>
          {be>=0&&<button type="button" onClick={()=>setTarget(String(tidyNum(be,3)))}>Expiry break-even {fmtQuote(be)}</button>}
        </div>
        {view==='graph'?<ScenarioChart q={q} n={n} cost={cost} left={left} iv={vol} target={x} setTarget={changeTarget} be={be} low={low} high={high}/>:
        <div className="ac-table">
          <div className="ac-tr"><b>ANT</b><b>{showDay(date,false)}</b><b>{showDay(q.exp,false)}</b></div>
          {Array.from(new Set([...[.8,.9,.95,1,1.05,1.10,1.20].map(f=>tidyNum(q.s*f)),x,...(be>=0?[tidyNum(be,3)]:[])])).sort((a,b)=>a-b).map(v=>{
            const a=exitPL(q,cost,n,v,left,vol),b=exitPL(q,cost,n,v,0,vol)
            return <button type="button" className="ac-tr" key={v} aria-pressed={x===v} onClick={()=>setTarget(String(v))}>
              <strong>{fmtQuote(v)}</strong><span className={paintCash(a.net)}>{signedCash(a.net)}</span><span className={paintCash(b.net)}>{signedCash(b.net)}</span>
            </button>
          })}
        </div>}
        <p className="ac-note">Profit or loss for {n} {n===1?'contract':'contracts'} before fees. Entry stays fixed at {fmtQuote(cost)} per share. The earlier value assumes a sale at the model price.</p></>}
      </div>
    </section>
    <details className="ac-details" open>
      <summary>Pricing and Greeks</summary>
      <div className="ac-quants">
        {[['Midpoint',fmtQuote(q.mid)],['Midpoint IV',ivText(q.iv)],['Entry IV',ivText(selectedIV)],['Spread',money(q.ask-q.bid)],['Volume',q.entered?'—':countStr(q.volume)],['Open interest',q.entered?'—':countStr(q.oi)]].map(([key,v])=><div key={key}><span>{key}</span><b>{v}</b></div>)}
      </div>
      {ivAt!=null&&<p>At {money(q.s)} on {showDay(q.at)}, a {tidyNum(vol*100)}% IV gives a model price of <b>{money(ivAt)}</b> per share. The selected entry is {fmtQuote(cost)}. {selectedIV==null?'Entry IV is unavailable for these inputs.':''}</p>}
      {greeks&&<><div className="ac-quants ac-greeks">
        {['Delta','Gamma','Theta','Vega'].map((name,i)=><div key={name}><span>{name}</span><b>{greeks[i].toFixed(i===1?4:3)}</b></div>)}
      </div>
      <p>Approximate <a href="https://www.optionseducation.org/advancedconcepts/understanding-options-greeks">Greeks</a> per share at midpoint IV on {showDay(q.at)}. Delta measures price sensitivity to a $1 stock move. Gamma measures the change in delta. Theta advances one calendar day. Vega adds one volatility point.</p></>}
    </details>
  </>
}


function ScenarioChart({q,n,cost,left,iv,target,setTarget,be,low,high}:Position & {
  left:number, iv:number, target:number, setTarget:(n:number)=>void, low:number, high:number
}){
  const lo=target<low?Math.max(0,target*.94):low,hi=target>high?target*1.06:high
  const chart=useMemo(()=>{
    const levels=Array.from(new Set([...Array.from({length:65},(_,i)=>lo+i*(hi-lo)/64),q.k,...(be>=lo&&be<=hi?[be]:[])])).sort((a,b)=>a-b)
    const pairs=levels.map(level=>[level,exitPL(q,cost,n,level,left,iv).net,exitPL(q,cost,n,level,0,iv).net])
    const top=Math.max(.01,...pairs.flatMap(p=>p.slice(1))),bottom=Math.min(-.01,...pairs.flatMap(p=>p.slice(1)))
    return {pairs,bottom,top}
  },[q,n,cost,left,iv,lo,hi,be])
  const {pairs,top,bottom}=chart
  const x=(v:number)=>1000*(v-lo)/(hi-lo)
  const y=(v:number)=>10+(top-v)/(top-bottom)*180
  const line=(col:number)=>pairs.map(r=>x(r[0])+','+y(r[col])).join(' ')
  const drag=(e:PointerEvent<HTMLDivElement>)=>{
    const {left,width}=e.currentTarget.getBoundingClientRect()
    setTarget(lo+(hi-lo)*Math.max(0,Math.min(1,(e.clientX-left)/width)))
  }
  const readout=(val:number)=>val.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0,notation:Math.abs(val)>9999?'compact':'standard'})
  return <div className="ac-plot">
    <div className="ac-legend"><span>{showDay(moveDays(q.exp,-left),false)} estimate</span><span>Expiration</span></div>
    <div className="ac-plotbox" role="slider" tabIndex={0} aria-label="ANT price for profit and loss comparison" aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={target} aria-valuetext={money(target)}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag(e)}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&e.buttons)drag(e)}}
      onKeyDown={e=>{const d: number | undefined=({ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,Home:lo-target,End:hi-target} as Record<string,number>)[e.key]
        if(d!=null){e.preventDefault();setTarget(Math.max(lo,Math.min(hi,target+d)))}}}>
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
        <rect x="0" width="1000" y={y(0)} height={200-y(0)} fill="#fff6f5"/>
        <rect x="0" width="1000" y="0" height={y(0)} fill="#effaf6"/>
        {[0,top,bottom].map((v,i)=><line key={i} x1="0" x2="1000" y1={y(v)} y2={y(v)} stroke={i?'#e0ebef':'#8399aa'} strokeDasharray={i?'4 4':'none'}/>)}
        <line x1={x(q.s)} x2={x(q.s)} y1="0" y2="200" stroke="#92a6b5" strokeDasharray="5 4"/>
        {[2,1].map(col=><polyline key={col} points={line(col)} fill="none" stroke={col===1?'#007d72':'#285597'} strokeWidth="2.4" vectorEffect="non-scaling-stroke"/>)}
        <line x1={x(target)} x2={x(target)} y1="0" y2="200" stroke="#122f49" vectorEffect="non-scaling-stroke" strokeWidth="1.4"/>
      </svg>
      {[top,0,bottom].map((value,i)=>i===1&&(y(0)<30||y(0)>170)?null:<small key={i} style={{top:y(value)/2+'%'}}>{readout(value)}</small>)}
      {[left,0].map(d=><i key={d} className={d?'':'ac-exp-dot'} style={{left:x(target)/10+'%',top:y(exitPL(q,cost,n,target,d,iv).net)/2+'%'}}/>)}
    </div>
    <div className="ac-axis"><span>{plainCash(tidyNum(lo))}</span><b>ANT {money(target)}</b><span>{plainCash(tidyNum(hi))}</span></div>
    <div className="ac-hint">Tap the chart, drag the line or use the arrow keys to change the target.</div>
  </div>
}

import { useEffect } from 'react'
import programs from './funded-programs.json'
import { getMetric, research } from './fundedMetrics'
import { hrefFor, value, reviewed, dateLabel, root } from './fundedDirectory'

const money=(n:number)=>'$'+Math.abs(n).toLocaleString('en-US')
const program=(id:string)=>programs.find(p=>p.id===id)!
const floorRules=[
  ['apex-trader-funding','Apex Intraday','Intraday'],
  ['uprofit','UProfit ONE','Static'],
  ['topstep','Topstep','End of day'],
  ['tradeify','Tradeify Select','End of day'],
  ['lucid-trading','LucidFlex','End of day'],
] as const

// First session only. The intraday peak is capped below the trailing lock threshold.
export function firstSession(peakGain:number,decline:number){
  if(peakGain<0||peakGain>2000||decline<0||decline>2500)throw Error('Outside first session model')
  const high=50000+peakGain,low=50000-decline
  return floorRules.map(([id,name,type])=>{
    const maxLoss=Number(value(id,'maxLoss').match(/^\$([\d,]+)/)?.[1].replaceAll(',',''))
    if(!maxLoss)throw Error('Missing initial loss amount for '+id)
    const floor=(type==='Intraday'?high:50000)-maxLoss
    return {id,name,type,floor,gap:low-floor}
  })
}

const monthly=[
  ['topstep','Topstep Standard'],['oneup-trader','OneUp Standard'],['alpha-futures','Alpha Standard'],
  ['legends-trading','Legends Apprentice'],['take-profit-trader','Take Profit Trader EOD'],
  ['blueberry-futures','Blueberry Ascent'],['blueberry-accelerated','Blueberry Accelerated'],
] as const
import { topstepOptions } from './fundedRules'
export { topstepOptions }

export function paymentCosts(months:number){
  if(!Number.isInteger(months)||months<1||months>6)throw Error('Select 1 to 6 payments')
  const offers=monthly.map(([id,label])=>{
    const amount=value(id,'fee').match(/^\$(\d+)\/month/)
    const pass=value(id,'activation').match(/^\$(\d+)(?:\s|$)/)
    if(!amount||!pass||!research[id].plan.includes('$50K')&&!research[id].plan.includes('50K '))return null
    return {id,name:label as string,fee:Number(amount[1]),activation:Number(pass[1])}
  }).filter(x=>x!==null)
  offers.push({id:'topstep',name:'Topstep No Activation',fee:Number(topstepOptions[0][2].slice(1)),activation:0})
  return offers.map(o=>({...o,billed:o.fee*months,total:o.fee*months+o.activation})).sort((a,b)=>a.total-b.total)
}

function FieldSource({id,field,label}:{id:string;field:string;label:string}){
  return <a href={getMetric(id,field).source} target="_blank" rel="noopener noreferrer">{label} ↗ <small>{dateLabel(reviewed(id,field))}</small></a>
}

export const initialScenario={active:'',gain:1600,loss:500,months:1}
export type ScenarioState=typeof initialScenario
type ScenarioProps={state:ScenarioState;update:(v:Partial<ScenarioState>)=>void}
export function validScenario(s?:ScenarioState){
  return s && ['','loss-test','cost-test'].includes(s.active) && Number.isInteger(s.months) && s.months>=1 && s.months<=6 &&
    Number.isInteger(s.gain)&&s.gain>=0&&s.gain<=2000&&Number.isInteger(s.loss)&&s.loss>=0&&s.loss<=2500?s:initialScenario
}
function DrawdownTest({state:{gain,loss},update}:ScenarioProps){
  const results=firstSession(gain,loss)
  const hits=results.filter(r=>r.gap<=0).length
  return <>
    <h3>What if a winning trade reverses?</h3>
    <p>Each evaluation starts at $50,000. Change the open profit and the low that follows it, before the first session closes.</p>
    <div className="fa-sliders">
      <label>Session high <b>{money(50000+gain)}</b>
        <input type="range" min="0" max="2000" step="50" value={gain} aria-valuetext={money(50000+gain)} onChange={e=>update({gain:+e.target.value})}/>
      </label>
      <label>Later low <b>{money(50000-loss)}</b>
        <input type="range" min="47500" max="50000" step="50" value={50000-loss} aria-valuetext={money(50000-loss)} onChange={e=>update({loss:50000-Number(e.target.value)})}/>
      </label>
    </div>
    <div className="fa-outcome" role="status">Loss limit reached on <b>{hits} of {results.length} plans</b> after a {money(gain+loss)} reversal.</div>
    <table><thead><tr><th>$50K plan</th><th>Loss floor</th><th>At the low</th></tr></thead>
      <tbody>{results.map(r=><tr key={r.id}><th scope="row"><a href={hrefFor(program(r.id))}>{r.name}</a><small>{r.type}</small></th>
        <td>{money(r.floor)}</td><td className={r.gap>0?'gain':'loss'}>{r.gap===0?'At limit':money(r.gap)+(r.gap>0?' left':' below')}</td></tr>)}</tbody></table>
    <p>Apex tracks the open high. Topstep, Tradeify and LucidFlex move the floor at day end. UProfit’s floor stays fixed. A live account could close a position before the modeled low.</p>
    <details><summary>Assumptions and five firm sources</summary>
      <p>Hypothetical first session, in USD. The model subtracts the maximum loss from the high for the intraday trail and from the starting balance for the other plans. It flags contact with the floor. Only the overall loss rule is tested. Daily stops, costs, slippage, execution and qualification rules are excluded.</p>
      <div className="fa-evidence">{results.map(r=><FieldSource key={r.id} id={r.id} field="drawdown" label={r.name}/>)}</div>
    </details>
  </>
}

function CostTest({state:{months},update}:ScenarioProps){
  const rows=paymentCosts(months)
  const max=Math.max(...rows.map(r=>r.total))
  const standard=rows.find(r=>r.name==='Topstep Standard')!
  const alternate=rows.find(r=>r.name==='Topstep No Activation')!
  const gap=standard.total-alternate.total
  return <>
    <h3>What will it cost to qualify?</h3>
    <p>Compare $50K futures plans that bill monthly. Choose how many subscription payments you make before qualifying and activating one funded account.</p>
    <div role="group" aria-label="Subscription payments" className="fa-cycle">{[1,2,3,4,5,6].map(n=><button key={n} aria-pressed={months===n} onClick={()=>update({months:n})}>{n}<span>{n===1?' payment':' payments'}</span></button>)}</div>
    <div className="fa-outcome" role="status"><b>{money(gap)} less</b> with Topstep {gap>0?'No Activation':'Standard'} after {months} {months===1?'payment':'payments'} compared with its other plan.</div>
    <div className="fa-key"><span>Subscriptions</span><span>Activation</span></div>
    <ol className="fa-fees">{rows.map(row=><li key={row.name}>
      <a href={hrefFor(program(row.id))}>{row.name}</a><span>{money(row.fee)} × {months} + {money(row.activation)}</span>
      <div aria-hidden="true"><i style={{width:100*row.billed/max+'%'}}/><i style={{width:100*row.activation/max+'%'}}/></div>
      <strong>{money(row.total)}</strong>
    </li>)}</ol>
    <details><summary>Pricing assumptions and sources</summary>
      <p>Base subscription multiplied by payments, plus one activation. Only monthly $50K examples with a single activation amount are included. Assumes uninterrupted billing with no resets, discounts, taxes, extensions, exchange fees or add-ons. Confirm availability, renewal rules and checkout price.</p>
      {monthly.map(([id,label])=><div key={id} className="fa-evidence"><b>{label}</b><FieldSource id={id} field="fee" label="Price"/><FieldSource id={id} field="activation" label="Activation"/></div>)}
    </details>
  </>
}

const tools=[['loss-test','Drawdown test'],['cost-test','Cost to qualify']] as const

export function TestLinks({id}:{id:string}){
  const loss=floorRules.some(([key])=>key===id)
  const costs=monthly.some(([key])=>key===id)
  if(!loss&&!costs)return null
  return <div className="fa-testlinks">{loss&&<a href={root+'#loss-test'}>Test a trading loss across five plans →</a>}{costs&&<a href={root+'#cost-test'}>Compare monthly costs →</a>}</div>
}

export function FundedTests({state,update}:ScenarioProps){
  const {active}=state
  useEffect(()=>{
    function go(){
      const key=location.hash.split('#').at(-1)??''
      if(!tools.some(([id])=>id===key))return
      update({active:key})
      requestAnimationFrame(()=>document.getElementById('fa-tools')?.scrollIntoView({block:'start',behavior:'instant'}))
    }
    go()
    window.addEventListener('hashchange',go)
    return ()=>window.removeEventListener('hashchange',go)
  },[update])
  return <section className="fa-tools" id="fa-tools">
    <div className="fa-tools-nav"><strong>$50K futures</strong>
      {tools.map(([id,title])=><button key={id} aria-expanded={active===id} aria-controls={id} onClick={()=>update({active:active===id?'':id})}>{title}<span aria-hidden="true">{active===id?' −':' +'}</span></button>)}
    </div>
    <div id="loss-test" className="fa-sandbox" hidden={active!=='loss-test'}><DrawdownTest state={state} update={update}/></div>
    <div id="cost-test" className="fa-sandbox" hidden={active!=='cost-test'}><CostTest state={state} update={update}/></div>
  </section>
}

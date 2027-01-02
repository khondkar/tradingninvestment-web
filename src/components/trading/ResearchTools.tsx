import {useState} from 'react'
import {reports,firmPoint,historyFirms,reportLink,pairFor,type TrendView} from './firmTrends'
import {reviewFor,fullWeightReviews} from './reviewEvidence'
import {attemptCost,usd} from './fundedDecisions'
import {getMetric,research} from './fundedMetrics'
import {differentSize,reviewed,dateLabel,type Program} from './fundedDirectory'
import type {dealData} from './fundedDeals'
import {evaluationScale} from './FundedGuide'

const money=(v:number)=>usd(v/100)
const cents=(s:string)=>/^\d{1,8}(?:\.\d{1,2})?$/.test(s)?Math.round(+s*100):null
const numeric=(v:number)=>v.toLocaleString('en-US')
const pct=(v:number)=>(v>0?'+':'')+v.toFixed(1)+'%'
const month=(s:string)=>new Date(s+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
const adjacent=(a:string,b:string)=>{const d=new Date(a+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);return d.toISOString().slice(0,7)===b}
export function changes(id:string,i=reports.length-1){
  if(i<1||i>=reports.length)return null
  const prev=firmPoint(i-1,id),latest=firmPoint(i,id)
  if(!latest||!prev||prev.usd<=0||!adjacent(reports[i-1].month,reports[i].month))return null
  const change=latest.usd-prev.usd
  let run=0
  if(change)for(let j=i;j>=1;j--){
    const a=firmPoint(j-1,id),b=firmPoint(j,id)
    if(!a||!b||!adjacent(reports[j-1].month,reports[j].month)||Math.sign(b.usd-a.usd)!==Math.sign(change))break
    run++
  }
  return {id,from:prev.usd,to:latest.usd,change,rate:100*change/prev.usd,run,count:latest.count,priorCount:prev.count}
}
export function TrendDetails({ids,jump,sort,choose,returning}:{ids:string[];jump:(v:TrendView,b:HTMLButtonElement)=>void;sort:string;choose:(s:string)=>void;returning:boolean}){
  const firms=historyFirms.filter(x=>ids.includes(x.id))
  const observed=firms.flatMap(x=>{const r=changes(x.id);return r?[{...r,name:x.brand}]:[]})
  if(!ids.length)return null
  const first=reports.at(-2)!.month,last=reports.at(-1)!.month
  const ranked=observed.filter(r=>sort==='fall'?r.change<0:sort==='all'||r.change>0).sort((a,b)=>sort==='run'?b.run-a.run||b.change-a.change:sort==='fall'?a.change-b.change:b.change-a.change)
  return <details className="np-disclosure" id="tni-moves" open={returning||undefined}>
    <summary>Whose tracked transfers rose or fell?</summary>
    <div className="ut-panel">
      <p><b>{month(first)} to {month(last)}</b> · {observed.length} of {ids.length} listings in this selection have comparable monthly records. The period selector above filters the listings. This report always uses the latest two complete months.</p>
      <label>Show<select value={sort} onChange={e=>choose(e.target.value)}>
        <option value="gain">Biggest dollar increases</option><option value="fall">Biggest dollar declines</option>
        <option value="run">Longest growth streaks</option><option value="all">All comparable listings</option>
      </select></label>
      {ranked.length===0?<p>No qualifying records. A missing month is unknown.</p>:ranked.map((x,i)=><div className="ut-line" key={x.id}>
        <div><button id={'ut-trend-'+x.id} type="button" onClick={e=>jump(pairFor(x.id),e.currentTarget)}>{i+1}. {x.name} →</button>
          <p>{usd(x.from)} → {usd(x.to)} · {numeric(x.priorCount)} → {numeric(x.count)} transfers</p>
          {x.run>1&&<p>{x.run} consecutive monthly {x.change>0?'increases':'declines'}</p>}</div>
        <strong>{x.change>0?'+':''}{usd(x.change)}<small>{pct(x.rate)}</small></strong>
      </div>)}
      <p>Changes reflect tracked on-chain dollars. Wallet coverage and operating payments can affect them. Missing months break a streak. These figures cannot establish a firm’s payout reliability.</p>
      <p>Payout Junction · {[first,last].map(m=><a key={m} href={reportLink(m)} target="_blank" rel="noreferrer">{month(m)} ↗ </a>)}</p>
    </div>
  </details>
}

type Rating=ReturnType<typeof reviewFor>
export function evidence(r:Rating){
  const used=r.sources.filter(s=>s.weight>0&&s.score!==null)
  const scores=used.map(s=>s.score!)
  const full=used.filter(s=>s.count!>=fullWeightReviews)
  const spread=used.length>1?(Math.max(...scores)-Math.min(...scores)).toFixed(1):null
  const coverage=used.length===0?'No published scores':used.length===1?'One source only':full.length<2?'Limited sample across sites':spread!==null&&Number(spread)>=1?'Ratings differ by at least one point':'Multiple sources'
  return {used,spread,coverage,full:full.length}
}
export function EvidenceNote({r}:{r:Rating}){
  const {used,spread,coverage,full}=evidence(r)
  return <div className="ut-panel">
    <p><b>{coverage}</b>{spread!==null?' · '+spread+' points between the highest and lowest scores.':used.length?' · No second score to compare.':' · Missing ratings are excluded.'}</p>
    {used.length>0&&<p>{full} of {used.length} sources reach the {fullWeightReviews}-review threshold for full weight. {used.map(s=>s.platform+' '+numeric(s.count!)).join(' · ')}.</p>}
    {r.withheld&&<p>Trustpilot withheld the rating. It carries no weight.</p>}
    <p>This measures the available evidence. Reviewers can overlap across sites. It does not measure payment reliability.</p>
  </div>
}

export function lossScenario(p:Program,size:string,loss:string,percent=false){
  const per=cents(loss)
  const term=getMetric(p.id,'maxLoss')
  if(!per||!term?.source||research[p.id].legacy||differentSize(research[p.id].plan,size))return null
  const scale=evaluationScale(p.id)
  if(!scale||percent!==scale.loss.endsWith('%')||!Number.isFinite(scale.limit))return null
  // Keep percentage points and USD separate. Avoid mixed tiers or purchase dates.
  const tier=research[p.id].plan.match(/\$[\d.]+[KM]\b/)?.[0]
  if(!percent&&!tier||size&&tier&&tier!==size||differentSize(term.value,tier||size))return null
  if(/purchases before|depending on|by account size|on \$[\d.]+K[–-]/i.test(term.value))return null
  const limit=Math.round(scale.limit*100)
  const hit=Math.ceil(limit/per)
  return {limit,hit,safe:hit-1,remaining:limit-(hit-1)*per,source:term.source,tier}
}
export function LossCheck({rows,sizes}:{rows:Program[];sizes:string[]}){
  const [amount,edit]=useState('250')
  const [rate,setRate]=useState('1')
  const [percent,unit]=useState(()=>rows.some(p=>evaluationScale(p.id)?.loss.endsWith('%'))&&!rows.some(p=>evaluationScale(p.id)?.loss.startsWith('$')))
  const loss=percent?rate:amount
  const fmt=(x:number)=>percent?String(x/100)+'%':money(x)
  return <details className="cx-detail"><summary>How many losses would reach the initial limit?</summary>
    <div className="ut-panel">
      <label>Rule units<select value={percent?'pct':'usd'} onChange={e=>unit(e.target.value==='pct')}><option value="usd">Dollars (USD)</option><option value="pct">Percentage points</option></select></label>
      <label>Loss per trade, including costs ({percent?'%':'USD'})<input inputMode="decimal" value={loss} maxLength={11} onChange={e=>(percent?setRate:edit)(e.target.value.replace(/[$%,]/g,''))}/></label>
      {!cents(loss)||percent&&+loss>100?<p role="alert">Enter a positive loss with up to two decimal places{percent?', at most 100%':''}.</p>:<div aria-live="polite">{rows.map((p,i)=>{
        const x=lossScenario(p,sizes[i],loss,percent)
        return <div key={p.id} className="ut-line"><div><b>{p.name} · {sizes[i]||'Profiled size'}</b>
          {!x?<p>No matching initial limit in these units for this size. Check the firm’s rule.</p>:<>
            <p>{x.safe>0?numeric(x.safe)+' consecutive '+(x.safe===1?'loss stays':'losses stay')+' below '+fmt(x.limit)+', leaving '+fmt(x.remaining)+'. ':''}Loss {numeric(x.hit)} reaches or exceeds the {fmt(x.limit)} limit.</p>
            <a href={x.source} target="_blank" rel="noreferrer">Initial loss rule · {dateLabel(reviewed(p.id,'maxLoss'))} ↗</a></>}
        </div></div>
      })}</div>}
      <p>Illustration from the starting balance with equal losses and no gains. {percent?'Each loss is a fixed percentage of the initial balance. ':''}Daily limits, trailing thresholds, intraday breaches and other rules may stop trading sooner.</p>
    </div>
  </details>
}

type Offer=ReturnType<typeof dealData>['offers'][number]
// A quoted price pair must agree with the actual saved offer text. Never infer a different
// plan's activation charge from a brand match or apply a maximum percentage as a price.
const published=[
  ['e8-markets','E8 Markets','SANTA','E8 One $100K','488','318','E8 One'],
  ['legends-trading','Legends Trading','LTG','Apprentice $50K','185','37','Apprentice'],
  ['funded-trading-plus','Funded Trading Plus','FTP35','2-Step Classic $100K','649','421.85','2-Step Classic'],
  ['audacity-capital','Audacity Capital','','Ability Challenge $50K','329','283','Ability Challenge'],
  ['funded-trader-markets','Funded Trader Markets','','2-Step Plus $25K','392','87','2-Step Plus'],
  ['fundednext','FundedNext Futures','','Futures $50K · challenge type unconfirmed','141.99','74.99',''],
  ['funded-futures-network','Funded Futures Network','NEXUS','MAX Standard $50K','183','54.90','']
]
export function offerExample(o:Offer){
  if(o.status!=='Verified'||!o.official)return null
  const row=published.find(([id,brand,code])=>id===o.firmId&&brand===o.brand&&code===(o.code||''))
  if(!row)return null
  const [id,,,plan,list,deal,model]=row,size=plan.match(/\$\d+K/)?.[0]
  const figures:string[]=o.detail.match(/\$\d+(?:\.\d+)?K?/g)||[]
  if(!size||!figures.includes(size)||!figures.includes('$'+list)||!figures.includes('$'+deal)||model&&!o.detail.includes(model))return null
  const cost=model&&research[id]?.plan.includes(model)?attemptCost(id,size):null
  const activation=cost&&cost.fee===Number(list)&&!cost.deferred?String(cost.activation):''
  return {plan,list,deal,activation}
}
// These examples illustrate an exact percentage on a named evaluation. They
// require explicit opt-in and never count as a confirmed checkout quote.
const examples:[string,string,string,string,number,boolean][]=[
  ['take-profit-trader','Take Profit Trader','NOFEE40','$50K',40,true],
  ['tradeday','TradeDay','SALE60','$50K',60,true],
  ['tradeify','Tradeify','DEC','$50K',30,false],
  ['traders-launch','Traders Launch','2027','$100K',30,false],
  ['my-funded-futures','My Funded Futures','CLUB','$50K',50,false]
]
export function conditional(o:Offer){
  if(o.status!=='Verified'||!o.official||/up to|selected tiers only/i.test(o.detail))return null
  const rate=examples.find(([id,brand,code])=>id===o.firmId&&brand===o.brand&&o.code===code)
  if(!rate)return null
  const [id,,,size,percent,waived]=rate
  if(!o.detail.startsWith(percent+'% off')||waived&&!/activation waived|no activation/i.test(o.detail))return null
  const quote=attemptCost(id,size)
  if(!quote||quote.deferred)return null
  return {list:String(quote.fee),deal:String(Math.round(Math.round(quote.fee*100)*(100-percent)/100)/100),activation:String(waived?0:quote.activation),
    plan:research[id].plan,percent,source:getMetric(id,'fee')?.source}
}
export function checkout(list:string,deal:string,activation:string){
  const regular=cents(list),paid=cents(deal),fee=cents(activation)
  return {saving:regular===null||paid===null?null:regular-paid,total:paid===null||fee===null?null:paid+fee}
}
export function DealCheck({o}:{o:Offer}){
  const example=offerExample(o)
  const illustration=conditional(o)
  const [used,show]=useState(false)
  const [list,setList]=useState(example?.list??''),[deal,setDeal]=useState(example?.deal??''),[activation,setActivation]=useState(example?.activation??'')
  if(o.status==='Expired')return <p>This offer has expired. It is excluded from cost estimates.</p>
  const result=checkout(list,deal,activation)
  const invalid=[list,deal,activation].some(s=>s!==''&&cents(s)===null)
  const changed=!example||list!==example.list||deal!==example.deal||activation!==example.activation
  return <details className="ut-check">
    <summary>{example?'Entry savings '+money(cents(example.list)!-cents(example.deal)!)+' · Check total':'Check a quoted price and savings'}</summary>
    <div className="ut-panel">
      <p>{example?'Published example · '+example.plan+'. '+(example.activation?'The activation field uses the listed fee.':'Activation needs confirmation.'):'Enter the amounts shown at checkout for the same plan. A coupon alone cannot confirm your price.'}</p>
      {illustration&&<>
        <button type="button" onClick={()=>{setList(illustration.list);setDeal(illustration.deal);setActivation(illustration.activation);show(true)}}>Try {illustration.percent}% off {illustration.plan} →</button>
        {used&&<p>Hypothetical if this plan qualifies. Check eligibility and renewal fees. {illustration.source&&<a href={illustration.source} target="_blank" rel="noreferrer">List price ↗</a>}</p>}
      </>}
      {([['Regular entry',list,setList],['Discounted entry',deal,setDeal],['Upfront activation',activation,setActivation]] as const).map(([name,amount,set])=>
        <label key={name}>{name} (USD)<input inputMode="decimal" placeholder="Unknown" value={amount} maxLength={11} onChange={e=>set(e.target.value.replace(/[$,]/g,''))}/></label>)}
      <div role="status">{invalid?<p>Enter nonnegative amounts with at most two decimal places.</p>:<>
        <p><b>{result.total===null?'Total needs entry and activation':money(result.total)+' to activate'}</b>{used?' · Hypothetical':changed?' · Your estimate':' · Example'}</p>
        {result.saving!==null&&<p>{money(Math.abs(result.saving))} {result.saving<0?'higher entry price':'saved on entry'}</p>}
      </>}</div>
      <p>First purchase and upfront activation only. Enter $0 only for a confirmed waiver or zero fee. Check renewals, add-ons and taxes separately. These entries stay out of scanner rankings.</p>
    </div>
  </details>
}

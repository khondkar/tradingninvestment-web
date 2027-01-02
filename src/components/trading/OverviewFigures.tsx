import { dateLabel, reviewed } from './fundedDirectory'
import { research, getMetric } from './fundedMetrics'
import { usd, costNote, type OptionCost } from './fundedDecisions'

type Figure={main:string; note?:string; compact?:boolean}
// Keep qualifiers alongside the value. A size or a price tier isn't necessarily a limit.
export function overviewFigure(field:string,raw:string):Figure{
  if(field==='split'&&/^\d+(?:\.\d+)?% to (?:the )?trader\.?$/i.test(raw))return {main:raw.split(' ')[0]}
  const phases=/^(\d+(?:\.\d+)?%)(?: then | phase 1; | in phase one (?:and |, )| in phase 1, then )(\d+(?:\.\d+)?%)(?: phase 2| in phase two)?$/.exec(raw)
  if(field==='target'&&phases)return {main:phases[1]+' → '+phases[2],note:'Phase 1 → Phase 2'}
  if(field==='target'&&/^(?:No (?:evaluation|profit) target|None)(?:[.; ]|$)/i.test(raw)){
    return {main:'None',note:raw.replace(/^(?:No (?:evaluation|profit) target|None)[.;]?\s*/i,'')||'No evaluation target'}
  }
  if(field==='maxLoss'&&raw.startsWith('$50K · $2,000 in evaluation and funding.'))
    return {main:'$2,000',note:'$50K · Enforced in real time during evaluation'}
  const splitNotes:Record<string,string>={
    '80% by default on 2-Step. Eligible scaling or Premium accounts can reach 90%.':'Up to 90% if eligible',
    '80% standard. On-demand pays 90% with separate conditions.':'Standard · 90% on demand if eligible',
    '90% under current terms · prior terms may apply':'Earlier terms may differ',
    '80% base; up to 100% through scaling':'Base · Up to 100% with scaling'
  }
  const match=/^((?:(?:From|Up to) )?(?:[$€£][\d,]+(?:\.\d+)?|\d+(?:\.\d+)?%))(?=$|[\s/·;])(?:\s*(?:[·;]\s*)?(.*))?$/i.exec(raw)
  if(!match)return {main:raw,compact:true}
  const [,main,tail='']=match
  if(field==='split'&&splitNotes[raw])return {main,note:splitNotes[raw]}
  // Don't make one choice look universal, or de-emphasize a second tier.
  if(/^(?:or |on \$[\d,]+[KM], |below \$|PRO, |simulated; |sim-funded; )/i.test(tail))return {main:raw,compact:true}
  const note=tail.replace(/^\/month\b/i,'Monthly').replace(/^one-time\b/i,'One-time')
  return {main,note}
}

export function OverviewFigure({id,field,raw,main,extra}:{id:string;field:string;raw:string;main:string;extra:string}){
  const f=overviewFigure(field,main)
  const plan=research[id].plan
  const redundant=(s?:string)=>!!s&&/^\$[\d.,]+[KM](?: Standard)?$/.test(s)&&(plan.split(' · ').includes(s)||plan.split(' · ').some(t=>t.startsWith(s+' ')))
  const note=redundant(f.note)?'':f.note
  const extraScope=extra&&!redundant(extra)?extra:''
  const feeInfo=extraScope.replace(/^(\$\d+K (?:Standard|LucidFlex)) (list price|before discounts and add-ons|before coupons)$/, (s,scope:string,rest)=>scope.split(' ').every(part=>plan.includes(part))?rest:s)
  const lead=[note,feeInfo].filter(Boolean).join(' · ')
  return <span className="fo-figure" title={raw+' · '+dateLabel(reviewed(id,field))}>
    <strong className={f.compact?'fo-words':f.main.length>9?'fo-small-number':undefined}>{f.main}</strong>
    {lead&&<small>{lead}</small>}
  </span>
}

export function ActivationNote({cost}:{cost:OptionCost|null}){
  if(!cost)return null
  const note=costNote(cost)
  if(!cost.activation&&!note)return null
  return <div className="fo-activation">
    {cost.activation>0&&<div>
      <span>{cost.monthly?'If you pass in month 1':'If you pass on your first try'}</span>
      <span>{usd(cost.fee)} entry + {usd(cost.activation)} activation = <strong>{usd(cost.totals[0])}</strong></span>
    </div>}
    {note&&<p>{note}</p>}
  </div>
}

export function OverviewTerms({id}:{id:string}){
  const terms=[['fee','Entry fee'],['target','Profit target'],['maxLoss','Maximum loss'],['split','Trader share']]
  return <dl className="fo-source-list">{terms.map(([key,label])=>{
    const m=getMetric(id,key)
    return <div key={key}><dt>{label}</dt><dd>{m?<>{m.value}
      <a href={m.source} rel="noopener noreferrer" target="_blank">Source · {dateLabel(reviewed(id,key))} ↗</a>
    </>:'Unconfirmed'}</dd></div>
  })}</dl>
}

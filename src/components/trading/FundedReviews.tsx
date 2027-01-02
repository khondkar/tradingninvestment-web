import {useState} from 'react'
import {dateLabel,firmCount,hrefFor,root,type Program} from './fundedDirectory'
import {fullWeightReviews,reviewDate,reviewFor,reviewKey} from './reviewEvidence'
import './FundedReviews.css'
import { ChartHeader, ScoreBars, scoreBand } from './ScannerViews'

type Evidence=ReturnType<typeof reviewFor>
type Site=Evidence['sources'][number]
function number(r:Evidence){
  return r.score===null?'No score':r.score.toFixed(r.kind==='average'?2:1)+' / 5'
}
function subtitle(r:Evidence){
  return r.kind==='average'?r.sourceCount+(r.weighted?' sites · Weighted':'-site average'):r.kind==='single'?'1 source':'No usable rating'
}
function sampleNote(r:Evidence){
  const count=r.sources.filter(s=>s.score!==null&&s.count!==null&&s.count<20).length
  if(!count)return ''
  if(r.kind==='single')return 'Small sample'
  return count+(count===1?' small sample':' small samples')
}
function siteLabel(s:Site){
  if(s.score!==null)return s.score.toFixed(1)+' / 5 · '+s.count!.toLocaleString('en-US')+(s.count===1?' review':' reviews')
  if(s.status==='withheld')return 'Rating withheld by platform'
  if(s.status==='closed')return 'Reviews closed on this listing'
  if(s.below)return 'Under '+s.below+' reviews · no score'
  return 'No confirmed score'
}
export function ReviewMethod(){
  return <details className="fr-method">
    <summary>How are review ratings calculated?</summary>
    <p>TradingNInvestment matches each firm to its public review profiles. We use a separate market listing when available. A brand rating can cover several products.</p>
    <p>Each review contributes one tenth of a platform’s weight, up to {fullWeightReviews} reviews. A site with 3 reviews gets 30% of a full vote. A site with 10 or 10,000 gets one vote. We multiply each score by its weight, add the results and divide by the sum of the weights. We round once to two decimals.</p>
    <p>One source keeps its original rating. We flag any sample under 20 reviews. Missing, closed and withheld scores get no weight. This is TradingNInvestment’s comparison method.</p>
    <p><a href="https://help.trustpilot.com/s/article/TrustScore-and-star-rating-explained?language=en_US" target="_blank" rel="noreferrer">Trustpilot ↗</a>, <a href="https://propfirmmatch.com/transparency" target="_blank" rel="noreferrer">Prop Firm Match ↗</a> and <a href="https://www.myfxbook.com/reviews/prop-trading-firms/27%2C1" target="_blank" rel="noreferrer">Myfxbook ↗</a> collect feedback differently. Counts stay separate because the same trader can review a firm on several sites.</p>
    <p>Each source shows its own snapshot date. We did not independently verify each reviewer. Forums, likes, editorial grades and payout amounts are excluded. Ratings can change and cannot establish solvency or your chance of a payout.</p>
  </details>
}
function Detail({s,totalWeight}:{s:Site;totalWeight:number}){
  return <div className="fr-site">
    <div>{s.source?<a href={s.source} target="_blank" rel="noreferrer">{s.platform} ↗</a>:s.platform}</div>
    <strong>{siteLabel(s)}</strong>
    {s.score!==null&&<span className="fr-track" aria-hidden="true"><i style={{width:s.score*20+'%'}}/></span>}
    {s.score!==null&&<div>{totalWeight===s.weight?'Only source':(100*s.weight/totalWeight).toFixed(1)+'% of rating'}{s.count!<20&&<b> · Small sample</b>}</div>}
    {s.source&&<div>{s.listing} · {dateLabel(s.snapshot!)}</div>}
  </div>
}
function Breakdown({r,method=true}:{r:Evidence;method?:boolean}){
  const used=r.sources.filter(s=>s.weight>0)
  const numerator=used.map(s=>s.score!.toFixed(1)+(r.weighted?' × '+s.weight.toFixed(1):'')).join(' + ')
  const totalWeight=used.reduce((n,s)=>n+s.weight,0)
  const denominator=totalWeight.toFixed(r.weighted?1:0)
  return <div className="fr-details">
    <div className="fr-sources">{r.sources.map(s=><Detail key={s.platform} s={s} totalWeight={totalWeight}/>)}</div>
    <p>{r.kind==='average'?'('+numerator+') ÷ '+denominator+' = '+r.score!.toFixed(2)+' out of 5.':r.kind==='single'?used[0].platform+' is the only source with a score. Its rating is shown unchanged.':'No eligible rating. Missing scores never count as zero.'} Brand feedback only. Check payout rules separately.</p>
    {method&&<ReviewMethod/>}
  </div>
}
export function Reviews({p,full=false}:{p:Program;full?:boolean}){
  const r=reviewFor(p)
  const label=<><strong>{number(r)}</strong> · {subtitle(r)}{r.withheld?' · Source withheld':''}{r.smallSample?' · '+sampleNote(r):''}</>
  if(full)return <section className="fr-profile">
    <div className="fr-top"><h3>Customer reviews</h3><div>{label}</div></div>
    <a className="fr-explore" href={root+'?view=reviews&pick='+r.id} aria-label={'Explore '+p.name+' review weights and compare firms'}>Compare ratings by site →</a>
    <Breakdown r={r}/>
  </section>
  return <details className="fr-fold"><summary>Firm reviews · {label}</summary><Breakdown r={r}/></details>
}
export function ReviewButton({p,active,toggle,compact=false}:{p:Program;active:boolean;toggle:()=>void;compact?:boolean}){
  const r=reviewFor(p)
  if(compact)return <button type="button" className="fr-toggle fo-review" aria-expanded={active} onClick={toggle}
    aria-label={p.name+' reviews · '+number(r)+' · '+subtitle(r)+(r.smallSample?' · '+sampleNote(r):'')+(r.withheld?' · Withheld source':'')}>
    <span aria-hidden="true">★</span> {number(r)}<span className="fo-rating-meta"><span className="fo-rating-method">{r.sourceCount>0?' · '+r.sourceCount+(r.sourceCount===1?' source':' sources'):''}{r.weighted?' · Weighted':''}</span>{r.smallSample?' · Small sample':''}{r.withheld?' · Withheld source':''}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true" width="14" height="14"><path d={active?'M4 10l4-4 4 4':'M4 6l4 4 4-4'} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>
  return <button type="button" className="fr-toggle" aria-expanded={active} onClick={toggle}>
    <span aria-hidden="true">★</span> {r.score===null?'Reviews · No score':number(r)+' · '+subtitle(r)}{r.withheld?' · Withheld source':''}{r.smallSample?' · '+sampleNote(r):''} {active?'⌃':'⌄'}
  </button>
}
export function ReviewTable({rows,toggle,selected}:{rows:Program[];toggle:(id:string)=>void;selected:string[]}){
  const [mode,change]=useState('all')
  const [band,setBand]=useState(-1)
  const unique=Array.from(new Map(rows.map(p=>[reviewKey(p),p])).values()).map(p=>rows.find(x=>x.id===reviewKey(p))??p)
  const entries=unique.map(p=>({p,r:reviewFor(p)}))
  const single=entries.length===1
  const firms=firmCount(unique)
  const n=(count:number)=>entries.filter(e=>e.r.sourceCount===count).length
  const covered=entries.filter(e=>mode==='all'||e.r.sourceCount===Number(mode))
  const shown=covered.filter(({r})=>band<0||scoreBand(r.score)===band)
  return <section className="fr-view">
    <div className="sv-paper">
      <ChartHeader>Firm reviews · {dateLabel(reviewDate)}</ChartHeader>
      <div className="sv-inside">
        {single?<h2>{entries[0].p.name} reviews</h2>:<ScoreBars scores={covered.map(e=>e.r)} band={band} select={setBand}/>}
        <div className="sv-caption">{firms} {firms===1?'firm':'firms'} · {entries.length} market {entries.length===1?'listing':'listings'} before filters. Sites with fewer than {fullWeightReviews} reviews carry less weight.</div>
        <div className="sv-source">Trustpilot · Prop Firm Match · Myfxbook</div>
      </div>
    </div>
    {!single&&firms>0&&<div className="fr-controls" role="group" aria-label="Review coverage">
      {([['all','All',entries.length],['3','3 sources',n(3)],['2','2 sources',n(2)],['1','1 source',n(1)],['0','No score',n(0)]] as const)
      .map(([key,text,count])=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>{setBand(-1);change(key)}}>{text} · {count}</button>)}
    </div>}
    <ReviewMethod/>
    {!shown.length&&<p role="status">No listings match this selection. Try another firm or select All.</p>}
    {shown.map(({p,r})=><div className="fr-listing" key={p.id}>
      <details open={single}><summary><span>{p.name}<small>{p.market}{r.withheld?' · '+r.sources.filter(s=>s.status==='withheld').map(s=>s.platform).join(', ')+' withheld the score':''}</small></span>
      <span>{number(r)}<small>{subtitle(r)}</small>{r.smallSample&&<small>{sampleNote(r)}</small>}</span></summary>
      <Breakdown r={r} method={false}/>
      <div className="fr-footer"><a href={hrefFor(p)}>View rules and plans →</a><button type="button" aria-pressed={selected.includes(p.id)} onClick={()=>toggle(p.id)}>{selected.includes(p.id)?'✓ Selected':'+ Compare'}</button></div></details>
    </div>)}
  </section>
}

import { useState, type ReactNode } from 'react'
import { attemptCost, usd } from './fundedDecisions'
import { dateLabel, root } from './fundedDirectory'
import type { dealData } from './fundedDeals'
import type { PriceRow } from './quickPrices'

const icons={
  all:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  prices:'M12 2v20 M17 6H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6',
  featured:'M12 2.5l2.96 6.14 6.81.98-4.93 4.8 1.16 6.76L12 18l-6 3.18 1.16-6.76-4.93-4.8 6.81-.98Z',
  payouts:'M12 2C9 4 6 5 3.5 5.5v5c0 5 3 9 8.5 11.5 5.5-2.5 8.5-6.5 8.5-11.5v-5C18 5 15 4 12 2Z M8 11l3 3 5-5',
  deals:'M3 3h9l9 9a2 2 0 0 1 0 2L14 21a2 2 0 0 1-2 0l-9-9Z M8 7a1 1 0 1 0 .01 0',
  match:'M20 9V7H5a2 2 0 0 1 0-4h13v4 M3 5v14a2 2 0 0 0 2 2h15v-5 M21 11h-5a2.5 2.5 0 1 0 0 5h5z',
  reviews:'M20 3H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3v4l5-4h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z M7 8h10 M7 13h6',
}
export function TabIcon({name}:{name:keyof typeof icons}){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>
}
export function ChartHeader({children}:{children:ReactNode}){
  return <div className="sv-band"><span>{children}</span><span className="sv-mark"><img src="/favicon.svg" alt="TradingNInvestment logo" width="22" height="22"/>TradingNInvestment</span></div>
}

export function ceiling(max:number,intervals:number){
  const unit=Math.max(1,max)/intervals
  const order=10**Math.floor(Math.log10(unit))
  return order*([1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*order>=unit)??10)*intervals
}
function Grid({top,steps=4,money=false}:{top:number;steps?:number;money?:boolean}){
  return <div className="sv-grid" aria-hidden="true">{Array.from({length:steps+1},(_,i)=>{
    const tick=Math.round(top*i/steps)
    return <span style={{bottom:100*i/steps+'%'}} key={i}><span>{money?usd(tick):tick}</span></span>
  })}</div>
}

export const scoreBands=[
  {label:'Under 3',lo:0,hi:3},{label:'3–3.49',lo:3,hi:3.5},{label:'3.5–3.99',lo:3.5,hi:4},
  {label:'4–4.49',lo:4,hi:4.5},{label:'4.5–5',lo:4.5,hi:6},
]
export function scoreBand(score:number|null){
  return score===null?-1:scoreBands.findIndex(b=>score>=b.lo&&score<b.hi)
}
type Rating={score:number|null;sourceCount:number}
export function ScoreBars({scores,band,select}:{scores:Rating[];band:number;select:(band:number)=>void}){
  const rated=scores.filter(s=>s.score!==null)
  const high=rated.filter(s=>s.score!>=4)
  const sole=high.filter(s=>s.sourceCount===1).length
  if(!rated.length)return <><h2>No published scores in this selection</h2><p>Missing ratings are excluded from the chart.</p></>
  const bins=scoreBands.map(({label},i)=>{
    const matches=rated.filter(s=>scoreBand(s.score)===i)
    const multi=matches.filter(s=>s.sourceCount>1).length
    return {label,multi,one:matches.length-multi,count:matches.length}
  })
  const max=Math.max(...bins.map(b=>b.count))
  const interval=Math.ceil(ceiling(max,5)/5)
  const steps=Math.ceil(max/interval)
  const top=steps*interval
  const chosen=bins[band]
  return <>
    <h2><em>{high.length} of {rated.length}</em> listings score 4 or higher</h2>
    <p className="sv-deck">{high.length?<>Of those, <b>{sole}</b> {sole===1?'has':'have'} a rating from just one review site.</>:'Scores use a five-point scale.'} {scores.length>rated.length&&<>{scores.length-rated.length} unrated listings excluded.</>}</p>
    <div className="sv-key"><span>2 or 3 review sites</span><span>1 review site</span></div>
    <div className="sv-distribution">
      <Grid top={top} steps={steps}/>
      {bins.map(({label,multi,one,count},i)=>
        <button type="button" key={label} aria-pressed={i===band} disabled={!count} onClick={()=>select(band===i?-1:i)}
          aria-label={label+' stars, '+count+' listings, '+multi+' with multiple sites and '+one+' with one site'} title={label+' stars · '+multi+' with multiple sites · '+one+' with one site'}>
          <span className="sv-column" style={{height:100*count/top+'%'}}>
            <b>{count}</b>
            {one>0&&<span style={{height:100*one/count+'%'}}>{one/top>.13&&one}</span>}
            {multi>0&&<span className="sv-multi" style={{height:100*multi/count+'%'}}>{multi/top>.13&&multi}</span>}
          </span>
          <span className="sv-axis-name">{label}</span>
        </button>)}
    </div>
    <div className="sv-selection" role="status">
      {chosen?<><b>{chosen.label} stars · {chosen.count} listings</b><span>{chosen.multi} multi-site · {chosen.one} single-site</span><button onClick={()=>select(-1)}>Clear range ×</button></>:
        <><b>Rating out of 5</b><span>Select a column to see the listings.</span></>}
    </div>
  </>
}

export function PriceSnapshot({plans,tries,pinned,cheapest}:{plans:PriceRow[];tries:number;pinned:boolean;cheapest?:PriceRow}){
  const low=plans[0],high=plans.at(-1)!
  const gap=Math.round((high.total!-low.total!)*100)/100
  const contrast=!pinned&&high===cheapest&&high.entry<low.entry&&gap>0
  const top=ceiling(high.total!,4)
  return <>
    <h2>{contrast?<><em>{usd(high.entry)}</em> to start, <em>{usd(high.total!)}</em> after activation</>:pinned?<>Pinned plans range from <em>{usd(low.total!)}</em> to <em>{usd(high.total!)}</em></>:<>The lowest total is <em>{usd(low.total!)}</em></>}</h2>
    <p className="sv-deck">{contrast?<>{high.p.name} has the lowest entry fee. {low.p.name} costs <b>{usd(gap)} less</b> overall.</>:<>Each total includes {tries} {tries===1?'entry payment':'entry payments'} and one activation.</>}</p>
    <div className="sv-key"><span>Entry{tries>1?' × '+tries:''}</span><span>Activation</span></div>
    <div className="sv-fees">
      <div className="sv-fee-scale" aria-hidden="true">{[0,1,2,3,4].map(i=><span key={i}>{usd(i*top/4)}</span>)}</div>
      {plans.map(({p,entry,activation,label,total,cost},i)=>{
        const payments=entry*tries
        const fits=(v:number)=>v/top>=Math.max(.14,usd(v).length*.032)
        return <div className="sv-fee" key={i}>
          <div><b>{p.name}</b><small>{label}</small></div>
          <div className="sv-fee-plot" aria-hidden="true">
            <i style={{width:100*payments/top+'%'}}>{activation!==0&&fits(payments)&&usd(payments)}</i>
            <i style={{width:100*activation!/top+'%'}}>{fits(activation!)&&usd(activation!)}</i>
          </div>
          <div><b>{usd(total!)}</b><small>{cost?.deferred?'Fee at payout':activation===0?'No activation fee':usd(payments)+' + '+usd(activation!)}</small></div>
        </div>
      })}
    </div>
    <div className="sv-caption">{pinned?'Pinned plans with complete costs.':contrast?'Lowest totals and the lowest entry fee.':'Lowest available totals.'} USD list prices · Discounts excluded.</div>
  </>
}

export function FeaturedExample(){
  const standard=attemptCost('topstep','$50K'),alternate=attemptCost('topstep','$50K',true)
  const [pick,setPick]=useState<number>()
  if(!standard?.monthly||!alternate?.monthly)return null
  const series=[standard,alternate].map(c=>Array.from({length:6},(_,i)=>Math.round((c.fee*(i+1)+c.activation)*100)/100))
  const swap=series[0].findIndex((n,i)=>n<series[1][i])
  const index=pick??(swap>0?swap:0)
  const top=ceiling(Math.max(...series.flat()),3)
  const diff=series[0][index]-series[1][index]
  const x=(i:number)=>100*(i+.5)/6
  const y=(fee:number)=>100*(1-fee/top)
  const title=swap>0&&series[0][0]>series[1][0]?<>Standard costs less from <em>month {swap+1}</em></>:'How long does it take to pass?'
  return <div className="sv-paper">
    <ChartHeader>Topstep · $50K</ChartHeader>
    <div className="sv-inside">
      <h2>{title}</h2>
      <p className="sv-deck">Standard costs {usd(standard.fee)}/month plus {usd(standard.activation)} to activate. The other plan costs {usd(alternate.fee)}/month with no activation fee.</p>
      <div className="sv-key"><span>Standard</span><span>No activation fee</span></div>
      <div className="sv-cross">
        <Grid top={top} steps={3} money/>
        <div className="sv-guide" style={{left:x(index)+'%'}}/>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          {series.map((points,j)=><polyline key={j} stroke={j?'var(--sv-blue)':'var(--sv-teal)'} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round"
            points={points.map((fee,i)=>x(i)+','+y(fee)).join(' ')}/>)}
        </svg>
        {series[0].map((v,i)=><button type="button" key={i} aria-pressed={i===index} onClick={()=>setPick(i)}
          aria-label={'Month '+(i+1)+', Standard '+usd(v)+', no activation fee '+usd(series[1][i])}>
          {series.map((points,j)=><i key={j} style={{top:y(points[i])+'%'}}/>)}
          <span>{i+1} mo</span>
        </button>)}
      </div>
      <div className="sv-reading" role="status">
        <div>Standard <b>{usd(series[0][index])}</b></div>
        <div>No activation fee <b>{usd(series[1][index])}</b></div>
        <div>Month {index+1} <b>{diff?(diff<0?'Standard':'No activation fee')+' saves '+usd(Math.abs(diff)):'Both cost the same'}</b></div>
      </div>
      <div className="sv-caption sv-line"><span>Choose a month to compare both plans.</span><a href={root+'topstep/#topstep-example'}>See assumptions →</a></div>
    </div>
  </div>
}

type Deal=ReturnType<typeof dealData>['offers'][number]
type DealGroup=Deal['status']
const dealGroups={
  Verified:{color:'#007365',note:'The firm published these offers. Confirm the price at checkout.'},
  'Not verified':{color:'#376da4',note:'We couldn’t verify the exact terms of these offers with the firms.'},
  Expired:{color:'#b34831',note:'The listed deadline has passed. These are historical offers.'},
  'Previously verified':{color:'#99620d',note:'The latest check failed or the confirmation is seven days old. Check the current terms with the firm.'},
}
export function OfferChart({offers,active,choose}:{offers:Deal[];active:string;choose:(s:DealGroup|'All')=>void}){
  const [hover,setHover]=useState<number|null>(null)
  const [pinned,pin]=useState<number|null>(null)
  const [focus,setFocus]=useState<number|null>(null)
  const [cursor,setCursor]=useState(0)
  const [legend,setLegend]=useState<DealGroup|null>(null)
  const parts=(Object.keys(dealGroups) as DealGroup[]).map(name=>({
    name,...dealGroups[name],items:offers.filter(o=>o.status===name)
  })).filter(p=>p.items.length)
  const units=parts.flatMap(p=>p.items)
  const total=units.length
  if(!total)return <h2>No matching offers</h2>
  const verified=parts.find(p=>p.name==='Verified')?.items.length??0
  const preview=legend===null?hover??focus??pinned:null
  const deal=preview===null?null:units[preview]
  const group=parts.find(p=>p.name===(legend??active))
  const matches=(o:Deal)=>group?group.name===o.status:active==='PropScorer'?o.propScorer:active==='All'
  const selected=units.filter(matches)
  const firms=new Set(selected.map(o=>o.firmId||o.brand)).size
  return <>
    <h2><em>{verified} of {total}</em> offers verified</h2>
    <p className="sv-deck sv-touch-hint">Tap a square to pin an offer. Tap again to clear.</p>
    <div className="sv-mosaic" onKeyDown={e=>{
      if(e.key==='Escape'){pin(null);setHover(null);setFocus(null);setLegend(null)}
    }}>
      <div className="sv-units" role="group" aria-label="Offers. Use arrow keys to explore, Enter to pin, Escape to clear."
        onPointerLeave={()=>setHover(null)} onPointerCancel={()=>setHover(null)}>
        {units.map((o,i)=><button className="sv-square" type="button" key={i}
          aria-label={o.brand+', '+o.status+(o.code?', code '+o.code:'')+', '+o.detail}
          aria-pressed={pinned===i} tabIndex={cursor===i?0:-1}
          data-current={preview===i}
          data-muted={preview!==i&&!matches(o)}
          onPointerEnter={e=>{if(e.pointerType!=='touch'){setHover(i);setFocus(null)}}}
          onClick={()=>pin(pinned===i?null:i)}
          onFocus={e=>{setCursor(i);if(e.currentTarget.matches(':focus-visible'))setFocus(i)}}
          onBlur={()=>setFocus(null)}
          onKeyDown={e=>{
            if(!e.key.startsWith('Arrow')&&e.key!=='Home'&&e.key!=='End')return
            const grid=e.currentTarget.parentElement!
            const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
            const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-cols,ArrowDown:i+cols,Home:0,End:total-1}[e.key]
            if(next===undefined)return
            e.preventDefault()
            setHover(null)
            setLegend(null)
            if(next>=0&&next<total)(grid.children[next] as HTMLButtonElement).focus()
          }}>
          <i style={{backgroundColor:dealGroups[o.status].color}}/>
        </button>)}
      </div>
      <div className="sv-status" onPointerLeave={()=>setLegend(null)} onPointerCancel={()=>setLegend(null)}>
        {parts.map(({name,color,items})=><button type="button" aria-pressed={active===name} key={name}
          data-preview={deal?.status===name||legend===name}
          onPointerEnter={e=>{if(e.pointerType!=='touch')setLegend(name)}}
          onClick={()=>choose(active===name?'All':name)}>
          <span><i style={{backgroundColor:color}}/>{name}</span><b>{items.length}</b><span>{(100*items.length/total).toFixed(1)}%</span>
        </button>)}
      </div>
      <div className="sv-offer" role="status" aria-atomic="true">
        {deal?<><div><strong>{deal.brand}</strong>
          <span style={{color:dealGroups[deal.status].color}}>{deal.status}</span>
          {deal.code&&<span>Code <b>{deal.code}</b></span>}
          {deal.endsOn&&<span>{deal.status==='Expired'?'Ended ':'Ends '}{dateLabel(deal.endsOn)}</span>}
          {preview===pinned&&<span className="sv-pinned">Pinned</span>}
        </div>{deal.detail}</>:<>
          <div><strong>{group?.name??(active==='All'?'All offers':active)}</strong>
            <span>{selected.length} {selected.length===1?'offer':'offers'} · {firms} {firms===1?'firm':'firms'}</span>
          </div>
          {group?.note??(active==='No offer on file'?'Firms without offers appear in the list below.':<span>
            <span className="sv-hover-hint">Hover over a square to preview an offer. Click or tap to pin it. </span>
            Select a status to filter the list.
          </span>)}
        </>}
      </div>
    </div>
    <div className="sv-caption">Verified means the firm published the offer. Checkout hasn’t been tested. Firms without an offer are excluded.</div>
  </>
}

export function BudgetCurve({totals,budget,count,change}:{totals:number[];budget:string;count:number;change:(n:string)=>void}){
  if(!totals.length)return <h2>No complete prices for these filters</h2>
  const steps=totals.length<4?totals.length:4
  const cap=steps*Math.ceil(totals.length/steps)
  const max=ceiling(Math.max(10,...totals),4)
  const spent=budget===''?max:Math.min(max,Math.max(0,Number(budget)))
  const pos=100*spent/max
  const y=(n:number)=>100*(1-n/cap)
  const path='M0 100'+totals.map((fee,i)=>' H'+(100*fee/max)+' V'+y(i+1)).join('')+' H100'
  return <>
    <h2 aria-live="polite">{budget?<><em>{usd(Number(budget))}</em> covers <em>{count} of {totals.length}</em> {totals.length===1?'option':'options'}</>:<>{totals.length} priced {totals.length===1?'option':'options'} from <em>{usd(totals[0])}</em></>}</h2>
    <p className="sv-deck">{count<totals.length?<>The next option costs <b>{usd(totals[count])}</b> including activation.</>:<>The highest total is <b>{usd(totals.at(-1)!)}</b> including activation.</>} Drag the budget marker to explore.</p>
    <div className="sv-curve-label">Options within budget</div>
    <div className="sv-curve">
      <Grid top={cap} steps={steps}/>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={path+' V100 Z'} fill="#007565" fillOpacity=".11"/>
        <path d={path} fill="none" stroke="var(--sv-teal)" strokeWidth="2.8" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="sv-guide" style={{left:pos+'%'}}><i style={{top:y(count)+'%'}}/></div>
      <div className="sv-curve-axis">{[0,1,2,3,4].map(i=><span key={i}>{usd(i*max/4)}</span>)}</div>
      <input aria-label="Explore total budget in dollars" type="range" step="1" min={0} max={max} value={spent} onChange={e=>change(e.target.value)}/>
    </div>
    <div className="sv-line sv-selection"><b>{count} within budget</b><span>{totals.length-count} above budget</span><span>From {usd(totals[0])} including activation</span></div>
  </>
}

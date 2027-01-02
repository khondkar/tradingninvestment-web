import { useId, useState, type CSSProperties } from 'react'
import data from './funded-payout-history.json'
import { ceiling } from './ScannerViews'
import { methodology } from './payoutEvidence'
import { root } from './fundedDirectory'
import './PayoutHistory.css'

const months=data.history_to_date
type Month=typeof months[number]
const last=months.length-1
const latest=months[last]
const indexUrl='https://payoutjunction.com/statistics/archive'
const utc=(month:string)=>new Date(month+'-01T00:00:00Z')
const date=(month:string,short=false)=>utc(month).toLocaleDateString('en-US',{month:short?'short':'long',year:'numeric',timeZone:'UTC'})
const num=(v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:0})
const usd=(v:number)=>'$'+num(v)
const compact=(v:number,digits=1)=>v.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:digits})
const pct=(part:number,total:number)=>(100*part/total).toFixed(1)+'%'
const metrics={
  usd:{name:'Total USD',read:(m:Month)=>m.usd,format:(v:number)=>'$'+compact(v,2)},
  count:{name:'Transfers',read:(m:Month)=>m.count,format:num},
  median:{name:'Median transfer',read:(m:Month)=>m.median,format:usd},
  mean:{name:'Average transfer',read:(m:Month)=>m.usd/m.count,format:usd}
}
type Metric=keyof typeof metrics
const codes=Object.keys(metrics) as Metric[]
const pairs=[['count','median'],['usd','mean']] as const
const periods=[12,months.length]
const latestMonth=date(latest.month)
const topShare=pct(data.top5.reduce((v,f)=>v+f.usd,0),latest.usd)
const bucketName=({lo,hi}:typeof data.size_buckets[number])=>!lo?'Under '+usd(hi!):hi?usd(lo)+' to <'+usd(hi):usd(lo)+'+'
const csv=[
  ['Month (UTC)','Total USD','Transfers','Median USD','Mean USD (TNI)','Attribution','Source','Licence'],
  ...months.map(m=>[m.month,m.usd.toFixed(2),m.count,m.median.toFixed(2),(m.usd/m.count).toFixed(2),data.attribution,data.source,data.licence_url])
].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
const download='data:text/csv;charset=utf-8,'+encodeURIComponent(csv)
function Credit(){
  return <div className="ph-source">
    <a href={data.source} target="_blank" rel="noopener noreferrer">Payout Junction ↗</a> · {latestMonth} · <a href={data.licence_url} target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
    <span>Charts by TradingNInvestment</span>
  </div>
}

// A short, visible HTML answer for the permanent guide, including clients without JS.
export function PayoutSummary(){
  return <section className="ph-summary">
    <h2>Monthly prop firm payout trends</h2>
    <p>In <time dateTime={latest.month}>{latestMonth}</time>, <a href={data.source}>Payout Junction</a> tracked <b>{num(latest.count)} on-chain transfers</b> worth <b>{metrics.usd.format(latest.usd)}</b> across {data.month.firms} firms. The median transfer was <b>{usd(latest.median)}</b>. These wallet transfers can include business expenses and exclude bank and card payments.</p>
    <a href={root+'?view=payouts&history=1#verified-payouts'}>Explore all {months.length} months and transfer sizes →</a>
    <MonthlyTable/>
  </section>
}
export function MonthlyTable(){
  return <details className="ph-table">
    <summary>All {months.length} months of tracked transfers</summary>
    <div tabIndex={0} role="region" aria-label="Monthly payout data">
      <table>
        <caption>All tracked firms · UTC calendar months · USD</caption>
        <thead><tr><th scope="col">Month</th>{codes.map(k=><th key={k} scope="col">{metrics[k].name}</th>)}</tr></thead>
        <tbody>{[...months].reverse().map(m=><tr key={m.month}>
          <th scope="row"><time dateTime={m.month}>{date(m.month,true)}</time></th>
          <td>{usd(m.usd)}</td><td>{num(m.count)}</td><td>{usd(m.median)}</td><td>{usd(m.usd/m.count)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <Credit/>
  </details>
}
const teal='#007966',blue='#4259b5'
const axis=(v:number,kind:Metric)=>(kind==='count'?'':'$')+compact(v,2)
function move(v:number,b:number){
  if(!b)return '—'
  const delta=(v/b-1)*100
  return (delta>0?'+':delta<0?'−':'')+Math.abs(delta).toFixed(1)+'%'
}
const comparisons=(m:Month,prev:Month|undefined,pair:number)=>{
  if(!prev)return ['First month','on file']
  const [a,b]=pairs[pair]
  const diff=metrics[a].read(m)-metrics[a].read(prev)
  const med=metrics[b].read(m)-metrics[b].read(prev)
  return [
    (diff>0?'More':diff<0?'Fewer':'Same')+(pair?' dollars':' transfers'),
    (med>0?'higher':med<0?'lower':'steady')+(pair?' average':' median')
  ]
}

// One shared time axis. Stacked marks have the same width and scale within each period.
// The dollar line has its own explicitly labelled scale, never a second overlaid axis.
export function trendGeometry(rows:Month[],kind:Metric){
  const vals=rows.map(metrics[kind].read)
  const isBars=kind==='count'||kind==='usd'
  const high=Math.max(...vals),low=Math.min(...vals)
  const step=isBars?ceiling(high,2)/2:ceiling(Math.max(1,high-low)*1.2,4)/4
  const min=isBars?0:Math.max(0,Math.floor((low-step*.2)/step)*step)
  const max=isBars?2*step:min+Math.max(2,Math.ceil((high-min)/step/2)*2)*step
  return {min,max,values:vals.map(v=>(v-min)/(max-min)),ticks:[max,(min+max)/2,min]}
}
function Track({rows,kind,active}:{rows:Month[];kind:Metric;active:number}){
  const {values,ticks}=trendGeometry(rows,kind)
  const id='plot'+useId().replace(/[^a-zA-Z0-9]/g,'')
  const bars=kind==='count'||kind==='usd'
  const color=bars?teal:blue
  const path=values.map((v,j)=>(j?'L':'M')+((j+.5)*1000/values.length).toFixed(2)+' '+(100*(1-v)).toFixed(3)).join(' ')
  const edge=500/values.length
  return <div className="ph-track" aria-hidden="true">
    {ticks.map((t,j)=><div key={j} className="ph-rule" style={{top:j*50+'%'}}><span>{axis(t,kind)}</span></div>)}
    {!bars&&<svg className="ph-line" viewBox="0 0 1000 100" preserveAspectRatio="none">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".16"/><stop offset="1" stopColor={color} stopOpacity=".012"/></linearGradient></defs>
      <path d={path+' L'+(1000-edge)+' 100 L'+edge+' 100 Z'} fill={'url(#'+id+')'}/>
      <path d={path} fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    </svg>}
    <div className="ph-marks">{values.map((v,j)=><div key={j} data-focus={active===j}>
      {bars?<i style={{height:100*v+'%'}}/>:<b style={{bottom:100*v+'%'}}/>}
    </div>)}</div>
  </div>
}

function Readout({kind,i}:{kind:Metric;i:number}){
  const {name,read,format}=metrics[kind]
  const m=months[i],prior=months[i-1],yearAgo=months[i-12]
  const value=read(m)
  return <div className="ph-number">
    <span className="ph-k">{name}</span>
    <div><strong>{format(value)}</strong>{prior&&<span className="ph-delta" data-dir={Math.sign(value-read(prior))}>{move(value,read(prior))}</span>}</div>
    <div className="ph-context">{prior?<>{format(read(prior))} in {date(prior.month,true)}</>:'First month on file'}</div>
    <small>{yearAgo?move(value,read(yearAgo))+' year over year':'No prior year on file'}</small>
  </div>
}
function Trends(){
  const [pair,setPair]=useState(0)
  const [span,setSpan]=useState(periods[0])
  const [cursor,select]=useState(last)
  const [hover,preview]=useState<number>()
  const start=Math.max(0,months.length-span)
  const series=months.slice(start)
  const i=hover??cursor,point=months[i],prior=months[i-1]
  const [a,b]=pairs[pair]
  const labels=comparisons(point,prior,pair)
  const focus=100*(i-start+.5)/series.length+'%'
  const jump=(v:number)=>{preview(undefined);select(Math.max(start,Math.min(last,v)))}
  const valueText=[date(point.month),...pairs[pair].map(k=>metrics[k].name+' '+metrics[k].format(metrics[k].read(point)))].join(', ')
  const ticks=[0,1,2,3].map(v=>Math.round((series.length-1)*v/3))
  const x=(j:number)=>100*(j+.5)/series.length+'%'
  return <section className="ph-chapter ph-trend" aria-label="Monthly prop firm payout trends">
    <div className="ph-intro">
      <div className="ph-eyebrow">On-chain transfers · All firms</div>
      <div className="ph-tabs" role="group" aria-label="Months shown">
        {periods.map(n=><button type="button" key={n} aria-pressed={span===n} onClick={()=>{setSpan(n);preview(undefined);select(Math.max(cursor,months.length-n))}}>{n===12?'12 months':'All '+n}</button>)}
      </div>
    </div>
    <h2>{labels[0]}{prior?',':' '}<em>{prior?' ':''}{labels[1]}</em></h2>
    <p className="ph-lede">{pair?<>{num(point.count)} transfers with a median of {usd(point.median)}</>:<>{metrics.usd.format(point.usd)} in tracked transfers · {usd(point.usd/point.count)} average</>}{point===latest?' · '+data.month.firms+' firms':''}</p>
    <div className="ph-choices">
      <div className="ph-links" role="group" aria-label="Choose the chart metric">
        {['Transfers & median','Total & average'].map((title,k)=><button key={title} type="button" aria-pressed={pair===k} onClick={()=>setPair(k)}>{title}</button>)}
      </div>
      <div className="ph-step">
        <button type="button" aria-label="Previous month" disabled={cursor===start} onClick={()=>jump(cursor-1)}>‹</button>
        <time dateTime={point.month}>{date(point.month,true)}</time>
        <button type="button" aria-label="Next month" disabled={cursor===last} onClick={()=>jump(cursor+1)}>›</button>
      </div>
    </div>
    <div className="ph-timeline" data-full={span>12} style={{'--at':focus,'--cell':100/series.length+'%'} as CSSProperties}>
      {[a,b].map(kind=><div key={kind} className="ph-row">
        <Readout kind={kind} i={i}/><Track rows={series} kind={kind} active={i-start}/>
      </div>)}
      <div className="ph-x" aria-hidden="true">{ticks.map(j=><span key={j} style={{left:x(j)}}>{date(series[j].month,true).replace(/ 20/,' ’')}</span>)}</div>
      <div className="ph-touch">
        <input type="range" aria-label="Explore both charts by month" min={start} max={last} step={1} value={i} aria-valuetext={valueText}
          onChange={e=>jump(e.currentTarget.valueAsNumber)}
          onPointerMove={e=>{
            if(e.pointerType!=='mouse'||e.buttons)return
            const r=e.currentTarget.getBoundingClientRect()
            preview(Math.max(start,Math.min(last,start+Math.floor(series.length*(e.clientX-r.left)/r.width))))
          }} onPointerDown={e=>{
            const r=e.currentTarget.getBoundingClientRect()
            if(e.pointerType==='mouse')jump(start+Math.floor(series.length*(e.clientX-r.left)/r.width))
          }}
          onPointerLeave={()=>preview(undefined)} onBlur={()=>preview(undefined)} onKeyDown={()=>preview(undefined)}/>
      </div>
    </div>
    <div className="ph-actions">
      {cursor===last?<span>Explore both charts by month</span>:<button type="button" onClick={()=>jump(last)}>Latest month ↗</button>}
      <a download={'TNI-payouts-'+latest.month+'.csv'} href={download}>Download CSV ↓</a>
    </div>
    <div className="ph-limit">Changes compare with the previous month. Wallet transfers can include business expenses. Bank and card payments are excluded.</div>
    <Credit/>
  </section>
}

const limits=data.size_buckets.flatMap(b=>b.hi===null?[]:[b.hi])
export function shareBelow(limit:number){
  return data.size_buckets.reduce((sum,b)=>{
    if(b.hi!==null&&b.hi<=limit){sum.count+=b.count;sum.usd+=b.usd}
    return sum
  },{count:0,usd:0})
}
function Breakdown(){
  const [limit,setLimit]=useState(1000)
  const small=shareBelow(limit)
  // The edge of every strand represents the same quantile of the selected subset.
  // Each endpoint is normalised against its own total, independent of the other.
  const left=100*small.count/latest.count,right=100*small.usd/latest.usd
  const ribbon=(l:number,r:number)=>'M0 '+l+' C43 '+l+' 57 '+r+' 100 '+r
  const path=(a:number,b:number)=>ribbon(a,b)+' V0 H0 Z'
  const id='bands'+useId().replace(/[^a-zA-Z0-9]/g,'')
  return <section className="ph-chapter ph-distribution">
    <div className="ph-eyebrow">Transfer sizes · {date(latest.month,true)}</div>
    <h2>Where did the <em>dollars go?</em></h2>
    <div className="ph-threshold"><label htmlFor={id+'select'}>Transfers under</label>
      <select id={id+'select'} value={limit} onChange={e=>setLimit(Number(e.target.value))}>
        {limits.map(v=><option key={v} value={v}>{usd(v)}</option>)}
      </select>
    </div>
    <div className="ph-flows" aria-live="polite">
      <div className="ph-side"><strong>{pct(small.count,latest.count)}</strong>of transfers<span>{num(small.count)} of {num(latest.count)}</span></div>
      <div className="ph-stream" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="0"><stop stopColor={teal}/><stop offset="1" stopColor={blue}/></linearGradient></defs>
          <rect width="100" height="100" fill="#ecf1f6"/>
          <path d={path(left,right)} fill={'url(#'+id+')'} opacity=".16"/>
          {Array.from({length:23},(_,k)=><path key={k} d={ribbon(left*(k+1)/24,right*(k+1)/24)} fill="none" stroke={'url(#'+id+')'} opacity=".45" strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
          <path d={ribbon(left,right)} stroke={'url(#'+id+')'} fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        </svg>
        <i style={{height:left+'%'}}/><i style={{height:right+'%'}}/>
      </div>
      <div className="ph-side"><strong>{pct(small.usd,latest.usd)}</strong>of dollars<span>{metrics.usd.format(small.usd)} of {metrics.usd.format(latest.usd)}</span></div>
    </div>
    <p className="ph-limit">The shaded band shows the share below {usd(limit)}. The rest is {usd(limit)} and above.</p>
    <details className="ph-table"><summary>See all transfer sizes</summary>
      <div role="region" aria-label="Transfers by size" tabIndex={0}><table>
        <caption>{latestMonth} · Payout Junction · USD</caption>
        <thead><tr><th scope="col">Size</th><th scope="col">Transfers</th><th scope="col">Share</th><th scope="col">Dollars</th><th scope="col">Share</th></tr></thead>
        <tbody>{data.size_buckets.map(b=><tr key={b.lo} data-below={b.hi!==null&&b.hi<=limit}>
          <th scope="row">{bucketName(b)}</th><td>{num(b.count)}</td><td>{pct(b.count,latest.count)}</td><td>{usd(b.usd)}</td><td>{pct(b.usd,latest.usd)}</td>
        </tr>)}</tbody>
      </table></div>
    </details>
  </section>
}

const firms=[...data.top5,{firm:'Other firms',usd:latest.usd-data.top5.reduce((sum,f)=>sum+f.usd,0),count:latest.count-data.top5.reduce((sum,f)=>sum+f.count,0)}]
const colors=['#007567','#295da7','#6b51ad','#b17817','#b24861','#ccd5df']
// Use the exact proportions for the outer arcs, with dot counts rounded cumulatively.
function FirmRing({focus,choose,peek}:{focus:number|null;choose:(j:number)=>void;peek:(j:number|null)=>void}){
  let sum=0
  const field=focus===null?null:firms[focus]
  return <div className="ph-orbit">
    <svg viewBox="0 0 300 300" aria-hidden="true">
      {firms.map((f,j)=>{
        const left=sum/latest.usd
        sum+=f.usd
        const right=sum/latest.usd
        const angle=(turn:number)=>2*Math.PI*(turn-.25)
        const pos=(r:number,a:number)=>[150+r*Math.cos(angle(a)),150+r*Math.sin(angle(a))]
        const edge=(r:number,start:number,end:number,sweep=1)=>'A '+r+' '+r+' 0 '+(Math.abs(end-start)>.5?1:0)+' '+sweep+' '+pos(r,end).join(' ')
        const moveTo=(r:number,start:number)=>'M '+pos(r,start).join(' ')
        return <g key={f.firm} fill={colors[j]} opacity={focus===null||focus===j?1:.26}
          onPointerEnter={e=>{if(e.pointerType==='mouse')peek(j)}} onPointerLeave={()=>peek(null)} onClick={()=>choose(j)}>
          <path d={moveTo(147,left+.003)+edge(147,left+.003,right-.003)} stroke={colors[j]} strokeWidth={focus===j?5:3} strokeLinecap="round" fill="none"/>
          {[98,109,120,131,141].map(r=>{
            const count=Math.round(2*Math.PI*r/10.8)
            const n=Math.max(1,Math.round((right-left)*count))
            return <g key={r}>{Array.from({length:n},(_,k)=>{
              const [cx,cy]=pos(r,left+.003+(right-left-.006)*(k+.5)/n)
              return <circle key={k} cx={cx} cy={cy} r={r===141?3.25:3.7}/>
            })}</g>
          })}
          <path d={moveTo(149,left)+edge(149,left,right)+' L '+pos(91,right).join(' ')+edge(91,right,left,0)+' Z'} fill="transparent"/>
        </g>
      })}
    </svg>
    <div><span>{field?field.firm:'Top five firms'}</span><strong>{field?pct(field.usd,latest.usd):topShare}</strong>
      <span>{field?num(field.count)+' transfers':'of tracked dollars'}</span></div>
  </div>
}
function Concentration(){
  const [pinned,pin]=useState<number|null>(null)
  const [hover,peek]=useState<number|null>(null)
  const active=hover??pinned
  const choose=(j:number)=>pin(j===pinned?null:j)
  return <section className="ph-chapter ph-firms">
    <div className="ph-eyebrow">Firm comparison · {date(latest.month,true)}</div>
    <h2>Five firms, <em>{topShare} of the dollars</em></h2>
    <div className="ph-leaders" onKeyDown={e=>{if(e.key==='Escape'){peek(null);pin(null)}}}>
      <FirmRing focus={active} choose={choose} peek={peek}/>
      <div className="ph-legend" role="group" aria-label="Highlight a firm in the chart">
        {firms.map((f,j)=><button type="button" key={f.firm} aria-pressed={pinned===j} data-hover={j===active}
          onPointerEnter={e=>{if(e.pointerType==='mouse')peek(j)}} onPointerLeave={()=>peek(null)}
          onClick={()=>choose(j)}>
          <i style={{backgroundColor:colors[j]}}/><span>{f.firm}<small>{num(f.count)} transfers</small></span><b>{metrics.usd.format(f.usd)}</b><strong>{pct(f.usd,latest.usd)}</strong>
        </button>)}
      </div>
    </div>
    <div className="ph-limit">Shares use all {data.month.firms} tracked firms in {latestMonth}. The amount transferred cannot tell you how likely a trader is to get paid.</div>
    <Credit/>
  </section>
}

export function PayoutHistory(){
  return <div className="ph-history">
    <Trends/>
    <Breakdown/>
    <Concentration/>
    <div className="ph-notes">
      <details><summary>What counts as a transfer?</summary>
        <p>Payout Junction tracks blockchain transfers from wallets it attributes to firms. A trader may receive several transfers. The records exclude bank and card payments and can include operating expenses. Firm filters only apply in the firm and rules views.</p>
        <p>We use the <a href={data.source} target="_blank" rel="noopener noreferrer">{latestMonth} release</a> for all {months.length} UTC calendar months. The <a href={indexUrl} target="_blank" rel="noopener noreferrer">archive index</a> can show different totals. Coverage changes over time. The median is the middle transfer size. The average is dollars divided by transfers. Figures are rounded for display. <a href={methodology} target="_blank" rel="noopener noreferrer">Tracking methodology ↗</a></p>
      </details>
      <MonthlyTable/>
    </div>
  </div>
}

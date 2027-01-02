import {useState} from 'react'
import {ChartHeader,ceiling} from './ScannerViews'
import {alphabetic,coverageDate,difference,firmPoint,historyFirms,quarterChange,reportLink,reports,type Measure,type Pair} from './firmTrends'
import './FirmTrendChart.css'

const last=reports.length-1
const labels={usd:'Dollars',count:'Transfers',mean:'Average',share:'Share'}
const names={usd:'Tracked dollars',count:'Transfer count',mean:'Average transfer',share:'Share of tracked dollars'}
const codes=Object.keys(labels) as Measure[]
const short=(i:number)=>new Date(reports[i].month+'-01T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'})
const numbers=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:0})
const compact=(n:number,digits=2)=>n.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:digits})
function amount(v:number|null,k:Measure,full=false){
  if(v===null)return 'No data'
  if(k==='share')return v<0.01?'<0.01%':v.toFixed(2)+'%'
  if(k==='count')return numbers(v)
  return '$'+(full||k==='mean'?numbers(v):compact(v))
}
const units=(value:number,k:Measure)=>Math.abs(value).toFixed(k==='share'?2:1)+(k==='share'?' pp':'%')
function Delta({v,k}:{v:number|null;k:Measure}){
  if(v===null)return <span className="ft-na">—</span>
  return <span className="ft-delta" data-down={v<0}>{v>0?'+':v<0?'−':''}{units(v,k)}</span>
}
const colors=['#006d5c','#3064a7']
function direction(v:number){
  if(Math.abs(v)<.05)return 'held steady'
  return (v<0?'fell ':'rose ')+units(v,'usd')
}
function plot(id:string,k:Measure,start:number,top:number){
  const line:string[]=[]
  let gap=true
  const dots=reports.slice(start).map((_,j)=>{
    const v=firmPoint(start+j,id)?.[k]
    if(v===undefined){gap=true;return null}
    const x=(100*j)/(last-start),y=100-100*v/top
    line.push((gap?'M':'L')+x+','+y)
    gap=false
    return {x,y}
  })
  return {d:line.join(' '),dots}
}
function summary(i:number,id:string,k:Measure){
  const point=firmPoint(i,id),prev=firmPoint(i-1,id)
  if(!point)return 'No reported figure for '+short(i)
  if(!prev)return names[k]+' · '+amount(point[k],k)
  const delta=difference(point,prev,k)!
  if(k==='share')return 'Share '+(Math.abs(delta)<.005?'held steady':(delta>0?'rose ':'fell ')+units(delta,k))
  return names[k]+' '+direction(delta)
}
function csvLink(pair:Pair){
  const rows=[
    ['Month','Listing ID','Tracked USD','Transfers','Average USD','Share (%)','Dollar rank','Source','Report','Calculated by'],
    ...reports.flatMap((m,i)=>[pair.firm,pair.peer].map(id=>{
      const p=firmPoint(i,id)
      return [m.month,id,p?.usd,p?.count,p?.mean.toFixed(2),p?.share.toFixed(4),p?.rank,'Payout Junction',reportLink(m.month),'TradingNInvestment']
    }))
  ]
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(rows.map(row=>row.join(',')).join('\r\n'))
}

export function FirmTrendChart({pair,select}:{pair:Pair;select:(pair:Pair)=>void}){
  const [measure,setMeasure]=useState<Measure>('usd')
  const [full,setFull]=useState(false)
  const [pin,setPin]=useState(last)
  const [hover,preview]=useState<number>()
  const first=full?0:Math.max(0,last-11)
  const at=hover??pin
  const firms=[pair.firm,pair.peer].map(id=>historyFirms.find(f=>f.id===id)!)
  const name=firms[0].brand,month=reports[at],when=short(at)
  const main=firmPoint(at,pair.firm),prev=firmPoint(at-1,pair.firm)
  const window=reports.slice(first)
  const top=ceiling(Math.max(0,...window.flatMap((_,j)=>firms.map(f=>firmPoint(first+j,f.id)?.[measure]??0))),4)
  const series=firms.map(f=>plot(f.id,measure,first,top))
  const x=100*(at-first)/(last-first)
  const vals=firms.map(f=>firmPoint(at,f.id))
  const unit=measure==='usd'||measure==='mean'?'$':''
  const switchFirm=(index:number,next:string)=>{
    if(next===firms[1-index].id)select({firm:pair.peer,peer:pair.firm})
    else select({...pair,[index?'peer':'firm']:next})
  }
  const show=(i:number)=>{preview(undefined);setPin(i)}
  return <div className="ft-analytics">
    <section className="sv-paper">
      <ChartHeader>Firm trends · On-chain</ChartHeader>
      <div className="sv-inside">
        <div className="ft-choose">{firms.map((f,j)=><label key={j}>
          <span><i className="ft-key"/>{j?'Compare with':'Primary firm'}</span>
          <select value={f.id} onChange={e=>switchFirm(j,e.target.value)}>
            {alphabetic.map(opt=><option key={opt.id} value={opt.id}>{opt.brand}</option>)}
          </select>
        </label>)}</div>
        <div className="ft-story">
          <h2>{summary(at,pair.firm,measure)}</h2>
          <p className="sv-deck">{main?<><strong>{name}</strong> · {when} · {numbers(main.count)} transfers averaging {amount(main.mean,'mean')}.
            {prev&&<> Since {short(at-1)}, {measure==='count'?'total volume':'transfer count'} {direction(difference(main,prev,measure==='count'?'usd':'count')!)} and {measure==='mean'?'total volume':'average size'} {direction(difference(main,prev,measure==='mean'?'usd':'mean')!)}.</>}</>:
            <>Payout Junction did not list {name} for this month. Its transfer volume is unknown.</>}</p>
        </div>
        <div className="ft-controls">
          <div className="sv-options" role="group" aria-label="Firm trend metric">
            {codes.map(k=><button key={k} aria-pressed={measure===k} onClick={()=>setMeasure(k)}>{labels[k]}</button>)}
          </div>
          <div className="ft-range" role="group" aria-label="Firm trend range">
            <button aria-pressed={!full} onClick={()=>{setFull(false);show(Math.max(pin,last-11))}}>12 months</button>
            <button aria-pressed={full} onClick={()=>setFull(true)}>All {reports.length}</button>
          </div>
        </div>
        <div className="ft-axis-title"><strong>{names[measure]}</strong><span>{when}{at>0?' vs '+short(at-1):''}</span></div>
        <div className="ft-values">{firms.map((f,j)=><div key={f.id}>
          <span><i className="ft-key"/>{f.brand}</span>
          <div><strong>{amount(vals[j]?.[measure]??null,measure)}</strong>
            <Delta v={difference(vals[j],firmPoint(at-1,f.id),measure)} k={measure}/></div>
        </div>)}</div>
        <div className="ft-plot">
          <div className="sv-grid" aria-hidden="true">{[0,1,2,3,4].map(n=><span key={n} style={{bottom:n*25+'%'}}><span>{unit}{compact(top*n/4,2)}{measure==='share'?'%':''}</span></span>)}</div>
          <div className="ft-cross" aria-hidden="true" style={{left:x+'%'}}/>
          {series.map((s,j)=><div className="ft-line" key={j} aria-hidden="true" style={{color:colors[j]}}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={s.d} fill="none" stroke="currentColor" strokeDasharray={j?'6 5':undefined} strokeWidth="2.7" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
            </svg>
            {s.dots.map((p,b)=>p&&<i key={b} data-on={first+b===at} style={{left:p.x+'%',top:p.y+'%'}}/>)}
          </div>)}
          {[0,1,2,3].map(t=>{
            const j=Math.round(t*(last-first)/3)
            return <span key={t} className="ft-tick" style={{left:100*j/(last-first)+'%',transform:'translateX(-'+(t===0?0:t===3?100:50)+'%)'}}>{short(j+first).replace(' 20',' ’')}</span>
          })}
          <input type="range" min={first} max={last} value={at} aria-label="Select comparison month"
            aria-valuetext={when+', '+firms.map((f,j)=>f.brand+' '+amount(vals[j]?.[measure]??null,measure)).join(', ')}
            onChange={e=>show(e.currentTarget.valueAsNumber)} onKeyDown={()=>preview(undefined)}
            onPointerDown={()=>preview(undefined)} onPointerLeave={()=>preview(undefined)} onBlur={()=>preview(undefined)}
            onPointerMove={e=>{
              if(e.pointerType!=='mouse'||e.buttons)return
              const box=e.currentTarget.getBoundingClientRect()
              preview(Math.min(last,Math.max(first,first+Math.round((last-first)*(e.clientX-box.left)/box.width))))
            }}/>
        </div>
        <div className="ft-nav"><button aria-label="Previous month" disabled={at===first} onClick={()=>show(at-1)}>←</button>
          <strong>{when}</strong><button aria-label="Next month" disabled={at===last} onClick={()=>show(at+1)}>→</button>
        </div>
        <div className="ft-matrix">
          <div><b>{when}</b>{firms.map(f=><b key={f.id}>{f.brand}</b>)}</div>
          <div><span>USD rank</span>{vals.map((v,j)=><span key={j}>{v?'#'+v.rank+' of '+Object.keys(month.values).length:'—'}</span>)}</div>
          {codes.filter(k=>k!==measure).map(k=><div key={k}><span>{names[k]}</span>{vals.map((v,j)=><span key={j}>{v?amount(v[k],k):'—'}</span>)}</div>)}
          <div><span>3 months vs prior 3</span>{firms.map(f=><Delta key={f.id} v={quarterChange(at,f.id,measure)} k={measure}/>)}</div>
          <div><span>Year over year</span>{firms.map((f,j)=><Delta key={f.id} v={difference(vals[j],firmPoint(at-12,f.id),measure)} k={measure}/>)}</div>
        </div>
        <div className="ft-caption">Changes use {names[measure].toLowerCase()}{measure==='share'?' in percentage points (pp)':''}. Gaps and dashes mean data is unavailable. Select a point to hold the month.</div>
        <div className="ft-footer"><a href={reportLink(month.month)} target="_blank" rel="noopener noreferrer">Payout Junction · {when} ↗</a>
          <a download={'TNI-'+pair.firm+'-vs-'+pair.peer+'.csv'} href={csvLink(pair)}>Download CSV ↓</a></div>
      </div>
    </section>
    <div className="ph-notes">
      <strong>Coverage</strong> · Firm reports can include later additions, so totals can differ from the frozen Market trends chart. Figures describe listings across plans. They cannot predict your payout.
      <details><summary>How we calculate these figures</summary>
        <p>TradingNInvestment compared {reports.length} calendar reports from Payout Junction, checked {coverageDate}. We use the listed dollars and transfer counts from each report. Coverage can change. A missing listing leaves a gap, even if that firm appears in other months.</p>
        <p>Average equals dollars divided by transfers. Share and rank use all listings in the same month’s report. Three-month changes compare the selected month and two before it with the preceding three. We sum transfers and dollars before calculating averages and shares. All six months must be present.</p>
        <p>One trader can receive several transfers. Wallets can also pay business expenses. Bank and card payments are outside this data. <a href="https://payoutjunction.com/methodology" target="_blank" rel="noopener noreferrer">Payout Junction methodology ↗</a></p>
      </details>
      <details className="ph-table"><summary>Monthly figures and links to all {reports.length} reports</summary>
        <div role="region" tabIndex={0} aria-label="Firm payout table"><table>
          <caption>{names[measure]} · Monthly reports by Payout Junction</caption>
          <thead><tr><th scope="col">Report ↗</th>{firms.map(f=><th scope="col" key={f.id}>{f.brand}</th>)}</tr></thead>
          <tbody>{reports.map((r,i)=><tr key={r.month}><th scope="row"><a href={reportLink(r.month)} target="_blank" rel="noopener noreferrer">{short(i)}</a></th>
            {firms.map(f=><td key={f.id}>{amount(firmPoint(i,f.id)?.[measure]??null,measure,true)}</td>)}</tr>).reverse()}</tbody>
        </table></div>
      </details>
    </div>
  </div>
}

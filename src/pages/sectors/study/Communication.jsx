import {useEffect,useRef,useState} from 'react'
import studies from '../../../research/generated/holding-studies.json'
import {dots,holdingGroups} from '../spy/holdingDots.mjs'
import {ChartTools} from '../spy/ChartTools'
import {annualPath,reportPath,companies,fundCosts} from './communication.mjs'
import './Communication.css'

const usd=(n,d=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:d,minimumFractionDigits:d})
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const research=ticker=>studies.stocks.find(s=>s.symbol===ticker)?.path
const valid=s=>/^(?:\d{1,10}(\.\d{0,2})?|\.\d{1,2})$/.test(s)&&Number(s)>0&&Number(s)<=1e9
export function useExposure(enabled){
 const [raw,set]=useState('10000')
 useEffect(()=>{
  if(!enabled)return
  const load=()=>{
   const amount=new URLSearchParams(location.search).get('amount')
   set(valid(amount)?amount:'10000')
  }
  load()
  window.addEventListener('popstate',load)
  return ()=>window.removeEventListener('popstate',load)
 },[enabled])
 function update(value){
  const n=value.replace(/[$, ]/g,'')
  set(n)
  if(valid(n)){
   const url=new URL(location.href)
   url.searchParams.set('amount',String(Number(n)))
   history.replaceState(history.state,'',url)
  }
 }
 return enabled?{raw,update,amount:valid(raw)?Number(raw):null}:undefined
}
export function Amount({raw,update,amount}){
 return <label className="xc-amount">Investment <span>$ <input type="text" aria-label="Investment in US dollars" inputMode="decimal" value={raw} onFocus={e=>e.target.select()} placeholder="Your amount" onChange={e=>update(e.target.value)} aria-invalid={!amount}/></span>
 {!amount&&<small role="alert">Enter $0.01 to $1 billion.</small>}</label>
}
function ResearchName({company}){
 const link=research(company.ticker)
 return link?<a href={link} target="_blank" rel="noopener">{company.name} ↗</a>:company.name
}
function segment(i){
 const p=a=>[230+172*Math.sin(a),230-172*Math.cos(a)].join(',')
 return 'M'+p(i[0])+' A172 172 0 '+(i[1]-i[0]>Math.PI?1:0)+' 1 '+p(i[1])
}
export function Exposure({data,plain=false,edit={amount:10000}}){
 const {stocks,profile}=data
 const issuers=companies(stocks)
 const {amount}=edit
 const [limit,select]=useState(2),[hover,focus]=useState(null)
 const plot=useRef(null)
 const {groups,total,groupAt}=holdingGroups(issuers,limit)
 const selected=groups[hover],weight=selected?.weight??total
 const net=groups.reduce((n,g)=>n+g.weight,0)
 const dollars=w=>amount?usd(amount*w/100,amount<=10000?2:0):'—'
 const title=limit===2?'Two companies. Nearly half of XLC.':'The top '+limit+' companies in XLC'
 const rows=[['Company','Tickers','Weight %','Exposure USD','As of'],...groups.map(g=>[g.name,g.tickers.join(' + '),g.weight.toFixed(6),(amount*g.weight/100).toFixed(2),profile.holdDate])]
 let start=0
 return <section className="xc-card" id={plain?undefined:"xlc-holdings"} data-no-chart-share="" aria-label="XLC company weights">
  <div className="xc-row"><h2>{title}</h2>{!plain&&<Amount {...edit}/>}</div>
  <div className="xc-grid">
   <svg ref={plot} viewBox="0 0 460 460" role="group" aria-label={'Top '+limit+' companies represent '+total.toFixed(2)+'% of XLC'} onPointerLeave={()=>focus(null)}>
    {dots.map(({x,y},i)=><circle key={i} cx={x} cy={y} r="4.15" fill={groups[groupAt(i)]?.color??'#dce6ec'} opacity={selected&&groupAt(i)!==hover?0.36:1}/>)}
    {groups.map((g,i)=>{
     const end=start+Math.PI*g.weight/50
     const path=segment([start,end])
     start=end
     const href=research(g.ticker)
     const target=<path d={path} fill="none" stroke="transparent" strokeWidth="102" onPointerEnter={()=>focus(i)} onPointerLeave={()=>focus(null)}><title>{g.name+' · '+g.weight.toFixed(2)+'%'}</title></path>
     return href?<a key={g.ticker} href={href} aria-label={g.name+' research'} onFocus={()=>focus(i)} onBlur={()=>focus(null)} target="_blank" rel="noopener">{target}</a>:<g key={g.ticker}>{target}</g>
    })}
    <g textAnchor="middle" fontWeight="700" fill="#0b2236">
     <text x="230" y="188" fontSize={selected?16:19} fill="#4b6276">{selected?.name??'Top '+limit+' companies'}</text>
     <text x="230" y="246" fontSize="49" letterSpacing="-2">{weight.toFixed(2)}%</text>
     <text x="230" y="284" fontSize={amount>=1e8?22:28} fill={selected?.color??'#006b5e'}>{dollars(selected?weight:net)}</text>
    </g>
    <g display="none" data-export-view="0 0 1000 460" fill="#102a40" fontWeight="700" fontSize="22">
     {groups.map((g,i)=><g key={g.ticker} transform={'translate(500 '+(246+(i-(limit-1)/2)*(limit===2?70:42))+')'}>
      <circle cy="-7" r="8" fill={g.color}/><text x="22">{g.name}</text>
      <text x="315" textAnchor="end">{g.weight.toFixed(2)}%</text><text x="492" textAnchor="end" fontSize="20">{dollars(g.weight)}</text>
     </g>)}
    </g>
   </svg>
   <div className="xc-break">
    {!plain&&<div className="xc-switch">{[2,5,10].map(n=><button key={n} type="button" aria-pressed={limit===n} onClick={()=>{select(n);focus(null)}}>Top {n}</button>)}</div>}
    <div className={limit===10?'xc-compact':''}>{groups.map((g,i)=><div className="xc-line" key={g.ticker} onPointerEnter={()=>focus(i)} onPointerLeave={()=>focus(null)}>
     <i style={{background:g.color}}/><strong><ResearchName company={g}/>{limit===2&&<small>{g.tickers.join(' + ')}</small>}</strong><span>{g.weight.toFixed(2)}%</span><b>{dollars(g.weight)}</b>
    </div>)}</div>
    {limit<10&&<p>Alphabet’s two share classes count as one company. Other positions account for {(100-net).toFixed(2)}% of the fund.</p>}
    <a className="xc-next" href="#xlc-compare">How do VOX and FCOM compare? →</a>
   </div>
  </div>
  <div className="xc-foot">Each dot represents about 0.1% of fund assets. <a href={profile.holdings}>State Street · {date(profile.holdDate)}</a></div>
  {!plain&&amount&&<ChartTools symbol="XLC" plot={plot} rows={rows} file={'top-'+limit+'-companies'} title={title} note={'Top '+limit+' companies · '+usd(amount,amount%1?2:0)+' in XLC · '+date(profile.holdDate)} source="State Street · Combined share classes"><a href="#xlc-recovery-study">What happened in the 2022 decline? →</a></ChartTools>}
 </section>
}

export function Expenses({data,edit={amount:10000}}){
 const {amount}=edit,fees=fundCosts(data)
 return <section className="xc-card" id="xlc-expense-data">
  <h2>What do the funds cost?</h2>
  <p>XLC selects communication services stocks from the S&amp;P 500. VOX and FCOM also hold smaller companies. SPY tracks the broad index.</p>
  <div className="tq-scroll"><table className="tq-table"><caption>Annual expenses at a constant balance{amount?' of '+usd(amount,amount%1?2:0):''} · Total returns from {date(fees[0].start)} to {date(fees[0].end)}</caption>
  <thead><tr>{['ETF','Expense ratio','Annual cost','Total return'].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
  <tbody>{fees.map(f=><tr key={f.ticker}><th scope="row"><a href={f.source} target="_blank" rel="noopener">{f.ticker} ↗</a></th><td>{f.expense_ratio_pct}%</td><td>{amount?usd(amount*f.expense_ratio_pct/100,2):'—'}</td><td>{f.total_return_pct.toFixed(2)}%</td></tr>)}</tbody></table></div>
  <p>Fund returns include reinvested distributions and already reflect expenses. Fees are issuer figures checked {date(data.profile.through)}. The estimates apply those ratios for one year.</p>
  <a className="xc-next" href="#xlc-risk">Which fund had the deepest drawdown? →</a>
 </section>
}
export function Downloads(){
 return <nav aria-label="Download XLC research"><a href={reportPath} download>Holdings, fees and recovery data (JSON)</a><a href={annualPath} download>Yearly returns (CSV)</a></nav>
}

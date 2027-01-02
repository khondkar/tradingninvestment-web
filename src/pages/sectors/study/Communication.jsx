import {useEffect,useRef,useState} from 'react'
import studies from '../../../research/generated/holding-studies.json'
import {dots,holdingGroups} from '../spy/holdingDots.mjs'
import {ChartTools} from '../spy/ChartTools'
import {sectorPaths,companies,fundCosts,sectorExamples} from './communication.mjs'
import {holdingContrast,holdingTiles} from './utilities.mjs'
import './Communication.css'

const usd=(n,d=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:d,minimumFractionDigits:d})
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const research=ticker=>studies.stocks.find(s=>s.symbol===ticker)?.path
const valid=s=>/^(?:\d{1,10}(\.\d{0,2})?|\.\d{1,2})$/.test(s)&&Number(s)>0&&Number(s)<=1e9
export function useExposure(enabled){
 const initial=()=>{
  if(!enabled||typeof location==='undefined')return '10000'
  const amount=new URLSearchParams(location.search).get('amount')
  return valid(amount)?amount:'10000'
 }
 // Read a shared amount before the calculator can synchronize its URL.
 const [raw,set]=useState(initial)
 useEffect(()=>{
  if(!enabled)return
  const load=()=>set(initial())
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
function StockMap({data,plot,amount,plain,controls}){
 const {profile,stocks}=data
 const {symbol,key}=profile
 const xlc=symbol==='XLC'
 const breakdown=holdingContrast(stocks)
 if(xlc){
  breakdown.alphabet=true
  breakdown.small=stocks.filter(s=>s.ticker==='GOOGL'||s.ticker==='GOOG')
  breakdown.combined=breakdown.small.reduce((v,r)=>v+r.weight,0)
 }
 const {ordered,largest,small,combined,total}=breakdown
 const [picked,select]=useState(null)
 const positions=[{name:xlc?'Meta Platforms':largest.name,value:largest.weight,stocks:[largest],color:'#007d69'},{name:xlc?'Alphabet':'8 smallest stocks',value:combined,stocks:small,color:'#3c5ec2'}]
 const dollars=w=>amount?usd(amount*w/100):'—'
 const quote=r=>r.name+' · '+r.weight.toFixed(2)+'%'+(amount?' · '+dollars(r.weight):'')
 const topTwo=largest.weight+(xlc?combined:ordered[1].weight)
 const rows=[['Company','Ticker','Weight %','Exposure USD','As of'],...ordered.map(r=>[r.name,r.ticker,r.weight.toFixed(6),(amount*r.weight/100).toFixed(2),profile.holdDate])]
 return <>
  <div className="xc-grid xu-map">
   <svg ref={plot} viewBox="0 0 470 470" role="group" aria-label={xlc?'All 22 XLC stocks by weight. Meta in green and both Alphabet share classes in blue.':'All 30 XLU stocks by weight. NextEra Energy in green and the eight smallest positions in blue.'}>
    {holdingTiles(breakdown).map(({stock,x,y,w,h,size,fill,text})=>
     <g key={stock.ticker} aria-label={quote(stock)} role={plain?'img':'button'} tabIndex={plain?undefined:0}
       onPointerEnter={()=>select(stock)} onClick={()=>select(stock)} onFocus={()=>select(stock)}
       onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(stock)}else if(e.key==='Escape')select(null)}}>
      <title>{quote(stock)}</title>
      <rect x={x+2} y={y+2} width={w-4} height={h-4} fill={fill} rx="4" stroke={picked?.ticker===stock.ticker?'#10293c':'none'} strokeWidth="3"/>
      <text x={x+w/2} y={y+h/2+size*.36} fill={text} textAnchor="middle" fontWeight="700" fontSize={size}>{stock.ticker}</text>
     </g>)}
    <g display="none" data-export-view="0 0 1000 470" fontSize="25" fontWeight="700" fill="#112a3d">
     {positions.map(({name,value,color},i)=><g key={name} transform={'translate(510 '+(155+135*i)+')'}>
       <text>{name}</text><text x="480" textAnchor="end" fill={color}>{dollars(value)}</text>
       <rect y="20" width={470*value/largest.weight} height="42" fill={color}/><text x="11" y="50" fill="white">{value.toFixed(2)}%</text>
     </g>)}
    </g>
   </svg>
   <div className="xc-break">
    {controls}
    <div className="xu-map-value" aria-live="polite">{picked?quote(picked):plain?symbol+' stock weights':'Select any stock to see your exposure.'}</div>
    {positions.map(({name,value,stocks:parts,color})=><div className="xu-position" key={name}>
     <div><strong>{name}</strong><span>{value.toFixed(2)}%</span><b style={{color}}>{dollars(value)}</b></div>
     <div aria-hidden="true">{parts.map(r=><i key={r.ticker} style={{backgroundColor:color,width:(r.weight/largest.weight*100)+'%'}}/>)}</div>
    </div>)}
    <p data-tni-finding="">{xlc?'Meta and Alphabet':'NextEra Energy and Southern Company'} together accounted for <b>{topTwo.toFixed(2)}%</b>{amount&&<> of the fund, or <b>{dollars(topTwo)}</b> of {usd(amount,amount%1?2:0)}</>}.</p>
    {amount&&<div className="xu-impact">If {xlc?'Meta':'NextEra'} alone fell 10%, this investment would lose about <strong>{dollars(largest.weight/10)}</strong>, assuming everything else held steady.</div>}
    <a className="xc-next" href={plain&&!xlc?'#xlu-growth':'#'+key+'-dividend-adjusted-return'}>How did {amount?usd(amount,amount%1?2:0):'the same amount'} grow in {symbol} and SPY? →</a>
   </div>
  </div>
  <div className="xc-foot">The {stocks.length} stocks made up {total.toFixed(2)}% of {symbol}’s assets. {xlc?'The blue tiles show Alphabet’s two share classes. The Top 2, 5 and 10 views combine share classes by company.':'We added the eight smallest stock weights before rounding.'} Weights change over time. <a data-tni-source="" href={profile.holdings}>State Street · {date(profile.holdDate)}</a></div>
  {!plain&&amount&&<ChartTools symbol={symbol} plot={plot} rows={rows} file="stock-weights" title={'What does '+symbol+' own?'} note={usd(amount,amount%1?2:0)+' in '+symbol+' · '+date(profile.holdDate)} source="State Street · Fund weights"><a href={'#'+key+'-fundamentals'}>Compare valuation and earnings →</a></ChartTools>}
 </>
}

export function Exposure({data,plain=false,edit={amount:10000}}){
 const {stocks,profile}=data
 const {symbol,key,peers}=profile
 const utilities=symbol==='XLU'
 const issuers=companies(stocks)
 const {amount}=edit
 const [mode,select]=useState(0),[hover,focus]=useState(null)
 const limit=mode||2
 const plot=useRef(null)
 const {groups,total,groupAt}=holdingGroups(issuers,limit)
 const selected=groups[hover],weight=selected?.weight??total
 const net=groups.reduce((n,g)=>n+g.weight,0)
 const dollars=w=>amount?usd(amount*w/100,amount<=10000?2:0):'—'
 const title=!mode?(utilities?'How much goes to NextEra?':'How much of XLC goes to Meta and Alphabet?'):limit===2?(utilities?'Two utilities make up a fifth of XLU':'Two companies. Nearly half of XLC.'):'The top '+limit+' companies in '+symbol
 const rows=[['Company','Tickers','Weight %','Exposure USD','As of'],...groups.map(g=>[g.name,g.tickers.join(' + '),g.weight.toFixed(6),(amount*g.weight/100).toFixed(2),profile.holdDate])]
 const controls=!plain&&<div className="xc-switch">{[0,2,5,10].map(n=><button key={n} type="button" aria-pressed={mode===n} onClick={()=>{select(n);focus(null)}}>{n?'Top '+n:'All '+stocks.length}</button>)}</div>
 let start=0
 return <section className="xc-card" id={plain?key+"-stock-map":key+"-holdings"} data-no-chart-share="" aria-label={symbol+" company weights"}>
  <div className="xc-row"><h2>{title}</h2>{!plain&&<Amount {...edit}/>}</div>
  {!mode?<StockMap {...{data,plot,amount,plain,controls}}/>:<>
  <div className="xc-grid">
   <svg ref={plot} viewBox="0 0 460 460" role="group" aria-label={'Top '+limit+' companies represent '+total.toFixed(2)+'% of '+symbol} onPointerLeave={()=>focus(null)}>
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
    {controls}
    <div className={limit===10?'xc-compact':''}>{groups.map((g,i)=><div className="xc-line" key={g.ticker} onPointerEnter={()=>focus(i)} onPointerLeave={()=>focus(null)}>
     <i style={{background:g.color}}/><strong><ResearchName company={g}/>{limit===2&&<small>{g.tickers.join(' + ')}</small>}</strong><span>{g.weight.toFixed(2)}%</span><b>{dollars(g.weight)}</b>
    </div>)}</div>
    {limit<10&&<p>{!utilities&&'Alphabet’s two share classes count as one company. '}Other positions account for {(100-net).toFixed(2)}% of the fund.</p>}
    <a className="xc-next" href={'#'+key+'-compare'}>How do {peers.join(' and ')} compare? →</a>
   </div>
  </div>
  <div className="xc-foot">Each dot represents about 0.1% of fund assets. <a href={profile.holdings}>State Street · {date(profile.holdDate)}</a></div>
  {!plain&&amount&&<ChartTools symbol={symbol} plot={plot} rows={rows} file={'top-'+limit+'-companies'} title={title} note={'Top '+limit+' companies · '+usd(amount,amount%1?2:0)+' in '+symbol+' · '+date(profile.holdDate)} source={utilities?'State Street · Fund weights':'State Street · Combined share classes'}><a href={'#'+key+'-recovery-study'}>{utilities?'How did dividends shorten the recovery by 862 days?':'What happened in the 2022 decline?'} →</a></ChartTools>}
  </>}
 </section>
}

export function Expenses({data,edit={amount:10000}}){
 const {amount}=edit,fees=fundCosts(data)
 return <section className="xc-card" id={data.profile.key+'-expense-data'}>
  <h2>What do the funds cost?</h2>
  <p>{data.profile.symbol} selects {data.profile.sector.toLowerCase()} stocks from the S&amp;P 500. {data.profile.peers.join(' and ')} also hold smaller companies. SPY tracks the broad index.</p>
  <div className="tq-scroll"><table className="tq-table"><caption>Annual expenses at a constant balance{amount?' of '+usd(amount,amount%1?2:0):''} · Total returns from {date(fees[0].start)} to {date(fees[0].end)}</caption>
  <thead><tr>{['ETF','Expense ratio','Annual cost','Total return'].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
  <tbody>{fees.map(f=><tr key={f.ticker}><th scope="row"><a href={f.source} target="_blank" rel="noopener">{f.ticker} ↗</a></th><td>{f.expense_ratio_pct}%</td><td>{amount?usd(amount*f.expense_ratio_pct/100,2):'—'}</td><td>{f.total_return_pct.toFixed(2)}%</td></tr>)}</tbody></table></div>
  <p>Fund returns include reinvested distributions and already reflect expenses. Fees are issuer figures checked {date(data.profile.through)}. The estimates apply those ratios for one year.</p>
  <a className="xc-next" href={'#'+data.profile.key+'-risk'}>Which fund had the deepest drawdown? →</a>
 </section>
}
const examples={
 exposure:['holdings','Meta and Alphabet in $25,000 of XLC'],
 fees:['compare','One year of fees on a flat $25,000 balance'],
 investment:['dividend-adjusted-return','$25,000 with dividends reinvested, 2020–2025'],
 recovery:['crisis-test','First recovery with dividends after the September 2021 peak'],
 backtest:['custom-backtest','$10,000 split equally between XLC and SPY, 2020–2025'],
 optimizer:['optimizer','Highest historical return through 2022 with a 30% drawdown limit'],
 simulation:['monte-carlo','Median 10-year balance on $10,000 with no deposits']
}
export function Downloads({data,history,charts}){
 const {key,symbol}=data.profile
 const {reportPath,annualPath}=sectorPaths(key)
 const utilities=symbol==='XLU'
 const labels=utilities?{...examples,
  exposure:['holdings','NextEra Energy and Southern Company in $25,000 of XLU'],
  recovery:['crisis-test','First recovery with dividends after the December 2007 peak'],
  backtest:['custom-backtest','$10,000 split equally between XLU and SPY, 2020–2025']
 }:examples
 const files=sectorExamples(data,history,charts)
 const share=companies(data.stocks).slice(0,2).reduce((s,c)=>s+c.weight,0)
 return <section className="xc-audit" aria-label={symbol+" sources and calculator examples"}>
  <h2>Check the numbers</h2>
  <p data-tni-finding="">{utilities?'NextEra Energy and Southern Company':'Meta and Alphabet'} together accounted for <strong>{share.toFixed(2)}%</strong> of {symbol}. {utilities?'The ten largest holdings accounted for 58.65% of assets.':'The two Alphabet share classes count as one company.'}</p>
  <p data-tni-method="">We use <a data-tni-source="" href={data.profile.holdings}>State Street fund weights</a> for exposure and adjusted closing prices for reinvested returns. Fund expenses are already reflected in those returns.</p>
  <p data-tni-limitations="">The simulation resamples six-month blocks from {charts.sample}. {utilities?'This shared window begins with FUTY and excludes the 2008 financial crisis.':'XLC’s history excludes the dot-com crash and the 2008 financial crisis.'} The simulated range can understate losses.</p>
  {utilities&&<p>Inflation data through <time data-tni-cutoff="" dateTime="2026-11-30">November 30, 2026</time>. The 2026 inflation-adjusted return covers eleven months.</p>}
  <nav aria-label={'Download '+symbol+' research'}><a href={reportPath} download>Holdings, fees and recovery data (JSON)</a><a href={annualPath} download>Yearly returns (CSV)</a></nav>
  <details><summary>Try the calculations and download the inputs</summary>
   {files.map(({path,as_of,examples:rows},i)=><div key={path}>
    <p>{['Holdings as of','Prices and fees through','Complete months through'][i]} <time data-tni-cutoff={files.slice(0,i).some(f=>f.as_of===as_of)?undefined:''} dateTime={as_of}>{date(as_of)}</time> · <a href={path} download>{['Exposure','Performance','Simulation'][i]} JSON</a></p>
    {Object.entries(rows).map(([name,{inputs,result}])=><div key={name} className="xc-example">
     <a data-tni-example={name} href={'?'+new URLSearchParams(inputs)+'#'+key+'-'+labels[name][0]}>{labels[name][1]}</a>
     <output data-tni-result={name}>{result}</output>
    </div>)}
   </div>)}
  </details>
 </section>
}

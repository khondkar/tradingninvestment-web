import {useEffect,useState} from 'react'
import reports from '../indexdata/portfolio-studies.json'
import {portfolioRevision,portfolioTopics} from './portfolioMeta.mjs'
import queries from './answerSearch.json'
import {searchAnswers} from './answerSearch.mjs'
import './portfolioStories.css'

const usd=(n,d=0)=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const pct=n=>n.toFixed(2)+'%'
const day=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const fmtMonth=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
const weightLabel=(w,t)=>w?(100-w)+'% SPY + '+w+'% '+t:'100% SPY'
const teal='#007565',blue='#375ec0'
const hash=(symbol,i)=>'#'+portfolioTopics(symbol)[i].id

export function StudyLinks({symbol}){
 return <nav className="pi-links" aria-label={symbol+' portfolio studies'}>
   <a href={hash(symbol,0)}>Portfolio impact <span>↓</span></a>
   <a href={hash(symbol,1)}>2008 stress test <span>↓</span></a>
   {reports[symbol].answers&&<a href={'#'+symbol.toLowerCase()+'-answers'}>Find an answer <span>↓</span></a>}
 </nav>
}

function Choices({options,current,onChange,label}){
 return <div className="pi-choices" role="group" aria-label={label}>
  {options.map(([value,title])=><button type="button" key={value} aria-pressed={value===current} onClick={()=>onChange(value)}>{title}</button>)}
 </div>
}

function Table({caption,columns,rows}){
 return <div className="pi-scroll" tabIndex={0} role="region" aria-label={caption}>
  <table><caption>{caption}</caption><thead><tr>{columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead>
   <tbody>{rows.map(([name,...values])=><tr key={name}><th scope="row">{name}</th>{values.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody>
  </table>
 </div>
}

// Small screens get fewer labels, but the paths always contain every observation.
function Lines({lines,labels,loss=false,position,onInspect,description,crisis=false}){
 const [small,setSmall]=useState(false)
 useEffect(()=>{
  const query=matchMedia('(max-width: 620px)')
  const resize=()=>setSmall(query.matches)
  resize();query.addEventListener('change',resize)
  return ()=>query.removeEventListener('change',resize)
 },[])
 const w=small?340:820,h=small?215:258,left=small?47:61,right=w-10,top=18,bottom=h-34
 const values=lines.flatMap(l=>l.values)
 const high=Math.max(...values),low=Math.min(...values)
 const step=loss?Math.ceil(-low/3/5)*5:Math.ceil(high/4/1000)*1000
 const min=loss?-3*step:0,max=loss?0:4*step
 const n=labels.length-1,x=i=>left+(right-left)*i/n,y=v=>top+(max-v)*(bottom-top)/(max-min)
 const pts=values=>values.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')
 const inspect=e=>{
  const r=e.currentTarget.getBoundingClientRect()
  const i=Math.round(n*((e.clientX-r.left)*w/r.width-left)/(right-left))
  onInspect(Math.min(n,Math.max(0,i)))
 }
 const ticks=small?[0,.5,1]:[0,.25,.5,.75,1]
 return <svg className="pi-graph" viewBox={'0 0 '+w+' '+h} role="slider" tabIndex={0} aria-label={description}
    aria-valuemin={0} aria-valuemax={n} aria-valuenow={position}
    aria-valuetext={labels[position]+' · '+lines.map(l=>l.label+' '+(loss?pct(l.values[position]):usd(l.values[position]))).join(', ')}
    onPointerMove={e=>{if(e.pointerType==='mouse')inspect(e)}} onPointerDown={inspect}
    onKeyDown={e=>{
     const at={ArrowLeft:position-1,ArrowDown:position-1,ArrowRight:position+1,ArrowUp:position+1,Home:0,End:n}[e.key]
     if(at!=null){e.preventDefault();onInspect(Math.min(n,Math.max(0,at)))}
    }}>
   {Array.from({length:loss?4:5},(_,i)=>max-step*i).map(v=><g key={v}>
    <path d={'M'+left+' '+y(v)+'H'+right} stroke={v?'#e0e8ef':'#aebfce'}/>
    <text x={left-8} y={y(v)+4} textAnchor="end">{loss?v+'%':v?'$'+v/1000+'k':'$0'}</text>
   </g>)}
   {crisis&&<><rect x={left} y={top} width={x(1)-left} height={bottom-top} fill="#b74656" opacity=".065"/>
    <path d={'M'+left+' '+y(10000)+'H'+right} stroke="#8499ac" strokeDasharray="4 4"/></>}
   {ticks.map(t=>{const i=Math.round(t*n);return <text key={t} y={h-9} x={x(i)} textAnchor={t===0?'start':t===1?'end':'middle'}>{labels[i].slice(-4)}</text>})}
   {lines.map(l=><g key={l.label}>
    {l.color===teal&&<polygon points={left+','+y(0)+' '+pts(l.values)+' '+right+','+y(0)} fill={teal} opacity=".055"/>}
    <polyline points={pts(l.values)} fill="none" stroke={l.color} strokeWidth={small?1.8:2.35} strokeLinejoin="round" strokeDasharray={l.dash?'5 4':undefined}/>
    {crisis&&l.values.map((v,i)=><circle key={i} cx={x(i)} cy={y(v)} r={small?2.6:3.4} fill={l.color}/>)}
   </g>)}
   <path d={'M'+x(position)+' '+top+'V'+bottom} stroke="#688395" strokeDasharray="3 3"/>
   {lines.map(l=><circle key={l.label} cx={x(position)} cy={y(l.values[position])} fill={l.color} r="5" stroke="white" strokeWidth="2"/>)}
 </svg>
}

function Readout({lines,labels,position,loss}){
 return <div className="pi-read"><strong>{labels[position]}</strong>{lines.map(l=><span key={l.label} style={{color:l.color}}>{l.label} <b>{loss?pct(l.values[position]):usd(l.values[position])}</b></span>)}</div>
}

function ResultTable({sample}){
 return <Table caption={'$10,000 · '+day(sample.from)+' – '+day(sample.through)+' · annual rebalancing'}
  columns={['Allocation','Final value','Annual return','Volatility','Worst loss','Peak','Low','Recovered','Days','2026 income¹']}
  rows={sample.portfolios.map(r=>[weightLabel(r.weight,sample.ticker),usd(r.ending_usd,2),pct(r.annualized_pct),pct(r.volatility_pct),pct(r.drawdown_pct),r.peak,r.trough,r.recovery??'Pending',r.recovery_days??'—',usd(r.income_2026_usd,2)])}/>
}

function Portfolio({report,topic}){
 const {symbol,cases}=report
 const [choice,setChoice]=useState(0),[weight,setWeight]=useState(20),[metric,setMetric]=useState('drawdown')
 const [cursor,move]=useState(null)
 useEffect(()=>{
  function restore(){
   const q=new URLSearchParams(location.search)
   const idx=cases.findIndex(c=>c.ticker===q.get('sector')&&c.from===q.get('since'))
   const w=Number(q.get('weight'))
   if(idx>=0&&q.has('weight')&&[0,10,20,50].includes(w)){
    setChoice(idx);setWeight(w);setMetric(q.get('metric')==='balance'?'balance':'drawdown');move(null)
   }
  }
  restore();window.addEventListener('popstate',restore)
  return ()=>window.removeEventListener('popstate',restore)
 },[cases])
 function select(i,w,m){
  setChoice(i);setWeight(w);setMetric(m);move(null)
  const url=new URL(location.href)
  for(const [k,v] of Object.entries({sector:cases[i].ticker,since:cases[i].from,weight:w,metric:m}))url.searchParams.set(k,v)
  url.hash=topic.id
  window.history.replaceState(history.state,'',url)
 }
 const sample=cases[choice],{ticker,portfolios,from,through,monthEnds}=sample
 const base=portfolios[0],row=portfolios.find(r=>r.weight===weight)
 const loss=metric==='drawdown',gap=row.drawdown_pct-base.drawdown_pct
 const names=monthEnds.map(fmtMonth)
 const position=Math.min(cursor??(loss?monthEnds.findIndex(d=>d>=row.trough):names.length-1),names.length-1)
 const lines=(weight?[base,row]:[base]).map(r=>({color:r.weight?teal:blue,dash:!r.weight&&weight!==0,label:r.weight?r.weight+'% '+ticker:'SPY only',
  values:r.series.map(v=>loss?v[1]/100:v[0])}))
 const difference=row.ending_usd-base.ending_usd
 const current=weightLabel(weight,ticker)
 return <section id={topic.id} className="pi-block" aria-labelledby={topic.id+'-title'}>
  <div className="pi-overline">Portfolio impact <span>·</span> $10,000 invested</div>
  <h2 id={topic.id+'-title'}>{topic.name}</h2>
  <p>Start with SPY. Move part of the investment into {symbol==='SPY'?'utilities (XLU) or communication services (XLC)':ticker} and reset the weights each year. SPY already holds stocks from {symbol==='SPY'?'both sectors':'this sector'}.</p>
  <div className="pi-switches">
   {cases.length>1&&<Choices label={symbol==='SPY'?'Sector ETF':'History'} options={cases.map((c,i)=>[i,symbol==='SPY'?c.ticker:'Since '+(Number(c.from.slice(0,4))+1)])} current={choice} onChange={i=>select(i,weight,metric)}/>}
   <Choices label={ticker+' weight'} options={portfolios.map(r=>[r.weight,r.weight?r.weight+'% '+ticker:'SPY only'])} current={weight} onChange={w=>select(choice,w,metric)}/>
  </div>
  <div className="pi-caption">{day(from)} – {day(through)} · Dividends reinvested</div>
  <div className="pi-mode">
   <Choices label="Chart measure" options={[['drawdown','Drawdown'],['balance','Balance']]} current={metric} onChange={m=>select(choice,weight,m)}/>
  </div>
  <div className="pi-card" data-tni-chart="" aria-label={current+' · '+(loss?'Drawdown from peak':'Growth of $10,000')}>
   <div className="pi-finding" aria-live="polite">{!weight?(loss?'SPY’s largest decline was '+pct(-base.drawdown_pct)+'.':'SPY ended at '+usd(base.ending_usd)+'.'):loss?
     <>With {weight}% in {ticker}, the worst loss was <em>{Math.abs(gap).toFixed(2)} points {gap>=0?'smaller':'larger'}.</em></>:
     <>The mix finished <em>{usd(Math.abs(difference))} {difference>=0?'ahead of':'behind'} SPY.</em></>}</div>
   <div className="pi-caption">{current} · {loss?'Deepest daily drawdown each month':'Month-end value in dollars'}</div>
   <Lines {...{lines,labels:names,position,loss}} onInspect={move} description={ticker+' portfolio by month'}/>
   <Readout {...{lines,labels:names,position,loss}}/>
   <div className="pi-caption">{day(from)} – {day(through)} · Adjusted closes · Reset annually</div>
  </div>
  <div className="pi-stats">
   {[['Annual return',pct(row.annualized_pct),pct(base.annualized_pct)],['Volatility',pct(row.volatility_pct),pct(base.volatility_pct)],['Worst loss',pct(row.drawdown_pct),pct(base.drawdown_pct)],['Recovery',row.recovery_days==null?'Pending':row.recovery_days.toLocaleString('en-US')+' days',base.recovery_days?.toLocaleString('en-US')+' days'],['Final value',usd(row.ending_usd),usd(base.ending_usd)],['2026 income¹',usd(row.income_2026_usd,2),usd(base.income_2026_usd,2)]].map(([name,v,b])=>
    <div key={name}><span>{name}</span><strong>{v}</strong>{!!weight&&<small>SPY {b}</small>}</div>)}
  </div>
  <p className="pi-note">¹ Income on a separate $10,000 invested at these weights on Dec 31, 2025. We count dividends by ex-dividend date, including SPY’s December distribution payable in January 2027. The chart already reinvests dividends.</p>
  <p data-tni-finding="">{symbol==='XLU'?'The start date changed the answer. A 20% utilities allocation cushioned the 2008 crisis but slightly deepened the worst loss in the shorter period starting in 2019.':symbol==='XLC'?'At 50% XLC, the worst fall was smaller than SPY’s, yet regaining the peak took much longer. The two portfolios reached their worst declines in different market cycles.':'Starting in 2019, a 20% shift into utilities slightly increased the worst loss. Moving the same share into communication services reduced it. Both mixes earned less per year than SPY.'}</p>
  <details><summary>Compare every allocation and recovery date</summary>
   {cases.map(c=><ResultTable key={c.ticker+c.from} sample={c}/>)}
   <p data-tni-method="">Each test uses fractional shares and daily adjusted closing prices. We reset weights at the last close of each year. Annual return is the compound annual growth rate, using elapsed days divided by 365.2425 to measure years. Volatility is the sample standard deviation of daily returns multiplied by √252.</p>
   <p>Worst loss measures the largest drop from a previous closing high. Recovery counts calendar days from that peak to the first close back at or above it. The chart shows each month’s deepest loss against the running high. Each portfolio can reach its low on a different date.</p>
   <p>For the separate income example we multiply each fund’s fixed starting shares by its four 2026 distributions. Taxes, trading costs and inflation are excluded. Fund expenses are reflected in total returns. Historical holdings changed over time.</p>
  </details>
  <a className="pi-next" href={hash(symbol,1)}>See what happened in 2008 ↓</a>
 </section>
}

function Bands({crisis}){
 const {full,excluded}=crisis
 const cap=Math.ceil(Math.max(full.p90,excluded.p90)/5000)*5000
 const pos=x=>100*x/cap+'%'
 return <div className="pi-ranges" data-tni-chart="" aria-label={crisis.fund+' ten-year simulated ending balances'}>
  <div className="pi-finding">Including 2008 lowered the 10th percentile by <em>{usd(excluded.p10-full.p10)}.</em></div>
  <div className="pi-caption">{crisis.fund} · $10,000 over ten years · {crisis.annual[0].year}–{crisis.annual.at(-1).year} sample</div>
  {[[full,'Including 2008',teal],[excluded,'Excluding 2008',blue]].map(([r,label,color])=>
   <div className="pi-band" key={label} style={{'--pi-ink':color}}>
    <div><b>{label}</b><span>{usd(r.median)} median</span></div>
    <div className="pi-track" aria-hidden="true"><i style={{left:pos(r.p10),width:pos(r.p90-r.p10)}}/><b style={{left:pos(r.median)}}/></div>
    <div className="pi-extremes"><span>10th · {usd(r.p10)}</span><span>90th · {usd(r.p90)}</span></div>
   </div>)}
  <div className="pi-caption">Each line spans the middle 80% on a common $0–{usd(cap)} scale. The dot marks the median.</div>
 </div>
}

function Crisis({report,topic}){
 const {crisis,symbol,examples}=report
 const {fund,annual,decade,full,excluded,count}=crisis
 const peer=symbol==='XLC',first=decade[0],last=decade.at(-1)
 const [at,setAt]=useState(1)
 const lines=[...(symbol==='SPY'?[]:[{label:'SPY',color:blue,dash:true,values:[10000,...decade.map(r=>r.spy_usd)]}]),
  {label:fund,color:teal,values:[10000,...decade.map(r=>r.end_usd)]}]
 const labels=['2007',...decade.map(r=>String(r.year))]
 const actions={
  tilt:[hash(symbol,0),'Open the 80/20 mix'],stress:[hash(symbol,1),'Replay 2008'],
  purchase:['#spy-crisis-test','Buy at the September 15, 2008 close'],
  simulation:['#spy-monte-carlo','Open the monthly SPY simulation']
 }
 const limit=annual.at(-1).year
 return <section className="pi-block" id={topic.id} aria-labelledby={topic.id+'-title'}>
  <div className="pi-overline">Financial crisis <span>·</span> 2008–2017</div>
  <h2 id={topic.id+'-title'}>{topic.name}</h2>
  {peer&&<p className="pi-warning"><strong>VOX represents the former telecom sector.</strong> XLC launched on <a data-tni-source="" href="https://www.ssga.com/us/en/individual/etfs/state-street-communication-services-select-sector-spdr-etf-xlc">June 18, 2018</a>. Vanguard’s <a data-tni-source="" href={crisis.mandate}>VOX changed benchmarks in 2018</a>. The history and simulations below use pre-change VOX only. They cannot tell us how XLC would have performed in 2008.</p>}
  <p data-tni-finding="">At the end of 2007, $10,000 went into {fund}. After a {pct(-first.return_pct)} loss in 2008, {usd(first.end_usd)} remained. Holding through 2017 turned the original investment into <strong>{usd(last.end_usd)}</strong>{symbol==='SPY'?'.':', compared with '+usd(last.spy_usd)+' in SPY.'}</p>
  <div className="pi-card" data-tni-chart="" aria-label={fund+' historical recovery · 2008–2017'}>
   <div className="pi-overline">Historical returns · Dividends reinvested</div>
   <div className="pi-finding">{fund} first ended a year back above $10,000 in <em>{decade.find(r=>r.end_usd>=10000).year}.</em></div>
   <Lines {...{labels,lines}} crisis position={at} onInspect={setAt} description={fund+' year-end balance after the 2008 crisis'}/>
   <Readout {...{labels,lines}} position={at}/>
   <div className="pi-caption">Select a year or use the arrow keys. The dashed line marks the starting balance.</div>
  </div>
  <details><summary>Year-by-year balances, 2007–2017</summary>
   <Table caption="Year-end balances with reinvestment" columns={['Year',fund+' return',fund+' value',...(symbol==='SPY'?[]:['SPY value'])]}
    rows={[[2007,'—','$10,000',...(symbol==='SPY'?[]:['$10,000'])],...decade.map(r=>[r.year,pct(r.return_pct),usd(r.end_usd,2),...(symbol==='SPY'?[]:[usd(r.spy_usd,2)])])]} />
  </details>
  <h3>What if the model left 2008 out?</h3>
  <p>We ran {count.toLocaleString('en-US')} paired ten-year simulations for {fund}, drawing whole calendar years from {annual[0].year} through {limit}. In the second run we replaced every draw of 2008 with another randomly selected year.</p>
  <Bands crisis={crisis}/>
  <p>With 2008 in the sample, <strong>{pct(100*full.below_start/count)}</strong> of paths ended below $10,000. Without it, {pct(100*excluded.below_start/count)} did. The 10th percentile is the balance at the lower tenth of outcomes.</p>
  <p data-tni-limitations="">These are hypothetical results. The model can draw a crisis more than once or miss it entirely. Independent annual draws break up multi-year declines and hide losses within each year. {peer?'Only 13 telecom years are available. ':''}These frequencies are sensitive to the sample and do not predict future odds.</p>
  <details><summary>Simulation assumptions and exact results</summary>
   <Table caption={fund+' · 20,000 ten-year paths in each sample'} columns={['Years used','10th','Median','90th','Below $10,000']}
    rows={[[full,'With 2008'],[excluded,'Without 2008']].map(([r,label])=>[label,usd(r.p10,2),usd(r.median,2),usd(r.p90,2),r.below_start])}/>
   <p data-tni-method="">The historical line compounds actual calendar-year total returns in sequence. The simulation samples ten annual returns with replacement. It holds all non-2008 draws fixed in the paired run, uses seed {crisis.seed} and reports nearest-rank percentiles. No deposits, withdrawals, taxes or inflation adjustments. {peer?'VOX inputs are rounded to 0.01 percentage point and stop before the 2018 transition.':'The common cutoff for SPY and XLU is 2025, the last complete year in both source snapshots.'}</p>
   <p>The <a href={'#'+symbol.toLowerCase()+'-monte-carlo'}>monthly Monte Carlo tool</a> uses a different sampling interval{peer?' and actual XLC history':''}. Comparing the two rows here isolates the effect of retaining 2008 in the annual sample.</p>
  </details>
  <div className="pi-sources">
   <p>Sources · {report.sources.filter(u=>u.includes('finance.yahoo.com')).map(u=><a key={u} data-tni-source="" href={u}>{u.split('/')[4]} history</a>)}{peer&&<a data-tni-source="" href={crisis.source}>VOX annual returns</a>}</p>
   <p>Portfolio observations through <time data-tni-cutoff={symbol==='SPY'?'':undefined} dateTime={report.as_of}>{day(report.as_of)}</time>. Study revised <time dateTime={portfolioRevision}>{day(portfolioRevision)}</time>.</p>
   <a href={report.file} download>Download returns, assumptions and results (JSON) ↓</a>
  </div>
  <details><summary>Reproduce the examples</summary>
   {Object.entries(examples).map(([name,ex])=><p key={name}>
    <a data-tni-example={name} href={'?'+new URLSearchParams(ex.inputs)+actions[name][0]}>{actions[name][1]}</a>
    <output data-tni-result={name}>{ex.result}</output>
   </p>)}
  </details>
  <a className="pi-next" href={hash(symbol,0)}>↑ Back to portfolio impact</a>
 </section>
}

function FundQuestions({report:{symbol,answers}}){
 const key=symbol.toLowerCase()
 const [query,search]=useState(''),[ready,enable]=useState(false)
 useEffect(()=>{
  enable(true)
  function reveal(){
   const id=location.hash.slice(1)
   if(!answers.some(a=>a.id===id))return
   search('')
   const el=document.getElementById(id)
   if(el){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))}
  }
  reveal()
  window.addEventListener('hashchange',reveal)
  return ()=>window.removeEventListener('hashchange',reveal)
 },[answers])
 const hits=searchAnswers(query,answers,queries[key])
 return <section id={key+'-answers'} className="pi-block pi-answers">
  <div className="pi-overline">{symbol} research · Questions and sources</div>
  <h2>What would you like to know about {symbol}?</h2>
  {ready&&<label className="pi-search">
   <input type="search" aria-label={'Search '+symbol+' answers'} value={query} autoComplete="off"
    placeholder={'Try “'+symbol+' dividend yield” or “top holdings”'} onChange={e=>search(e.target.value)}
    onKeyDown={e=>{if(e.key==='Escape')search('')}}/>
   {query&&<button type="button" onClick={()=>search('')}>Clear</button>}
  </label>}
  {query&&<p className="pi-note" role="status">{hits.length?hits.length+(hits.length===1?' answer':' answers'):'No matching question. Try a ticker, dividends or fees.'}</p>}
  {hits.map(({id,name,description,links,table},i)=><details key={id} id={id} open={query.trim()&&i===0?true:undefined}>
   <summary>{name}</summary>
   <p>{description}</p>
   {table&&<Table {...table}/>}
   <div className="pi-sources">{links.map(({label,url})=><a key={url} href={url} data-tni-source={url.startsWith('https://')?'':undefined}>{label} {url.startsWith('https://')?'↗':'→'}</a>)}
    <a aria-label={'Link to '+name} href={'#'+id}>Direct link</a>
   </div>
  </details>)}
  <a className="pi-next" href="#article">↑ Back to the article</a>
 </section>
}

export default function PortfolioStories({symbol}){
 const report=reports[symbol],topics=portfolioTopics(symbol)
 return <div className="pi-study">
  <Portfolio report={report} topic={topics[0]}/>
  <Crisis report={report} topic={topics[1]}/>
  {report.answers&&<FundQuestions report={report}/>}
 </div>
}

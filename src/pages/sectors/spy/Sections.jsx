import {EtfLink,EtfStudies,EtfDirectory,etfResearch} from "./EtfStudies"
import {useMemo,useRef,useState} from 'react'
import {ChartTools,Icon,SaveCSV} from './ChartTools'
import {pc,format,teal,rose,navy,ink,blue,episode,windows,date,money,bases} from './study.mjs'
import {inspector} from './Growth'

function YearCells({rows,horizon,choose,compact,plot}){
 const [hover,over]=useState(null)
 const cols=compact?4:8, w=compact?94:132,h=compact?60:67
 const W=w*cols,H=Math.ceil(rows.length/cols)*h
 const losses=rows.filter(v=>v.rate<0).length
 const magnitude=Math.max(...rows.map(v=>Math.abs(v.rate)),1)
 const cell=(r,i)=>{
  const a=Math.abs(r.rate)/magnitude,up=r.rate>=0
  const bg=up?teal:rose
  const strong=a>.68
  const label=horizon===1?String(r.start):r.start+'–'+String(r.end).slice(2)
  return <g key={r.start} transform={'translate('+i%cols*w+' '+Math.floor(i/cols)*h+')'}>
   <rect x="3" y="3" width={w-6} height={h-6} fill={bg} fillOpacity={strong?.86+.14*a:.075+.37*a} rx="6"/>
   <text x={w/2} y={compact?22:24} fontSize={compact?12.8:14} fill={strong?'#fff':navy} fontWeight="550" textAnchor="middle">{label}</text>
   <text x={w/2} y={compact?44:49} fontSize={compact?16:19} textAnchor="middle" fill={strong?'#fff':up?'#004e42':'#8e1d38'} fontWeight="730">{pc(r.rate,compact?1:2)}</text>
   {hover===i&&<rect data-cursor="" x="1.5" y="1.5" width={w-3} height={h-3} fill="none" stroke={navy} strokeWidth="2.5" rx="7"/>}
  </g>
 }
 const desc=r=>r.start+(horizon===1?'':'–'+r.end)+' · '+pc(r.rate)+(horizon===1?'':' per year')
 return <>
  <div className="sr-cell-label"><span>{hover===null||!rows[hover]?(horizon===1?'Calendar returns':'Annualized returns')+' · Select a period':desc(rows[hover])}</span>
   <span><b>{rows.length-losses}</b> up or flat <em>{losses}</em> down</span></div>
  <div className="sr-cells">
   <svg viewBox={'0 0 '+W+' '+H} ref={plot} aria-hidden="true">{rows.map(cell)}</svg>
   <div style={{gridTemplateColumns:'repeat('+cols+',1fr)'}}>{rows.map((r,i)=><button key={i} aria-label={desc(r)+' · See growth'} onFocus={()=>over(i)} onBlur={()=>over(null)}
    onMouseEnter={()=>over(i)} onMouseLeave={()=>over(null)} onClick={()=>choose(r)}/>)}</div>
  </div>
 </>
}

export function Years({symbol='SPY',history,selection,compact,set,signal,horizon,adjust}){
 const basis=selection.basis,rows=windows(history,horizon,basis)
 const min=rows.reduce((a,b)=>a.rate<b.rate?a:b),max=rows.reduce((a,b)=>a.rate>b.rate?a:b)
 const plot=useRef()
 const file='returns-'+horizon+'y-'+['price','total','real'][basis]
 const horizons=[1,3,5,10,15,20]
 if(!horizons.includes(horizon))horizons.push(horizon)
 const title=bases[basis].name+' · '+(horizon===1?'Each calendar year':horizon+'-year periods')
 const losses=rows.filter(v=>v.rate<0).length
 return <section id={symbol.toLowerCase()+'-years'} className="sr-section" data-study="holding-periods">
  <div className="sr-kicker">By year <i/> {history[0].year}–{history.findLast(r=>!r.partial).year}</div>
  <h2>{horizon===1?'How often did '+symbol+' lose money?':'What if you held '+symbol+' for '+horizon+' years?'}</h2>
  <div className="sr-row sr-options"><div className="sr-periods" role="group" aria-label="Holding period">{horizons.map(n=>
   <button key={n} aria-pressed={horizon===n} onClick={()=>{adjust(n);signal({type:'horizon',n})}}>{n}Y</button>)}</div>
   <label className="sr-select"><select aria-label="Return basis for both charts" value={basis} onChange={e=>set({basis:+e.target.value})}>{bases.map((v,i)=><option value={i} key={i}>{v.name}</option>)}</select></label></div>
  <div className="sr-summary">
   <div><b style={{color:losses?rose:teal}}>{losses} <small>of</small> {rows.length}</b><span>{horizon===1?'Losing years':'Losing periods'}</span></div>
   {[min,max].map((r,i)=><div key={i}><b style={{color:r.rate<0?rose:teal}}>{pc(r.rate)}</b><span>{i?'Best':'Worst'} · {r.start}{horizon!==1?'–'+r.end:''}</span></div>)}
  </div>
  <YearCells {...{rows,horizon,compact,plot}} choose={r=>{
    set({start:r.start,end:r.end})
    signal({type:'window',year:r.start,n:horizon})
    location.hash=symbol.toLowerCase()+'-growth'
  }}/>
  <ChartTools symbol={symbol} plot={plot} title={symbol+' · '+title} note={(horizon===1?'Annual':'Annualized')+' · '+losses+' of '+rows.length+' below zero · Best '+pc(max.rate)+' · Worst '+pc(min.rate)}
   source="Yahoo Finance · CPI-U · Completed years" file={file} rows={[[ 'Start year','End year',bases[basis].name+' annualized (%)'],...rows.map(r=>[r.start,r.end,r.rate.toFixed(6)])]}>
   <details><summary><Icon name="info" size={16}/>{horizon===1?'One cell per complete year':'Overlapping '+horizon+'-year periods'}</summary>
    <p>Each cell begins at the last close before the first year and ends at the final close of the last year. Darker cells show larger absolute returns. {horizon>1?'Adjacent periods share '+(horizon-1)+' years, so these are not independent observations. ':''}The incomplete year is excluded.</p></details>
  </ChartTools>
  <details className="sr-table" id={symbol.toLowerCase()+'-year-table'}><summary>Price, total and real returns by year <Icon name="drop"/></summary>
   <table><caption>{symbol} annual returns</caption><thead><tr><th>Year</th><th>Price</th><th>Total</th><th>Real</th></tr></thead>
    <tbody>{[...history].reverse().map(r=><tr key={r.year}><th>{r.year}{r.partial&&!r.awaitingDecember?' YTD':''}</th>
     {r.rates.map((v,i)=><td key={i} style={{color:v<0?rose:teal}}>{v==null?'Awaiting CPI':i===2&&r.awaitingDecember?pc(v)+' to '+date(r.through[2]):pc(v)}</td>)}</tr>)}</tbody></table>
   <p>YTD price and total through {date(history.at(-1).through[0])}. Real through {date(history.findLast(r=>r.through[2]).through[2])}.</p>
   <SaveCSV symbol={symbol} file="all-years" rows={[[ 'Year','Price %','Total %','Real %','Through','CPI through'],...history.map(r=>[r.year,...r.rates,r.through[1],r.through[2]])]}>All years CSV</SaveCSV>
  </details>
 </section>
}

export function Recovery({symbol='SPY',peaks,fund,compact,signal,data,mode,choose}){
 const [cursor,move]=useState(null)
 const events=useMemo(()=>(peaks??['2020-02-19','2022-01-03']).map(peak=>episode(fund,peak,mode)),[fund,mode,peaks])
 const [a,b]=events
 const plot=useRef(null)
 if(!a||!b)return null
 const W=compact?386:764,L=compact?46:54,R=W-16,H=compact?235:303,T=38,B=H-34
 const depth=peaks?100:40
 const x=n=>L+(R-L)*n/b.end.day,y=v=>T-(B-T)*v/depth
 const basis=mode===2?'Dividends reinvested':'Price only'
 const at=cursor??b.end.day
 const current=events.map(e=>at<=e.end.day?e.series.findLast(s=>s.day<=at):null)
 const diff=b.end.day-a.end.day
 const prices=data?.profile.study
 return <section className="sr-section" id={symbol.toLowerCase()+'-recovery-study'} data-study="recovery">
  <div className="sr-row"><span className="sr-kicker">Drawdowns &amp; recovery</span>
   <div role="group" aria-label="Recovery basis" className="sr-periods">{[2,1].map(k=><button key={k} onClick={()=>{choose(k);move(null);signal({type:'recovery'})}} aria-pressed={mode===k}>{k===2?'Reinvested':'Price only'}</button>)}</div></div>
  <h2>{symbol} fell {b.low.rate>a.low.rate?'less':'more'} in {b.year}. <span>Recovery took {format(diff)} days longer.</span></h2>
  <div className="sr-split">
   <div className="sr-events">{events.map((e,i)=><div key={e.year}>
    <div><b style={{color:i?blue:teal}}>{e.year}</b> <strong>{cursor===null?pc(e.low.rate):current[i]?pc(current[i].rate):'Recovered'}</strong></div>
    <div className="sr-time" style={{color:i?blue:teal}}>{format(e.end.day)} <small>days</small></div>
    <span>{date(e.peak)} – <span>{date(e.end.date)}</span></span>
   </div>)}</div>
   <svg viewBox={'0 0 '+W+' '+H} className="sr-plot" ref={plot}
    {...inspector(b.end.day+1,at,move,()=>signal({type:'recovery'}),L/W,R/W)}
    aria-label={symbol+' recovery, '+basis+'. Arrow keys inspect calendar days since the peak.'} aria-valuetext={'Day '+at+', '+current.map((v,i)=>events[i].year+' '+(v?pc(v.rate):'recovered')).join(', ')}>
    {(peaks?[0,-20,-40,-60,-80,-100]:[0,-10,-20,-30,-40]).map(v=><g key={v}><path d={'M'+L+' '+y(v)+'H'+R} stroke={v?'#dce5ea':'#8398aa'}/>
     <text x={L-7} y={y(v)+5} fontSize="13" textAnchor="end" fill={ink}>{v}%</text></g>)}
    {(peaks?[0,750,1500,2250,b.end.day]:compact?[0,180,365,540,b.end.day]:[0,90,180,270,365,455,545,635,b.end.day]).map(v=>
      <text key={v} x={x(v)} y={H-8} fontSize="13" textAnchor={v===b.end.day?'end':!v?'start':'middle'} fill={ink}>{v?v+'d':'Peak'}</text>)}
    {[1,0].map(i=>{
     const e=events[i],color=i?blue:teal
     const trace='M'+e.series.map(v=>x(v.day).toFixed(2)+' '+y(v.rate).toFixed(2)).join('L')
     return <g key={i}><path d={trace+'V'+T+'H'+L+'Z'} fill={color} opacity=".06"/><path d={trace} fill="none" stroke={color} strokeWidth={compact?1.9:2.6} strokeLinejoin="round"/>
      <circle cx={x(e.end.day)} cy={y(e.end.rate)} r="4" fill={color}/>
      <text x={x(e.end.day)} y="20" fontSize="14" textAnchor={i?'end':'middle'} fill={color} fontWeight="700">{e.year} · {e.end.day}d</text>
      <circle cx={x(e.low.day)} cy={y(e.low.rate)} fill={color} stroke="#fff" strokeWidth="1.5" r="4"/>
      <text x={x(e.low.day)+7} y={y(e.low.rate)+(peaks&&i?-10:14)} paintOrder="stroke" stroke="white" strokeWidth="3" fontSize="13" fill={color} fontWeight="650">{pc(e.low.rate)}</text>
     </g>
    })}
    {cursor!==null&&<g data-cursor=""><path d={'M'+x(at)+' '+T+'V'+B} stroke={navy} strokeDasharray="3 4"/>{current.map((v,i)=>v&&<circle key={i} cx={x(at)} cy={y(v.rate)} r="5" fill={i?blue:teal} stroke="white" strokeWidth="2"/>)}
     <g transform={'translate('+Math.min(R-79,Math.max(L,x(at)-39))+','+(B-39)+')'}><rect width="79" height="27" fill={navy} rx="5"/><text x="39" y="18" fill="white" textAnchor="middle" fontSize="13">Day {at}</text></g></g>}
   </svg>
  </div>
  <ChartTools symbol={symbol} plot={plot} title={symbol+' · Two declines, '+diff+' days apart in recovery time'} file={'recovery-'+mode}
   note={basis+' · Calendar days from peak to first close back at or above it'} source={'Yahoo Finance · '+symbol+' daily closes'}
   rows={[[ 'Peak','Trading date','Calendar days from peak','Change from peak %'],...events.flatMap(e=>e.series.map(p=>[e.peak,p.date,p.day,p.rate.toFixed(6)]))]}>
    <details><summary><Icon name="info" size={16}/>Calendar days from peak to recovery</summary>
    <p>Each line starts at its own peak and stops at the first close at or above that level. The readout carries the previous close across non-trading days. The two troughs were {date(a.low.date)} and {date(b.low.date)}.</p></details>
  </ChartTools>
  {prices&&<details className="sr-table"><summary>How reinvesting dividends saved {prices.lag} days in 2020 <Icon name="drop"/></summary>
   <p>A $10,000 purchase at the February peak fell to {money(prices.balance)} on {date(prices.low)}. That required a {format(100*(10000/prices.balance-1),1)}% gain to break even. Reinvestment brought the balance to {money(prices.totalAtBreakEven)} on {date(prices.total)}. The original shares alone were worth {money(prices.priceBalance)} and recovered on {date(prices.price)}.</p>
   <img loading="lazy" src={data.image} alt={data.imageAlt}/><a download="SPY-2020.png" href={data.image}>Download chart ↓</a>
  </details>}
  <div className="sr-links"><a href={'#'+symbol.toLowerCase()+'-recovery'}>Explore recovery dates →</a><a href={'#'+symbol.toLowerCase()+'-crisis-test'}>{peaks?"Explore early history":"Test a purchase date"} →</a></div>
 </section>
}

export function Versus({symbol='SPY',history,compact,signal}){
 const rows=windows(history,10).filter(r=>r.qqq!==null)
 const [cursor,move]=useState(null)
 const plot=useRef(null)
 const at=cursor??rows.length-1,active=rows[at]
 const W=compact?386:1050,L=compact?41:55,R=W-15,B=compact?209:253,T=24,H=B+38
 const x=i=>L+i*(R-L)/(rows.length-1)
 const all=rows.flatMap(v=>[v.rate,v.qqq])
 const step=Math.max(...all)-Math.min(...all)>50?10:5
 const hi=Math.ceil(Math.max(...all)/step)*step,lo=Math.floor(Math.min(...all)/step)*step
 const y=v=>T+(B-T)*(hi-v)/(hi-lo)
 const wins=rows.filter(v=>v.rate>v.qqq).length
 return <section className="sr-section" id={symbol.toLowerCase()+'-versus'} data-study="comparison">
  <div className="gf-topic"><div className="sr-kicker">{symbol} vs. QQQ <i/> Annualized total return</div><EtfLink ticker="QQQ"/></div>
  <h2>{symbol} led in {wins} of {rows.length} ten-year periods.</h2>
  <div className="sr-pair"><b>{active.start}–{active.end}</b><strong style={{color:teal}}>{symbol} {pc(active.rate)}</strong><strong style={{color:blue}}>QQQ {pc(active.qqq)}</strong></div>
  <svg className="sr-plot" ref={plot} viewBox={'0 0 '+W+' '+H}
   {...inspector(rows.length,at,move,()=>signal({type:'comparison'}),L/W,R/W)}
   aria-label="Ten-year annualized returns by ending year" aria-valuetext={active.start+' to '+active.end+', '+symbol+' '+pc(active.rate)+', QQQ '+pc(active.qqq)}>
   {Array.from({length:1+(hi-lo)/step},(_,i)=>lo+i*step).map(v=><g key={v}><path d={'M'+L+' '+y(v)+'H'+R} stroke={v?'#dbe5ea':'#708698'} strokeDasharray={v?'3 3':undefined}/><text x={L-8} y={y(v)+5} fontSize="14" fill={ink} textAnchor="end">{v}%</text></g>)}
   {rows.map((r,i)=><g key={i}><line x1={x(i)} x2={x(i)} y1={y(r.rate)} y2={y(r.qqq)} stroke={r.rate>r.qqq?teal:blue} strokeWidth={compact?'4':'6'} strokeOpacity=".32"/>
    {i%(compact?4:2)===0&&<text x={x(i)} y={H-10} textAnchor={i===0?'start':i===rows.length-1?'end':'middle'} fontSize="14" fill={ink}>{r.end}</text>}
    {[r.rate,r.qqq].map((v,j)=><circle key={j} cx={x(i)} cy={y(v)} r={compact?4.5:6} fill={j?blue:teal} stroke="white" strokeWidth="1.2"/>)}
   </g>)}
   {cursor!==null&&<rect data-cursor="" x={x(at)-(compact?8:15)} width={compact?16:30} y="5" height={B+4} fill={navy} opacity=".07" rx="8"/>}
  </svg>
  <ChartTools symbol={symbol} plot={plot} file="versus-QQQ" title={symbol+' and QQQ · Ten-year returns'} note={'Annualized total return by ending year · '+symbol+' in green · QQQ in blue'} source="Yahoo Finance · Overlapping ten-year periods"
   rows={[[ 'Start','End',symbol+' CAGR %','QQQ CAGR %'],...rows.map(v=>[v.start,v.end,v.rate,v.qqq])]}>
   <details><summary><Icon name="info" size={16}/>Each pair shows ten years ending in December</summary><p>The first complete year for both was {rows[0].start}. Adjacent windows share nine years. Both returns include reinvested dividends.</p></details>
  </ChartTools>
  <details className="sr-table"><summary>See all {rows.length} periods <Icon name="drop"/></summary>
   <table><caption>{symbol} and QQQ annualized total returns</caption><thead><tr><th>Period</th><th>{symbol}</th><th>QQQ</th><th>Leader</th></tr></thead><tbody>{rows.map(r=>
    <tr key={r.end}><th>{r.start}–{r.end}</th><td>{pc(r.rate)}</td><td>{pc(r.qqq)}</td><td>{r.rate>r.qqq?symbol:'QQQ'}</td></tr>)}</tbody></table>
  </details>
  <div className="sr-links"><a href={'#'+symbol.toLowerCase()+'-compare'}>Compare more funds and stocks →</a><a href={'#'+symbol.toLowerCase()+'-dividend-adjusted-return'}>Use the investment calculator →</a></div>
 </section>
}

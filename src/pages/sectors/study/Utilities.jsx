import {vpuProfile,futyProfile} from './utilities.mjs'
import {useEffect,useMemo,useState} from 'react'
import './Utilities.css'
import './utilities-study.css'
import './utilities-theme.css'

// Keep a position on each XLU history entry. A tab can hide an entire panel
// before native history restoration finishes and the board normally aligns its top.
function useStudyPosition(){
 useEffect(()=>{
  function remember(event){
   if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
   const link=event.target.closest?.('a[href^="#"]')
   if(!link?.closest('#article')||!link.hash||link.hash===location.hash)return
   const last=history.state?.xluPosition
   if(last?.hash===location.hash&&last.y===window.scrollY)return
   const position={hash:location.hash,y:window.scrollY}
   history.replaceState({...history.state,xluPosition:position},'')
  }
  document.addEventListener('pointerdown',remember,true)
  document.addEventListener('click',remember,true)
  return ()=>{
   document.removeEventListener('pointerdown',remember,true)
   document.removeEventListener('click',remember,true)
  }
 },[])
}
export function OverviewLink(){
 useStudyPosition()
 const [visible,show]=useState(false)
 useEffect(()=>{
  const el=document.getElementById('xlu-overview')
  if(!el)return
  const board=document.getElementById('xlu-return-measures')
  const watch=new IntersectionObserver(([entry])=>show(!entry.isIntersecting&&entry.boundingClientRect.bottom<0))
  watch.observe(board||el)
  function openYearTable(){
   if(location.hash!=='#xlu-annual-table')return
   const table=document.getElementById('xlu-annual-table')
   if(table){
    table.open=true
    requestAnimationFrame(()=>table.scrollIntoView({block:'start'}))
   }
  }
  openYearTable()
  window.addEventListener('hashchange',openYearTable)
  return ()=>{watch.disconnect();window.removeEventListener('hashchange',openYearTable)}
 },[])
 return <a className="xu-back" hidden={!visible} href="#xlu-overview" aria-label="Return to the XLU overview">↑ XLU overview</a>
}

export function NextQuestions({active,amount}){
 const cash=amount?amount.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:amount%1?2:0}):'my money'
 const links={
  holdings:['How much would I pay in fund fees?','compare'],
  price:['What did four dividends add in 2026?','income'],
  growth:['How did '+cash+' grow with dividends?','dividend-adjusted-return'],
  risk:['How much did XLU fall from its peak?','drawdown'],
  recovery:['How long did it take to break even?','recovery-study'],
  crisis:['What if I bought on a different date?','crisis-test'],
  compare:['How do VPU and FUTY compare?','compare'],
  fundamentals:['What am I paying for earnings growth?','fundamentals'],
  years:['Which years did XLU lose money?','annual-table'],
  data:['Where can I check the figures?','chart-data']
 }
 const keys=({
  holdings:['price','fundamentals','compare'],compare:['growth','risk','fundamentals'],
  risk:['recovery','crisis','growth'],drawdown:['recovery','crisis','growth'],
  recovery:['crisis','price','growth'],fundamentals:['compare','growth','risk'],
  'strategy-lab':['recovery','years','data'],'trading-lab':['risk','years','data'],
  video:['price','growth','years']
 })[active]??(active.endsWith('-return')?['years','price','recovery']:['growth','compare','data'])
 return <nav className="xu-next" aria-label="Questions to explore next">
  <h2>What would you like to check next?</h2>
  {keys.map(key=><a key={key} href={'#xlu-'+links[key][1]}>{links[key][0]}<span aria-hidden="true">→</span></a>)}
 </nav>
}

export function RollingLead({periods,years,wins,plain}){
 const [index,pick]=useState(periods.length-1)
 const points=periods.map(([start,a,b],i)=>{
   const x=i*100/(periods.length-1),fund=100*(a**(1/years)-1),spy=100*(b**(1/years)-1)
   return {x,fund,spy,edge:fund-spy,y:50-(fund-spy)*50/7,year:start+years-1}
 })
 const value=points[index],lastWin=points.findLast(p=>p.edge>0)
 const label=p=>p.year+' · '+(p.edge>0?'XLU':'SPY')+' led by '+Math.abs(p.edge).toFixed(2)+' percentage points a year'
 const path='M'+points.map(p=>p.x+','+p.y).join('L')
 const net=points.length-1-points.indexOf(lastWin)
 return <div className="xu-lead-chart">
  <div className="xu-takeaway">{wins} of {points.length} periods favored XLU. SPY led in the last {net}.</div>
  <div className="xu-axis">Annualized return difference, XLU minus SPY, in percentage points</div>
  <div className="xu-linechart" role="group" aria-label="Ten-year annualized return difference by ending year">
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="xu-zone" x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">
     <stop offset="50%" stopColor="#007664"/><stop offset="50%" stopColor="#3b5cbb"/>
    </linearGradient></defs>
    <path d={path+'L100,50L0,50Z'} fill="url(#xu-zone)" opacity=".10"/>
    <path d={path} fill="none" stroke="url(#xu-zone)" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
   </svg>
   {[5,0,-5].map(n=><span className="xu-rule" key={n} style={{top:(50-n*50/7)+'%'}}><b>{n>0?'+':''}{n}</b></span>)}
   <span className="xu-side xu-positive">XLU ahead</span>
   <span className="xu-side xu-negative">SPY ahead</span>
   {points.map((p,i)=><div key={p.year} style={{left:p.x+'%',top:p.y+'%'}} className={'xu-point '+(p.edge>0?'xu-positive':'xu-negative')}>
     {plain?<i/>:<button type="button" aria-pressed={i===index} aria-label={label(p)} title={label(p)} onPointerEnter={()=>pick(i)} onFocus={()=>pick(i)} onClick={()=>pick(i)}><i/></button>}
   </div>)}
   {points.filter((_,i)=>i%3===0).map(p=><span key={p.year} style={{left:p.x+'%'}} className="xu-year">{p.year}</span>)}
  </div>
  <div className="xu-period" aria-live="polite">
    <strong>{value.year-years+1}–{value.year}</strong>
    <span className="xu-positive">XLU {value.fund.toFixed(2)}%</span>
    <span className="xu-negative">SPY {value.spy.toFixed(2)}%</span>
  </div>
  <div className="xu-credits">{!plain&&'Select a dot to inspect a decade. '}Source · Yahoo Finance adjusted closes, 1998–2026</div>
 </div>
}

function CashSteps({data,study}){
 const dist=data.distributions.filter(([ex])=>ex.startsWith('2026'))
 const steps=[...dist.map(([,pay,v])=>[new Date(pay+'T12:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}),v*100]),['Price',study.priceChange],['Net',study.net]]
 let level=0
 return <div className="xu-waterfall" role="img" aria-label={'Four dividends totaled $'+study.income.toFixed(2)+'. The shares lost $'+Math.abs(study.priceChange).toFixed(2)+' in value, leaving a $'+study.net.toFixed(2)+' gain.'}>
  <div className="xu-cash-title">How 100 shares gained ${study.net.toFixed(2)}</div>
  <div className="xu-steps">
   {steps.map(([name,v],i)=>{
    const final=i===5
    const start=final?0:level,end=start+v
    level=end
    return <div key={name}>
      <span style={{bottom:100*Math.min(start,end)/study.income+'%',height:100*Math.abs(v)/study.income+'%'}} className={final?'xu-total':v<0?'xu-loss':''}>
        <b>{v<0?'−$':'$'}{Math.abs(v).toFixed(2)}</b>
      </span><em>{name}</em>
    </div>
   })}
  </div>
  <div className="xu-credits">State Street and Yahoo Finance · 2026 · Totals use unrounded payments.</div>
 </div>
}

export function RecoveryTable({data,study,date,cash}){
 const {snapshots,days,cashDate}=study
 return <section id="xlu-three-paths" className="xu-study">
  <h3>What if you kept the dividends in cash?</h3>
  <p>Saving the dividends helped at first. At the March 2009 low, the investor who kept the cash had <strong>{cash(snapshots[1].cash-snapshots[1].total)} more</strong> than the investor who reinvested. Cash held its face value while the extra shares bought during the decline lost value.</p>
  <p>The rebound reversed that advantage. On {date(snapshots[2].day)}, the reinvested account reached <strong>{cash(snapshots[2].total)}</strong>. The investor who saved the cash had {cash(snapshots[2].cash)} and had to wait until {date(cashDate)} to break even.</p>
  <div className="tq-scroll" tabIndex={0} role="region" aria-label="XLU historical balances">
   <table className="tq-table"><caption>Value of $10,000 in XLU, including any cash kept, in US dollars</caption>
    <thead><tr><th scope="col">Closing date</th><th scope="col">Reinvested</th><th scope="col">Shares + cash</th><th scope="col">Shares only</th></tr></thead>
    <tbody>{snapshots.map((r,i)=><tr key={r.day}><th scope="row"><time dateTime={r.day}>{date(r.day)}</time></th>
     {['total','cash','price'].map((k,j)=><td key={k}>{i===j+2?<strong>{cash(r[k])}</strong>:cash(r[k])}</td>)}</tr>)}</tbody>
   </table>
  </div>
  <p data-tni-method="">For the cash column, we hold the original shares and add each <a data-tni-source="" href={data.profile.distributionSource}>State Street distribution</a> on its payment date, with no interest. The reinvested column uses <a data-tni-source="" href="https://finance.yahoo.com/quote/XLU/history/">adjusted closes</a>. The last column tracks the shares alone. All three use the first closing balance at or above $10,000 after the decline.</p>
  <p data-tni-limitations="">The 862-day difference includes the value of the dividends themselves. The {days}-day comparison uses an adjusted-close reinvestment series and credits cash on payment dates. Those timing conventions can differ from a broker’s reinvestment dates. These figures assume fractional shares and exclude taxes, trading costs and inflation.</p>
 </section>
}
export function Income({study,data,benchmark,cash,fmt}){
 return <section id="xlu-income" className="xu-study">
  <h2>What did 100 shares of XLU earn in 2026?</h2>
  <p data-tni-finding="">An investor who held 100 XLU shares all year and kept the dividends in cash gained <strong>{cash(study.net,2)} before taxes and trading costs</strong>. The price slipped from {cash(study.prior,2)} to {cash(study.last,2)}. Four payments totaling {cash(study.income,2)} more than covered the {cash(-study.priceChange,2)} decline.</p>
  <CashSteps data={data} study={study}/>
  <div className="xu-income-answers"><a href="#xlu-yield">How is the XLU yield calculated?</a><a href="#xlu-ex-dividend">When did shares trade ex-dividend?</a></div>
  <details><summary>XLU stock dividend history · 2026 payment dates</summary>
  <div className="tq-scroll"><table className="tq-table"><caption>XLU dividends on 100 shares held throughout 2026</caption>
   <thead><tr><th scope="col">Payment date</th><th scope="col">Per share</th><th scope="col">Cash received</th></tr></thead>
   <tbody>{data.distributions.filter(([ex])=>ex.startsWith('2026')).map(([ex,pay,v])=><tr key={ex}><th scope="row"><time dateTime={pay}>{pay}</time></th><td>{cash(v,6)}</td><td>{cash(v*100,2)}</td></tr>)}</tbody>
  </table></div>
  </details>
  <p>For 2026, the difference between the two approaches was small. Reinvesting turned the same {cash(100*study.prior)} starting balance into {cash((100+study.rate)*study.prior,2)}, about {Math.round(100*(study.rate*study.prior-study.net))} cents more than keeping the cash. XLU’s total return was <strong>{fmt(study.rate)}%</strong>, compared with {fmt(benchmark)}% for SPY.</p>
  <p>Source data come from <a data-tni-source="" href={data.profile.distributionSource}>State Street’s distribution history</a>. The total uses all six decimal places for each dividend, so rounded payments may differ by one cent.</p>
  <div className="xbuttons"><a href="#xlu-video">Enter your share count →</a><a href="#xlu-dividend-adjusted-return">Compare reinvested returns →</a></div>
 </section>
}
function answerFiles({stocks,profile,distributions}){
 const ranked=stocks.slice().sort((a,b)=>b.weight-a.weight)
 const stockRows=ranked.map(({ticker,name,weight},i)=>[profile.holdDate,i+1,ticker,name,weight.toFixed(6),profile.holdings])
 const header=['Holdings date','Rank','Ticker','Company','Weight (% of fund assets)','Source']
 const year=profile.through.slice(0,4)
 const income=distributions.filter(([ex])=>ex.startsWith(year)).map(([ex,pay,v])=>[ex,pay,v.toFixed(6),profile.distributionSource])
 function file(name,rows){
  const body=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')
  return {name:name+'.csv',url:'data:text/csv;charset=utf-8,'+encodeURIComponent(body)}
 }
 return {
  'xlu-top-ten':file('XLU stock top 10 holdings',[header,...stockRows.slice(0,10)]),
  'xlu-top-25':file('XLU holdings full list',[header,...stockRows]),
  'xlu-ex-dividend':file('XLU ex dividend date '+year,[['Ex-dividend date','Payment date','USD per share','Source'],...income])
 }
}

export function QuickAnswers({study,plain,data}){
 const files=useMemo(()=>answerFiles(data),[data])
 useEffect(()=>{
  if(plain)return
  let frame=0
  function reveal(){
   cancelAnimationFrame(frame)
   const id=window.location.hash.slice(1)
   if(!study.answers.some(([anchor])=>anchor===id))return
   const item=document.getElementById(id)
   if(!item)return
   item.open=true
   frame=requestAnimationFrame(()=>item.scrollIntoView({block:'start',behavior:'instant'}))
  }
  reveal()
  window.addEventListener('hashchange',reveal)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',reveal)}
 },[plain,study])
 const sources={
  'xlu-fund':[['https://www.ssga.com/library-content/products/factsheets/etfs/us/factsheet-us-en-xlu.pdf','XLU fact sheet']],
  'xlu-quote':[['https://finance.yahoo.com/quote/XLU/history/','XLU Yahoo Finance history'],['https://www.nasdaq.com/market-activity/etf/xlu/pre-market','XLU quote on Nasdaq']],
  'xlu-sources':[['https://www.morningstar.com/etfs/arcx/xlu/quote','XLU Morningstar profile'],[data.profile.source,'Fund profile']],
  'xlu-vs-futy':[[data.profile.source,'State Street'],[futyProfile.source,'Fidelity']],
  'xlu-vs-xle':[[data.profile.source,'State Street utilities holdings']],
  'xlu-top-ten':[[data.profile.holdings,'State Street holdings']],
  'xlu-yield':[[data.profile.distributionSource,'State Street distributions'],['https://finance.yahoo.com/quote/XLU/history/','Closing prices']],
  'xlu-vs-vpu':[[data.profile.source,'State Street'],[vpuProfile.source,'Vanguard']]
 }
 const pairs={'xlu-vs-vpu':'VPU','xlu-vs-futy':'FUTY','xlu-vs-xle':'XLE','xlu-vs-spy':'SPY'}
 return study.answers.map(([id,question,answer,href,source])=><details className="xu-answer" open={plain||undefined} id={id} key={id}>
  <summary>{question}</summary>
  <p>{answer}</p>
  <div className="xu-answer-links">
   {!plain&&['xlu-three-funds','xlu-custom-help','xlu-shared-dates','xlu-annualized','xlu-drawdown-method'].includes(id)&&<a href="#xlu-compare-custom">Open Custom →</a>}
   {!plain&&pairs[id]&&<a href={'#xlu-compare-'+pairs[id].toLowerCase()}>Chart XLU vs {pairs[id]} →</a>}
   {(!pairs[id]||plain||id==='xlu-vs-xle')&&<a href={href}>{source} →</a>}
   {sources[id]?.map(([url,name])=><a key={url} href={url}>{name} ↗</a>)}
   {files[id]&&<a download={files[id].name} href={files[id].url}>↓ {files[id].name}</a>}
   <a className="xu-permalink" href={'#'+id} aria-label={'Link to answer. '+question}>Link to answer</a>
  </div>
 </details>)
}

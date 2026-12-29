import {EtfLink,EtfStudies,EtfDirectory,etfResearch} from "./EtfStudies"
import {useMemo,useContext,useRef,useState} from 'react'
import {pairRanges,selectPairRange} from '../../../research/leveraged-etf/uproTqqqComparison'
import {FundTickers} from '../FundTickers'
import {StudyContext} from './context'
import {Amount} from './Growth'
import {ChartTools,Icon} from './ChartTools'
import {PricePaths} from './PricePaths'
import TimeToRecover from './TimeToRecover'
import FundCosts from './FundCosts'
import {compareSeries,dataRows,colors,monthCloses} from './comparison.mjs'
import {money,format,pc,date} from './study.mjs'
import './comparison.css'

const geared=new Set(['TQQQ','QLD','SOXL','UPRO','SQQQ','QID','PSQ','TSLL','NVDL','USD','SNXX'])
const options=[['growth','Growth'],['gap','Dollar difference'],['drawdown','Drawdown']]
const groups=[
 ['S&P 500',['SPY','VOO','IVV','SPYM']],
 ['Tech',['SPY','VGT','XLK','QQQ']],
 ['Market',['SPY','QQQ','DIA','IWM']],
 ['Broad U.S.',['SPY','VTI','RSP']]
]
function Lead({series,view,digits,pinned}){
 const spy=series[0]
 const focus=series.find(s=>s.ticker===pinned)
 if(view==='drawdown'){
  const deepest=focus??series.reduce((a,b)=>a.loss<b.loss?a:b)
  return deepest.loss?<>{deepest.ticker} fell <span>{format(-deepest.loss,1)}%</span> at its worst.</>:<>No declines in this period.</>
 }
 if(view==='gap'&&focus===spy)return <>SPY is the <span>$0</span> line.</>
 if(series.length===1||focus===spy)return <>SPY finished at <span>{money(spy.value,digits)}</span>.</>
 const best=focus??series.slice(1).reduce((a,b)=>a.value>=b.value?a:b)
 const gap=best.value-spy.value
 if(Math.abs(gap)<.005)return <>SPY and {best.ticker} finished even.</>
 return <>{gap>0?best.ticker:'SPY'} finished <span>{money(Math.abs(gap),Math.abs(gap)<100?2:digits)}</span> ahead of {gap>0?'SPY':best.ticker}.</>
}
export default function CompareStudy({list,period,profile}){
 const {compact,selection,set,editPeers,editComparison,guide,guideRange,setRange}=useContext(StudyContext)
 const {tickers,rows}=list
 const [localRange,changeLocal]=useState(period?'Selected':'5Y')
    const [range,change]=period||!guideRange?[localRange,changeLocal]:[guideRange,setRange]
 const [mode,switchView]=useState(null)
 const [daily,showDaily]=useState(false)
 const [overlay,showOverlay]=useState(false)
 const [pick,select]=useState(null)
 const pinned=pick?.keys===tickers.join()?pick.name:''
 const onPin=name=>select({name,keys:tickers.join()})
 const group=groups.findIndex(([,names])=>names.join()===tickers.join())
 const view=mode==='gap'&&tickers.length===1?'growth':mode??(group===0||(tickers.length===2&&['VOO','IVV','SPYM'].includes(tickers[1]))?'gap':'growth')
 const loss=view==='drawdown',gap=view==='gap'
 const [customAmount,invest]=useState(null)
 const amount=period?(customAmount??period.amount):selection.amount
 const digits=amount<100||amount%1?2:0
 const allowed=useMemo(()=>Object.fromEntries(pairRanges.map(r=>[r,selectPairRange(rows,r)])),[rows])
 const dated=useMemo(()=>period?rows.filter(r=>r.date>=period.begin&&r.date<=period.through):[],[period,rows])
 const exact=dated.length>1&&dated[0].date===period?.begin&&dated.at(-1).date===period?.through
 const actual=range==='Selected'&&exact?'Selected':allowed[range]?.length>1?range:'ALL'
 const sample=actual==='Selected'?dated:allowed[actual]
 const first=sample[0].date,last=sample.at(-1).date
 const series=useMemo(()=>compareSeries(sample,tickers,amount),[sample,tickers,amount])
 const rowsCsv=useMemo(()=>dataRows(sample,series),[sample,series])
 const monthly=gap&&!daily&&sample.length>45
 const plotted=useMemo(()=>monthCloses(sample,series,monthly),[sample,series,monthly])
 const reset=()=>{change(period?'Selected':'5Y');switchView(null);invest(null);showDaily(false);showOverlay(false);select(null)}
 const palette=colors(tickers),plot=useRef(null)
 const term=date(first)+' – '+date(last),query=new URLSearchParams({tickers:tickers.join(','),from:first,to:last,amount:String(amount),view})
 if(monthly)query.set('frequency','monthly')
 if(gap&&overlay)query.set('layout','lines')
 const frame=tickers.every(t=>list.publicTickers.includes(t))?{query:String(query),url:'https://tradingninvestment.com/embed/'+profile.slug+'/compare/?'+query,
  height:gap&&!overlay?Math.max(480,292+98*(tickers.length-1)):Math.max(620,515+50*tickers.length)}:null
 const funds=tickers.join('-')
 const label=loss?'Drawdown from peak':(gap?'Dollar difference from SPY on ':'Growth of ')+money(amount,digits)
 const controls=period?['Selected',...pairRanges]:pairRanges
 return <section className="sp-compare" id="spy-compare" data-study="compare" data-no-chart-share="" aria-label="Compare SPY with stocks and ETFs">
  <div className="sr-ui sp-groups" role="group" aria-label="Comparison groups">
   {groups.map(([title,names],i)=><button key={title} disabled={!!list.pending} title={names.join(' · ')} aria-pressed={group===i}
     onClick={()=>{list.applyGroup(names);switchView(null);select(null);editComparison(false)}}><b>{title}</b><span>{names.slice(1).join(' · ')}</span></button>)}
  </div>
  <div id="sp-editor" hidden={!editPeers} onKeyDown={e=>{if(e.key==='Escape'&&e.target.getAttribute('aria-expanded')!=='true'){editComparison(false);document.getElementById('sp-edit-button')?.focus()}}}>
   <FundTickers list={list} label="Compare" palette={palette} onReset={reset}/>
  </div>
  <div className="sr-ui sp-inner">
   <div className="sp-lead">
    <div className="sp-result">
     <h2><Lead {...{series,view,digits,pinned}}/></h2>
     {gap&&<div className="sp-example">{money(amount,digits)} in SPY ended at <strong>{money(series[0].value,2)}</strong>.</div>}
    </div>
    <div className="sr-periods sp-view" role="group" aria-label="Chart view">
     {options.map(([key,name])=><button key={key} aria-pressed={view===key} disabled={key==='gap'&&tickers.length===1} onClick={()=>switchView(key)}>{name}</button>)}
    </div>
   </div>
   <div className="sp-setting">
    <div className="sp-start"><Amount prompt amount={amount} set={period?({amount})=>invest(amount):set}/><span>Per investment<br/>Dividends reinvested</span></div>
    <div className="sp-ranges" role="group" aria-label="Comparison period">
     {controls.map(r=><button key={r} aria-pressed={actual===r} disabled={r==='Selected'?!exact:allowed[r].length<2} onClick={()=>change(r)}>{r==='ALL'?'All':r==='Selected'?'Calc':r}</button>)}
    </div>
   </div>
   {actual!==range&&<p role="status">The selected investments don’t share this full period. Showing all shared dates.</p>}
   <div className="sp-caption"><span>{term}</span>
    {gap&&<div className="sp-layout" role="group" aria-label="Dollar difference layout">
     <button type="button" aria-pressed={!overlay} title="Separate rows with a shared scale" aria-label="Separate rows" onClick={()=>showOverlay(false)}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 7V5m3 2V4m3 3V2m3 5V4m3 3V3M2 15v-4m3 4v-2m3 2v-4m3 4v-5m3 5v-3"/></svg><span>Rows</span>
     </button>
     <button type="button" aria-pressed={overlay} title="Overlay the fund lines" aria-label="Overlay lines" onClick={()=>showOverlay(true)}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="m2 11 4-6 5 3 5-6M2 15l5-4 4 3 5-6"/></svg><span>Lines</span>
     </button>
    </div>}
    {gap&&sample.length>45?
    <label><select aria-label="Chart frequency" value={daily?'daily':'monthly'} onChange={e=>showDaily(e.target.value==='daily')}>
     <option value="monthly">Monthly</option><option value="daily">Daily</option></select></label>:<span>{format(sample.length)} shared closes</span>}</div>
   <PricePaths key={funds+actual+view+monthly} {...{plot,loss,gap,overlay,compact,digits,pinned,onPin}} {...plotted}/>
   {tickers.includes('SPYM')&&first<'2020-01-24'&&<p>SPYM tracked other indexes before switching to the S&P 500 on <a href="https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-portfolio-sp-500-etf-spym">January 24, 2020</a>.</p>}
   <EtfStudies tickers={tickers}/><ChartTools key={gap&&overlay?'lines':'standard'} plot={plot} title={label} note={term+' · Dividends reinvested · '+(monthly?'Month ends and latest close':format(sample.length)+' shared closes')} rows={rowsCsv}
     source={frame?'Yahoo Finance · Adjusted closes':'Adjusted closes · Includes imported prices'} file={'compare-'+funds+'-'+actual+(loss?'-drawdown':gap?'-gap':'')} frame={frame}>
    <details><summary><Icon name="info" size={16}/>How to read the comparison</summary>
     <p>Each investment starts with {money(amount,digits)} and reinvests dividends. Growth shows what each investment was worth. Dollar difference subtracts SPY’s value on each date from the other investment’s value. Below $0, you had less than you would have had with SPY, even if both investments grew.</p>
     {gap&&!overlay&&<p>Each row uses the same dates and dollar scale. Above the baseline, the fund is ahead of SPY. Below it, the fund is behind. Switch to Lines to see all the funds on one axis.</p>}
     <p>We subtract before rounding, so the displayed balances can differ by a cent from the chart’s calculation. Fund expenses, distributions and tracking differences can all affect the result. Drawdown shows the decline from each investment’s highest value so far.</p>
     <p>{monthly?'Monthly shows the opening balance, the last shared close of each month and the latest shared close. ':''}The CSV includes all {format(sample.length)} shared daily closes. Changing tickers can shorten the period. {frame&&<>Source · {tickers.map(t=><a key={t} href={'https://finance.yahoo.com/quote/'+t+'/history/'}>Yahoo Finance ({t}) </a>)}</>}</p>
     <p>Move along the chart or use the arrow keys to inspect a date. Select a ticker to highlight it. {gap&&!overlay?'Funds are sorted by ending balance, with SPY as the reference at the bottom.':'The order follows '+(loss?'the smallest to largest peak decline':'the ending values')+' for the full period.'}</p>
     {!frame&&<p>Imported prices stay in this tab. A static SVG is available for this selection.</p>}
    </details>
   </ChartTools>
   {tickers.some(t=>geared.has(t))&&<p>Leveraged and inverse funds reset frequently. Compounding can cause longer-term results to differ from a simple multiple of the index.</p>}
   {period&&<div className="sr-links"><a href={period.back}>← Back to calculator</a></div>}
   {guide}<FundCosts {...{amount,series,compact,pinned,onPin}} change={period?({amount})=>invest(amount):set}/>
   <TimeToRecover {...{series,first,last,compact}}/>
   <details className="sr-table"><summary>Returns and recovery dates <Icon name="drop"/></summary>
    <div className="sr-scroll"><table><thead><tr>{['Ticker','Ending value','Return','Worst decline','Peak','Low','Recovery'].map(t=><th scope="col" key={t}>{t}</th>)}</tr></thead>
     <tbody>{series.map(f=><tr key={f.ticker}><th scope="row" style={{color:f.color}}>{f.ticker}</th>
      <td>{money(f.value,digits)}</td><td>{pc(f.change)}</td><td>{pc(f.loss)}</td>
      <td>{f.loss?date(f.peak):'—'}</td><td>{f.loss?date(f.low):'—'}</td><td>{f.recovery?date(f.recovery):f.loss?'Open':'—'}</td></tr>)}</tbody>
    </table></div>
   </details>
   <EtfDirectory/><div className="sr-links"><a href="#spy-calculator">Try a purchase date →</a><a href="#spy-risk">Explore investment risk →</a></div>
  </div>
 </section>
}

import {useMemo,useState,type CSSProperties} from 'react'
import TableDisclosure from '../../components/research/TableDisclosure'
import CopyChartLink from './CopyChartLink'
import {pageUrl} from './report'
import {InvestmentField,useInvestment} from './Investment'
import {toolsFor,WriterButtons} from './WriterTools'
import {dayLabel,dollar,downloadTiming,maxMissed,scenarios,signedMove,studyText,timingStudy,timingYears,type Focus,type Study} from './timing'
import {MissedMoves,TimingChart,TimingPrint} from './TimingPlot'
import './MissedDays.css'

const latest=timingYears.at(-1)!
const descending=[...timingYears].reverse()
const years=descending.map(y=><option key={y}>{y}</option>)
const counts=Array.from({length:maxMissed},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)
const source='https://finance.yahoo.com/quote/%5EGSPC/history/'
function Pair({study:s}:{study:Study}){
  const [a,b]=s.closest
  function mark(d:typeof a){
    return <div className="md-date">
      <time dateTime={d.date}>{dayLabel(d.date)}</time>
      <b style={{color:d.factor>1?'#006756':'#b32e49'}}>{signedMove(d.factor)}</b>
    </div>
  }
  return <aside className="md-pair" aria-label="Closest pair of selected best and worst days">
    <div className="md-caption"><b>How close were the extremes?</b>
      <span>{s.count===1?'Best and worst trading days':'Closest pair among the selected best and worst days'}</span>
    </div>
    <div className="md-bridge">
      {mark(a)}
      <div className="md-gap"><strong>{s.gap===1?'Back-to-back':s.gap.toLocaleString('en-US')+' sessions apart'}</strong><i/></div>
      {mark(b)}
    </div>
  </aside>
}

function Dates({study:s}:{study:Study}){
  const [limit,more]=useState(12)
  return <TableDisclosure label={'Dates and method · '+s.events.length.toLocaleString('en-US')+' trading days'}>
    <p className="mr-note">TNI ranks close-to-close percentage changes {s.annual?'within each calendar year':'across the entire period'}.
      The first return uses the {dayLabel(s.points[0].date)} close. Equal returns rank by earliest date.
      On each missed day, cash earns 0%. The next trading day uses its own return.
      “Both” skips {s.count} gains and {s.count} losses. No dividends, interest, fees or taxes are included.
      {s.first<1957?' The S&P 500 launched in 1957. Earlier data use its historical predecessor series.':''}
      {' '}<a href={source}>Yahoo Finance · ^GSPC daily closes ↗</a></p>
    <table className="mr-table md-table" data-tni-readable-table="data">
      <thead><tr><th>Date</th><th>Group</th><th>Price change</th></tr></thead>
      <tbody>{s.events.slice(0,limit).map(d=><tr key={d.date}>
        <th scope="row">{dayLabel(d.date)}</th><td>{d.skip===1?'Best':'Worst'}</td>
        <td style={{color:d.factor>1?'#006756':'#b32e49'}}>{signedMove(d.factor)}</td></tr>)}</tbody>
    </table>
    {s.events.length>limit&&<button type="button" className="md-more" onClick={()=>more(limit+50)}>Show more dates ↓</button>}
  </TableDisclosure>
}

const skipped=['held','best','worst','both']
function initialTiming(){
  const params=new URLSearchParams(typeof window!=='undefined' && location.hash==='#missed-market-days'?location.search:'')
  const first=timingYears.find(y=>String(y)===params.get('start'))
  const last=timingYears.find(y=>String(y)===params.get('end'))
  const valid=first!==undefined && last!==undefined && first<=last
  const days=Number(params.get('days'))
  const focus=skipped.indexOf(params.get('skip')??'')
  return {
    first:valid?first:latest-19,last:valid?last:latest,
    n:Number.isInteger(days)&&days>=1&&days<=maxMissed?days:1,
    annual:params.get('frequency')!=='period',focus:(focus>0?focus:1) as Focus,
    scale:params.get('scale')==='log'?true:params.get('scale')==='linear'?false:null,
  }
}

export default function MissedDays(){
  const input=useInvestment()
  const {amount}=input
  const [initial]=useState(initialTiming)
  const [first,from]=useState(initial.first)
  const [last,to]=useState(initial.last)
  const [n,pick]=useState(initial.n)
  const [annual,each]=useState(initial.annual)
  const [focus,highlight]=useState<Focus>(initial.focus)
  const [scale,setScale]=useState<boolean|null>(initial.scale)
  const s=useMemo(()=>timingStudy(first,last,n,annual),[first,last,n,annual])
  const log=scale??s.max/s.min>40
  const query=new URLSearchParams({start:String(first),end:String(last),amount:String(amount),days:String(n),
    frequency:annual?'year':'period',skip:skipped[focus],scale:log?'log':'linear'})
  const text=studyText(s,amount,focus)
  const name='TNI-SP500-'+first+'-'+last+'-'+n+'-'+(annual?'per-year':'period')+'-'+['held','best','worst','both'][focus]
  const note='S&P 500 price returns · '+(log?'Log':'Linear')+' scale. '+(n===1?'Best and worst days':n+' best and '+n+' worst days')+
    (annual?' selected each year':' selected across the period')+' with hindsight. Skipped days earn 0%. Excludes dividends, fees and taxes.'+
    (first<1957?' Pre-1957 data use the predecessor series.':'')+' Source · Yahoo Finance (^GSPC).'
  const props={study:s,amount,focus,log}
  return <section className="mr-section md-study" id="missed-market-days" aria-labelledby="md-title" data-no-chart-share="">
    <div className="md-header">
      <span className="mr-tag">Market timing<span> · {s.span}</span></span><span>S&amp;P 500 · Price return</span>
    </div>
    <h2 id="md-title">{text.title}</h2>
    <div className="md-settings">
      <div className="md-pick" role="group" aria-label="Which trading days to miss">
        {([1,2,3] as const).map(k=><button key={k} type="button" aria-pressed={focus===k}
          style={{'--series':scenarios[k].color} as CSSProperties} onClick={()=>highlight(k)}>
          {['','Best','Worst','Both'][k]}
        </button>)}
      </div>
      <InvestmentField {...input}/>
      <label>From<select aria-label="Start year" value={first} onChange={e=>{const y=+e.target.value;from(y);to(Math.max(y,last));setScale(null)}}>{years}</select></label>
      <label>To<select aria-label="End year" value={last} onChange={e=>{const y=+e.target.value;to(y);from(Math.min(y,first));setScale(null)}}>{years}</select></label>
      <label>{focus===3?'Days each':'Days'}<select aria-label="Days to skip per group" value={n} onChange={e=>{pick(+e.target.value);setScale(null)}}>{counts}</select></label>
      <div className="md-frequency">
        <div className="md-switch" role="group" aria-label="Rank days">
          {[true,false].map(v=><button key={String(v)} type="button" aria-pressed={annual===v} onClick={()=>{each(v);setScale(null)}}>{v?'Each year':'Full period'}</button>)}
        </div>
      </div>
    </div>
    <figure className="md-figure" data-title={text.title} data-summary={text.summary}
      data-note={note} data-period={s.span} data-download={name} data-description={text.description}>
      <figcaption className="md-lead">
        <div className="md-count">
          <strong>{text.share}</strong>
          <b>of trading days</b>
          <span>{text.countLabel} missed</span>
        </div>
        <MissedMoves key={name} s={s} focus={focus}/>
        <div className="md-impact">
          <strong style={{color:scenarios[focus].color}} data-long={text.change.length>12}>{text.change}</strong>
          <b>in ending wealth</b>
          <span>vs. staying invested</span>
        </div>
        <span className="mr-announce" aria-live="polite">{text.description} {text.change} {text.comparison}.</span>
      </figcaption>
      <div className="md-subhead"><b>Growth of {dollar(amount)}</b><span>{s.span}</span></div>
      <div className="md-values" role="group" aria-label="Compare ending balances">
        {scenarios.map((item,k)=>{
          const style={'--series':item.color} as CSSProperties
          const v=s.values[k]*amount
          const label=<><span><i/>{item.name}</span><strong data-long={dollar(v).length>11}>{dollar(v)}</strong></>
          const title=v.toLocaleString('en-US',{style:'currency',currency:'USD'})
          return k===0?<div key={k} style={style} title={title}>{label}</div>:
            <button type="button" style={style} title={title} key={k} aria-pressed={focus===k} onClick={()=>highlight(k as Focus)}>{label}</button>
        })}
      </div>
      <TimingChart key={name} {...props}/>
      <TimingPrint {...props}/><TimingPrint {...props} narrow/>
      <div className="md-mode" role="group" aria-label="Missed days chart scale">
        {[false,true].map(v=><button key={String(v)} type="button" aria-pressed={v===log} onClick={()=>setScale(v)}>{v?'Log':'Linear'}</button>)}
      </div>
    </figure>
    <Pair study={s}/>
    <div className="md-footer">
      <div>These days were identified in hindsight. Skipped days earn 0%. <a href={source}>Daily prices ↗</a> exclude dividends.</div>
      <div className="md-files">
        <button type="button" onClick={()=>downloadTiming(s,amount,name)}>CSV ↓</button>
        <button type="button" onClick={e=>toolsFor(e.currentTarget.closest('.md-study')!.querySelector('.md-figure')!,false,true)}>Share</button>
        <CopyChartLink href={pageUrl+'?'+query+'#missed-market-days'}/>
        <WriterButtons scope=".md-study" target=".md-figure"/>
      </div>
    </div>
    <Dates key={name} study={s}/>
  </section>
}

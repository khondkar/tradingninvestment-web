import './DowValuation.css'

function ValuationSnapshot({profile, valuation, csv}){
 const {symbol,key,time,valuation:values}=profile
 const [forward,,trailing]=values.map(Number)
 const change=(forward/trailing-1)*100
 const ceiling=Math.ceil(Math.max(forward,trailing)/4)*4
 const facts=[
  [4,'Earnings per share','Last 12 months'],
  [3,'EPS growth forecast','Annual rate over 3 years'],
  [1,'Price to book','Share price ÷ book value per share']
 ]

 return <section id={key+'-fundamentals'} className="tq-content dv" aria-labelledby={key+'-valuation-title'}>
  <div className="dv-top">
   <h2 id={key+'-valuation-title'}>{symbol} fundamentals</h2>
   <a className="dv-csv" href={csv} download={symbol+'-fundamentals-2026-12-24.csv'} aria-label={'Download '+symbol+' fundamentals as CSV'}>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>
    CSV
   </a>
  </div>
  <div className="dv-time">Dec 24, 2026 · {time} ET <span>Intraday</span></div>
  <div className="dv-sheet" data-tni-chart={symbol==='MMM'?'3M earnings and valuation · Dec 24, 2026 · '+time+' ET':undefined}>
   <div className="dv-multiples">
    <h3>Price to earnings</h3>
    <div className="dv-bars">
     {[[2,trailing],[0,forward]].map(([index,number])=>
      <div key={index} className={index===0?'dv-forward':''}>
       <div className="dv-pair"><span>{valuation[index][0]}</span><strong>{valuation[index][1]}</strong></div>
       <div className="dv-track" aria-hidden="true"><div style={{width:number/ceiling*100+'%'}}/></div>
      </div>
     )}
    </div>
    <div className="dv-note">Forward P/E is <strong>{Math.abs(change).toFixed(1)}% {change<0?'below':'above'}</strong> trailing P/E.</div>
   </div>
   <div className="dv-facts">
    <h3>Earnings &amp; book value</h3>
    <dl>{facts.map(([index,label,note])=><div key={index}>
     <dt>{label}<small>{note}</small></dt>
     <dd>{valuation[index][1]}</dd>
    </div>)}</dl>
   </div>
  </div>
  <details className="dv-guide">
   <summary>How to read these numbers<svg aria-hidden="true" viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m3 6 5 5 5-5"/></svg></summary>
   <table className="dv-explain" aria-label={symbol+' valuation definitions'}><tbody>
    <tr><th scope="row">Price to earnings (P/E)</th><td>At the same share price, {symbol} costs ${trailing.toFixed(2)} per $1 of earnings over the past year and ${forward.toFixed(2)} per $1 of expected earnings. The lower forward multiple reflects higher expected earnings.</td></tr>
    <tr><th scope="row">Earnings per share (EPS)</th><td>{valuation[4][1]} is the amount earned per share over the last four quarters. The three-year growth rate is an annual forecast and can change.</td></tr>
    <tr><th scope="row">Price / book (P/B)</th><td>At {valuation[1][1]}, investors paid ${values[1]} per $1 of shareholders’ equity.</td></tr>
   </tbody></table>
  </details>
  <div className="dv-source"><a href={'https://stockanalysis.com/stocks/'+key+'/statistics/'}>Stock Analysis ↗</a> <span>The price chart uses the Dec 23 close.</span></div>
 </section>
}

export default function Fundamentals({profile}){
const {symbol,key,valuation:values,time}=profile
const valuation=[
 ['Forward P/E','Share price divided by expected earnings per share.'],
 ['Price / book (P/B)','Market value relative to shareholders’ equity.'],
 ['Trailing P/E','Share price relative to the past four quarters of earnings.'],
 ['EPS growth forecast (3 years)','Estimated annual earnings growth. Forecasts can change.'],
 ['Trailing EPS','Reported earnings per share over the past four quarters.']
].map(([label,definition],i)=>[label,values[i]==='n/a'?'N/A':values[i]+(i<3?'×':''),definition])

const csv='data:text/csv;charset=utf-8,'+encodeURIComponent('Metric,Value,Definition\n'+valuation.map(row=>row.map(v=>'"'+v+'"').join(',')).join('\n'))
if(['AXP','MMM'].includes(symbol) && Number(values[0])>0 && Number(values[2])>0 && values[1]!=='n/a'){
 return <ValuationSnapshot profile={profile} valuation={valuation} csv={csv}/>
}
return <section id={key+'-fundamentals'} className="tq-content">
<div className="tq-heading"><h2>{symbol} fundamentals</h2><a download={symbol+'-fundamentals-2026-12-24.csv'} href={csv}>↓ CSV</a></div>

<div className="tq-scroll"><table className="tq-table dow-values"><caption>Valuation and earnings · Dec 24, 2026, {time} ET</caption><thead><tr><th>Measure</th><th>{symbol}</th><th>Interpretation</th></tr></thead><tbody>{valuation.map(([k,v,d])=><tr key={k}><th>{k}</th><td><b>{v}</b></td><td>{d}</td></tr>)}</tbody></table></div>
<p className="tq-muted">The <a href={'https://stockanalysis.com/stocks/'+key+'/statistics/'}>Stock Analysis valuation snapshot</a> is intraday. The dashboard uses the December 23 close. {values[1]==='n/a'?'Price to book is unavailable.':''}</p>
</section>}


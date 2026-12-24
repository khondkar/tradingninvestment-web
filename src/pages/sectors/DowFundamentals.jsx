export default function Fundamentals({profile}){
const {symbol,key,valuation:values,time}=profile
const valuation=[
 ['Forward P/E','Share price divided by expected earnings per share.'],
 ['Price / book (P/B)','Market value relative to shareholders’ equity.'],
 ['Trailing P/E','Share price relative to the past four quarters of earnings.'],
 ['EPS growth forecast (3 years)','Estimated annual earnings growth. Forecasts can change.'],
 ['Trailing EPS','Reported earnings per share over the past four quarters.']
].map(([label,definition],i)=>[label,values[i]==='n/a'?'N/A':values[i]+(i<3?'×':''),definition])

return <section id={key+'-fundamentals'} className="tq-content">
<div className="tq-heading"><h2>{symbol} fundamentals</h2><a download={symbol+'-fundamentals-2026-12-24.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('Metric,Value,Definition\n'+valuation.map(row=>row.map(v=>'"'+v+'"').join(',')).join('\n'))}>↓ CSV</a></div>

<div className="tq-scroll"><table className="tq-table dow-values"><caption>Valuation and earnings · Dec 24, 2026, {time} ET</caption><thead><tr><th>Measure</th><th>{symbol}</th><th>Interpretation</th></tr></thead><tbody>{valuation.map(([k,v,d])=><tr key={k}><th>{k}</th><td><b>{v}</b></td><td>{d}</td></tr>)}</tbody></table></div>
<p className="tq-muted">The <a href={'https://stockanalysis.com/stocks/'+key+'/statistics/'}>Stock Analysis valuation snapshot</a> is intraday. The dashboard uses the December 23 close. {values[1]==='n/a'?'Price to book is unavailable.':''}</p>
</section>}


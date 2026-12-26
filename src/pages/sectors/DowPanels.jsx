import {useState} from 'react'
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export function Holdings({stocks,profile:{key,symbol}}){
 const [amount,set]=useState('10000')
 const [editing,focus]=useState(false)
 const dollars=Number(amount)
 const valid=/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)&&dollars<=1e9
 const scale=Math.max(10,Math.ceil(Math.max(...stocks.map(f=>f.weight))/5)*5)
 return <section className="tq-content" id={key+'-holdings'}>
  <div className="tq-heading"><h2>How much {symbol} do you already own?</h2></div>
  <p>Compare how much of the same investment would go to {symbol} through each ETF. Each row uses the full amount you enter.</p>
  {symbol==='MMM'&&<a href="#mmm-spinoff">What did 100 shares of 3M become after the Solventum spinoff? →</a>}
  <div className="dow-exposure" data-tni-chart={symbol==='MMM'?'3M exposure by ETF'+(valid?' · '+money(dollars)+' invested per ETF':''):undefined}>
   <div className="de-controls">
    <label htmlFor={key+'-etf-amount'}>Investment per ETF</label>
    <div className="de-input"><span aria-hidden="true">$</span>
     <input id={key+'-etf-amount'} type="text" inputMode="decimal" autoComplete="off"
      value={editing||!valid?amount:dollars.toLocaleString('en-US',{maximumFractionDigits:2})}
      onFocus={e=>{focus(true);e.target.select()}} onBlur={()=>focus(false)}
      onChange={e=>set(e.target.value.replace(/[$,\s]/g,''))} aria-invalid={!valid}
      aria-describedby={valid?undefined:key+'-amount-error'}/>
    </div>
    <button type="button" onClick={()=>set('10000')}>Reset</button>
   </div>
   {!valid&&<div role="alert" id={key+'-amount-error'}>Enter $0 to $1 billion, with up to two decimal places.</div>}
   <div className="de-header" aria-hidden="true"><span>ETF</span><span>{symbol} weight</span><span>{symbol} exposure</span><span>Holdings date</span></div>
   <div aria-live="polite" aria-atomic="true">
    {stocks.map(f=><div className="de-row" key={f.ticker}>
     <div className="de-fund"><a href={f.source} aria-label={f.ticker+' holdings source'}>{f.ticker} <span aria-hidden="true">↗</span></a><span>{f.name}</span></div>
     <div className="de-weight">
      <div className="de-track" aria-hidden="true"><i style={{width:(100*f.weight/scale)+'%'}}/></div>
      <span>{f.weight.toFixed(2)}% <small>in {symbol}</small></span>
     </div>
     <strong className="de-value">{valid?money(dollars*f.weight/100):'—'}</strong>
     <time dateTime={f.date}>{fmt(f.date)}</time>
    </div>)}
   </div>
   <div className="de-foot">Bar scale 0–{scale}%. Select a ticker to check its holdings. Weights change over time.</div>
  </div>
  <p className="tq-note">Estimated {symbol} exposure equals the amount invested in the ETF multiplied by its reported {symbol} weight. Shares of {symbol} you hold directly are additional.</p>
 </section>
}
export function Payouts({dist,profile:{key,symbol},fund=false}){
 const latest=dist.at(-1)[1]
 const [shares,set]=useState('100')
 const n=Math.max(0,Math.min(1e8,Number(shares)||0))
 const annual=[2026,2025,2024,2023].map(y=>[y,dist.filter(([d])=>Number(d.slice(0,4))===y).reduce((v,[,a])=>v+a,0)])
 return <section className="tq-content" id={key+'-video'}><div className="tq-heading"><h2>{symbol} dividends</h2><a href={'https://stockanalysis.com/'+(fund?'etf':'stocks')+'/'+key+'/dividend/'}>Dividend history ↗</a></div>
 <p>Dividends with a 2026 ex-date totaled <b>${annual[0][1].toFixed(4)} per share</b>. The most recent quarterly dividend was ${latest.toFixed(4)}. Amounts use the provider’s split-adjusted share counts.</p>
 {symbol==='MMM'&&<a href="#mmm-spinoff">See how the 2024 dividend cut changed your income →</a>}
 <div className="dow-income"><label>Shares held<input type="number" value={shares} min="0" max="100000000" onChange={e=>set(e.target.value)}/></label>
 <div><small>2026 dividends</small><b>{money(annual[0][1]*n)}</b></div><div><small>At the latest quarterly rate</small><b>{money(n*latest)}</b></div><div><small>{fund?'Four times the last payout':'Annualized at that rate'}</small><b>{money(n*latest*4)}</b></div></div>
 <div className="tq-scroll"><table className="tq-table"><caption>2026 dividends at a constant share count, before tax</caption><thead><tr><th>Ex-dividend date</th><th>Per share</th><th>Your cash</th></tr></thead><tbody>{dist.slice(-4).map(([d,a])=><tr key={d}><th>{fmt(d)}</th><td>${a.toFixed(4)}</td><td>{money(n*a)}</td></tr>)}</tbody></table></div>
 <div className="tq-scroll"><table className="tq-table"><caption>Calendar-year dividends per share</caption><thead><tr><th>Year</th><th>Cash dividend</th><th>Annual change</th><th>Your cash</th></tr></thead><tbody>{annual.map(([y,a],i)=><tr key={y}><th>{y}</th><td>${a.toFixed(4)}</td><td>{i===annual.length-1?'—':((a/annual[i+1][1]-1)*100).toFixed(2)+'%'}</td><td>{money(n*a)}</td></tr>)}</tbody></table></div>
 <p className="tq-muted">Amounts are grouped by ex-dividend date. Payments can arrive the following year. {fund?'The last payment can include a seasonal or special distribution.':'Annualized income assumes the latest payment repeats.'} Future payments can change.</p><a href={'#'+key+'-dividend-adjusted-return'}>See {symbol} returns with dividends reinvested →</a></section>
}

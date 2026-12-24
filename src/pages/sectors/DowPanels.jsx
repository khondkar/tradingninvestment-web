import {useState} from 'react'
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
export function Holdings({stocks,profile:{key,symbol,source,peers}}){
 const [amount,set]=useState('10000')
 const v=Math.min(1e9,Math.max(0,Number(amount)||0))
 return <section className="tq-content" id={key+'-holdings'}>
 <div className="tq-heading"><h2>How much {symbol} do you already own?</h2><a href={source}>Explore {peers[1]} ↗</a></div>
 <p>Enter the amount invested in each portfolio to see how much of it represents {symbol}. A direct investment in {symbol} would add to this exposure.</p>
 <div className="dow-exposure">
 <label>Investment in each ($)<input type="number" min="0" max="1000000000" step="1000" value={amount} onChange={e=>set(e.target.value)}/></label>
 {stocks.map(r=><div key={r.ticker}><div className="dow-spread"><b>{r.ticker==='DJIA'?'Dow Jones':r.ticker}</b><strong>{money(v*r.weight/100)}</strong></div><div className="dow-track"><i style={{width:r.weight*10+'%'}}/></div><span>{r.weight.toFixed(2)}% in {symbol} · {fmt(r.date)}</span></div>)}
 </div>
 <p className="tq-note">Each illustration uses a separate investment. The Dow allocation assumes exact index tracking. See <a href={source}>State Street</a> and <a href="/stock-market-historical-returns/">Dow components</a> for portfolio weights. Weights change with prices.</p>
 </section>
}
export function Payouts({dist,profile:{key,symbol}}){
 const latest=dist.at(-1)[1]
 const [shares,set]=useState('100')
 const n=Math.max(0,Math.min(1e8,Number(shares)||0))
 const annual=[2026,2025,2024,2023].map(y=>[y,dist.filter(([d])=>Number(d.slice(0,4))===y).reduce((v,[,a])=>v+a,0)])
 return <section className="tq-content" id={key+'-video'}><div className="tq-heading"><h2>{symbol} dividends</h2><a href={'https://stockanalysis.com/stocks/'+key+'/dividend/'}>Dividend history ↗</a></div>
 <p>Dividends with a 2026 ex-date totaled <b>${annual[0][1].toFixed(4)} per share</b>. The most recent quarterly dividend was ${latest.toFixed(4)}. Amounts use the provider’s split-adjusted share counts.</p>
 <div className="dow-income"><label>Shares held<input type="number" value={shares} min="0" max="100000000" onChange={e=>set(e.target.value)}/></label>
 <div><small>2026 dividends</small><b>{money(annual[0][1]*n)}</b></div><div><small>At the latest quarterly rate</small><b>{money(n*latest)}</b></div><div><small>Annualized at that rate</small><b>{money(n*latest*4)}</b></div></div>
 <div className="tq-scroll"><table className="tq-table"><caption>2026 dividends at a constant share count, before tax</caption><thead><tr><th>Ex-dividend date</th><th>Per share</th><th>Your cash</th></tr></thead><tbody>{dist.slice(-4).map(([d,a])=><tr key={d}><th>{fmt(d)}</th><td>${a.toFixed(4)}</td><td>{money(n*a)}</td></tr>)}</tbody></table></div>
 <div className="tq-scroll"><table className="tq-table"><caption>Calendar-year dividends per share</caption><thead><tr><th>Year</th><th>Cash dividend</th><th>Annual change</th><th>Your cash</th></tr></thead><tbody>{annual.map(([y,a],i)=><tr key={y}><th>{y}</th><td>${a.toFixed(4)}</td><td>{i===annual.length-1?'—':((a/annual[i+1][1]-1)*100).toFixed(2)+'%'}</td><td>{money(n*a)}</td></tr>)}</tbody></table></div>
 <p className="tq-muted">Amounts are grouped by ex-dividend date. Payments can arrive the following year. Annualized income assumes the latest payment repeats. Future payments can change.</p><a href={'#'+key+'-dividend-adjusted-return'}>See {symbol} returns with dividends reinvested →</a></section>
}


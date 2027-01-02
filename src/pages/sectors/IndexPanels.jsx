import UtilitiesSnapshot from './study/UtilitiesSnapshot'
import {useState} from 'react'
import {date} from '../../components/research/IndexRiskSections'
const usd=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD'})
const percent=n=>n.toFixed(2)+'%'
const expense=n=>n.toFixed(n===0.0945?4:2)+'%'
export function Holdings({profile,stocks,edit}){
 const {symbol,key,count,holdDate,source,issuer}=profile
 const [local,setLocal]=useState('10000'),[mode,select]=useState(10),[term,search]=useState('')
 const raw=edit?.raw??local,set=edit?.update??setLocal
 const amount=Number(raw)
 const valid=/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw)&&amount<=1e9
 const part=weight=>valid?usd(amount*weight/100):'—'
 const ten=stocks.slice(0,10).reduce((s,f)=>s+f.weight,0)
 const selected=stocks.slice(0,mode).filter(x=>(x.ticker+' '+x.name).toLowerCase().includes(term.trim().toLowerCase()))
 const target='data:text/csv;charset=utf-8,'+encodeURIComponent('Holding,Name,Weight %,Shares,Exposure USD,As of\n'+selected.map(row=>[row.ticker,'"'+row.name+'"',row.weight,row.shares,valid?(amount*row.weight/100).toFixed(2):'',holdDate].join(',')).join('\n'))
 return <section className="tq-content" id={key+(edit?'-equities':'-holdings')}>
 <div className="tq-heading"><h2>What do you own through {symbol}?</h2><a href={source}>Holdings source ↗</a></div>
 <p>On {date(holdDate)}, the ten largest positions made up <strong>{percent(ten)}</strong> of {symbol}. The holdings list included {count.toLocaleString('en-US')} holdings.</p>
 <div className="dow-exposure">
 <div className="de-controls"><label htmlFor={key+'-exposure'}>Investment in {symbol}</label><div className="de-input"><span>$</span><input id={key+'-exposure'} inputMode="decimal" value={raw} aria-invalid={!valid} onFocus={e=>e.target.select()} onChange={e=>set(e.target.value.replace(/[$,\s]/g,''))}/></div><button type="button" onClick={()=>set('10000')}>Reset</button></div>
 {!valid?<p role="alert">Enter $0 to $1 billion with up to two decimal places.</p>:<div className="ix-split" aria-live="polite">{[[ten,'Top ten'],[100-ten,'Rest of the fund'],[stocks[0].weight,stocks[0].ticker+' alone']].map(([w,label])=><div key={label}><span>{label}</span><b>{part(w)}</b></div>)}</div>}
 <div className="ix-bar"><i style={{width:ten+'%'}}/></div></div>
 <div className="tq-tools"><div className="tq-switch">{[10,25].map(n=><button type="button" key={n} aria-pressed={n===mode} onClick={()=>{select(n);search('')}}>{n>stocks.length?'All '+stocks.length:'Top '+n}</button>)}</div><input type="search" aria-label="Search displayed holdings" value={term} placeholder="Ticker or company" onChange={e=>search(e.target.value)}/><a href={target} download={symbol+'-holdings.csv'}>↓ CSV</a></div>
 <div className="tq-scroll"><table className="tq-table"><caption>{symbol} holdings · {date(holdDate)}</caption><thead><tr><th>Holding</th><th>Weight</th><th>Exposure</th><th>Shares in fund</th></tr></thead>
 <tbody>{selected.map(r=><tr key={r.ticker}><th scope="row">{r.ticker}<small style={{display:'block',fontWeight:400}}>{r.name}</small></th><td>{percent(r.weight)}</td><td><b>{part(r.weight)}</b></td><td>{r.shares.toLocaleString('en-US')}</td></tr>)}</tbody></table></div>
 {!selected.length&&<p>No matching positions in the top {mode}.</p>}
 <p className="tq-muted">Exposure estimates use rounded weights. Holdings change over time. <a href={issuer}>View the full portfolio at the issuer ↗</a></p></section>
}
function ReferenceTable({profile:p,secondary}){
 const {key,symbol,fee,pe,forward,sector,aum,count,inception,issuer}=p
 const rows=[['Index',sector,'Benchmark tracked by the fund'],['Expense ratio',expense(fee),usd(100*fee)+' annually on a constant $10,000 balance'],['Forward P/E',forward.toFixed(2)+'×','Based on estimated earnings'],['Trailing P/E',pe.toFixed(2)+'×','Based on reported earnings'],['Assets','$'+aum.toFixed(2)+' billion','Total assets in the fund'],['Holdings',count.toLocaleString('en-US'),'Reported positions, including share classes'],['Launch date',inception,'First day of the fund']]
 return <section id={secondary?'spy-fund-profile':key+'-fundamentals'} className="tq-content"><div className="tq-heading"><h2>{symbol} {secondary?'fund facts':'fundamentals'}</h2><a href={issuer}>Fund website ↗</a></div>
 <div className="tq-scroll"><table className="tq-table dow-values"><caption>Fund facts and valuation · {date(p.valuationDate??"2026-12-24")}</caption><thead><tr><th>Measure</th><th>{symbol}</th><th>What it measures</th></tr></thead><tbody>{rows.map(([n,v,d])=><tr key={n}><th>{n}</th><td><b>{v}</b></td><td>{d}</td></tr>)}</tbody></table></div>
 <p className="tq-note">{symbol==='SPY'&&<>State Street provides the expense ratio and forward P/E. The equity count includes separate share classes. Portfolio weights are dated {date(p.holdDate)}. </>}Fund expenses are already reflected in historical performance. The calculator excludes investor taxes and brokerage costs. <a href={'https://stockanalysis.com/etf/'+key+'/'}>Source · Stock Analysis</a></p></section>
}

export function Fundamentals({profile:p,stocks}){
 if(p.symbol==='SPY')return <><UtilitiesSnapshot symbol="SPY" plain={!stocks}/><details><summary>SPY fund profile and earlier valuation snapshot</summary><ReferenceTable profile={p} secondary/></details></>
 if(!stocks||stocks.length<10)return <ReferenceTable profile={p}/>
 const {key,symbol,fee,pe,forward,sector,aum,count,inception,issuer,source,holdDate,name}=p
 const balance=10000
 const dollars=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
 const top=Number(stocks.slice(0,10).reduce((sum,stock)=>sum+stock.weight,0).toFixed(2))
 const stake=Math.round(balance*top/100)
 const ratios=[['Trailing P/E','Reported earnings',pe],['Forward P/E','Estimated earnings',forward]]
 const scale=Math.max(pe,forward)
 const external=<svg aria-hidden="true" className="fq-external" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>
 return <section className="tq-content fq-panel" id={key+'-fundamentals'} aria-labelledby="fq-title">
  <header className="fq-head">
   <h2 id="fq-title"><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8"/></svg>{symbol} fundamentals</h2>
   <a href={issuer}>Fund website {external}</a>
   <div className="fq-sub">{name}<span aria-hidden="true"> · </span><time dateTime={p.valuationDate??"2026-12-24"}>{date(p.valuationDate??"2026-12-24")}</time></div>
  </header>
  <dl className="fq-stats">
   <div><dt>Index tracked</dt><dd>{sector}</dd></div>
   <div><dt>Fund assets</dt><dd>${aum.toFixed(2)} <span>billion</span></dd></div>
   <div><dt>Holdings</dt><dd>{count.toLocaleString('en-US')}</dd></div>
   <div><dt>Launch date</dt><dd>{inception}</dd></div>
  </dl>
  <div className="fq-breakdown">
   <div className="fq-inside">
    <h3>Inside a {dollars(balance)} investment</h3>
    <div className="fq-split">
     <div className="fq-donut">
      <svg aria-hidden="true" viewBox="0 0 100 100" width="108" height="108" fill="none" strokeWidth="10">
       <circle cx="50" cy="50" r="44" stroke="var(--fq-blue)"/>
       <circle cx="50" cy="50" r="44" stroke="var(--fq-green)" pathLength="100" strokeDasharray={top+' '+(100-top)} transform="rotate(-90 50 50)"/>
       {[0,top].map(n=><path key={n} d="M50 0V12" stroke="var(--fq-paper)" strokeWidth="2" transform={'rotate('+n*3.6+' 50 50)'}/>)}
      </svg>
      <div><b>{percent(top)}</b><span>Top 10</span></div>
     </div>
     <div className="fq-parts">
      <div><span>Top 10</span><b>{dollars(stake)}</b></div>
      <div><span>Rest of fund</span><b>{dollars(balance-stake)}</b></div>
      <a href={source}>Weights · {date(holdDate)} {external}</a>
     </div>
    </div>
   </div>
   <div className="fq-ratios">
    <h3>Price to earnings</h3>
    {ratios.map(([label,meaning,value])=><div className="fq-pe" key={label}>
      <div><b>{label}</b><span>{meaning}</span><strong>{value.toFixed(2)}×</strong></div>
      <div className="fq-track" aria-hidden="true"><i style={{width:(100*value/scale)+'%'}}/></div>
    </div>)}
   </div>
  </div>
  <div className="fq-fee">
    <div><b>{symbol==='SPY'?usd(balance*fee/100):dollars(balance*fee/100)}</b> per year</div>
    <span><strong>{expense(fee)} expense ratio</strong> on a constant {dollars(balance)} balance.</span>
  </div>
  <footer className="fq-notes">
   <div>Holdings include separate share classes. {symbol==='SPY'&&<>State Street provides the expense ratio and forward P/E. The equity count includes separate share classes. Portfolio weights are dated {date(p.holdDate)}. </>}Fund expenses are already reflected in historical returns. The calculator excludes taxes and brokerage costs.</div>
   <a href={'https://stockanalysis.com/etf/'+key+'/'}>Source · Stock Analysis {external}</a>
  </footer>
 </section>
}

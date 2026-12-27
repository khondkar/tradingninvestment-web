import {useMemo,useState} from 'react'
import {data,date,keys,end,last,priceData,quoteUrl,usd,pct,risk,ipo,entries,months,levels,outcomes,stats,amountValue,move,realEnd,simulation,tradingCsv,palette} from './math.mjs'
import {Cash,Table,Tools,Dates,Lines,Tone,Bars} from './Tools'
import {PairedResults as Pairs} from '../sectors/Investment.jsx'
import TradingLab from '../../components/research/TradingLab'
const bases=['Price','Total','Real']
const defaults={a:0,b:end,method:1,raw:'10000'}
function metrics(results){
 return [['finish','Ending value'],['gain','Gain / loss'],['change','Return'],['loss','Max drawdown']].map(([key,label])=>{
   const v=results.map(t=>t[key]),min=Math.min(0,...v),max=Math.max(0,...v),width=max-min||1
   return {key,label,zero:-100*min/width,rows:results.map(({ticker},i)=>({ticker,value:v[i],text:['gain','finish'].includes(key)?usd(v[i],Math.abs(v[i])<100?2:0):pct(v[i]),color:palette[i],left:100*(Math.min(0,v[i])-min)/width,width:100*Math.abs(v[i])/width}))}
 })
}
const err=<div className="ti-error" role="alert">Enter a dollar amount from $0.01 to $1 billion, with up to two decimal places.</div>
const month=(i)=>new Date(data[i].day+'T12:00Z').toLocaleDateString('en-US',{month:'long',timeZone:'UTC'})
export function Returns({config,update}){
 const {a,b,method,raw}=config,amt=amountValue(raw),limit=method===2?realEnd:end
 const useMethod=m=>{
 const through=m===2?Math.min(realEnd,b):method===2&&b===realEnd?end:b
 update({...config,method:m,a:Math.min(a,through-1),b:through})
 }
 const periods=[[0,'Debut'],[move(limit,1),'1 month'],[move(limit,3),'3 months'],...(method===2?[]:[[move(end,6),'6 months']])]
 const from=periods.some(([i])=>i===a)&&b===limit?a:'custom'
 const returns=months.filter(i=>i<=limit).map((to,j)=>{
 const start=j?months[j-1]:0
 const value=k=>outcomes(k,method,start,to,1).change
 return [month(to)+(j===0||j===6?'*':''),value('SPCX'),value('SPY'),value('QQQ')]
 })
 const name=bases[method].toLowerCase()
 return <div id="spcx-returns">
 <div className="tni-return-tool"><div className="tni-invest">
 <div className="ti-head"><div className="ti-heading"><svg width="19" height="22" viewBox="0 0 20 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="1" y="1" width="18" height="22" rx="3"/><path d="M5 6h10M5 11h1m4 0h.1m4 0h1M5 15h1m4 0h.1m4 0h1M5 19h1m4 0h5"/></svg>SPCX investment calculator</div>
 <div className="ti-basis" role="radiogroup" aria-label="Return type">{bases.map((m,i)=><label key={i}><input type="radio" name="method" checked={method===i} onChange={()=>useMethod(i)}/><span>{m}</span></label>)}</div>
 <button className="ti-reset" onClick={()=>update(defaults)}>↺ Reset</button></div>
 <div className="ti-fields"><Cash value={raw} set={raw=>update({...config,raw})}/><label>Period<select value={from} onChange={e=>update({...config,a:+e.target.value,b:limit})}><option disabled value="custom">Custom</option>{periods.map(([i,n])=><option value={i} key={i}>{n}</option>)}</select></label>
 <Dates {...{a,b,limit}} change={(a,b)=>update({...config,a,b})}/></div>
 {amt?<><div className="s-match"><Pairs metrics={metrics(['SPCX','SPY'].map(k=>outcomes(k,method,a,b,amt)))}/>
 <div className="ti-note"><span>{date(a)} – {date(b)}</span><span>{['Cash dividends excluded','Dividends reinvested','Reinvested · CPI through November'][method]} · Before costs and taxes</span></div></div>
 <div className="ti-links"><a href="#spcx-compare">Compare with peers →</a><a href="#spcx-risk">View investment risk →</a></div>
 <Tools selector=".s-match" name="calculator" title={usd(amt,amt%1?2:0)+' in SpaceX vs. SPY · '+bases[method]+' return'} note="Closing prices · Fractional shares · TNI calculations"/></>:err}</div></div>
 <div className="s-content">
 <p className="s-fine">{method===2?'Real returns adjust each close with that month’s CPI. November is the last available month. ':''}SPCX paid no cash dividend in this period. Price and total returns match for SpaceX. The SPY results differ when a dividend falls in the selected period. <a href="#spcx-ipo">Test the IPO price ↓</a></p>
 <h2>SpaceX monthly {name} returns</h2>
 <p>July took {pct(Math.abs(returns[1][1])).slice(1)} off the value of an SPCX position. August added {pct(returns[2][1]).slice(1)}, leaving the shares below their June closing level.</p>
 <Bars rows={returns} title={'SpaceX monthly '+name+' returns · 2026'} caption={bases[method]+' returns · 2026'} name="monthly" source={'* June starts at the first close'+(method===2?' · CPI-U through November':' · December ends Dec 24')}/>
 <Table label="Monthly returns" cols={['2026','SPCX','SPY','QQQ']} rows={returns.map(([label,...r])=>[label,...r.map((n,i)=><Tone key={i} n={n}/>)])}/>
 <p className="s-fine">* June starts at the June 12 close. {method!==2&&'December ends December 24. '}A complete calendar year of trading history is still unavailable.</p>
 </div></div>
}
export function Compare({config,update}){
 const [shown,set]=useState(['SPCX','SPY','QQQ']),{a,b,method,raw}=config
 const amt=amountValue(raw)
 const values=shown.map(k=>levels(k,method,a,b)),results=shown.map(k=>outcomes(k,method,a,b,amt))
 return <div className="s-content"><h2>How did SpaceX compare?</h2>
 <p>Measure the same investment on the same trading days. Add up to four benchmarks.</p>
 <div className="tni-invest"><div className="ti-fields"><Cash value={raw} set={raw=>update({...config,raw})}/>
 <label>Measure<select value={method} onChange={e=>{const n=+e.target.value,to=n===2?Math.min(b,realEnd):method===2&&b===realEnd?end:b;update({...config,method:n,a:Math.min(a,to-1),b:to})}}>{bases.map((t,i)=><option value={i} key={i}>{t}</option>)}</select></label>
 <Dates a={a} b={b} limit={method===2?realEnd:end} change={(a,b)=>update({...config,a,b})}/></div>
 <div className="s-toggle">{keys.slice(1).map(k=><button key={k} aria-pressed={shown.includes(k)} onClick={()=>set(shown.includes(k)?shown.filter(x=>k!==x):[...shown,k])}>{shown.includes(k)?'✓ ':'+ '}{k}</button>)}</div></div>
 {amt?<><Lines series={values.map(arr=>arr.map(v=>amt*v/arr[0]))} names={shown} start={a} detail={usd(amt)+' · '+bases[method]+' return'} title={usd(amt)+' · '+bases[method]+' return · '+date(a)+' – '+date(b)} filename="compare"/>
 <Table label="Comparison results" cols={['Asset','Ending value','Return','Drawdown']} rows={results.map(r=>[r.ticker,usd(r.finish),<Tone n={r.change}/>,pct(r.loss)])}/></>:err}
 <p className="s-fine">QQQ holds SpaceX, so the two investments overlap. All comparisons begin at a market close. Changing these dates also updates the calculator and risk tab.</p></div>
}
export function Risk({config}){
 const {a,b,method}=config
 const S=['SPCX','SPY'].map(k=>stats(levels(k,method,a,b)))
 return <div className="s-content"><h2>How far did each investment fall?</h2>
 <p>From {date(a)} to {date(b)}, maximum drawdown was <b>{pct(S[0].worst)}</b> for SpaceX and <b>{pct(S[1].worst)}</b> for SPY. <a href="#spcx-returns">Change the dates →</a></p>
 <Lines series={S.map(s=>s.loss)} names={['SPCX','SPY']} start={a} detail={bases[method]+' return · distance from the running high'} title={'SPCX vs SPY · Drawdowns · '+date(a)+' – '+date(b)} filename="risk" loss/>
 <Table label="Daily risk" cols={['Risk measure','SPCX','SPY']} rows={[['Max drawdown',...S.map(s=>pct(s.worst))],['From high at end',...S.map(s=>pct(s.current))],['Daily volatility',...S.map(s=>pct(s.stdev))],['Worst day',...S.map(s=>pct(Math.min(...s.returns)))],['Best day',...S.map(s=>pct(Math.max(...s.returns)))],['Down days',...S.map(s=>s.returns.filter(v=>v<0).length)]]}/>
 <p className="s-fine">Daily volatility is the sample standard deviation of {b-a} daily returns. It requires at least two returns. <a href="#spcx-drawdown">See the full decline →</a></p></div>
}
export function Recovery({loss}){
 const [start,choose]=useState(risk.high)
 const a=loss?0:start,s=levels('SPCX',0,a),min=Math.min(...s),trough=a+s.indexOf(min)
 const back=data.find(r=>r.i>trough&&r.SPCX>=s[0])
 const series=loss?risk.loss:s.map(v=>10000*v/s[0])
 return <div className="s-content"><h2>{loss?'SpaceX’s biggest drawdown':'How long until break-even?'}</h2>
 {loss?<p>The stock fell from <b>$201.80</b> on June 16 to <b>$108.27</b> on August 5. That erased {usd(-10000*risk.worst)} from a $10,000 investment at the high.</p>:<label className="s-select">Purchase date <select value={start} onChange={e=>choose(+e.target.value)}>{data.slice(0,-1).map(r=><option value={r.i} key={r.i}>{date(r.i)}</option>)}</select></label>}
 <Lines {...{loss}} start={a} series={[series]} names={['SPCX']} filename={loss?'drawdown':'recovery'} detail={loss?'Decline from the highest close so far':'$10,000 at the '+date(a)+' close'} title={loss?'SpaceX fell 46.35% from its June high':'SpaceX · $10,000 invested on '+date(a)}/>
 {loss?<p>By December 24 the stock had gained <b>{pct(last.SPCX/data[risk.low].SPCX-1)}</b> from that low. It still needed a <b>{pct(data[risk.high].SPCX/last.SPCX-1)}</b> gain to reach the June high. <a href="#spcx-recovery">Test a purchase date →</a></p>:<><p>Your lowest closing balance was <b>{usd(10000*min/s[0])}</b> on {date(trough)}. The final balance was <b>{usd(series.at(-1))}</b>.</p>
 <p>{min===s[0]?'No close fell below the purchase price.':back?'After the lowest close, the first day back at or above the entry price was '+date(back.i)+'.':'After its lowest close, the position remained below the purchase price through '+date(end)+'.'}</p></>}</div>
}
export function Trading(){
 return <div className="s-content"><p className="s-fine">Only 136 closes are available. Test slippage and compare each trade with holding over the same dates.</p>
 <TradingLab symbol="SPCX" rows={priceData.rows} source={quoteUrl} rangeCsv={tradingCsv} execution/>
 <Tools name="signal" selector=".tni-trade-chart,.tni-mc-panel" title="SpaceX · Trading Lab" /></div>
}

function backtest(k,w){
 const s=levels(),other=levels(k)
 const mix=s.map((v,i)=>10000*(w*v/s[0]+(1-w)*other[i]/other[0]))
 return {mix,...stats(mix)}
}
export function Strategy(){
 const [weight,set]=useState(20),[peer,select]=useState('SPY'),[days,change]=useState(20)
 const m=backtest(peer,weight/100),other=backtest(peer,0)
 const best=useMemo(()=>Array.from({length:101},(_,i)=>({...backtest(peer,i/100),w:i})).sort((a,b)=>a.stdev-b.stdev)[0],[peer])
 const sims=useMemo(()=>simulation(days),[days]),v=sims.at(-1)
 return <div className="s-content"><h2>What if SpaceX was part of a portfolio?</h2>
 <div className="s-field"><label>SPCX weight · {weight}% <input type="range" min="0" max="100" value={weight} onChange={e=>set(+e.target.value)}/></label>
 <label>Remaining {100-weight}% <select value={peer} onChange={e=>select(e.target.value)}>{keys.slice(1).map(k=><option key={k}>{k}</option>)}</select></label></div>
 <Lines series={[m.mix,other.mix]} names={['Portfolio',peer]} title={weight+'% SpaceX / '+(100-weight)+'% '+peer+' · Buy and hold'} detail={'$10,000 · June 12 – December 24, 2026'} filename="strategy"/>
 <p>The portfolio ended at <strong>{usd(m.mix.at(-1))}</strong> and its worst drawdown was <strong>{pct(m.worst)}</strong>. The model reinvests dividends and holds the original positions without rebalancing.</p>
 <details><summary>Which mix had the lowest daily volatility?</summary><p>Across 101 allocations in one-point steps, the lowest historical volatility came from {best.w}% SpaceX and {100-best.w}% {peer}. This uses the full sample to select the weights, so it describes the past.</p><button className="s-button" onClick={()=>set(best.w)}>View this mix</button></details>
 <h2 id="spcx-monte-carlo">SpaceX Monte Carlo</h2>
 <label className="s-select">Trading sessions <select value={days} onChange={e=>change(+e.target.value)}>{[10,20,40,60].map(d=><option key={d}>{d}</option>)}</select></label>
 <Lines series={[0,1,2].map(j=>sims.map(r=>r[j]*10000))} names={['10th','Median','90th']} title={'$10,000 in SpaceX · '+days+' simulated sessions'} detail="SPCX only · 2,000 paths · hypothetical" filename="simulation" source="Hypothetical · Five-session blocks sampled from June 12 – December 24, 2026" simulation/>
 <p>The middle 80% ended between <b>{usd(v[0]*10000)}</b> and <b>{usd(v[2]*10000)}</b>. {v[3].toLocaleString('en-US')} paths ended below $10,000.</p>
 <p className="s-fine">This illustration samples five consecutive daily returns at a time, with replacement, from 135 observed returns. A fixed seed makes the chart reproducible. The short sample cannot capture a full business cycle. These percentiles describe simulated paths only.</p></div>
}
export const sec='https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm'
export const valUrl='https://stockanalysis.com/stocks/spcx/statistics/'
export const etf='https://stockanalysis.com/etf/qqq/holdings/'
export function Fundamentals(){
 const [mode,select]=useState(0)
 const parts=[['Super Intelligence',7560,431],['Connectivity',5248,2367],['Space',1767,-7]]
 return <div className="s-content"><h2>Where did SpaceX earn its profit?</h2>
 <p>Super Intelligence generated <strong>51.9% of revenue</strong> in the third quarter. Connectivity, which includes Starlink, generated <strong>84.8% of operating income</strong>. The Space segment recorded a $7 million operating loss.</p>
 <div className="s-toggle">{['Revenue','Operating income'].map((n,i)=><button aria-pressed={mode===i} onClick={()=>select(i)} key={n}>{n}</button>)}</div>
 <div className="s-plot"><div className="s-plot-label">{mode?'Operating income':'Revenue'} by business · Q3 2026</div>
 {parts.map(([k,...v])=><div key={k} className="s-bar"><div>{k}<b>{usd(v[mode])}M</b></div><span><i style={{background:v[mode]<0?'#bb4938':'#007562',width:Math.max(.4,100*Math.abs(v[mode])/(mode?2367:7560))+'%'}}/></span></div>)}</div>
 <Tools title={'SpaceX · Q3 2026 '+(mode?'operating income':'revenue')} name="segments" note="Source · SpaceX Form 10-Q, quarter ended September 30, 2026 · Bars show magnitude"/>
 <Table label="Quarterly earnings" cols={['GAAP','Q3 2025','Q3 2026']} rows={[['Revenue','$5.576B','$14.575B'],['Operating income','−$273M','$2.791B'],['Operating margin','−4.9%','19.1%'],['Net income','−$1.054B','$4.404B'],['Diluted EPS','−$0.36','$0.35']]}/>
 <h3>Valuation at the December 24 close</h3>
 <div className="s-facts">{[['Trailing P/E','N/A'],['Forward P/E','50.06×'],['Price / sales','65.76×'],['Price / book','11.92×']].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
 <p>SpaceX reported a profit in the third quarter and a <strong>$413 million net loss</strong> over the first nine months. Trailing P/E was unavailable. Forward P/E uses estimated earnings.</p>
 <p className="s-fine"><a href={sec}>SpaceX 10-Q ↗</a> · <a href={valUrl}>Stock Analysis valuation ratios ↗</a></p></div>
}
export function Holdings(){
 const [value,set]=useState('10000')
 const v=amountValue(value)
 return <div className="s-content"><h2>How much SpaceX is in QQQ?</h2>
 <p>SpaceX was QQQ’s seventh-largest holding in the December 25 holdings snapshot. The fund reported <b>109,236,521 shares</b>, equal to <b>3.54%</b> of its portfolio.</p>
 <div className="tni-invest"><div className="ti-fields"><Cash value={value} set={set} label="Invested in QQQ"/></div>
 {v?<><div className="s-facts"><div>SpaceX exposure<b>{usd(v*.0354,2)}</b></div><div>Other holdings<b>{usd(v*.9646,2)}</b></div></div><p className="s-fine">This is your indirect exposure at the reported weight. It changes as holdings and prices move.</p></>:err}</div>
 <p><a href={etf}>QQQ holdings source ↗</a> · <a href="#spcx-compare">Compare QQQ and SpaceX →</a></p></div>
}
export function Dividends(){return <div className="s-content"><h2>Did SpaceX pay a dividend?</h2><p>No cash dividends were recorded for SPCX between June 12 and December 24, 2026. For those dates the entire return came from the change in share price.</p><Table label="Price and total returns since first close" cols={['Since debut close','Price','Total']} rows={['SPCX','SPY','QQQ'].map(k=>[k,...[0,1].map(m=>pct(stats(levels(k,m)).gain))])}/><p><a href={valUrl}>Dividend record ↗</a> · <a href="#spcx-returns">Try a different period →</a></p></div>}

import {futyProfile,vpuProfile} from './utilities.mjs'

const usd=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD'})
const pct=v=>(v>0?'+':'')+v.toFixed(2)+'%'
const history=ticker=>'https://finance.yahoo.com/quote/'+ticker+'/history/'

export function UtilitiesEvidence({peer,profile,compare,plain,date,Table}){
 const {funds,annual,wins,symbols,from,last}=peer
 const risk=new Map(compare.funds.map(f=>[f.symbol,f]))
 const years=annual.map(({day,rates})=>[day.slice(0,4),...symbols.map(t=>pct(rates[t]))])
 const fee=[['XLU',profile.fee,profile.source],['VPU',vpuProfile.fee+'%',vpuProfile.source],['FUTY',futyProfile.fee+'%',futyProfile.source]]
 const csv=[['Start close','End close',...symbols.map(t=>t+' total return (%)')],...annual.map(({from,day,rates})=>[from,day,...symbols.map(t=>rates[t].toFixed(6))])]
 const link='data:text/csv;charset=utf-8,'+encodeURIComponent(csv.map(row=>row.join(',')).join('\r\n'))
 const span=date(from)+' to '+date(last)
 const difference=funds.XLU.value-funds.VPU.value
 return <section className="xup-evidence" id="xlu-peer-study" aria-labelledby="xlu-peer-title">
  <h3 id="xlu-peer-title">XLU vs VPU vs FUTY · What happened to $10,000?</h3>
  <p id={plain?'xlu-compare':undefined}>From <time dateTime={from}>{date(from)}</time> to <time dateTime={last}>{date(last)}</time>, XLU finished <strong>{usd(Math.abs(difference))} {difference>=0?'ahead of':'behind'} VPU</strong> and {usd(Math.abs(funds.XLU.value-funds.FUTY.value))} {funds.XLU.value>=funds.FUTY.value?'ahead of':'behind'} FUTY. Each investment started with $10,000 and reinvested distributions. SPY shows how the broader S&amp;P 500 performed over the same dates.</p>
  <div id={plain?'xlu-compare-custom':undefined}>
   <Table caption={'Separate $10,000 investments · '+span} labels={['ETF','Ending value','Total return','Annualized return']}
    rows={symbols.map(t=>[t,usd(funds[t].value),pct(funds[t].total),pct(funds[t].annualized)])}/>
  </div>
  {!plain&&<a className="xup-explore" href="#xlu-compare-custom">Try a different amount or add a ticker →</a>}
  <h4 id="xlu-peer-years">Did the same utilities fund lead every year?</h4>
  <p>XLU led both other utilities funds in {wins} of {annual.length} calendar years. The first row starts at the {date(from)} close. Each subsequent year starts at the previous year’s final shared close.</p>
  <Table caption="Calendar-year total returns with distributions reinvested" labels={['Year',...symbols]} rows={years}/>
  <a href={link} download="XLU-VPU-FUTY-SPY-annual-returns.csv">Download annual returns and dates (CSV) ↓</a>
  <h4 id="xlu-peer-risk">Which fund had the smallest decline?</h4>
  <p id={plain?'xlu-risk':undefined}>Among the three utilities ETFs, {symbols.slice(0,3).sort((a,b)=>risk.get(b).loss-risk.get(a).loss)[0]} had the smallest peak-to-trough loss. The low date marks the deepest decline within this window. Recovery is the first later close back at or above the previous peak.</p>
  <Table caption={'Maximum drawdown and recovery · '+span} labels={['ETF','Worst decline','Low date','Recovery date']} rows={symbols.map(t=>{
   const r=risk.get(t)
   return [t,pct(r.loss),date(r.low),r.recovery?date(r.recovery):'Still below peak']
  })}/>
  <h4>How much of the difference can fees explain?</h4>
  <p>On a constant $10,000 balance, the annual fund costs implied by year-end expense ratios were {fee.map(([ticker,rate,source],i)=><span key={ticker}>{i===2?' and ':i?', ':''}<a href={source}>{ticker}</a> {usd(100*parseFloat(rate))} ({rate})</span>)}. These are estimates for a flat balance. The historical fund prices already reflect fund expenses. Subtracting the fees again would count them twice.</p>
  <p>Different holdings and portfolio weights also affect returns. The comparison measures the result of owning each fund. It cannot isolate the portion of the return gap caused by a specific fee or holding.</p>
  <h4 id="xlu-peer-method">How to reproduce the comparison</h4>
  <ol>
   <li>Keep trading days with an adjusted closing price for every selected ticker. Check both dates when you add or replace a fund.</li>
   <li>For each fund, multiply the starting amount by its adjusted close on the selected day divided by its adjusted close on the first day. Each line represents a separate investment.</li>
   <li>For the annualized return, take the fifth root of the five-year growth multiple, subtract one and convert to a percentage. All calculations use unrounded data.</li>
  </ol>
  <p>These are nominal US dollar results before personal taxes and trading costs. A shorter price history can change the entire comparison window. The annual tables above always use the dates shown in their captions.</p>
  <p className="xup-cite">Adjusted closing prices from Yahoo Finance through <time dateTime={last}>{date(last)}</time> · {symbols.map((t,i)=><span key={t}>{i?' · ':''}<a href={history(t)}>{t}</a></span>)}. The fund links in the fee calculation lead to the issuers.</p>
 </section>
}

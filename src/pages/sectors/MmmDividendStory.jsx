import ChartActions from '../../chart-sharing/ChartActions'
import {useEffect, useState} from 'react'
import {mmmPayments, mmmCash} from './mmmDividends.mjs'
import './mmmDividends.css'

const chart='/images/research/mmm-dividend-cut.png'
const small='/images/research/mmm-dividend-cut-mobile.png'
const alt='Quarterly 3M dividends fell from $1.51 to $0.70 in 2024, then rose to $0.73 in 2025 and $0.78 in 2026. That restored 9.9% of the cut.'
const say=n=>n.toLocaleString('en-US')
const dollars=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0})
const release=number=>'https://investors.3m.com/news-events/press-releases/detail/'+number+'/3m-board-declares-quarterly-dividend'
const filing='https://investors.3m.com/financials/sec-filings/content/0000066740-24-000044/mmm-20240401.htm'
const last='https://investors.3m.com/news-events/press-releases/detail/1948/3m-board-approves-new-6-billion-share-repurchase'

export default function MmmDividendStory({data}){
  const terms=mmmPayments(data.dist)
  const [raw,change]=useState('100')
  const [open,toggle]=useState(false)
  const [copied,status]=useState('')
  const result=mmmCash(terms,/^\d+$/.test(raw)?Number(raw):NaN)
  const src=data.dividendGraphic??chart
  const target='https://tradingninvestment.com/'+data.profile.slug+'/#mmm-spinoff'
  const code='<a href="'+target+'" target="_blank" rel="noopener nofollow"><img src="https://tradingninvestment.com'+chart+'" alt="'+alt+' TradingNInvestment" width="1200" height="710" loading="lazy" style="display:block;max-width:100%;height:auto"></a>'
  useEffect(()=>{
    if(location.hash!=='#mmm-spinoff')return
    const id=requestAnimationFrame(()=>document.getElementById('mmm-spinoff')?.scrollIntoView({block:'start'}))
    return ()=>cancelAnimationFrame(id)
  },[])
  async function copy(){
    try {await navigator.clipboard.writeText(code);status('Copied')}
    catch {document.getElementById('mmm-embed-html')?.select();status('Select and copy the code.')}
  }
  return <section id="mmm-spinoff" className="mmm-story" aria-labelledby="mmm-story-title">
    <div className="mmm-kicker">MMM &nbsp;/&nbsp; Dividend income</div>
    <h2 id="mmm-story-title">What happened to 3M shareholders after the Solventum spinoff?</h2>
    <p>On April 1, 2024, 3M spun off its health care business. An investor holding 100 shares kept all 100 and received <strong>25 shares of Solventum (SOLV)</strong>. In June, 3M paid that investor <strong>$70</strong> in dividends, down from <strong>$151</strong> in March.</p>
    <picture>
      <source media="(max-width:580px)" srcSet={data.dividendMobile??small} width="660" height="790"/>
      <img src={src} loading="lazy" width="1200" height="710" alt={alt}/>
    </picture>
    <div className="mmm-actions">
      <a download="3M-MMM-dividend-cut-2024-2026-TNI.png" href={src}>Download PNG ↓</a>
      <ChartActions source={src} title="3M dividend cut and recovery" url={target}/>
      <button type="button" aria-expanded={open} onClick={()=>{toggle(!open);status('')}}>{'</>'} Embed</button>
    </div>
    {open&&<div className="mmm-code">
      <label htmlFor="mmm-embed-html">Embed the 3M dividend chart</label>
      {data.dividendGraphic&&<div>Local preview. The public image link will work after publication.</div>}
      <textarea readOnly rows={4} id="mmm-embed-html" value={code} onFocus={e=>e.target.select()}/>
      <button type="button" onClick={copy}>Copy HTML</button> <span role="status">{copied}</span>
    </div>}
    <div className="mmm-box">
      <div className="mmm-control">
        <div><h3>What did the cut cost in dividends?</h3><span>11 quarterly payments · June 2024 to December 2026</span></div>
        <label htmlFor="mmm-shares">3M shares
          <input id="mmm-shares" type="text" inputMode="numeric" value={raw} autoComplete="off"
            aria-invalid={!result} onFocus={e=>e.target.select()} onChange={e=>change(e.target.value.replace(/,/g,''))}/>
        </label>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {!result?<div className="mmm-invalid">Enter 1 to 1,000,000 whole shares.</div>:<>
          <dl>
            <div><dt>3M dividends paid</dt><dd>{dollars(result.cash)}</dd></div>
            <div><dt>At the old rate</dt><dd>{dollars(result.atOldRate)}</dd></div>
            <div><dt>Income difference</dt><dd>{dollars(result.difference)} less</dd></div>
          </dl>
          <div className="mmm-hold">You kept <strong>{say(result.original)} MMM {result.original===1?'share':'shares'}</strong> and received {result.solv>0&&<strong>{say(result.solv)} SOLV {result.solv===1?'share':'shares'}</strong>}{result.fraction>0&&<>{result.solv>0?' plus ':''}cash in place of {result.fraction} of a SOLV share</>}.</div>
        </>}
      </div>
      <div className="mmm-method">Assumes you held the same shares throughout and took cash dividends. The old rate assumes 3M kept paying $1.51 per quarter. This compares 3M dividends only and excludes share values and taxes.</div>
    </div>
    <details>
      <summary>Check the calculation and sources</summary>
      <p>3M cut its quarterly dividend by {terms.drop}%. The two increases restored {dollars(terms.restored)} of the {dollars(terms.cut)} reduction per share, or {terms.percent}%.</p>
      <table>
        <caption>3M cash dividends per share after the spinoff</caption>
        <thead><tr><th>Period</th><th>Payments</th><th>Each</th><th>Total</th></tr></thead>
        <tbody>{[['Q2–Q4 2024',1,4],['2025',4,8],['2026',8,12]].map(([label,a,b])=>
          <tr key={label}><th scope="row">{label}</th><td>{b-a}</td><td>{dollars(terms.cents[a])}</td><td>{dollars(terms.cents.slice(a,b).reduce((s,n)=>s+n,0))}</td></tr>
        )}</tbody>
        <tfoot><tr><th scope="row">Total</th><td>11</td><td>—</td><td>{dollars(terms.paid)}</td></tr></tfoot>
      </table>
      <p>At $1.51 per share for 11 quarters, 3M would have paid $16.61 per share. The actual total of $8.14 left a gap of $8.47. The value of Solventum shares and any cash for fractional shares are outside this comparison.</p>
      <p>3M’s <a href={filing}>April 2024 filing</a> sets out the one-for-four distribution and the March 18 record date. Dividend announcements cover <a href={release(1823)}>March 2024</a>, <a href={release(1844)}>June 2024</a>, <a href={release(1876)}>March 2025</a> and <a href={last}>December 2026</a>. See <a href="https://investors.3m.com/stock-information/dividends">3M’s payment history</a> for the other quarters.</p>
    </details>
  </section>
}

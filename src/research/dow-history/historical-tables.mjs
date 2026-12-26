import {historyTools} from './history-tools.mjs'
import {tileStory} from './tile-story.mjs'
export function historicalTables(data){
  const t=historyTools(data)
  const {rows,last,date,pct,num,tone}=t
  const years=new Map(rows.map(r=>[+r.key.slice(0,4),r]))
  const y=Number(last.key.slice(0,4)),complete=y-1
  const end=n=>years.get(n).v
  const delta=(a,b)=>end(b)/end(a-1)-1
  const high=rows.reduce((a,b)=>a.v>=b.v?a:b)
  const low=rows.reduce((a,b)=>a.v<=b.v?a:b)
  const thousand=rows.find(r=>r.v>1000)
  const current=t.windowFor(last.key,'1Y','daily')
  const names=['14 days','1 month','3 months','6 months','Year to date','1 year','2 years','5 years','10 years','20 years','30 years','50 years','100 years']
  const sectionNav=`<nav class="hx-nav" aria-label="Historical data and returns"><a href="#historical-data">By date</a><a href="#dow-records">Records</a><a href="#dow-returns">Returns</a><a href="#dow-years">By year</a></nav>`
  const quote=`<section id="historical-data" class="hx-panel" aria-labelledby="hx-heading">
      <div class="hx-top"><div><div class="hx-eyebrow">DJIA · Price history</div><h2 id="hx-heading">Dow Jones historical data by date</h2></div>${sectionNav}</div>
      <form id="hx-lookup" class="hx-inputs">
        <label>End date<input id="hx-date" type="date" required min="${rows[1].key}" max="${last.key}" value="${last.key}"></label>
        <label>Look back<select id="hx-period">${t.periods.map((v,i)=>'<option value="'+v+'"'+(v==='1Y'?' selected':'')+'>'+names[i]+'</option>').join('')}</select></label>
        <label>Show closes<select id="hx-freq"><option value="daily">Daily</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>
        <button id="hx-latest" type="button">Latest date</button>
      </form>
      <div id="hx-error" role="alert"></div><div id="hx-status" class="hx-sr" role="status"></div>
      <div id="hx-result">${t.summary(current,true).replace('<div id="hx-explore"></div>',()=>'<div id="hx-explore">'+tileStory(current,t)+'</div>')}</div>
      <div class="hx-actions"><a href="#djia-monthly">Monthly chart</a><a href="#djia-yearly">Yearly chart</a><button type="button" id="hx-csv">Download CSV</button><button type="button" id="hx-print">14-day PDF / Print</button></div>
      <details id="dow-prices" class="hx-details"><summary>Historical prices and changes</summary>
        <p>Changes compare each observation with the previous one shown in time. The first close sets the baseline. The CSV includes the entire selection.</p>
        <table aria-label="Historical closing levels"><thead id="hx-heads"><tr><th scope="col">Date</th><th scope="col">Close</th><th scope="col">Points</th><th scope="col">Change</th></tr></thead><tbody id="hx-rows">${t.table(current,0)}</tbody></table>
        <div class="hx-pager"><button type="button" id="hx-newer" disabled>← Newer</button><span id="hx-page" aria-live="polite">1–10 of ${current.list.length}</span><button type="button" id="hx-older">Older →</button></div>
      </details>
      <details id="dow-periods" class="hx-details"><summary>Compare Dow returns from 14 days to 100 years</summary>
        <p>All periods end on ${date(last.d)} at ${num(last.v)}. Each starts at the last close on or before the comparison date. Select a period to load its chart above.</p>
        <table aria-label="Trailing price returns through ${date(last.d)}"><thead><tr><th scope="col">Period</th><th scope="col">From</th><th scope="col">Start</th><th scope="col">Return</th></tr></thead>
        <tbody>${t.periods.map((v,i)=>{
          const {start,ratio}=t.windowFor(last.key,v,'daily')
          return `<tr><th scope="row"><a href="#djia-${v}">${names[i]}</a></th><td>${date(start.d)}</td><td>${num(start.v)}</td><td class="${tone(ratio)}">${pct(ratio)}</td></tr>`
        }).join('')}</tbody></table>
      </details>
      <div class="hx-source">TNI Dow archive through ${date(last.d)} · <a href="#method">Data and methodology</a> · <a href="#interactive-dow">Main chart ↑</a></div>
  </section>`
  // Early year-end levels from S&P Dow Jones Indices, The Dow Turns 120, p. 13.
  const early=[40.45,49.41,60.52,66.08,70.71,64.56,64.29,49.11,69.61,96.20,94.35,58.75,86.15,99.05,81.36,81.68,87.87,78.78,54.58,99.15,95.00,74.38,82.20].map((v,i)=>({d:Date.UTC(1896+i,11,31)/86400000,v}))
  const whole=early.concat(Array.from(years.values()))
  const milestones=[1000,2000,3000,4000,5000,10000,15000,20000,25000,30000,35000,40000,45000,50000].map(level=>({level,row:rows.find(r=>r.v>level)})).filter(m=>m.row)
  const records=`<section class="hx-panel hx-records" id="dow-records" aria-labelledby="hx-record-title">
    <div class="hx-eyebrow">Dow Jones Industrial Average · Milestones</div>
    <h2 id="hx-record-title">What was the Dow’s all-time high?</h2>
    <div class="hx-pair"><div><strong>${num(high.v)}</strong><b>Highest close · ${date(high.d)}</b></div><div><strong>${num(low.v)}</strong><b>Lowest close since 1920 · ${date(low.d)}</b></div></div>
    <p>The Dow’s highest close through ${date(last.d)} was <strong>${num(high.v)} on ${date(high.d)}</strong>. This is a closing record. For intraday quotes, see <a href="https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/">S&amp;P Dow Jones Indices</a>.</p>
    <h3>What was the lowest Dow ever?</h3>
    <p>The Dow fell to <a href="https://s.wsj.net/public/resources/documents/Dow1000.WSJ.article.1972.pdf#page=1">28.48 on August 8, 1896</a>, less than three months after its launch. The low of ${num(low.v)} in <a href="#range-1932-1932">1932</a> belongs to the shorter history in the daily chart.</p>
    <h3>When did the Dow first reach 1,000?</h3>
    <p>It first <strong>closed above 1,000 on ${date(thousand.d)}</strong>, at ${num(thousand.v)}. The index took 76 years to pass that mark and less than 27 more to close above 10,000.</p>
    <details class="hx-details" id="dow-milestones"><summary>Dow Jones closing milestones</summary>
    <table aria-label="First closing levels above Dow milestones"><thead><tr><th scope="col">First above</th><th scope="col">Date</th><th scope="col">Close</th></tr></thead><tbody>${milestones.map(({level,row})=>`<tr><th scope="row">${level.toLocaleString('en-US')}</th><td><a href="#range-${row.key.slice(0,4)}-${row.key.slice(0,4)}">${date(row.d)}</a></td><td>${num(row.v)}</td></tr>`).join('')}</tbody></table><a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/milestones/">Every 1,000-point milestone and the time between them →</a></details>
    <details class="hx-details" id="dow-since-1900"><summary>Dow Jones chart since 1900 and its first four years</summary>
      <p>The Dow ended 1900 at <strong>70.71</strong> and 1919 at <strong>107.23</strong>. The annual chart starts in 1896. Each equal vertical step represents the same percentage change.</p>
      ${t.line(whole,true,true)}
      <div class="hx-note">Year-end closes · Log scale · ${y} through ${date(last.d)} · <a href="https://www.spglobal.com/spdji/zh/documents/research/spdji-the-dow-turns-120.pdf#page=13">Early annual data from S&amp;P Dow Jones Indices</a></div>
    </details>
    <div class="hx-source"><a href="https://www.spglobal.com/spdji/en/landing/investment-themes/the-dow-milestones/">S&amp;P Dow Jones Indices milestone dates</a> · <a href="#historical-data">Look up a date ↑</a></div>
  </section>`
  const ten=Array.from({length:10},(_,i)=>complete-9+i).map(n=>[n,delta(n,n)])
  const max=Math.max(...ten.map(([,r])=>Math.abs(r)))
  const average=n=>Array.from({length:n},(_,i)=>delta(complete-i,complete-i)).reduce((a,b)=>a+b)/n
  const factor=n=>end(complete)/end(complete-n)
  const annual=n=>factor(n)**(1/n)-1
  const returns=`<section id="dow-returns" class="hx-panel" aria-labelledby="hx-return-title">
    <div class="hx-eyebrow">Price returns · ${complete-19}–${complete}</div>
    <h2 id="hx-return-title">What was the Dow’s average return over 20 years?</h2>
    <p>The Dow gained <strong>${pct(average(20)).slice(1)} a year on average</strong> over the 20 full calendar years ending in ${complete}. Its compound annual growth rate was <strong>${pct(annual(20)).slice(1)}</strong>. That’s the steady rate that would have taken the index from ${num(end(complete-20))} to ${num(end(complete))}.</p>
    <div class="hx-return-grid"><div>
      <h3>How much did $10,000 grow?</h3>
      <p>Tracking the Dow’s price alone, $10,000 at the end of ${complete-20} would have reached <strong>$${Math.round(10000*factor(20)).toLocaleString('en-US')}</strong> by the end of ${complete}. This illustration excludes dividends, inflation, taxes and costs.</p>
      <table aria-label="Calendar year return comparison"><thead><tr><th scope="col">Years</th><th scope="col">Average</th><th scope="col">Compound</th></tr></thead><tbody>${[5,10,20,30,50,100].map(n=>`<tr><th scope="row"><a href="#range-${complete-n+1}-${complete}">${complete-n+1}–${complete}</a></th><td>${pct(average(n))}</td><td>${pct(annual(n))}</td></tr>`).join('')}</tbody></table>
      <div class="hx-note">The average gives every year equal weight. Compound growth accounts for each year’s gains or losses on the balance left by the previous year.</div>
    </div><div id="dow-ten-years"><h3>Dow annual returns over the last 10 full years</h3>
    <div class="hx-bars">${ten.map(([n,r])=>`<a href="#range-${n}-${n}" aria-label="${n} price return ${pct(r)}. View chart."><b>${n}</b><span><i style="${r<0?'right:72%;background:#ad3140':'left:28%'};width:${(Math.abs(r)/max*70).toFixed(2)}%"></i></span><b class="${tone(r)}">${pct(r)}</b></a>`).join('')}</div>
    <div class="hx-note">${ten.filter(([,r])=>r>0).length} of 10 years finished higher. Select a year to inspect its daily chart.</div></div></div>
    <div class="hx-source"><a href="#annual">All yearly returns since 1920 ↓</a> · <a href="#djia-20Y">Trailing 20-year chart ↑</a></div>
  </section>`
  const yearsWanted=[[1920],[1920,1929],[1928],[1987],[1995],[2000],[2008],[2009],[2008,2016],[2009,2017],[2008,y],[2019],[2021],[y]]
  const snapshots=`<section id="dow-years" class="hx-panel" aria-labelledby="hx-year-title">
    <div class="hx-eyebrow">Stock market history · Selected years</div>
    <h2 id="hx-year-title">What was the Dow Jones in 2000?</h2>
    <p>On January 14, 2000, the Dow closed at <strong>11,722.98</strong>. By December 29, the year’s last trading day, it had fallen to <strong>${num(end(2000))}</strong>. That left it ${num(-100*delta(2000,2000))}% below its 1999 close of ${num(end(1999))}.</p>
    <h3>What difference did one year make in the financial crisis?</h3>
    <p>The Dow gained <strong>${pct(delta(2008,2016)).slice(1)}</strong> from 2008 through 2016. Move that nine-year window forward one year and the gain was <strong>${pct(delta(2009,2017)).slice(1)}</strong>. The second period leaves out the ${num(-delta(2008,2008)*100)}% loss in 2008 and includes the ${num(delta(2017,2017)*100)}% gain in 2017.</p>
    <div class="hx-compare">${[[2008,2016],[2009,2017]].map(([a,b])=>`<a href="#range-${a}-${b}"><span>${a}–${b}</span><span><i style="width:${(delta(a,b)/delta(2009,2017)*100).toFixed(2)}%"></i></span><strong>${pct(delta(a,b))}</strong></a>`).join('')}</div>
    <details class="hx-details" id="dow-selected-years"><summary>Charts for selected years and periods since 1920</summary>
    <p><a href="#range-1987-1987">1987 chart</a> · On Black Monday the Dow fell 22.61% in one day. It still finished the year ${num(100*delta(1987,1987))}% higher, at ${num(end(1987))}.</p>
    <p><a href="#range-2019-2019">2019 chart</a> · After a ${num(-100*delta(2018,2018))}% loss in 2018, the Dow rose from ${num(end(2018))} to ${num(end(2019))} in 2019, a gain of ${num(100*delta(2019,2019))}%.</p>
    <p>Pick a year to see its chart and story. Returns start at the previous year’s final close. ${y} includes data through ${date(last.d)}.</p>
    <table aria-label="Selected periods with closing levels and returns"><thead><tr><th scope="col">Period</th><th scope="col">Start</th><th scope="col">End</th><th scope="col">Return</th></tr></thead><tbody>${yearsWanted.map(([a,b=a])=>`<tr><th scope="row"><a href="#range-${a}-${b}">${a===b?a:a+'–'+b}${b===y?' YTD':''}</a></th><td>${num(end(a-1))}</td><td>${num(end(b))}</td><td class="${tone(delta(a,b))}">${pct(delta(a,b))}</td></tr>`).join('')}</tbody></table></details>
    <details class="hx-details" id="dow-scope"><summary>How much of the U.S. stock market does the Dow cover?</summary>
      <p>The <a href="https://www.spglobal.com/spdji/en/landing/investment-themes/the-dow/">Dow Jones Industrial Average</a> is a price-weighted index of 30 companies. A stock with a higher share price has more influence. For a broader view, compare the <a href="https://tradingninvestment.com/sp-500-returns/">S&amp;P 500</a> and the <a href="https://tradingninvestment.com/nasdaq-historical-annual-returns/">Nasdaq Composite</a>.</p>
      <p><a href="#all-stories">Explore seven eras of stock market history</a> or <a href="#decade">find historical events on the chart</a>.</p>
    </details>
    <details class="hx-details" id="dow-other"><summary>Where can I find Dow futures or Dogs of the Dow returns?</summary>
      <p><strong>Dow futures.</strong> Use <a href="https://www.cmegroup.com/markets/equities/dow-jones/e-mini-dow/settlements">CME’s E-mini Dow settlements</a>. Choose a trade date and check the contract month. Futures settlements can differ from the cash index close.</p>
      <p><strong>Dogs of the Dow.</strong> This dividend strategy holds a subset of Dow stocks. Its <a href="https://www.dogsofthedow.com/dogyrs.htm">historical total returns</a> include reinvested dividends, unlike the price series above.</p>
      <p><strong>Comparing data vendors.</strong> When checking <a href="https://www.moneycontrol.com/live-index/dowjones/">Moneycontrol’s Dow quote</a>, match the U.S. trading date and the closing level. A live quote can change throughout the session.</p>
    </details>
    <div class="hx-source"><a href="#story-2001">See the financial crisis story ↑</a> · <a href="#interactive-dow">Back to the main chart ↑</a></div>
  </section>`
  return quote+records+returns+snapshots
}

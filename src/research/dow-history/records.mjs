import cpiData from '../../data/charts/dowReturnAdjustments.json' with {type:'json'}

const base='/100-years-dow-jones-industrial-average-djia-events-history-chart/'
const fmt=new Intl.NumberFormat('en-US',{minimumFractionDigits:2, maximumFractionDigits:2}).format
const whole=n=>Math.round(n).toLocaleString('en-US')
const day=86400000
const iso=d=>new Date(d*day).toISOString().slice(0,10)
const when=d=>new Date(d*day).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const sign=n=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n))
const stamp=p=>'<time datetime="'+p.date+'">'+when(p.d)+'</time>'
const link=p=>'<a href="'+base+'#range-'+p.year+'-'+p.year+'">'+stamp(p)+'</a>'
const table=(name,titles,body)=>`<div class="dt-scroll" tabindex="0" role="region" aria-label="${name}"><table><thead><tr>${titles.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${body.join('')}</tbody></table></div>`
const extreme=(rows,key,dir)=>rows.reduce((best,p)=>dir*(p[key]-best[key])>1e-9?p:best)
const pct=n=>sign(100*n)+'%'
export function observations(data){
  return data.map(([d,v],i)=>{
    const date=iso(d), prior=i?data[i-1][1]:v
    return {d,v,date,year:+date.slice(0,4),pt:(Math.round(v*100)-Math.round(prior*100))/100,r:v/prior-1}
  })
}

// Count declines once until full recovery. A second view resets at each
// 10% reversal to expose secondary declines inside long recoveries.
export function declines(rows,local=false){
  const out=[]
  let peak=rows[0],low=peak,falling=false
  const save=()=>{
    const recovered=rows.find(p=>p.d>low.d && p.v>=peak.v)
    out.push({peak,low,recovered,loss:low.v/peak.v-1,bear:Math.round(low.v*100)*5<=Math.round(peak.v*100)*4})
  }
  for(const p of rows.slice(1)){
    if(!falling){
      if(p.v>=peak.v)peak=low=p
      else if(Math.round(p.v*100)*10<=Math.round(peak.v*100)*9){low=p;falling=true}
    }else if(p.v<low.v)low=p
    else if(local?Math.round(p.v*100)*10>=Math.round(low.v*100)*11:p.v>=peak.v){
      save()
      peak=low=p
      falling=false
    }
  }
  if(falling)save()
  return out
}

export function records(data){
  const all=observations(data), rows=all.slice(1), last=rows.at(-1)
  const high=extreme(rows,'v',1), periods=declines(rows)
  const crash=periods.find(p=>p.peak.date==='1929-09-03')
  if(!crash?.recovered)throw Error('Missing Dow recovery in 1954')
  const {peak,low,recovered,loss}=crash
  const answer=`The Dow closed at <strong>${fmt(last.v)}</strong> on ${stamp(last)}. Its record close was <strong>${fmt(high.v)}</strong> on ${stamp(high)}. The Dow fell <strong>${fmt(-100*loss)}%</strong> from ${peak.year} to ${low.year}. It regained its ${peak.year} high on ${stamp(recovered)}, after <strong>${recovered.year-peak.year} years</strong>.`
  const leaders=[['Largest point loss','pt',-1],['Largest point gain','pt',1],['Largest percentage loss','r',-1],['Largest percentage gain','r',1]]
  const moves=leaders.map(([name,key,dir])=>{
    const p=extreme(rows,key,dir)
    return `<tr><th scope="row">${name}</th><td><a href="#range-${p.year}-${p.year}">${stamp(p)}</a></td><td class="dt-${dir<0?'down':'up'}">${sign(p.pt)}</td><td class="dt-${dir<0?'down':'up'}">${pct(p.r)}</td><td>${fmt(p.v)}</td></tr>`
  })
  const dates=`<section id="daily-moves" class="dt-section"><h2>Record one-day moves</h2>
    <p>${rows[0].year}–${last.year} · Changes from the previous close. Select a date to see the year on the chart.</p>
    ${table('One-day Dow records',['Record','Date','Points','Change','Close'],moves)}
    <p class="dt-note">Compare percentages to see the impact across eras. <a href="#dow-market-records">Records by era →</a></p></section>`
  return {answer,dates,periods,rows,last}
}
export function milestones(rows){
  const result=[]
  for(let threshold=1000;;threshold+=1000){
    const first=rows.find(p=>p.v>threshold)
    if(!first)break
    result.push({threshold,first})
  }
  return result
}
const measure=`<p>Each year’s price return divides the final close by the previous year’s final close, then subtracts one. Highs and lows use closes. For a partial year, the table stops on the last date shown. Daily moves use consecutive sessions. Recovery time counts calendar days from the peak to the first close back at or above it.</p>`
const sources=`<h3>Where the numbers come from</h3>
  <p><strong>Dow closes.</strong> The daily observations before 1992 come from the <a href="https://finance.yahoo.com/quote/%5EDJI/history/">Yahoo Finance (^DJI)</a> download Kamal Khondkar saved in 2016 for the original TradingNInvestment article. TNI preserved that series in its archive. Later observations include updates from Yahoo Finance. <a href="https://fred.stlouisfed.org/series/DJIA">FRED’s DJIA series</a> offers a separate check on recent closes.</p>
  <p><strong>Historical corrections.</strong> Where the archive repeated the previous quote at year-end, we used <a href="https://www.spglobal.com/spdji/zh/documents/research/spdji-the-dow-turns-120.pdf#page=14">S&amp;P Dow Jones Indices’ yearly closes</a> for 1921 (81.10), 1922 (98.73), 1925 (156.66) and 1927 (202.40).</p>
  <p><strong>Index definitions.</strong> The <a href="https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/">Dow</a> is price weighted. Add the 30 share prices and divide by the Dow divisor. S&amp;P Dow Jones Indices adjusts the divisor after events such as stock splits and constituent changes to keep the index continuous. The <a href="https://www.spglobal.com/spdji/en/research-insights/index-literacy/the-sp-500-and-the-dow/">S&amp;P 500</a> weights companies by float-adjusted market value. Its closing prices here come from <a href="https://finance.yahoo.com/quote/%5EGSPC/history/">Yahoo Finance (^GSPC)</a>.</p>
  <p><strong>Purchasing power.</strong> We use December readings of the <a href="https://data.bls.gov/timeseries/CUUR0000SA0">BLS Consumer Price Index for All Urban Consumers</a> (U.S. city average, all items, unadjusted). The historical <a href="https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202412.pdf">monthly CPI table</a> includes the 1920 baseline. Only illustrations explicitly marked as reinvesting dividends include them. Their source notes appear in each story.</p>
  <p><strong>Historical context.</strong> See the <a href="https://www.federalreservehistory.org/essays/stock-market-crash-of-1929">Federal Reserve history of the 1929 crash</a>, the <a href="https://www.federalreserve.gov/newsevents/pressreleases/monetary20151216a.htm">December 2015 rate decision</a> and the <a href="https://www.spglobal.com/spdji/en/landing/investment-themes/the-dow-milestones/">index provider’s milestone history</a>.</p>`
export const sourceBlock=`<section id="dow-sources" class="dt-source">${sources}<a href="${base}methodology/">Full calculation methods and definitions →</a></section>`

const drawdownGuide=`<p>A correction is a drop of at least 10% but less than 20% from a closing peak. A bear market is a drop of at least 20%. Each decline appears once at its deepest loss. An unrecovered decline may deepen or change categories.</p>`
function downTable(periods){
  return table('Dow drawdowns and recoveries',['Peak','Low','Loss','Type','Recovered','Days from peak'],periods.slice().reverse().map(({peak,low,loss,bear,recovered})=>
    `<tr><th scope="row">${link(peak)}</th><td>${link(low)}</td><td class="dt-down">${pct(loss)}</td><td>${bear?'Bear market':'Correction'}</td><td>${recovered?stamp(recovered):'Unrecovered'}</td><td>${recovered?whole(recovered.d-peak.d):'—'}</td></tr>`))
}
function legend(name,v,color){return `<span><i style="background:${color}"></i>${name} <b>$${whole(v)}</b></span>`}
function trend(rows,left,right,subtitle){
  const first=rows[0],last=rows.at(-1),values=rows.flatMap(o=>[o.a,o.b])
  const lo=Math.floor(Math.log10(Math.min(...values))),hi=Math.ceil(Math.log10(Math.max(...values)))
  const x=y=>Math.round(64+584*(y-first.year)/(last.year-first.year))
  const Y=v=>(209-193*(Math.log10(v)-lo)/(hi-lo)).toFixed(1)
  const path=k=>rows.map(o=>x(o.year)+','+Y(o[k])).join(' ')
  const labels=Array.from({length:hi-lo+1},(_,i)=>10**(i+lo))
  const dates=Array.from({length:5},(_,i)=>Math.round(first.year+i*(last.year-first.year)/4))
  return `<figure class="dt-plot"><figcaption>${legend(left,last.a,'#006952')}${legend(right,last.b,'#2c58a1')}</figcaption>
    <svg role="img" viewBox="0 0 680 246" aria-label="${left} and ${right} from ${first.year} to ${last.year}. ${subtitle}">
    ${labels.map(n=>`<path d="M64 ${Y(n)}H648" stroke="#cfdde4"/><text x="56" y="${Y(n)}" text-anchor="end" dy="5">$${n>=1e6?n/1e6+'m':n>=1000?n/1000+'k':n}</text>`).join('')}
    ${dates.map(y=>`<text x="${x(y)}" y="234" text-anchor="middle">${y}</text>`).join('')}
    <polyline points="${path('a')}" stroke="#006952" stroke-width="3.4" fill="none"/>
    <polyline points="${path('b')}" stroke="#2c58a1" stroke-width="3.4" stroke-dasharray="8 3" fill="none"/></svg>
    <p class="dt-note">${subtitle} Year-end closes on a logarithmic scale. Equal vertical steps represent equal percentage changes.</p></figure>`
}
export function annualSeries(data,spCsv){
  const cpi=new Map([[1920,cpiData.baseCpi],...cpiData.years.map(o=>[o.year,o.cpi])])
  const sp=new Map()
  for(const line of spCsv.trim().split(/\r?\n/).slice(1)){
    const fields=line.split(',')
    sp.set(+fields[0].slice(0,4),{date:fields[0],v:+fields[4]})
  }
  const ends=new Map(observations(data).map(p=>[p.year,p]))
  const latest=ends.get([...ends.keys()].at(-1))
  const dec31 = new Date(Date.UTC(latest.year,11,31))
  const lastSession = dec31.getTime()/day - (dec31.getUTCDay()===0?2:dec31.getUTCDay()===6?1:0)
  const annual=[...ends.values()].filter(p=>p.year>=1920 && (p.year<latest.year||p.d>=lastSession))
  const real=[],compare=[]
  for(const p of annual){
    const year=p.year
    const a=10000*p.v/ends.get(1920).v
    if(cpi.has(year)&&year<=+cpiData.throughMonth.slice(0,4)-(cpiData.throughMonth.endsWith('-12')?0:1)){
      real.push({year,a,b:a*cpi.get(1920)/cpi.get(year)})
    }
    if(year>=1957&&sp.get(year)?.date===p.date){
      compare.push({year,a:10000*p.v/ends.get(1957).v,b:10000*sp.get(year).v/sp.get(1957).v})
    }
  }
  return {real,compare}
}
export function analysis(data,spCsv){
  const {real,compare}=annualSeries(data,spCsv)
  const {dates,periods,last}=records(data)
  const recent=periods.at(-1)
  return dates+`<section class="dt-section dt-extra" aria-label="More historical comparisons">
  <details id="dow-drawdowns"><summary>Dow corrections and bear markets since 1920</summary>
    ${drawdownGuide}<p>${periods.length} declines of at least 10% from running closing highs through ${stamp(last)}. The latest reached ${pct(recent.loss)} on ${stamp(recent.low)}. A full recovery ends each episode.</p>
    ${downTable(periods)}
    <a href="${base}corrections/">See all declines including rallies and pullbacks within longer bear markets →</a>
  </details>
  <details id="dow-real"><summary>Dow Jones adjusted for inflation, 1920–${real.at(-1).year}</summary>
    <p>The dashed line shows how much the ending balance could buy in 1920 dollars.</p>
    ${trend(real,'Nominal','In 1920 dollars','Price only, excluding dividends. Both lines begin at $10,000.')}
    <a href="${base}methodology/#real">How the CPI adjustment works →</a>
  </details>
  <details id="dow-sp500"><summary>Dow vs. S&amp;P 500, 1957–${compare.at(-1).year}</summary>
    <p>Start both indexes at $10,000 at the end of 1957, the S&amp;P 500’s launch year. The chart stops at their last shared calendar year-end.</p>
    ${trend(compare,'Dow','S&amp;P 500','Both series exclude dividends, fees and taxes.')}
    <a href="/sp-500-returns/">Explore annual S&amp;P 500 returns →</a>
  </details></section>`
}
export function guides(data,archive){
  const {rows,last,periods}=records(data)
  const levels=milestones(rows)
  const pages=[
    ['original-2016','Original 2016 snapshot','This snapshot preserves the original article word for word. The figures and rankings reflect the 2016 edition.',
      '<p id="era-1920"><a href="'+base+'#era-1920">Open the interactive 1920–1940 chart</a> · <a href="'+base+'#daily-moves">Current one-day records</a></p>'+archive],
    ['methodology','Dow Jones historical data methodology','How TradingNInvestment calculates Dow returns, inflation adjustments, record moves and recovery times.',
    `<h2>Prices and returns</h2>${measure}<p>The chart starts in January 1920. The final December 1919 close is the base for 1920 returns. Each era starts with the last close of the preceding year so no daily move belongs to two eras. Daily records rank changes by points and percentages separately, before rounding. Ties go to the earliest date.</p>
    <h2>Drawdowns</h2>${drawdownGuide}<p>Divide each close by the highest prior close and subtract one. An episode ends when the index first regains the prior high. A separate reversal table captures smaller swings before a full recovery. <a href="${base}corrections/">View both tables</a>.</p>
    <h2 id="real">Inflation and dividends</h2><p>Multiply the nominal balance by the starting December CPI and divide by the ending December CPI. The starting reading for December 1920 is 19.4. The chart stops at the last complete December with both inputs. The comparison with the S&amp;P 500 uses the last shared close of each full year from 1957. It excludes dividends and inflation.</p>
    <p>The long-run charts track index levels. For dividend illustrations we compound the annual total returns from the benchmark series cited in the relevant story. The 1961–1980 illustration deflates the balance with reinvested dividends to 1960 dollars.</p>${sources}`],
    ['milestones','Dow Jones closing milestones','Every first Dow close above a multiple of 1,000, with dates, closing levels and the time between milestones.',
    `<p>The first close above a threshold may come after the first intraday crossing. A single close can pass several thresholds.</p>${table('First closes above milestones',['First above','Date','Closing level','Days since prior mark'],levels.map(({threshold,first},i)=>`<tr><th scope="row">${whole(threshold)}</th><td>${link(first)}</td><td>${fmt(first.v)}</td><td>${i?whole(first.d-levels[i-1].first.d):'—'}</td></tr>`))}`],
    ['corrections','Dow Jones corrections and bear markets since 1920','Compare Dow declines of at least 10%, their lows and their recovery dates using daily closing levels.',
    `${drawdownGuide}<h2>From a running closing high</h2><p>The table starts with the first close in 1920. Each episode runs to recovery. A rally within a decline does not reset the peak.</p>${downTable(periods)}
    <h2>All 10% swings, including declines during a recovery</h2><p>Here a rebound of 10% from a low starts a new upswing. A subsequent fall of at least 10% from that upswing’s high counts as a separate decline. It may occur before the previous high is recovered. Recovery dates still refer to the peak in each row. The two tables overlap, so their counts should not be added.</p>${downTable(declines(rows,true))}`]
  ]
  return new Map(pages.map(([slug,title,description,body])=>[slug,`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | TradingNInvestment</title><meta name="description" content="${description}"><link rel="canonical" href="https://tradingninvestment.com${base}${slug}/"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="../study.css"></head>
<body><div class="dt-guide"><nav aria-label="Breadcrumb"><a href="/">TradingNInvestment</a> / <a href="${base}">Dow 100-year chart</a></nav>
<main><h1>${title}</h1><p>${description}</p><p class="dt-note">Kamal Khondkar · ${slug==='original-2016'?'Historical edition':'Data through '+stamp(last)}</p>${body}</main>
<footer><a href="${base}">← Dow Jones 100-year chart</a> · <a href="${base}methodology/">Sources and methodology</a> · <a href="${base}milestones/">Milestones</a> · <a href="${base}corrections/">Corrections</a></footer></div></body></html>`]))
}

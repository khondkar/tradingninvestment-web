import fs from 'node:fs'
import path from 'node:path'
import {renderSignals} from './bearish-art.mjs'

const labels=['TNI Core','AAII survey','CNN rule']
const percent=({higher,weeks})=>(100*higher/weeks).toFixed(1)+'%'
function tally(rows){
  const higher=rows.filter(r=>r.higher).length
  return {weeks:rows.length,higher,lower:rows.length-higher}
}
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)

// This is a frozen, matched study. Check the individual weeks against the separately
// published six-month aggregates before rendering any chart or download.
export function readSignals(csv,scores){
  const [header,...lines]=csv.trim().split(/\r?\n/)
  if(header!=='Weekly report,TNI and CNN cutoff,S&P 500 start date,TNI Core direction,AAII direction,CNN rule direction,6 months decision date,6 months outcome')
    throw Error('Unexpected six-month study columns')
  let previous=''
  const rows=lines.map(line=>{
    const [report,cutoff,start,tni,aaii,cnn,end,outcome,...extra]=line.split(',')
    const calls=[tni,aaii,cnn]
    if(extra.length || ![report,cutoff,start,end].every(validDate) || previous>=report || cutoff>=report || start<report ||
        ![...calls,outcome].every(s=>['Up','Down'].includes(s))) throw Error('Invalid six-month observation '+report)
    const anniversary=new Date(report)
    anniversary.setUTCMonth(anniversary.getUTCMonth()+6,1)
    const lastDay=new Date(Date.UTC(anniversary.getUTCFullYear(),anniversary.getUTCMonth()+1,0))
    anniversary.setUTCDate(Math.min(new Date(report).getUTCDate(),lastDay.getUTCDate()))
    const lag=Date.parse(end)-anniversary.getTime()
    if(lag<0 || lag>4*86400000 || Date.parse(start)-Date.parse(report)>4*86400000)
      throw Error('Unexpected six-month dates for '+report)
    previous=report
    return {report,cutoff,start,end,calls,higher:outcome==='Up',line}
  })
  const all=tally(rows)
  if(rows[0]?.report!=='2021-02-04'||rows.at(-1).report!=='2026-03-26'||rows.at(-1).end!=='2026-09-28')
    throw Error('Unexpected six-month study dates')
  const signals=labels.map((name,i)=>{
    const counts=tally(rows.filter(r=>r.calls[i]==='Down'))
    const score=scores[i]
    if(!score || +score[4]!==all.weeks || +score[13]!==all.higher || +score[10]!==counts.weeks || +score[11]!==counts.lower)
      throw Error('Six-month chart mismatch for '+name)
    return {name,...counts}
  })
  const matched=rows.filter(r=>r.calls.every(s=>s==='Down'))
  const agreement=tally(matched)
  const groups=[...new Set(matched.map(r=>r.report.slice(0,4)))].map(year=>({
    year,rows:matched.filter(r=>r.report.startsWith(year))
  }))
  const byReportYear=groups.map(({year,rows})=>({year,...tally(rows)}))
  const declineYears=byReportYear.filter(t=>t.lower)
  if(declineYears.length!==1 || agreement.weeks!==32 || agreement.higher!==21)
    throw Error('Review the all-bearish narrative against the weekly observations')
  return {header,rows,matched,signals,all,groups,agreement,byReportYear,declineYear:declineYears[0].year}
}

export function bearishStudy(dir,base,scores){
  const csv=fs.readFileSync(new URL('../../public/stock-market-today/market-sentiment/bearish-signals.csv',import.meta.url),'utf8')
  const data=readSignals(csv,scores)
  const {header,rows,matched,signals,all,agreement:a,byReportYear,declineYear}=data
  const files=['bearish-signals.csv','all-three-bearish.csv']
  for(const [i,subset] of [rows,matched].entries())
    fs.writeFileSync(path.join(dir,files[i]),[header,...subset.map(r=>r.line),''].join('\r\n'))
  const measure='S&P 500 price direction six calendar months after each report. Negative spreads and CNN fear count as bearish. Matched weeks overlap and the signals are related.'
  const summary={url:base+'#bearish-signals',measure,all,signals,agreement:a,byReportYear,
    csv:base+files[0],agreementCsv:base+files[1]}
  const alt=`Six months after a bearish reading, the S&amp;P 500 rose in ${signals.map(s=>s.higher+' of '+s.weeks+' weeks for '+s.name).join(', ')}. When all three were bearish, it rose in ${a.higher} of ${a.weeks} weeks (${percent(a)}), compared with ${all.higher} of ${all.weeks} overall (${percent(all)}). All ${a.lower} declines followed ${declineYear} reports.`
  const title='How often did stocks rise after a bearish signal?'
  const html=`<details id="bearish-study" class="research-item">
    <summary>Bearish signals · What happened six months later?</summary>
    <section id="bearish-signals" aria-labelledby="bearish-heading">
    <h2 id="bearish-heading" class="bs-sr">${title}</h2>
    <div class="bs-art" role="img" aria-label="${alt}">
      ${renderSignals(data,false,title)}
      ${renderSignals(data,true,title)}
    </div>
    <details class="bs-study"><summary>${a.weeks} weeks &amp; method</summary>
      <p>The S&amp;P 500 finished higher ${percent(a)} of the time, versus ${percent(all)} across all ${all.weeks} weeks. The ${a.weeks} weeks are part of that larger sample. Each row compares index closing prices and excludes dividends.</p>
      <p>TradingNInvestment counted a negative bull–bear spread for TNI Core and AAII, and Fear or Extreme Fear for CNN, as bearish. Core estimates the AAII survey spread. We excluded 44 neutral CNN weeks from all three samples.</p>
      <p>We compared the first S&amp;P 500 close on or after each report with the first close on or after its six-month anniversary. The last outcome was September 28, 2026. Each ring counts only that signal’s bearish weeks. Weeks can appear in several rings, and the six-month periods overlap. These historical frequencies do not establish a trading advantage.</p>
      <p><a href="#match-method">Study method and sources</a> · <a href="sentiment-summary.json">Results (JSON)</a></p>
      <table><caption>Six-month outcomes by AAII report date</caption>
        <thead><tr><th scope="col">Report</th><th scope="col">First close</th><th scope="col">End date</th><th scope="col">S&amp;P 500</th></tr></thead>
        <tbody>${matched.map(r=>`<tr id="bearish-${r.report}"><th scope="row">${r.report}</th><td>${r.start}</td><td>${r.end}</td><td class="${r.higher?'bs-up':'bs-down'}">${r.higher?'Higher':'Lower'}</td></tr>`).join('')}</tbody></table>
      <a href="${files[1]}" download>Download these ${a.weeks} weeks (CSV)</a>
    </details>
    <div class="bs-actions"><a href="${files[0]}" download>All ${all.weeks} weeks (CSV)</a></div>
    </section>
  </details>`
  return {summary,html}
}

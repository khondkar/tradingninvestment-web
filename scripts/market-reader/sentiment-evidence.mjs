import fs from 'node:fs'
import path from 'node:path'
import {bearishStudy} from './bearish-signals.mjs'

const base='https://tradingninvestment.com/stock-market-today/market-sentiment/'
const windows=[['21d','21 sessions'],['63d','63 sessions'],['126d','126 sessions'],['6m','6 months']]
const sources=['TNI Core','AAII survey spread','CNN greed up / fear down (assumed)']

// Score only the public historical outputs. Keep this separate from index returns.
export function surveyReview(dir){
  const script=fs.readFileSync(path.join(dir,'report-2026-12-23.js'),'utf8')
  const {surveys}=JSON.parse(script.slice(script.indexOf('{"cards"'),script.lastIndexOf('}')+1))
  for(const [i,w] of surveys.entries()){
    const {week,report,cutoff,Bullish,Neutral,Bearish,actual,market,prior}=w
    if(![Bullish,Neutral,Bearish,actual,market,prior].every(Number.isFinite)
        || [Bullish,Neutral,Bearish].some(p=>p<0||p>100)
        || Math.abs(Bullish+Neutral+Bearish-100)>.15 || Math.abs(Bullish-Bearish-actual)>.0001
        || Math.abs(prior)>100 || Math.abs(market)>100
        || !(Date.parse(cutoff)<Date.parse(week) && Date.parse(week)<=Date.parse(report))
        || (i && !(surveys[i-1].week<week && surveys[i-1].report<cutoff))){
      throw Error('Inconsistent dated survey observations at '+week)
    }
  }
  function score(rows){
    const decisive=rows.filter(w=>w.actual!==0)
    const switches=decisive.filter(w=>w.actual*w.prior<0)
    const mean=values=>Number((values.reduce((n,x)=>n+x,0)/values.length).toFixed(2))
    const summarize=key=>({
      correct:decisive.filter(w=>w[key]*w.actual>0).length,
      meanAbsoluteErrorPoints:mean(rows.map(w=>Math.abs(w[key]-w.actual))),
      meanSignedErrorPoints:mean(rows.map(w=>w[key]-w.actual)),
    })
    return {firstWeek:rows[0].week,lastWeek:rows.at(-1).week,reports:rows.length,decisive:decisive.length,
      switches:switches.length,coreSwitchesCaught:switches.filter(w=>w.actual*w.market>0).length,
      core:summarize('market'),repeatPrevious:summarize('prior')}
  }
  const initial=surveys.filter(w=>w.week<='2026-03-26'),later=surveys.filter(w=>w.week>='2026-08-05')
  if(initial.length!==532 || later.length!==21 || initial.length+later.length!==surveys.length)
    throw Error('Survey coverage changed. Revalidate study periods and historical displays.')
  return {target:'Weekly AAII bullish share minus bearish share, in percentage points',
    method:'Retrospective. Side accuracy excludes tied survey results. A zero estimate misses a decisive result. Mean errors use all reports. Signed error is estimate minus survey.',
    limitations:'Historical estimates use earlier closes. Intraday estimates have no verified prospective score. The two samples have a gap. Release times were not verified for every report.',
    archive:score(initial),followUp:score(later)}
}

export function reviewNote(review){
  const a=review.archive,b=review.followUp
  const rate=(x,n)=>(100*x/n).toFixed(1)+'%'
  const result=(row,key)=>row[key].correct+' of '+row.decisive+' ('+rate(row[key].correct,row.decisive)+')'
  return `<div id="survey-review">
    <p><strong>How often did Core match the survey leader?</strong> ${result(a,'core')} from January 2016 through March 2026. Repeating the prior survey matched ${result(a,'repeatPrevious')}.</p>
    <details><summary>Survey errors and follow-up</summary>
      <p>Across ${a.reports} reports, Core missed the spread by ${a.core.meanAbsoluteErrorPoints} points on average in absolute terms, versus ${a.repeatPrevious.meanAbsoluteErrorPoints} for the prior survey. Core leaned ${Math.abs(a.core.meanSignedErrorPoints)} points too ${a.core.meanSignedErrorPoints>=0?'bullish':'bearish'} on average. It caught ${a.coreSwitchesCaught} of ${a.switches} changes in the leading side.</p>
      <p>In a separate August–December 2026 sample, Core matched ${result(b,'core')}. The prior survey matched ${result(b,'repeatPrevious')}. The intervening weeks are missing.</p>
      <p>These tests use historical closes before each report. They exclude ties from leadership scores. Intraday estimates have no verified live track record. <a href="#report-archive">Check weekly results</a></p>
      <p>The 532 reports in the original test matched <a href="https://www.aaii.com/files/surveys/sentiment.xls">AAII’s workbook</a> within rounding. The August–December check uses figures rounded to one decimal place.</p>
    </details>
  </div>`
}

// Aggregate the public results only. Reject drift between the CSV, chart and citation table.
export function studyEvidence(dir,html,reading,market,review){
  const rows=fs.readFileSync(path.join(dir,'sentiment-results.csv'),'utf8').trim().split(/\r?\n/).slice(1)
    .map(line=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(field=>field.replace(/^"|"$/g,'')))
  if(rows.length!==sources.length*windows.length)throw Error('Unexpected sentiment result count')
  for(const row of rows){
    const [n,hits,,bull,correctBull,,bear,correctBear,,up]=row.slice(4).map(Number)
    const valid=[n,hits,bull,correctBull,bear,correctBear,up].every(k=>Number.isInteger(k)&&k>=0&&k<=n)
    const pct=(x,d)=>(100*x/d).toFixed(1)+'%'
    if(!valid || !n || n!==224 || row.length!==14 || row[0]!=='2021-02-02'||row[1]!=='2026-03-24'
      || correctBull>bull || correctBear>bear || up!==correctBull+bear-correctBear
      || row[6]!==pct(hits,n) || row[9]!==pct(correctBull,bull) || row[12]!==pct(correctBear,bear))
      throw Error('Invalid sentiment score or denominator for '+row[2])
  }
  const records=windows.map(([key,label])=>{
    const group=sources.map(name=>rows.find(r=>r[2]===name&&r[3].startsWith(label+',')))
    const [first]=group
    if(group.some(r=>!r||r[3]!==first[3]||r[4]!==first[4]||r[13]!==first[13]||+r[5]!==+r[8]+ +r[11]||+r[4]!==+r[7]+ +r[10]))throw Error('Inconsistent sentiment results for '+label)
    const [tni,aaii,cnnRule]=group.map(r=>Number(r[5]))
    return {key,label,rule:first[3],trials:+first[4],tni,aaii,cnnRule,alwaysUp:+first[13]}
  })
  for(const [i,field] of ['tni','aaii','cnnRule','alwaysUp'].entries()){
    const counts=records.map(r=>r[field])
    const expected=[counts.reduce((a,b)=>a+b,0),...counts].join(',')
    if(!html.includes((i===3?'data-up':'data-scores')+'="'+expected+'"'))throw Error('Sentiment chart mismatch for '+field)
  }
  const total=records.reduce((sum,row)=>sum+row.trials,0)
  const pooled=Object.fromEntries(['tni','aaii','cnnRule','alwaysUp'].map(field=>[field,records.reduce((sum,row)=>sum+row[field],0)]))
  const rate=n=>(100*n/total).toFixed(1)+'%'
  const bearish=bearishStudy(dir,base,sources.map(name=>rows.find(r=>r[2]===name&&r[3].startsWith('6 months,'))))
  const summary={
    url:base,author:'Kamal Khondkar',publisher:'TradingNInvestment',
    surveyValidation:review??surveyReview(dir),
    readingType:reading.session,
    benchmarkPrices:market.benchmarks,
    liveMarketFeed:'https://quant-ai-agent.onrender.com/market/today',
    refreshDueAt:reading.refreshDueAt??null,
    outlookChange:reading.previous?{
      previousObservedAt:reading.previous.observedAt,
      previousEstimatePoints:reading.previous.core,
      changePoints:Number((reading.core-reading.previous.core).toFixed(2))
    }:null,
    outlook:{observedAt:reading.observedAt,votingEnds:reading.weekEnding,estimatedBullMinusBearPoints:reading.core},
    breadth:{observedAt:market.stamp,session:market.phase,advancing:market.up,declining:market.down,flat:market.flat,quoted:market.n},
    study:{firstReport:'2021-02-04',lastReport:'2026-03-26',lastOutcome:'2026-09-28',
      measure:'Separate S&P 500 price direction study. 224 distinct report weeks scored four times. The 896 outcomes overlap. CNN rule defined by TNI. 44 neutral CNN weeks excluded.',
      interpretation:'Always predicting a rise was more accurate than Core in each window. Scores are retrospective and do not measure survey accuracy or establish a forecasting advantage.',
      overall:{trials:total,...pooled,url:base+'?horizon=overall#sentiment-results'},
      method:base+'#match-method',csv:base+'sentiment-results.csv',
      bearishSignals:bearish.summary,
      windows:records.map(r=>({...r,url:base+'?horizon='+r.key+'#sentiment-results'}))}
  }
  fs.writeFileSync(path.join(dir,'sentiment-summary.json'),JSON.stringify(summary,null,2)+'\n')
  // A single calendar day can cover several observations. The dial and panel
  // carry the individual Eastern times, including intraday updates.
  const days=new Set()
  const cutoff=stamp=>{
    const day=stamp.slice(0,10)
    if(days.has(day))return day
    days.add(day)
    return `<time data-tni-cutoff datetime="${day}">${day}</time>`
  }
  const citation=`<!-- evidence:start --><details class="research-item" id="study-data"><summary>Cite this study and get the data</summary>
    <div class="citation-body">
      <p>Kamal Khondkar, TradingNInvestment. <a href="#sentiment-results">TNI Core vs. the AAII Investor Sentiment Survey and CNN Fear &amp; Greed Index</a>. Weekly reports from February 4, 2021 through March 26, 2026.</p>
      <p>Data in this edition · TNI Core ${cutoff(reading.observedAt)}${reading.previous?' · Previous estimate '+cutoff(reading.previous.observedAt):''} · Market breadth ${cutoff(new Date(market.stamp).toLocaleDateString('sv-SE',{timeZone:'America/New_York'}))}.</p>
      <p>Direction study · Last survey ${cutoff(summary.study.lastReport)} · Last market outcome ${cutoff(summary.study.lastOutcome)}.</p>
      <p id="accuracy-calculation">Each signal made ${total} calls across ${records[0].trials} weeks and four time frames. TNI Core got ${pooled.tni} right (${rate(pooled.tni)}). AAII got ${pooled.aaii} right (${rate(pooled.aaii)}), and TNI’s CNN rule got ${pooled.cnnRule} right (${rate(pooled.cnnRule)}). Always predicting a rise got ${pooled.alwaysUp} right (${rate(pooled.alwaysUp)}).</p>
      <table>
        <caption>Correct S&amp;P 500 direction calls out of ${records[0].trials} per period</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">TNI Core</th><th scope="col">AAII</th><th scope="col">CNN rule</th><th scope="col">Always up</th></tr></thead>
        <tbody>${records.map(r=>`<tr id="correct-${r.key}"><th scope="row"><a href="?horizon=${r.key}#sentiment-results">${r.label}</a></th><td>${r.tni}</td><td>${r.aaii}</td><td>${r.cnnRule}</td><td>${r.alwaysUp}</td></tr>`).join('')}</tbody>
      </table>
      <p>Divide the correct calls in a row by ${records[0].trials} to get the accuracy for that period. The <a href="?horizon=overall#sentiment-results">overall score</a> counts all four tests. They cover the same weeks and their time frames overlap.</p>
      <p><a href="sentiment-results.csv" download>Study results (CSV)</a> · <a href="sentiment-summary.json">Edition readings and results (JSON)</a> · <a href="#match-method">Method and sources</a></p>
    </div>
  </details><!-- evidence:end -->`
  return {citation,bearish:bearish.html}
}

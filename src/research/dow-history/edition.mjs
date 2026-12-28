import {records,analysis} from './records.mjs'
import {marketTools} from './tools.mjs'
import {historicalTables} from './historical-tables.mjs'
import {tradingDays} from './trading-days.mjs'
import {dowStress} from './volatility.mjs'
import {depressionStory} from './depression.mjs'
import {addChapterPlots} from './chapters.mjs'
import entries from './charts.json' with { type: 'json' }

function gallery() {
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  const cards=entries.map(({slug,title,period,anchor})=>{
    const titleText=escape(title)
    const link='./charts/dow-'+slug+'.png'
    return '<div><a href="'+link+'" download><img loading="lazy" decoding="async" src="'+link+'" alt="'+escape('Dow Jones · '+period)+' · '+titleText+'"><span>'+titleText+'</span></a><button type="button" data-share-png="'+slug+'" data-print-period="'+escape(period)+'" data-anchor="'+escape(anchor)+'" aria-label="Share '+titleText+'" aria-haspopup="dialog" style="margin-right:14px">Share</button><button type="button" data-embed-png="'+slug+'" data-print-period="'+escape(period)+'" data-anchor="'+escape(anchor)+'" aria-label="Embed '+titleText+'">&lt;/&gt; Embed</button></div>'
  }).join('')
  return '<details id="dow-images" class="lb-fold"><summary>Chart downloads · '+entries.length+' PNGs</summary><div class="print-gallery">'+cards+'</div></details>'
}

// The price series drives the initial HTML as well as the interactive controls.
export function renderStudy(source,spCsv){
  const data=JSON.parse(source.match(/id="sessions">([^<]+)/)[1])
  const stress=dowStress(data)
  const {markup,pair}=tradingDays(data)
  const jump=`<a class="bd-jump" href="#best-days" aria-label="What if you missed the two best days of the last 12 months? Go to the interactive comparison">
      <span class="bd-jump-text">Missed the two best days?<small>Last 12 months</small></span>
      <span class="bd-jump-pair">${pair[0]}<span>→</span>${pair[1]}</span>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3v13m-6-6 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>`
  const replace=(find,value)=>{
    if(!source.includes(find))throw Error('Dow marker missing: '+find)
    source=source.replace(find,()=>value)
  }
  replace('<div class="dow-guide">',marketTools+markup+'<div class="dow-guide">')
  replace('<div id="all-stories"></div>',stress.replay()+'<div id="all-stories"></div>')
  for (const era of stress.eras){
    const start=source.indexOf('id="story-'+era.a+'"')
    const cap=source.indexOf('<div class="story-caption">',start)
    const end=source.indexOf('</div>',cap)+6
    if(start<0||cap<start||end<cap)throw Error('Missing Dow story '+era.a)
    source=source.slice(0,end)+stress.strip(era)+source.slice(end)
  }
  replace('<h3>From $35,547 <span>to $3,844.</span></h3>',depressionStory(data)+'<h3>What if you started in 1920?</h3>')
  source=addChapterPlots(source,data)
  const annual='<details class="fold" id="annual">'
  replace('YTD uses the latest available session.', 'YTD uses the latest available session. <a href="/stock-market-historical-returns/">Explore annual returns and dividend comparisons →</a>')
  const {answer,dates}=records(data)
  replace(annual,historicalTables(data)+(spCsv?analysis(data,spCsv):dates)+annual)
  replace('<dialog id="embed-dialog"',gallery()+'<dialog id="embed-dialog"')
  replace('<summary>Data and methodology</summary>','<summary>Data and methodology</summary>'+tables(source,data,stress.eras))
  // The interactive timeline creates its own headings when it initializes.
  source=source.replace(/<div id="story-(\d+)" class="dow-story"(?: hidden)?>/g,
    (_,key)=>'<div id="story-'+key+'" class="dow-story"><h2 class="static-era">'+eras.get(+key)+'</h2>')
  const [d,v]=data.at(-1)
  const day=iso(d*86400000)
  const snapshot='<figure class="dow-fallback"><img width="1200" height="630" src="/100-years-dow-jones-industrial-average-djia-events-history-chart/dow-price-history.png" alt="Dow Jones Industrial Average price history since 1920, showing the 1929 peak, Depression low and later recoveries"><figcaption>Dow Jones Industrial Average · '+fmt(v)+' points on <time datetime="'+day+'">'+day+'</time>. <a href="#annual">Yearly returns</a> · <a href="#story-1920">1929 crash</a> · <a href="#method">Sources and tables</a></figcaption></figure>'
  return {markup:snapshot+source,jump,answer}
}

// Visible, server-rendered alternatives for readers who do not use the chart controls.
const eras = new Map([
  [1920, '1920–1940 · The 1929 crash and Great Depression'],
  [1941, '1941–1960 · Wartime low and the 1954 recovery'],
  [1961, '1961–1980 · Inflation and the 1973–74 bear market'],
  [1981, '1981–2000 · Black Monday and Dow 10,000'],
  [2001, '2001–2010 · Dot-com bust and financial crisis'],
  [2011, '2011–2020 · The COVID-19 crash and recovery'],
  [2021, '2021–2026 · The 2022 bear market and Dow 50,000']
])
const escapeText = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const iso = ms => new Date(ms).toISOString().slice(0,10)
const fmt = n => n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
function tables(source,data,profiles){
  const close = new Map(data.map(([d,v]) => [iso(d*86400000),v]))
  const rows = profiles.map(({a,worst,points,best})=>{
    const cell=(p,change)=>'<td><b>'+change+'</b><br><time>'+iso(p.ts)+'</time></td>'
    return '<tr><th scope="row"><a href="#story-'+a+'">'+eras.get(a)+'</a></th>'+
      cell(worst,fmt(worst.r)+'%')+cell(points,fmt(points.pt))+cell(best,'+'+fmt(best.r)+'%')+'</tr>'
  }).join('')
  const dates = JSON.parse(source.match(/id="landmarks">([^<]+)/)[1])
  const events = dates.map(({date,title,description})=>{
    const level=close.get(date)
    const when='<time datetime="'+date+'">'+date+'</time>'
    return '<tr><th scope="row">'+when+'</th><td>'+(level?fmt(level):'—')+'</td><td><strong>'+
      escapeText(title)+'</strong><br>'+escapeText(description)+'</td></tr>'
  }).join('')
  return `<details class="dow-data-index" id="dow-market-records">
    <summary>Daily Dow records by era</summary>
    <p>Compare the largest daily declines in percent and points with the biggest one-day rallies. Each change is measured from the previous trading close. Each period starts with the prior December close.</p>
    <div tabindex="0" role="region" aria-label="Daily moves by era"><table>
      <caption>Dow Jones Industrial Average · Single-day price changes</caption>
      <thead><tr><th scope="col">Read the story</th><th scope="col">Largest loss (%)</th><th scope="col">Largest loss (points)</th><th scope="col">Largest gain (%)</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    </details>
    <details class="dow-data-index" id="dow-event-dates">
    <summary>Dow Jones closing levels on historical dates</summary>
    <div tabindex="0" role="region" aria-label="Dow market event dates"><table>
      <caption>Selected market events and closing prices in index points</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">DJIA close</th><th scope="col">Event</th></tr></thead>
      <tbody>${events}</tbody></table></div>
    </details>`
}

import fs from 'node:fs'
import {studyEvidence,reviewNote,surveyReview} from './sentiment-evidence.mjs'
import path from 'node:path'
import {esc, sign} from './reader-shared.mjs'
import {marketReading, marketPanel} from '../../public/stock-market-today/market-sentiment/market-reading.js'

const et='America/New_York'
const label = iso => new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:et})
const dayAt = date => date.toLocaleDateString('sv-SE',{timeZone:et})
const timeAt = date => date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:et})+' ET'

function dial(score) {
  const limit=Math.abs(score)>50?100:50
  const colors=['#b32a50','#cd4261','#df685e','#e29265','#dab483','#b5bba0','#80b7a3','#4ea58f','#20937f','#007e6d','#006353']
  const xy=(t,r)=>[(205-r*Math.cos(t*Math.PI)).toFixed(2),(190-r*Math.sin(t*Math.PI)).toFixed(2)]
  // One path per color keeps the scale small. The marker uses the unrounded spread.
  const bands=colors.map((color,i)=>{
    const a=i/colors.length,b=(i+1)/colors.length
    const arc=`M${xy(a+.003,185)} A185 185 0 0 1 ${xy(b-.003,185)}`
    const dots=[136,146,156,166,176].map(r=>{
      const count=Math.round(Math.PI*r/10/colors.length)
      return Array.from({length:count},(_,j)=>`M${xy(a+(b-a)*(j+.5)/count,r)}h.01`).join('')
    }).join('')
    return `<g stroke="${color}"><path d="${arc}" stroke-width="3.4"/><path d="${dots}" stroke-width="7.1"/></g>`
  }).join('')
  const [x,y]=xy((1+score/limit)/2,156)
  return `<svg role="img" aria-label="Estimated bull minus bear spread of ${sign(score)} percentage points" viewBox="0 0 410 221">
    <g class="outlook-arc" fill="none" stroke-linecap="round">
      ${bands}
      <circle cx="${x}" cy="${y}" r="14" fill="#09263b" stroke="white" stroke-width="4"/>
      <circle cx="${x}" cy="${y}" r="5" fill="white"/>
    </g>
    <g font-size="15" font-weight="670" fill="#3e566c">
      <text x="9" y="216">−${limit}</text><text x="205" y="81" text-anchor="middle">0</text><text x="401" y="216" text-anchor="end">+${limit}</text>
    </g>
  </svg>`
}

export function readingCard(data,now=new Date()){
  const {observedAt,weekEnding,session,core}=data
  const stamp=new Date(observedAt)
  const day=dayAt(stamp)
  const seriesEnd=new Date(weekEnding+'T12:00:00Z')
  const delta=(seriesEnd-new Date(day+'T12:00:00Z'))/86400000
  if(!Number.isFinite(core)||Math.abs(core)>100||!['intraday','close'].includes(session)
      ||!Number.isFinite(+stamp)||stamp>now||seriesEnd.getUTCDay()!==3||delta<0||delta>6
      ||!observedAt.startsWith(day+'T')||seriesEnd.toISOString().slice(0,10)!==weekEnding)
    throw Error('Invalid TNI reading or survey week')
  const side=core>0?'Bullish':core<0?'Bearish':'Neutral'
  const explanation=core===0?'Our model estimates that just as many AAII members expect stocks to rise as expect them to fall over the next six months.':
    `Our model estimates that more AAII members expect stocks to ${core>0?'rise than fall':'fall than rise'} over the next six months.`
  const today=dayAt(now)
  const status=day===today?'Preliminary reading':today>weekEnding?'Past reading':'Last available reading'
  return `<section id="provisionalCard" class="card survey-hero" data-observed="${esc(observedAt)}" data-score="${core}" data-week="${weekEnding}" data-session="${session}">
    <div class="heroGrid">
      <div class="model">
        <h2 class="estimate-title"><span>TNI Core</span> outlook</h2>
        <p class="estimate-caption">Weekly AAII survey estimate</p>
        <div class="gauge">${dial(core)}
        <div class="center"><strong class="num ${core<0?'neg':core>0?'pos':''}"${sign(core).length>5?' data-wide':''}>${sign(core)}<span class="reading-unit"> pts</span></strong><b>${side}</b></div></div>
        <p class="sub"><time datetime="${esc(observedAt)}">${label(day)} · ${timeAt(stamp)}</time></p>
      </div>
      <div class="survey">
        <div id="readingStatus" class="eyebrow">${status}</div>
        <h2>${core===0?'Bulls and bears are tied':(core>0?'Bulls':'Bears')+' lead by <span>'+Math.abs(core).toFixed(2)+' points</span>'}</h2>
        <p class="current-explainer">${explanation} This experimental reading measures investor opinion.</p>
        <details class="outlook-guide">
          <summary>How to read this</summary>
          <p>Subtract the share of investors who expect stocks to fall from the share who expect a rise. For example, 40% bullish and 32% bearish gives a spread of +8 percentage points.</p>
          <p>TNI Core estimates the <a href="#weekly-research">AAII bull–bear spread</a> before the survey results come out. The score measures investor opinion. It doesn’t predict how far stocks will move.</p>
        </details>
      </div>
    </div>
  </section>`
}

export function installReading(root,dist,now=new Date()){
  const feed=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/briefing.json'),'utf8'))
  const market=marketReading(feed,now)
  const reading=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/core-reading.json'),'utf8'))
  const file=path.join(dist,'stock-market-today/market-sentiment/index.html')
  const html=fs.readFileSync(file,'utf8')
  const marker=/<!-- reading:start -->[\s\S]*?<!-- reading:end -->/
  const daily=/<!-- market:start -->[\s\S]*?<!-- market:end -->/
  if(!marker.test(html)||!daily.test(html))throw Error('Missing sentiment reading slot')
  const votingEnd=new Date(reading.weekEnding+'T12:00Z')
  const votingStart=new Date(+votingEnd-6*86400000).toISOString().slice(0,10)
  const review=surveyReview(path.dirname(file))
  const next=html.replace(marker,()=>`<!-- reading:start -->${readingCard(reading,now)}${reviewNote(review)}<!-- reading:end -->`)
    .replace(daily,()=>`<!-- market:start -->${marketPanel(market)}<!-- market:end -->`)
    .replace(/<p id="voting-period">.*?<\/p>/,()=>`<p id="voting-period">AAII members vote from Thursday through Wednesday. The ${label(reading.observedAt.slice(0,10))} TNI estimate covers voting from ${label(votingStart)} through ${label(reading.weekEnding)}. AAII publishes the official result after voting closes.</p>`)
  // Use the most recent data in this document, never the invocation time of a rebuild.
  const modified=new Date(Math.max(Date.parse(market.stamp),Date.parse(reading.observedAt))).toISOString()
  const evidence=studyEvidence(path.dirname(file),next,reading,market,review)
  // Stable targets for citations to dated survey rows. A fragment keeps the
  // entire archive on one canonical page, including for readers without JS.
  const htmlWithStudy=next
    .replace(/<tr><th scope="row">(\d{4}-\d{2}-\d{2})<\/th>(?=<td>\d{4}-\d{2}-\d{2}<\/td>)/g,
      '<tr id="aaii-$1"><th scope="row">$1</th>')
    .replace(/<tbody><tr class="match-band"><th colspan="4" scope="rowgroup">Overall accuracy<\/th>[\s\S]*?<\/tbody>/,group=>
      group.replace(/<th scope="row">(21D|63D|126D|6M|Avg\.)<\/th>/g,(_,label)=>{
        const window=label==='Avg.'?'overall':label.toLowerCase()
        return `<th scope="row"><a href="?horizon=${window}#sentiment-results">${label}</a></th>`
      }))
    .replace(/<!-- evidence:start -->[\s\S]*?<!-- evidence:end -->\s*/,'')
    .replace('<!-- matched:end -->',()=>evidence+'\n<!-- matched:end -->')
  if(!htmlWithStudy.includes('<!-- evidence:start -->'))throw Error('Missing citation section')
  const dated=htmlWithStudy.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(block,raw)=>{
    const schema=JSON.parse(raw)
    if(!Array.isArray(schema['@graph']))return block
    for(const node of schema['@graph']){
      if(['WebPage','Article'].includes(node['@type'])){
        node.dateModified=modified
        node.description=next.match(/<meta name="description" content="([^"]+)"/)[1].replaceAll('&amp;','&')
        node[node['@type']==='Article'?'headline':'name']=next.match(/<title>(.*?)<\/title>/)[1].replaceAll('&amp;','&')
      }
      if(node['@type']==='Dataset'&&node.url?.endsWith('#sentiment-results')){
        const csv=[node.distribution].flat().find(d=>d.encodingFormat==='text/csv')
        node.distribution=[csv,{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:new URL('sentiment-summary.json',node.url).href}]
      }
    }
    return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>'
  })
  fs.writeFileSync(file,dated)
}

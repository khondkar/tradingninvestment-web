const et='America/New_York'
// Only dated public outputs are served here. No account, credentials or model in the browser.
export const liveCoreFeed='https://quant-ai-agent.onrender.com/market/core'
export const backupCoreFeed='https://raw.githubusercontent.com/khondkar/tradingninvestment-web/tni-core-feed/latest.json'

export function liveCard(reading,now=new Date()){
  if(!reading||Object.keys(reading).sort().join()!=='core,observedAt,previous,refreshDueAt,session,weekEnding'||
      !reading.previous||Object.keys(reading.previous).sort().join()!=='core,observedAt'||
      typeof reading.refreshDueAt!=='string'||typeof reading.weekEnding!=='string')
    throw Error('Invalid Core feed')
  const observed=timestamp(reading.observedAt),due=timestamp(reading.refreshDueAt)
  const day=reading.observedAt.slice(0,10),clock=reading.observedAt.slice(11,16)
  if([0,6].includes(observed.getUTCDay())||clock<='09:30'||clock>'16:00'||
      (reading.session==='intraday'&&(clock==='16:00'||!reading.refreshDueAt.startsWith(day)))||
      (reading.session==='close'&&(!['13:00','16:00'].includes(clock)||reading.refreshDueAt.startsWith(day)))||
      due<=observed)throw Error('Invalid Core session')
  return readingCard(reading,now)
}

export async function fetchCore(signal,url=liveCoreFeed){
  if(url!==liveCoreFeed&&url!==backupCoreFeed)throw Error('Unknown Core feed')
  const response=await fetch(url,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',
    redirect:'error',signal})
  if(!response.ok)throw Error('Core feed unavailable')
  const text=await response.text()
  if(text.length>1024)throw Error('Unexpected Core record size')
  return JSON.parse(text)
}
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

const sign=value=>(value>0?'+':value<0?'−':'')+Math.abs(value).toFixed(2)
const east=new Intl.DateTimeFormat('sv-SE',{timeZone:et,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const timestamp=iso=>{
  const d=new Date(iso)
  if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00-0[45]:00$/.test(iso)||
      !Number.isFinite(+d)||east.format(d).replace(' ','T')!==iso.slice(0,19))throw Error('Invalid Eastern timestamp')
  return d
}
const validScore=n=>Number.isFinite(n)&&Math.abs(n)<=100&&Number(n.toFixed(2))===n
const moment=iso=>`<time datetime="${iso}">${label(iso.slice(0,10))} · ${timeAt(new Date(iso))}</time>`
export function statusText(session,due,now=new Date()){
  return !due||+now>=Date.parse(due)?'Update overdue · Last verified reading':
    session==='close'?'Closing estimate':'Intraday estimate'
}

export function votingPeriod(observedAt,weekEnding){
  const start=new Date(Date.parse(weekEnding+'T12:00Z')-6*86400000).toISOString().slice(0,10)
  return `AAII members vote from Thursday through Wednesday. The ${label(observedAt.slice(0,10))} TNI estimate covers voting from ${label(start)} through ${label(weekEnding)}. AAII publishes the official result after voting closes.`
}

export function readingCard(data,now=new Date()){
  const {observedAt,weekEnding,session,core,previous,refreshDueAt}=data
  const stamp=timestamp(observedAt)
  const day=dayAt(stamp)
  const seriesEnd=new Date(weekEnding+'T12:00:00Z')
  const delta=(seriesEnd-new Date(day+'T12:00:00Z'))/86400000
  if(!validScore(core)||!['intraday','close'].includes(session)
      ||!Number.isFinite(+stamp)||stamp>now||seriesEnd.getUTCDay()!==3||delta<0||delta>6
      ||!observedAt.startsWith(day+'T')||seriesEnd.toISOString().slice(0,10)!==weekEnding)
    throw Error('Invalid TNI reading or survey week')
  const side=core>0?'Bullish':core<0?'Bearish':'Neutral'
  const explanation=core===0?'Our model estimates that just as many AAII members expect stocks to rise as expect them to fall over the next six months.':
    `Our model estimates that more AAII members expect stocks to ${core>0?'rise than fall':'fall than rise'} over the next six months.`
  // A legacy observation without a refresh deadline can never claim to be current.
  if(refreshDueAt!=null){
    const gap=timestamp(refreshDueAt)-stamp
    if(gap<=0||gap>(session==='intraday'?90*60000:10*86400000))throw Error('Invalid refresh deadline')
  }
  if(previous&&(!validScore(previous.core)||timestamp(previous.observedAt)>=stamp))throw Error('Invalid prior reading')
  const status=statusText(session,refreshDueAt,now)
  const diff=previous?Number((core-previous.core).toFixed(2)):0
  const change=previous?`<div class="core-change"><strong>${diff===0?'Unchanged':sign(diff)+' pts'}</strong> from ${sign(previous.core)} pts <span>on ${moment(previous.observedAt)}</span></div>`:''
  const due=refreshDueAt||''
  return `<section id="provisionalCard" class="card survey-hero" data-observed="${observedAt}" data-due="${due}" data-score="${core}" data-week="${weekEnding}" data-session="${session}">
    <div class="heroGrid">
      <div class="model">
        <h2 class="estimate-title"><span>TNI Core</span> outlook</h2>
        <p class="estimate-caption">Weekly AAII survey estimate</p>
        <div class="gauge">${dial(core)}
        <div class="center"><strong class="num ${core<0?'neg':core>0?'pos':''}"${sign(core).length>5?' data-wide':''}>${sign(core)}<span class="reading-unit"> pts</span></strong><b>${side}</b></div></div>
        <div class="core-clock">Data as of ${moment(observedAt)}</div>
        ${change}
      </div>
      <div class="survey">
        <div id="readingStatus" class="eyebrow" role="status" data-overdue="${!due||now>=new Date(due)}">${status}</div>
        <h2 data-tni-finding>${core===0?'Bulls and bears are tied':(core>0?'Bulls':'Bears')+' lead by <span>'+Math.abs(core).toFixed(2)+' points</span>'}</h2>
        <p class="current-explainer">${explanation} This experimental reading measures investor opinion. Prices and market breadth update separately.</p>
        <details class="outlook-guide">
          <summary>How to read this</summary>
          <p>The time below the dial is the last market observation used in the calculation. Quotes can be delayed. The change compares consecutive estimates, including across survey weeks.</p>
          <p data-tni-method>Subtract the share of investors who expect stocks to fall from the share who expect a rise. For example, 40% bullish and 32% bearish gives a spread of +8 percentage points.</p>
          <p data-tni-limitations>TNI Core estimates the <a href="#weekly-research">AAII bull–bear spread</a> before the survey results come out. The score measures investor opinion. It doesn’t predict how far stocks will move.</p>
        </details>
      </div>
    </div>
  </section>`
}

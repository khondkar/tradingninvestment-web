// Shared chart renderer. The daily series is indexed to the last closing
// price before the first calendar year. No dividends, fees or inflation.
const iso = (day:number) => new Date(day*86400000).toISOString().slice(0,10)
const round = (n:number) => +n.toFixed(2)
const dollars = (n:number) => '$'+Math.round(n).toLocaleString('en-US')
const ink = '#131d29', muted = '#435267', up = '#006e56', down = '#ac2844'
const crashEra = {
  start:1920, end:1940, lower:1000, upper:38500,
  grid:[10000,20000,30000], desktopStep:2, mobileStep:5,
  description:'The September 1929 peak of $35,547 gave way to a July 1932 low of $3,844.',
  labels:[
    ['1921-08-24','Aug 1921','low'],
    ['1929-09-03','Sep 1929','high'],
    ['1932-07-08','Jul 1932','low'],
    ['1937-03-10','Mar 1937','high'],
  ]
}
// Start at the 1940 closing balance shared with the preceding slide.
const postwar = {
  start:1941, end:1960, lower:3500, upper:55500,
  grid:[10000,20000,30000,40000,50000], desktopStep:2, mobileStep:5,
  description:'The wartime low of $7,086 was followed by a recovery to $29,188 when the Dow cleared its 1929 high in November 1954.',
  labels:[
    ['1942-04-28','Apr 1942','low'],
    ['1946-05-29','May 1946','high'],
    ['1954-11-23','Nov 1954','record'],
    ['1957-10-22','Oct 1957','pullback'],
  ]
}
const inflationEra = {
  start:1961, end:1980, lower:7900, upper:18400,
  grid:[10000,12000,14000,16000], desktopStep:2, mobileStep:5,
  description:'After reaching $17,076 in January 1973, the balance ended 1974 just $5.68 above its $10,000 starting value.',
  labels:[
    ['1962-06-26','Jun 1962','low'],
    ['1966-02-09','Feb 1966','high'],
    ['1973-01-11','Jan 1973','high'],
    ['1974-12-31','Dec 1974 · 14 years','checkpoint'],
  ]
}
const bullMarket = {
  start:1981, end:2000, lower:0, upper:128000,
  grid:[10000,40000,70000,100000], desktopStep:2, mobileStep:5,
  description:'The balance reached $28,241 in August 1987 and fell to $18,037 on Black Monday. It passed $100,000 in 1999.',
  labels:[
    ['1982-08-12','Aug 1982','low'],
    ['1987-08-25','Aug 1987','high'],
    ['1987-10-19','Black Monday','crash'],
    ['1995-11-21','Nov 1995','milestone'],
    ['1998-08-31','Aug 1998','pullback'],
  ]
}
const pandemic = {
  start:2011, end:2020, lower:7700, upper:28500,
  grid:[10000,15000,20000,25000], desktopStep:1, mobileStep:3,
  description:'The February 2020 peak of $25,525 fell to $16,059 in 40 days. The Dow regained the peak 238 days after the March low.',
  labels:[
    ['2011-10-03','Oct 2011','low'],
    ['2015-05-19','May 2015','high'],
    ['2016-02-11','Feb 2016','pullback'],
    ['2020-02-12','Feb 2020','preCovid'],
    ['2020-03-23','Mar 2020','low'],
  ]
}
const story = {
  start:2001, end:2010, lower:5500, upper:13700,
  grid:[8000,10000,12000], desktopStep:1, mobileStep:3,
  description:'The 2007 peak of $13,130 gave way to a 2009 low of $6,069.',
  labels:[
    ['2002-10-09','Oct 2002','low'],
    ['2007-10-09','Oct 2007','high'],
    ['2009-03-09','Mar 2009','low'],
  ]
}

function draw(points:number[][], layout:typeof story, mobile:boolean, logo:string) {
  const {start,end,lower,upper,labels} = layout
  const isCrash = start===1920
  const isBull = start===1981
  const isPandemic = start===2011
  const priorDecember = start===1941 || start===1961 || isBull
  const wideHeader = priorDecember || isPandemic
  const captionStart = priorDecember ? start-1 : start
  const begin = points.findIndex(v=>iso(v[0]).slice(0,4)===String(start))-1
  const last = points.findLastIndex(v=>iso(v[0]).slice(0,4)===String(end))
  if(begin<0||last<=begin) throw Error('Missing historical Dow chart data')
  const daily = points.slice(begin,last+1)
  const first = daily[0], through = daily.at(-1)!
  const unit = 10000 / first[1]
  const w=mobile?422:1060, h=mobile?486:518
  const x0=mobile?22:84, x1=w-(mobile?22:44), y0=mobile?(priorDecember?148:174):isCrash?185:156, y1=mobile?322:375
  const x=(t:number)=>round(x0+(t-first[0])/(through[0]-first[0])*(x1-x0))
  const y=(n:number)=>round(y1-(n-lower)/(upper-lower)*(y1-y0))
  const base=y(10000)
  // Highlight the 2020 decline even though the balance stayed above the original $10,000.
  const plunge=isPandemic ? daily.filter(([t])=>t>=Date.UTC(2020,1,12)/86400000 && t<=Date.UTC(2020,2,23)/86400000)
    .map(([t,n])=>x(t)+','+y(n*unit)).join('L') : ''
  // Keep each column's minimum and maximum in time order on small screens.
  const trace:string[]=[]
  for (let i=0;i<daily.length;) {
    const column=Math.floor(x(daily[i][0])*2)
    let min=i,max=i,j=i
    while(j<daily.length && Math.floor(x(daily[j][0])*2)===column){
      if(daily[j][1]<daily[min][1]) min=j
      if(daily[j][1]>daily[max][1]) max=j
      j++
    }
    for(const k of new Set([i,Math.min(min,max),Math.max(min,max),j-1])) trace.push(x(daily[k][0])+','+y(daily[k][1]*unit))
    i=j
  }
  const d='M'+trace.join('L')
  const brandX=mobile?65:w-36
  function label(px:number,py:number,s:string,size:number,color=ink,align='middle',weight=650,tracking=-.015) {
    const detail = !mobile && size<=17 && px!==brandX
    return `<text ${detail?'class="detail" ':''}x="${px}" y="${py}" fill="${color}" text-anchor="${align}" font-size="${size}" font-weight="${weight}" letter-spacing="${tracking}em">${s}</text>`
  }
  const lastAmount=through[1]*unit
  const gain=lastAmount-10000
  const pct=(gain>=0?'+':'−')+(Math.abs(gain)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'%'
  const tone=gain>=0?up:down
  const rule='#dae1e9'
  function marker(cx:number,cy:number,color:string,r=6){
    return `<circle cx="${cx}" cy="${cy}" r="${r+6}" fill="${color}" opacity=".11"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" stroke="white" stroke-width="2.6" fill="${color}"/>`
  }
  const notes=labels.map(([date,text,place])=>{
    const row=daily.find(([day])=>iso(day)===date)
    if (!row) throw Error('Missing session '+date)
    const px=x(row[0]), amount=row[1]*unit, py=y(amount)
    const check=place==='checkpoint'
    const markerValue=check?'$'+amount.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):dollars(amount)
    const low=place==='low'||place==='pullback'||place==='crash'||check
    const color=place==='pullback'||check?'#25517d':low?down:up
    const record=place==='record'
    const top=low?y1+(mobile?25:31):py-(record?(mobile?64:65):(mobile?49:54))
    const offset=place==='preCovid'?-(mobile?100:90):record?-(mobile?40:46):place==='milestone'?-(mobile?36:42):place==='crash'&&mobile?17:0
    const textX=mobile?Math.min(w-49,Math.max(49,px+offset)):px+offset
    const tail=low?top-(mobile?24:31):top+(mobile?27:30)
    const leader=offset?'L'+textX+' '+tail:'V'+tail
    const highlight=record ? label(textX,top-(mobile?26:32),'1929 high regained',mobile?15:18,muted,'middle',630) : ''
    return `${highlight}<path d="M${px} ${py} ${leader}" stroke="${color}" stroke-opacity=".68" stroke-width="1.5" fill="none"/>
      ${marker(px,py,color)}
      ${wideHeader?'<g stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke fill">':''}${label(textX,top,markerValue,mobile?23:29,color,'middle',730,-.038)}
      ${label(textX,top+(mobile?20:22),text,17,muted,'middle',610)}${wideHeader?'</g>':''}`
  }).join('')
  const years=Array.from({length:end-captionStart+1},(_,i)=>captionStart+i)
    .filter((n,i)=>i%(mobile?layout.mobileStep:layout.desktopStep)===0 || n===end)
  const ticks=years.map(year=>{
    const px=priorDecember ? Math.max(x0,Math.min(x1,x(Date.UTC(year,11,31)/86400000))) : x(Date.UTC(year,6,1)/86400000)
    return label(px,h-(mobile?84:57),String(year),mobile?16:17,muted,'middle',600)
  }).join('')
  const bx=mobile?23:36
  const brandAlign=mobile?'start':'end'
  const startY=mobile?79:93, gainX=mobile?299:431, pillWidth=mobile?100:132
  const returnWidth = isBull ? (mobile?120:166) : wideHeader ? (mobile ? 108 : 146) : pillWidth
  const returnX = (wideHeader) && mobile ? w-bx-returnWidth : isBull ? 454 : gainX
  const arrowX=mobile?(isBull?136:wideHeader?148:153):222
  const numberSize=mobile?(isBull?28:wideHeader?31:32):46
  const endY=y(lastAmount), endLabelY=endY-(wideHeader ? (mobile?57:55) : isCrash ? (mobile?119:94) : (mobile?37:44))
  const grid= layout.grid.map(value=>{
    const py=y(value), zero=value===10000
    return `<path d="M${x0} ${py}H${x1}" stroke="${zero?'#8494a6':rule}" stroke-width="${zero?1.5:1}" ${zero?'stroke-dasharray="5 5"':''}/>
    ${mobile?'':label(x0-16,py+6,'$'+(value/1000)+'k',17,zero?ink:muted,'end',zero?700:550)}`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
  <title id="title">Dow Jones price return on $10,000, ${captionStart}–${end}</title>
  <desc id="desc">Daily values from ${iso(first[0])} to ${iso(through[0])}. ${layout.description} The ending value was ${dollars(lastAmount)} excluding dividends.</desc>
  <style>@media (max-width: 870px) { .detail { font-size:20px; font-weight:600 } }</style>
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#f7f9fc"/></linearGradient>
    <linearGradient id="gain-area" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${base}">
      <stop stop-color="#09ac83" stop-opacity=".28"/><stop offset="1" stop-color="#2ac59a" stop-opacity=".035"/>
    </linearGradient>
    <linearGradient id="loss-area" gradientUnits="userSpaceOnUse" x1="0" y1="${base}" x2="0" y2="${y1}">
      <stop stop-color="#ed4761" stop-opacity=".035"/><stop offset="1" stop-color="#ee4d66" stop-opacity=".24"/>
    </linearGradient>
    <clipPath id="above"><rect width="${w}" height="${base}"/></clipPath>
    <clipPath id="below"><rect y="${base}" width="${w}" height="${h-base}"/></clipPath>
    <path id="line" d="${d}"/>
    <path id="area" d="${d}L${x1},${base}H${x0}Z"/>
  </defs>
  <rect x="1" y="1" width="${w-2}" height="${h-2}" fill="url(#paper)" rx="${mobile?21:24}" stroke="#d9e1e8" stroke-width="1.5"/>
  <g font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif" style="font-variant-numeric:lining-nums tabular-nums;text-rendering:geometricPrecision">
    ${label(bx,mobile?34:41,'Dow Jones · '+captionStart+'–'+end,mobile?19:22,'#35455a','start',660,-.02)}
    ${label(bx,startY,'$10,000',numberSize,ink,'start',720,-.046)}
    <g transform="translate(${arrowX} ${startY-(mobile?11:16)}) scale(${mobile ? .78 : 1.06})" stroke="#617084" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="3">
      <path d="M-13 0H13M3-10L13 0 3 10"/>
    </g>
    ${label(mobile?(isBull?152:wideHeader?166:172):248,startY,dollars(lastAmount),numberSize,ink,'start',740,-.046)}
    <rect x="${returnX}" y="${startY-(mobile?29:39)}" width="${returnWidth}" height="${mobile?35:46}" rx="24" fill="${gain>=0?'#def6ed':'#fce5ec'}"/>
    ${label(returnX+returnWidth/2,startY-(mobile?4:7),pct,mobile?20:25,tone,'middle',720,-.025)}
    ${grid}
    <use href="#area" fill="url(#gain-area)" clip-path="url(#above)"/>
    <use href="#area" fill="url(#loss-area)" clip-path="url(#below)"/>
    <g fill="none" stroke-width="${mobile?2.45:2.6}" stroke-linejoin="round" stroke-linecap="round">
      <use href="#line" stroke="#008567" clip-path="url(#above)"/><use href="#line" stroke="#cc3753" clip-path="url(#below)"/>
      ${plunge?'<path d="M'+plunge+'" stroke="#bb2748"/>':''}
    </g>
    ${marker(x0,base,ink,5.5)}
    ${mobile&&start!==1961&&!isPandemic?label(x0-3,base-32,'Start',16,muted,'start',650):''}
    ${notes}
    <path d="M${x1} ${endY}V${endLabelY+8}" fill="none" stroke="${tone}" stroke-opacity=".6" stroke-width="1.5"/>
    ${marker(x1,endY,tone,7.5)}
    ${label(x1+(mobile?5:7),endLabelY,(gain>=0?'+':'−')+dollars(Math.abs(gain)),mobile?19:23,tone,'end',720,-.03)}
    ${ticks}
    <path d="M${bx} ${h-(mobile?66:38)}H${w-bx}" stroke="${rule}"/>
    ${logo}
    ${label(brandX,mobile?h-37:55,'TradingNInvestment',mobile?17:19,ink,brandAlign,700,-.025)}
    ${label(brandX,mobile?h-16:78,'tradingninvestment.com',mobile?16:17,muted,brandAlign,550)}
    ${mobile?label(w-bx,h-37,'Price return',16,ink,'end',650)+label(w-bx,h-16,'No dividends',15,muted,'end',550):
      label(bx,h-13,'Price return · Dividends excluded',16,muted,'start',600)+label(w-bx,h-13,'Daily closes · '+[first,through].map(p=>new Date(p[0]*86400000).toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'})).join(' – '),16,muted,'end',550)}
  </g></svg>`
}

// Freeze the published story and both plots at the same close. The interactive
// history chart can continue to receive new sessions independently.
function drawRecent(points:number[][], mobile:boolean, logo:string) {
  const day=(date:string)=>Date.parse(date)/86400000
  const first=day('2020-12-31'), last=day('2026-12-24')
  const series=points.filter(([t])=>t>=first && t<=last)
  if(series[0]?.[0]!==first || series.at(-1)?.[0]!==last) throw Error('Missing Dow story endpoints')
  let high=series[0][1]
  const rows=series.map(([t,n])=>{
    high=Math.max(n,high)
    return {t,balance:10000*n/series[0][1],drop:100*(1-n/high)}
  })
  const final=rows.at(-1)!
  const w=mobile?422:1060, h=mobile?612:688
  const left=mobile?23:80, right=w-(mobile?23:43), pad=mobile?21:34
  const top=mobile?122:132,base=mobile?262:333, zero=mobile?364:447,depth=mobile?3.35:4.5
  const x=(t:number)=>round(left+(right-left)*(t-first)/(last-first))
  const y=(balance:number)=>round(base-(balance-10000)*(base-top)/8000)
  const z=(drop:number)=>round(zero+drop*depth)
  const green='#007965', red='#bb2546', gray='#45576b'
  const text=(a:number,b:number,s:string,size:number,color=ink,align='start',weight=630,spacing=0)=>
    `<text x="${a}" y="${b}" fill="${color}" text-anchor="${align}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}">${s}</text>`
  const mark=(a:number,b:number,tone:string,r=5)=>
    `<circle cx="${a}" cy="${b}" r="${r+6}" fill="${tone}" opacity=".12"/><circle cx="${a}" cy="${b}" r="${r+1}" fill="${tone}" stroke="white" stroke-width="2.3"/>`
  const trace=(lower:boolean)=>'M'+rows.map(r=>x(r.t)+','+(lower?z(r.drop):y(r.balance))).join('L')
  const line=trace(false), loss=trace(true)
  function tag(date:string, tx:number, ty:number, caption:string, tone:string, lower=false) {
    const row=rows.find(r=>r.t===day(date))
    if(!row) throw Error('Missing Dow session '+date)
    const a=x(row.t), b=lower?z(row.drop):y(row.balance)
    const title=lower?'−'+row.drop.toFixed(2)+'%':dollars(row.balance)
    const below=ty>b
    const end=ty+(below?-(mobile?19:24):mobile?22:27)
    const guide=caption==='Aug 2026' ? `M${a} ${b}H${tx+(mobile?38:49)}` :
      `M${a} ${b}V${round((end+b)/2)}L${tx} ${end}`
    return `<path d="${guide}" fill="none" stroke="${tone}" stroke-width="1.35" opacity=".78"/>
      ${mark(a,b,tone,mobile?4.2:5.4)}
      <g paint-order="stroke" stroke="white" stroke-width="3" stroke-linejoin="round">
      ${text(tx,ty,title,mobile?20:26,tone,'middle',750,-.65)}
      ${text(tx,ty+(mobile?18:22),caption,mobile?16.5:17,gray,'middle',570)}</g>`
  }
  const headerEnd=mobile?95:105
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="chart-title chart-desc">
    <title id="chart-title">Dow Jones Industrial Average, 2021–2026. Growth of $10,000 and declines from closing highs</title>
    <desc id="chart-desc">From ${iso(first)} through ${iso(last)}, the balance reached ${dollars(final.balance)}. Four declines exceeded 10%. The last was still below its peak. Price only, excluding dividends.</desc>
    <defs>
      <linearGradient id="gain" x2="0%" y2="100%"><stop stop-color="#02ac87" stop-opacity=".28"/><stop offset="1" stop-color="#02ac87" stop-opacity=".035"/></linearGradient>
      <linearGradient id="loss" x2="0%" y2="100%"><stop stop-color="#e85165" stop-opacity=".10"/><stop offset="1" stop-color="#df3559" stop-opacity=".48"/></linearGradient>
      <clipPath id="under"><rect x="0" y="${base}" width="${w}" height="44"/></clipPath>
    </defs>
    <rect width="${w}" height="${h}" fill="#fff"/>
    <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif" style="font-variant-numeric:lining-nums tabular-nums;text-rendering:geometricPrecision">
    ${text(pad,mobile?32:39,'Dow Jones  ·  2021–2026',mobile?18:21,ink,'start',730,-.4)}
    ${text(mobile?w-pad:288,mobile?32:39,mobile?'To Dec 24, 2026':'Through Dec 24, 2026',mobile?16:18,gray,mobile?'end':'start',570)}
    ${text(pad,mobile?76:89,'$10,000',mobile?31:45,ink,'start',755,-1.6)}
    <path d="M${mobile?141:214} ${mobile?65:73}h${mobile?23:31}m${mobile?-9:-12} ${mobile?-9:-12}l${mobile?'9 9-9 9':'12 12-12 12'}" stroke="#60738a" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${text(mobile?175:262,mobile?76:89,dollars(final.balance),mobile?31:45,ink,'start',755,-1.6)}
    <rect x="${mobile?297:455}" y="${mobile?48:50}" width="${mobile?105:149}" height="${mobile?35:47}" rx="24" fill="#dcf7ef"/>
    ${text(mobile?349.5:529.5,mobile?72:82,'+'+(final.balance/100-100).toFixed(2)+'%',mobile?20:26,up,'middle',735,-.6)}
    <path d="M${pad} ${headerEnd}H${w-pad}" stroke="#dce4ee"/>
    ${Array.from({length:6},(_,i)=>{
      const a=x(Date.UTC(2021+i,0,1)/86400000),b=x(Date.UTC(2022+i,0,1)/86400000)
      return (i?`<path d="M${a} ${top}V${base}M${a} ${zero}V${z(22)}" stroke="#e2e9ee"/>`:'')
        +text(round((a+b)/2),mobile?529:628,String(2021+i),mobile?16:18,gray,'middle',650)
    }).join('')}
    ${[10000,12000,14000,16000].map(n=>
      `<path d="M${left} ${y(n)}H${right}" stroke="${n===10000?'#778da5':'#e1e8ee'}" stroke-dasharray="${n===10000?'5 5':'none'}"/>`
      +(mobile?'':text(left-13,y(n)+6,'$'+n/1000+'k',17,n===10000?ink:gray,'end',600))).join('')}
    <path d="${line}V${base}H${left}Z" fill="url(#gain)"/>
    <path d="${line}" stroke="${green}" stroke-linejoin="round" stroke-width="${mobile?2.45:3.1}" fill="none"/>
    <path d="${line}" stroke="${red}" stroke-linejoin="round" stroke-width="${mobile?2.45:3.1}" fill="none" clip-path="url(#under)"/>
    ${mark(left,base,ink,4.2)}
    ${mark(right,y(final.balance),green,mobile?5:6.6)}
    ${tag('2022-01-04',mobile?77:210,mobile?155:181,'Jan 2022',up)}
    ${tag('2022-09-30',mobile?146:392,mobile?305:385,'Sep 2022',red)}
    ${mobile?'':tag('2024-12-04',655,141,'Dec 2024',up)}
    ${tag('2025-04-08',mobile?276:766,mobile?285:359,'Apr 2025',ink)}
    ${tag('2026-08-05',mobile?271:884,mobile?119:135,'Aug 2026',up)}
    ${text(pad,zero-16,'Decline from the previous high',mobile?19:21,ink,'start',720,-.4)}
    <path d="M${left} ${zero}H${right}" stroke="#8997a9"/>
    <path d="M${left} ${z(10)}H${right}" stroke="#d48898" stroke-dasharray="4 4" stroke-width="1.4"/>
    ${mobile?'':text(left-13,zero+5,'0%',17,gray,'end')+text(left-13,z(10)+6,'−10%',17,gray,'end')}
    <path d="${loss}V${zero}H${left}Z" fill="url(#loss)"/>
    <path d="${loss}" stroke="#cc3854" stroke-linejoin="round" stroke-width="${mobile?1.95:2.4}" fill="none"/>
    ${tag('2022-09-30',mobile?86:352,mobile?475:585,'Sep 2022',red,true)}
    ${tag('2025-04-08',mobile?182:699,mobile?475:585,'Apr 2025',red,true)}
    ${tag('2026-03-27',mobile?282:837,mobile?475:585,'Mar 2026',red,true)}
    ${tag('2026-12-15',mobile?372:975,mobile?475:585,'Dec 2026',red,true)}
    <path d="M${pad} ${h-(mobile?66:38)}H${w-pad}" stroke="#d8e2eb"/>
    ${logo}
    ${text(mobile?68:w-pad,mobile?h-37:55,'TradingNInvestment',mobile?17:19,ink,mobile?'start':'end',700,-.4)}
    ${text(mobile?68:w-pad,mobile?h-16:78,'tradingninvestment.com',mobile?16:17,gray,mobile?'start':'end',550)}
    ${mobile?text(w-pad,h-37,'Price return',16,ink,'end')+text(w-pad,h-16,'No dividends',15,gray,'end'):
      text(pad,h-13,'Price return · Dividends excluded',16,gray)+text(w-pad,h-13,'Daily closes · Dec 31, 2020 – Dec 24, 2026',16,gray,'end',550)}
    </g></svg>`
}

export function decadeImages(points:number[][],icon='') {
  const logo=(mobile:boolean, y=mobile?435:38)=>icon ? icon.slice(icon.indexOf('<svg')).replace(/^<svg[^>]+>/,`<svg x="${mobile?22:783}" y="${y}" width="${mobile?35:44}" height="${mobile?35:44}" viewBox="${icon.match(/viewBox="([^"]+)"/)?.[1]}">`) : ''
  return new Map([
    ['dow-1920-1940.svg',draw(points,crashEra,false,logo(false))],
    ['dow-1920-1940-mobile.svg',draw(points,crashEra,true,logo(true))],
    ['dow-1940-1960.svg',draw(points,postwar,false,logo(false))],
    ['dow-1940-1960-mobile.svg',draw(points,postwar,true,logo(true))],
    ['dow-1960-1980.svg',draw(points,inflationEra,false,logo(false))],
    ['dow-1960-1980-mobile.svg',draw(points,inflationEra,true,logo(true))],
    ['dow-1980-2000.svg',draw(points,bullMarket,false,logo(false))],
    ['dow-1980-2000-mobile.svg',draw(points,bullMarket,true,logo(true))],
    ['dow-2001-2010.svg',draw(points,story,false,logo(false))],
    ['dow-2001-2010-mobile.svg',draw(points,story,true,logo(true))],
    ['dow-2011-2020.svg',draw(points,pandemic,false,logo(false))],
    ['dow-2011-2020-mobile.svg',draw(points,pandemic,true,logo(true))],
    ['dow-2021-2026.svg',drawRecent(points,false,logo(false))],
    ['dow-2021-2026-mobile.svg',drawRecent(points,true,logo(true,561))]
  ])
}

// Zoom in on the crash using the same daily closes as the twenty-year chart.
// Every point is relative to the last close of 1986, including October 19.
export function blackMondayChart(points:number[][]) {
  const day=(isoDate:string)=>Date.parse(isoDate)/86400000
  const start=day('1986-12-31'), end=day('1987-12-31')
  const daily=points.filter(([d])=>d>=start&&d<=end)
  if (daily[0]?.[0]!==start||daily.at(-1)?.[0]!==end)throw Error('Missing 1987 Dow history')
  const base=daily[0][1], zero=148
  const pct=(n:number)=>100*(n/base-1)
  const x=(d:number)=>round(15+400*(d-start)/(end-start))
  const y=(n:number)=>round(zero-pct(n)*2.4)
  const path='M'+daily.map(([d,n])=>x(d)+','+y(n)).join('L')
  function point(date:string, caption:string, tx:number, ty:number, align='middle'){
    const row=daily.find(([d])=>d===day(date))
    if (!row) throw Error('Missing 1987 Dow session '+date)
    const px=x(row[0]), py=y(row[1]), move=pct(row[1]), color=move<0?down:up
    const value=(move<0?'−':'+')+Math.abs(move).toFixed(2)+'%'
    const stacked=align==='end'
    const lead=ty>py?ty-21:ty+6
    const baseline=stacked?ty-23:ty
    return `<path d="M${px} ${py} V${lead}" stroke="${color}" stroke-width="1.5" opacity=".7"/>
      <circle cx="${px}" cy="${py}" r="5.8" fill="${color}" stroke="#fff" stroke-width="2.3"/>
      <text x="${tx}" y="${baseline}" text-anchor="${align}" font-size="19" fill="${muted}" font-weight="630">${caption}<tspan ${stacked?`x="${tx}" y="${ty}"`:'' } font-size="20" font-weight="750" fill="${color}"> ${value}</tspan></text>`
  }
  return `<svg viewBox="0 0 430 202" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="ytd-1987-title">
    <title id="ytd-1987-title">Dow price change from December 31, 1986. Up 43.59% at the August peak, down 8.29% on Black Monday and up 2.26% at year-end.</title>
    <defs><linearGradient id="ink-1987" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${zero*2}">
      <stop stop-color="#00876a"/><stop offset=".5" stop-color="#00876a"/><stop offset=".5" stop-color="#c02848"/>
    </linearGradient></defs>
    <path d="${path}L415 ${zero}H15Z" fill="url(#ink-1987)" opacity=".085"/>
    <path d="M15 ${zero}H415" stroke="#62788a" stroke-dasharray="4 4"/>
    <path d="${path}" fill="none" stroke="url(#ink-1987)" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="15" cy="${zero}" r="4.5" fill="${ink}"/>
    <text x="10" y="172" font-weight="620" fill="${muted}" font-size="19">Start 0%</text>
    ${point('1987-08-25','Aug 25',252,22)}
    ${point('1987-10-19','Oct 19',325,195)}
    ${point('1987-12-31','Dec 31',425,83,'end')}
  </svg>`
}

// Align both declines at their respective closing peaks, on the same calendar-day axis.
export function pandemicRecoveryChart(points:number[][]) {
  const day=(date:string)=>Date.parse(date)/86400000
  const decline=(start:string)=>{
    const first=points.findIndex(([t])=>t===day(start))
    if(first<0)throw Error('Missing peak '+start)
    const [t0,peak]=points[first]
    const finish=points.findIndex(([t,v])=>t>t0&&v>=peak)
    if(finish<0)throw Error('Missing recovery '+start)
    const rows=points.slice(first,finish+1).map(([t,v])=>({elapsed:t-t0,pct:100*(v/peak-1)}))
    const low=rows.reduce((a,b)=>a.pct<b.pct?a:b)
    return {rows,low,end:rows.at(-1)!}
  }
  const fall=decline('2018-10-03'), covid=decline('2020-02-12')
  const duration=Math.max(fall.end.elapsed,covid.end.elapsed)
  const x=(n:number)=>round(18+n/duration*402)
  const y=(pct:number)=>round(26-pct*3.55)
  function line(series:typeof fall,color:string) {
    const d='M'+series.rows.map(p=>x(p.elapsed)+','+y(p.pct)).join('L')
    const {low,end}=series
    const px=x(low.elapsed),py=y(low.pct)
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.7" stroke-linejoin="round"/>
      <circle cx="${x(end.elapsed)}" cy="${y(end.pct)}" r="4.3" stroke="#fff" stroke-width="1.6" fill="${color}"/>
      <circle cx="${px}" cy="${py}" r="5.5" stroke="#fff" stroke-width="2" fill="${color}"/>`
  }
  function tag(series:typeof fall,color:string,tx:number,ty:number) {
    const {low}=series,px=x(low.elapsed),py=y(low.pct)
    return `<path d="M${px} ${py+5}L${tx} ${ty-7}" stroke="${color}" stroke-width="1.5"/>
      <text x="${tx+4}" y="${ty}" font-weight="750" fill="${color}" font-size="21" paint-order="stroke" stroke="#f2f6fa" stroke-width="4">−${Math.abs(low.pct).toFixed(2)}%</text>`
  }
  const blue='#225994', red='#b12243'
  return `<svg viewBox="0 0 440 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="recovery-curve-title">
    <title id="recovery-curve-title">Dow percentage change from each peak. The 2018 decline lasted ${fall.end.elapsed} days through recovery, the 2020 decline ${covid.end.elapsed} days.</title>
    <text x="14" y="16" font-size="17" font-weight="620" fill="${muted}">Peak</text>
    <path d="M18 26H420" stroke="#6b8095" stroke-dasharray="4 4"/>
    ${[0,90,180,270].map(n=>`<path d="M${x(n)} 32V176" stroke="#d5e0eb"/><text x="${x(n)}" y="199" text-anchor="${n===0?'start':n===270?'end':'middle'}" font-size="18" font-weight="610" fill="${muted}">${n===0?'Day 0':n===270?'270 days':n}</text>`).join('')}
    ${line(fall,blue)}
    ${line(covid,red)}
    <circle cx="18" cy="26" r="4.5" fill="${ink}"/>
    ${tag(fall,blue,172,121)}
    ${tag(covid,red,103,172)}
  </svg>`
}

// Every close is drawn on the same 0 to −24% vertical scale. The horizontal
// axis spans the calendar days of that particular decline and recovery.
export function recentDecline(points:number[][], start:string, end:string) {
  const a=Date.parse(start)/86400000, b=Date.parse(end)/86400000
  const rows=points.filter(([t])=>t>=a && t<=b)
  if(rows[0]?.[0]!==a || rows.at(-1)?.[0]!==b) throw Error('Incomplete Dow decline '+start)
  const low=rows.reduce((ix,[,v],i)=>v<rows[ix][1]?i:ix,0)
  const px=([t,n]:number[])=>[round(10+420*(t-a)/(b-a)),round(18+460*(1-n/rows[0][1]))]
  const coords=rows.map(px)
  const [tx,ty]=coords[low], [ex,ey]=coords.at(-1)!
  const fall=coords.slice(0,low+1).join('L'), rise=coords.slice(low).join('L')
  const percent=((1-rows[low][1]/rows[0][1])*100).toFixed(2)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 146" role="img" aria-label="Dow daily closes from ${start} to ${end}. Down ${percent}% at the low.">
    <path d="M10 18H430M10 64H430M10 110H430" stroke="#cfdae3" stroke-dasharray="4 4"/>
    <path d="M${fall}V18H10Z" fill="#ca314d" opacity=".095"/>
    <path d="M${rise}V18H${tx}Z" fill="#00826b" opacity=".085"/>
    <g fill="none" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${fall}" stroke="#c13250"/><path d="M${rise}" stroke="#007967"/>
    </g>
    <g stroke="white" stroke-width="2">
      <circle cx="10" cy="18" r="5.5" fill="#244969"/>
      <circle cx="${tx}" cy="${ty}" r="6" fill="#bc2446"/>
      <circle cx="${ex}" cy="${ey}" r="5.5" fill="#007967"/>
    </g>
    <text x="${Math.min(tx,385)}" y="${ty+25}" text-anchor="middle" font-weight="740" font-size="20" fill="#aa1639">−${percent}%</text>
  </svg>`
}

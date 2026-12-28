import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {base, date, esc, head, num, pct, sign, table} from './reader-shared.mjs'

const route = '/stock-market-breadth-today/'
const canonical = new URL(route, base).href
const images = '/images/research/stock-market-breadth/'
const ink = '#091f34', muted = '#465e72', green = '#007d69', red = '#b42b50', gray = '#8597a8'
const sectors = {
  XLB:'Materials', XLC:'Communication', XLE:'Energy', XLF:'Financials', XLI:'Industrials',
  XLK:'Technology', XLP:'Staples', XLRE:'Real estate', XLU:'Utilities', XLV:'Health care', XLY:'Discretionary',
}
const ratio = (k,n) => num(100*k/n,1)+'%'
const shade = x => x>0?green:x<0?red:muted
const short = iso => new Date(iso+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const box = (x,y,w,h,fill,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const text = (x,y,value,size=17,color=ink,anchor='start',weight=600) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}" letter-spacing="${size>=32?'-0.045em':'-0.01em'}">${esc(value)}</text>`
const center = (x,y,value,size,color) => text(x,y,value,size,color,'middle',700)
const right = (x,y,value,size,color) => text(x,y,value,size,color,'end',700)
const dot = (x,y,r,color) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${color}"/>`
const svg = (w,h,content,alt) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}" font-family="Arial, sans-serif">${content}</svg>`
const fragment = (h,art,alt) => svg(460,h,art,alt)

function ring({n,up,down,flat}) {
  // Allocate exactly n marks across concentric tracks, then order them by angle.
  const radii = [122,136,150,164,178,192,206]
  const marks = []
  let cumulative = 0
  const totalRadius = radii.reduce((sum, r) => sum + r, 0)
  for(const radius of radii){
    cumulative += radius
    const count = Math.round(n*cumulative/totalRadius) - marks.length
    for(let i=0;i<count;i++) marks.push({radius,angle:2*Math.PI*(i+.5)/count})
  }
  const dots = marks.sort((a,b)=>a.angle-b.angle).map(({radius,angle},i)=>
    dot(230+radius*Math.sin(angle),216-radius*Math.cos(angle),5.35,i<up?green:i<up+down?red:gray)).join('')
  return dots+center(230,183,'ADVANCING',16,muted)+center(230,247,ratio(up,n),64)+center(230,277,up+' of '+n,19,green)
}

function participation(days) {
  const {up,down,flat} = days.at(-1)
  const net = up-down
  let art = text(0,74,sign(net,0),72,shade(net),'start',700)+right(450,68,'Net advances',24)
  for(const [i,[name,count,color]] of [['Advanced',up,green],['Declined',down,red],['Unchanged',flat,gray]].entries()){
    const y=122+i*44
    art+=box(0,y-31,450,1,'#d5e1e4')+dot(8,y-7,6,color)+text(26,y,name,20)+right(450,y,count,24,color)
  }
  art+=text(0,269,'Advancing stocks · Last five sessions',19)
  days.forEach(({date,up,n},i)=>{
    const x=45+90*i, h=80*up/n
    art+=box(x-33,315,66,80,'#edf2f3',5)+box(x-33,395-h,66,h,i===4?green:'#51a898',5)
    art+=center(x,304,ratio(up,n),17)+center(x,421,short(date),16,muted)
  })
  return art
}

function averages({averages,bands}) {
  const close=bands.at(-1)[1]
  let stocks=text(0,25,'Stocks above their average',23)
  let index=text(0,25,'Index vs. its average',23)
  averages.forEach(({window,above,n,index:mean},i)=>{
    const y=72+i*77, delta=(close/mean-1)*100
    stocks+=text(0,y,window+' days',18)+center(228,y,above+' of '+n,17,muted)+right(458,y,ratio(above,n),23,green)
    stocks+=box(0,y+15,458,13,'#e5eeef',6)+box(0,y+15,458*above/n,13,green,6)+box(228,y+10,2,23,ink)
    index+=text(0,y,window+' days',18)+center(228,y,num(mean),18,muted)+right(458,y,pct(delta),23,shade(delta))
    const width=218*Math.abs(delta)/Math.max(1,...averages.map(row=>Math.abs(100*(close/row.index-1))))
    index+=box(0,y+20,458,2,'#d7e4e8')+box(delta>=0?229:229-width,y+15,width,13,shade(delta),5)+box(228,y+10,2,23,ink)
  })
  return [stocks,index]
}

function trend({bands,extremes}) {
  const lo=Math.min(...bands.flatMap(row=>row.slice(1))), hi=Math.max(...bands.flatMap(row=>row.slice(1)))
  const y=v=>250-191*(v-lo)/(hi-lo||1)
  const points=j=>bands.map((row,i)=>[8+440*i/(bands.length-1),y(row[j])].map(v=>v.toFixed(2)).join(','))
  const line=(j,color,width)=>`<polyline points="${points(j).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`
  const [,close,lower,mid,upper]=bands.at(-1)
  const art=text(0,25,'S&P 500 · 60 sessions',21)+right(458,25,num(close),23,green)+
    `<polygon points="${[...points(4),...points(2).reverse()].join(' ')}" fill="#deefed"/>`+
    line(4,'#72ab9f',1.5)+line(2,'#72ab9f',1.5)+line(3,'#6e8c95',2)+line(1,ink,3)+dot(448,y(close),5,green)+
    text(0,280,short(bands[0][0]),16,muted)+right(458,280,short(bands.at(-1)[0]),16,muted)
  const {highs,lows,n}=extremes
  let counts=text(0,25,'New 52-week closing extremes',21)
  counts+=text(0,94,highs+' highs',43,green)+right(456,94,lows+' lows',43,red)
  counts+=text(0,130,n+' stocks with 252 prior closes',17,muted)
  ;[['Upper band',upper],['20-day average',mid],['Lower band',lower]].forEach(([label,value],i)=>{
    counts+=box(0,157+i*47,458,1,'#d7e4e8')+text(0,188+i*47,label,18)+right(458,188+i*47,num(value),19)
  })
  return [art,counts]
}

const periods=['Day','Week','Month','YTD']
function rotation(funds) {
  let art=text(0,24,'Sector ETF',20)
  periods.forEach((label,i)=>{art+=right(480+162*i,24,label,20)})
  funds.forEach(([ticker,...moves],i)=>{
    const y=63+i*42
    art+=text(0,y,ticker,19,green)+text(90,y,sectors[ticker],18)
    moves.forEach((v,j)=>{
      const x=480+162*j
      art+=box(x-138,y-26,150,36,v>0?'#e5f5ef':v<0?'#fce8eb':'#eff3f4',4)+right(x,y,pct(v),19,shade(v))
    })
  })
  return art
}

function tools(slug,title,height) {
  const src=new URL(images+slug+'.png',base).href
  const code=`<a href="${canonical}#${slug}"><img src="${src}" width="1200" height="${height}" style="max-width:100%;height:auto" alt="${title} · TradingNInvestment"></a>`
  return `<div class="tools"><a href="${images}${slug}.png" download="${slug}.png" aria-label="Download ${esc(title)} as PNG">↓ PNG</a>
    <details><summary>Embed</summary><div><label>Embed this chart<textarea readonly rows="4">${esc(code)}</textarea></label>
    <button type="button" data-copy>Copy HTML</button></div></details></div>`
}

export async function writeBreadthPage(root,dist){
  const d=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/breadth.json'),'utf8'))
  const today=d.days.at(-1), {n,up,down,flat}=today, long=d.averages.at(-1)
  const [last,close]=d.bands.at(-1)
  if(d.asof!==today.date || last!==d.asof || d.days.length!==5 || d.days.some(v=>v.n!==v.up+v.down+v.flat)
      || d.funds.length!==11 || d.funds.some(([ticker])=>!sectors[ticker]) || long.window!==200)
    throw Error('Inconsistent market breadth data')
  const stamp=date(d.asof)
  const funds=d.funds.sort((a,b)=>b[1]-a[1])
  const directory=path.join(dist,images)
  fs.mkdirSync(directory,{recursive:true})
  const logo=await sharp(path.join(root,'public/favicon.svg')).resize(53).png().toBuffer()
  async function figure(slug,title,headline,height,art,note) {
    const h=height+240
    const graphic=svg(1200,h,box(0,0,1200,h,'white')+
      text(54,51,title,22,green)+right(1146,51,stamp,22,muted)+text(54,119,headline,46,ink,'start',700)+
      `<g transform="translate(80,155)">${art[0]}</g>`+(art[1]?`<g transform="translate(660,155)">${art[1]}</g>`:'')+
      box(54,h-68,1092,1,'#c3d6dc')+text(100,h-27,'TradingNInvestment',20)+right(1146,h-27,note,18,muted),title)
    await sharp(Buffer.from(graphic),{density:144}).resize(1800)
      .composite([{input:logo,left:81,top:Math.round((h-52)*1.5)}]).png().toFile(path.join(directory,slug+'.png'))
    return tools(slug,title,h)
  }
  const summary=`${up} advanced, ${down} declined and ${flat} were unchanged.`
  const longText=`${ratio(long.above,long.n)} of stocks above the 200-day average`
  const ringArt=ring(today), dayArt=participation(d.days)
  const ma=averages(d), bands=trend(d)
  const exports=await Promise.all([
    figure('advance-decline','S&P 500 market breadth',summary,430,[ringArt,dayArt],'One dot per quoted listing · Yahoo Finance daily closes'),
    figure('moving-averages','S&P 500 moving averages',longText,350,ma,'Closing prices · Black marks indicate 50% and zero'),
    figure('highs-lows','S&P 500 highs, lows and Bollinger Bands',`${d.extremes.highs} new closing highs, ${d.extremes.lows} new lows`,302,bands,'20-session average ± two standard deviations · Yahoo Finance'),
    figure('sector-rotation','Sector rotation · Select Sector SPDR ETFs','S&P 500 sector ETF returns',500,[rotation(funds)],'Price returns · Week = 5 sessions · Month = 21 sessions'),
  ])
  const title='S&P 500 Market Breadth Today: Advance/Decline & % Above 200-Day Moving Average'
  const desc=`${stamp} close. ${summary} ${ratio(long.above,long.n)} finished above their 200-day moving average. Compare 11 sector ETFs.`
  const meta=head({path:route,title,desc,dateFrom:d.bands[0][0],dateTo:d.asof,
    fields:['Advancing stocks','Declining stocks','Stocks above moving averages','Closing highs and lows','Sector ETF price returns'],
    topics:['S&P 500 market breadth','Advance/decline','Sector rotation']})
    .replace('name="twitter:card" content="summary"','name="twitter:card" content="summary_large_image"')
  const og=new URL(images+'advance-decline.png',base).href
  const page=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  ${meta}
  <meta property="og:image" content="${og}"><meta name="twitter:image" content="${og}"><meta property="og:image:alt" content="${esc(summary)} ${stamp}">
  <link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="breadth.css"><script src="breadth.js" defer></script></head>
  <body><main class="mb" data-no-chart-share>
  <nav aria-label="Market data"><a href="/stock-market-today/">Stock Market Today</a><a href="#moving-averages">Moving averages</a><a href="#highs-lows">Highs &amp; lows</a><a href="#sector-rotation">Sector rotation</a><a href="/stock-market-today/market-sentiment/">AAII sentiment ↗</a></nav>
  <section id="advance-decline"><header><div><h1>S&amp;P 500 Market Breadth Today</h1>
  <p>Market close · <time datetime="${d.asof}">${stamp}</time> · ${n} of ${d.universe} listings</p></div>${exports[0]}</header>
  <div class="duo hero">${fragment(430,ringArt,ratio(up,n)+' advancing, one dot per listing') }${fragment(430,dayArt,summary+' Net advances '+sign(up-down,0))}</div>
  <p class="take">${summary} Net breadth was <strong>${pct(100*(up-down)/n)}</strong>.</p>
  <details class="source"><summary>Advance/decline data for the last five sessions</summary>
  ${table('S&P 500 daily breadth',['Close','Up','Down','Flat','Net','Advancing'],d.days.map(v=>[date(v.date),v.up,v.down,v.flat,sign(v.up-v.down,0),ratio(v.up,v.n)]))}
  <p>Each dot represents one listing. Net breadth equals advances minus declines divided by all listings with both closing prices.</p></details>
  </section>
  <section id="moving-averages"><header><div><h2>How many S&amp;P 500 stocks are above their 200-day moving average?</h2>
  <p><strong>${long.above} of ${long.n} (${ratio(long.above,long.n)})</strong> · S&amp;P 500 close ${num(close)}</p></div>${exports[1]}</header>
  <div class="duo">${fragment(350,ma[0],'Share of listings above their simple moving averages')}${fragment(350,ma[1],'S&P 500 distance from each simple moving average')}</div>
  <p class="caption">The black ticks mark 50% for stocks and zero for the index. Only listings with a complete price history for each window count.</p>
  <details class="source"><summary>Moving averages and eligible stock counts</summary>
  ${table('Closing prices vs. simple moving averages',['Sessions','Above','Eligible','Share','Index SMA','Distance'],d.averages.map(v=>[v.window,v.above,v.n,ratio(v.above,v.n),num(v.index),pct(100*(close/v.index-1))]))}</details></section>
  <section id="highs-lows"><header><h2>52-week highs and lows</h2>${exports[2]}</header>
  <div class="duo">${fragment(302,bands[0],'S&P 500 daily closes and 20-day Bollinger Bands')}${fragment(302,bands[1],d.extremes.highs+' closing highs and '+d.extremes.lows+' closing lows')}</div>
  <p class="caption">A new closing high or low must beat all 252 prior closes. The shaded Bollinger Bands span two population standard deviations on either side of the 20-day average.</p></section>
  <section id="sector-rotation"><header><div><h2>Sector rotation today</h2>
  <p>${sectors[funds[0][0]]} (${funds[0][0]}) ranked first at ${pct(funds[0][1])}. ${funds.filter(f=>f[1]>0).length} of 11 ETFs rose.</p></div>${exports[3]}</header>
  <table class="etfs"><caption>Select Sector SPDR ETF price returns</caption>
  <thead><tr><th scope="col">Sector</th>${periods.map((p,i)=>`<th scope="col"${i===0?' aria-sort="descending"':''}><button type="button" data-period="${i}">${p}</button></th>`).join('')}</tr></thead>
  <tbody>${funds.map(([t,...v])=>`<tr><th scope="row">${t} <span>${sectors[t]}</span></th>${v.map(z=>`<td data-return="${z}" class="${z>0?'gain':z<0?'loss':''}">${pct(z)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="caption">Select a column to rank ETFs. Week and month cover 5 and 21 trading sessions. Year to date starts at the previous year’s final close.</p></section>
  <section class="notes"><h2>Sources and timing</h2>
  <p>Closing prices from <a href="https://finance.yahoo.com/quote/%5EGSPC/history/">Yahoo Finance</a> through ${stamp}. Prices reflect stock splits and exclude reinvested dividends. Each calculation uses the <a href="https://en.wikipedia.org/wiki/List_of_S%26P_500_companies">S&amp;P 500 listings</a> in the closing study, including separate share classes.</p>
  <p>The date advances only after the closing data passes validation. The <a href="/stock-market-today/">intraday overview</a> uses a separate quote feed and can cover a different set of stocks. To compare investor expectations with what stocks did next, see <a href="/stock-market-today/market-sentiment/#sentiment-results">AAII investor sentiment vs. the CNN Fear &amp; Greed Index</a>.</p>
  </section></main></body></html>`
  fs.mkdirSync(path.join(dist,route),{recursive:true})
  fs.writeFileSync(path.join(dist,route,'index.html'),page)
}

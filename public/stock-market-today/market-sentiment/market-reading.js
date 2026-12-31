// One renderer for the dated HTML, subsequent quote batches and chart downloads.
const zone='America/New_York'
const symbols=['SPY','DIA','QQQ','IWM','VIX']
const names=['S&amp;P 500','Dow Jones','Nasdaq-100','Russell 2000','Volatility']
const signed=(n,d=1)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(d)
const tone=n=>n>0?'pos':n<0?'neg':''
const localDay=d=>d.toLocaleDateString('sv-SE',{timeZone:zone})
export function marketReading(feed,now=new Date()){
  const stamp=new Date(feed.generated_at_et)
  const day=localDay(stamp)
  const rows=feed.constituents, expected=feed.coverage?.expected
  if(!Number.isFinite(+stamp)||stamp>now||+stamp!==Date.parse(feed.generated_at_utc)||
     !feed.generated_at_et.startsWith(day+'T')||!['open','closed'].includes(feed.market_status)||
     !Array.isArray(rows)||!Number.isInteger(expected)||expected<490||expected>520||
     rows.length<.95*expected||rows.length>expected||rows.length!==feed.coverage.successful||
     new Set(rows.map(r=>r.ticker)).size!==rows.length)throw Error('Incomplete or invalid market update')
  const prior=rows[0].previous_close_date?.slice(0,10)
  const valid=r=>r.price_timestamp?.slice(0,10)===day&&Number.isFinite(r.change_pct)&&
    Number.isFinite(r.price)&&r.price>0&&Number.isFinite(r.previous_close)&&r.previous_close>0
  if(!prior||prior>=day||rows.some(r=>!valid(r)||r.previous_close_date?.slice(0,10)!==prior||Math.abs(100*(r.price/r.previous_close-1)-r.change_pct)>.01))
    throw Error('Inconsistent quote dates or prices')
  const up=rows.filter(r=>r.change_pct>0).length,down=rows.filter(r=>r.change_pct<0).length
  const n=rows.length,flat=n-up-down
  if(up!==feed.breadth.advancing||down!==feed.breadth.declining||flat!==feed.breadth.unchanged)
    throw Error('Invalid market breadth')
  const benchmarks=symbols.map(s=>{
    const q=feed.benchmarks?.find(r=>r.symbol===s)
    if(!q?.available||!valid(q))return null
    const pct=100*(q.price/q.previous_close-1)
    if(Math.abs(pct-q.change_pct)>.001)throw Error('Invalid benchmark return')
    return {symbol:s,price:q.price,previousClose:q.previous_close}
  })
  return marketSnapshot({stamp:stamp.toISOString(),phase:feed.market_status==='closed'?'Close':'Intraday',
    up,down,flat,n,expected,benchmarks},now)
}

// This small, dated snapshot is also used for the published closing edition.
export function marketSnapshot({stamp,phase,up,down,flat,n,expected,benchmarks},now=new Date()){
  const at=new Date(stamp)
  if(!Number.isFinite(+at)||at.toISOString()!==stamp||at>now||!['Close','Intraday'].includes(phase)||
    ![up,down,flat,n,expected].every(v=>Number.isInteger(v)&&v>=0)||n!==up+down+flat||
    expected<490||expected>520||n<.95*expected||n>expected||
    !Array.isArray(benchmarks)||benchmarks.length!==symbols.length)throw Error('Invalid market snapshot')
  const prices=benchmarks.map((q,i)=>{
    if(q===null)return null
    const {symbol,price,previousClose}=q
    if(symbol!==symbols[i]||![price,previousClose].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid benchmark price')
    return {symbol,price,previousClose,change:Number((price-previousClose).toFixed(4)),
      changePercent:Number((100*(price/previousClose-1)).toFixed(4))}
  })
  return {stamp,date:at.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:zone}),
    time:at.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:zone})+' ET',
    phase,up,down,flat,n,expected,benchmarks:prices,quotes:prices.map(q=>q?.changePercent??null),net:100*(up-down)/n}
}

export const marketFeed='https://quant-ai-agent.onrender.com/market/today'
// Half-hour boundaries align in UTC and Eastern time, including after DST changes.
// The exchange-calendar job supplies the session state, including early closes.
export function quoteDue(previous,now=new Date()){
  const day=localDay(now)
  const weekday=new Date(day+'T12:00Z').getUTCDay()
  const hhmm=Number(now.toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).replace(':',''))
  if(!weekday||weekday===6||hhmm<930||hhmm>=1700)return false
  if(previous.phase==='Close'&&localDay(new Date(previous.stamp))===day)return false
  const slot=Math.floor(+now/1800000)*1800000
  return (Date.parse(previous.stamp)<slot||hhmm>=1600)&&+now-slot>=45000
}

// The public same-origin copy remains available when the live quote host is
// cold or blocked. Its market clock is independent of the reviewed outlook.
export function storedMarket(data,now=new Date()){
  const b=data.breadth
  if(data.id!=='market-sentiment'||data.version!==1)throw Error('Unexpected market document')
  return marketSnapshot({stamp:b.observedAt,phase:b.session,up:b.advancing,flat:b.flat,
    down:b.declining,n:b.quoted,expected:b.expected,benchmarks:data.benchmarkPrices},now)
}

export function newerMarket(prior,next){
  return next.stamp>prior.stamp&&!(prior.phase==='Close'&&next.phase!=='Close'&&prior.date===next.date)
}

export async function refreshQuotes(prior,apply,request=fetch){
  let latest=prior
  const check=async(url,parse)=>{
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),18000)
    try{
      const response=await request(url,{cache:'no-store',signal:controller.signal})
      if(!response.ok)return
      const next=parse(await response.json())
      if(newerMarket(latest,next)){
        apply(next)
        latest=next
      }
    }finally{clearTimeout(timer)}
  }
  // Render each improvement immediately, even if the other request times out.
  await Promise.allSettled([check('/stock-market-today/market-sentiment/market-data.json',storedMarket),
    check(marketFeed,marketReading)])
  return latest
}

function breadthSummary({up,flat,down,n,net,date,time,stamp}){
  return `<summary class="breadth-summary">
    <span class="breadth-head"><b>S&amp;P 500 breadth</b><time datetime="${stamp}">${date} · ${time}</time></span>
    <span class="breadth-total ${tone(net)}" title="Net breadth in percentage points">${signed(net)} <small>pts</small></span>
    <span class="breadth-bar">
      <span><b class="pos">${up} up</b><span>${flat} flat</span><b class="neg">${down} down</b></span>
      <i aria-hidden="true" style="--rising:${100*up/n}%;--not-falling:${100*(up+flat)/n}%"></i>
    </span>
    <span class="breadth-more">ETFs &amp; VIX</span>
  </summary>`
}

export function marketPanel(reading){
  const {n,quotes,phase,up,down,net,benchmarks}=reading
  const rows=quotes.map((v,i)=>`<div><b>${symbols[i]}</b><span>${names[i]}${v===null?'':' · '+(i===4?'':'$')+benchmarks[i].price.toFixed(2)}</span><strong class="${i===4?'':tone(v)}">${v===null?'—':signed(v,2)+'%'}</strong></div>`).join('')
  return breadthSummary(reading)+`<div class="market-panel" data-reading='${JSON.stringify(reading)}'>
    <div class="market-quotes" role="group" aria-label="ETFs and volatility compared with the previous close">${rows}</div>
    <p class="market-basis">${phase} · ${n} stocks · Changes from the previous close</p>
    <p class="market-basis">Prices and breadth refresh every 30 minutes during regular trading. Quotes may be delayed. <a href="${marketFeed}">Latest market data</a></p>
    <p id="breadth-calculation" class="market-basis">Net breadth = (${up} up − ${down} down) ÷ ${n} quoted stocks × 100 = ${signed(net)} points.</p>
  </div>`
}

if(typeof document!=='undefined'){
  const card=document.getElementById('marketCard')
  let busy=false
  async function refresh(force=false){
    if(!card||busy||document.hidden)return
    const panel=card.querySelector('[data-reading]')
    if(!panel)return
    const prior=JSON.parse(panel.dataset.reading)
    if(!force&&!quoteDue(prior))return
    busy=true
    try{
      const latest=await refreshQuotes(prior,reading=>{
        const summary=card.querySelector('.breadth-summary')
        const next=document.createElement('template')
        next.innerHTML=marketPanel(reading)
        // Keep the user's expanded state, keyboard focus and chart export buttons.
        if(summary)summary.replaceChildren(...next.content.querySelector('summary').childNodes)
        card.querySelector('[data-reading]').replaceWith(next.content.querySelector('.market-panel'))
      })
      const time=card.querySelector('.breadth-head time')
      if(time)time.textContent=latest.date+' · '+latest.time+(quoteDue(latest)?' · Awaiting new quotes':'')
    }finally{busy=false}
  }
  refresh(true)
  document.addEventListener('visibilitychange',()=>refresh(true))
  window.addEventListener('online',()=>refresh(true))
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true)})
  setInterval(refresh,60000)
}

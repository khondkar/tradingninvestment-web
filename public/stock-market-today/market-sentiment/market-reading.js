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
  if(!prior||prior>=day||rows.some(r=>!valid(r)||r.previous_close_date?.slice(0,10)!==prior))
    throw Error('Inconsistent quote dates or prices')
  const up=rows.filter(r=>r.change_pct>0).length,down=rows.filter(r=>r.change_pct<0).length
  const n=rows.length,flat=n-up-down
  if(up!==feed.breadth.advancing||down!==feed.breadth.declining||flat!==feed.breadth.unchanged)
    throw Error('Invalid market breadth')
  const quotes=symbols.map(s=>{
    const q=feed.benchmarks?.find(r=>r.symbol===s)
    return q?.available&&valid(q)?q.change_pct:null
  })
  return {stamp:stamp.toISOString(),date:stamp.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:zone}),
    time:stamp.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:zone})+' ET',
    phase:feed.market_status==='closed'?'Close':'Intraday',up,down,flat,n,expected,quotes,net:100*(up-down)/n}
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
  const {n,quotes,phase,up,down,net}=reading
  const rows=quotes.map((v,i)=>`<div><b>${symbols[i]}</b><span>${names[i]}</span><strong class="${i===4?'':tone(v)}">${v===null?'—':signed(v,2)+'%'}</strong></div>`).join('')
  return breadthSummary(reading)+`<div class="market-panel" data-reading='${JSON.stringify(reading)}'>
    <div class="market-quotes" role="group" aria-label="ETFs and volatility compared with the previous close">${rows}</div>
    <p class="market-basis">${phase} · ${n} stocks · Changes from the previous close</p>
    <p id="breadth-calculation" class="market-basis">Net breadth = (${up} up − ${down} down) ÷ ${n} quoted stocks × 100 = ${signed(net)} points.</p>
  </div>`
}

if(typeof document!=='undefined'){
  const card=document.getElementById('marketCard')
  let busy=false
  async function refresh(){
    if(!card||busy||document.hidden)return
    busy=true
    try{
      const response=await fetch('https://quant-ai-agent.onrender.com/market/today',{cache:'no-store',signal:AbortSignal.timeout(18000)})
      if(!response.ok)return
      const reading=marketReading(await response.json())
      const panel=card.querySelector('[data-reading]')
      if(reading.stamp>JSON.parse(panel.dataset.reading).stamp){
        const summary=card.querySelector('.breadth-summary')
        const next=document.createElement('template')
        next.innerHTML=marketPanel(reading)
        // Keep the user's expanded state, keyboard focus and chart export buttons.
        if(summary)summary.replaceChildren(...next.content.querySelector('summary').childNodes)
        panel.replaceWith(next.content.querySelector('.market-panel'))
      }
    }catch{
      // Keep the dated, verified reading if quotes are missing or incomplete.
    }finally{busy=false}
  }
  refresh()
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,60000)
}

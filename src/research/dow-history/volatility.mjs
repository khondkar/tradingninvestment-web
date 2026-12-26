export function dowStress(raw){
  const fmt=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
  const dec=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const usd=n=>'$'+Math.round(Math.abs(n)).toLocaleString('en-US')
  const sign=n=>n>0?'+':n<0?'−':''
  const move=n=>sign(n)+dec.format(Math.abs(n))
  const pct=n=>move(n)+'%'
  const color=n=>n<0?'vs-red':'vs-green'
  const series=raw.map(([d,v],i)=>{
    const prev=raw[i-1]?.[1]||v
    return {i,ts:d*86400000,y:new Date(d*86400000).getUTCFullYear(),v,pt:v-prev,r:(v/prev-1)*100}
  })
  const dated=r=>fmt.format(r.ts)
  const eraPairs=[[1920,1940],[1941,1960],[1961,1980],[1981,2000],[2001,2010],[2011,2020],[2021,series.at(-1).y]]
  function profile(a,b){
    const s=series.filter(o=>o.y>=a&&o.y<=b)
    if(s.length<20)return
    let worst=s[0],points=s[0],best=s[0],peak=-1,index=-1
    const vols=[]
    for(let j=0;j<s.length;j++){
      const row=s[j]
      if(row.r<worst.r)worst=row
      if(row.pt<points.pt-1e-7)points=row
      if(row.r>best.r)best=row
      if(j<19)continue
      let avg=0,ss=0
      for(let k=j-19;k<=j;k++)avg+=s[k].r/20
      for(let k=j-19;k<=j;k++)ss+=(s[k].r-avg)**2
      const vol=Math.sqrt(ss/19)
      if(vol>peak){peak=vol;index=j}
      vols.push(vol)
    }
    vols.sort((x,y)=>x-y)
    const typical=(vols[Math.floor(vols.length/2)]+vols[Math.floor((vols.length-1)/2)])/2
    const window=s.slice(index-19,index+1)
    const prev=series[window[0].i-1]
    const big=window.filter(r=>Math.abs(r.r)>=2).length
    const net=(window.at(-1).v/prev.v-1)*100
    const title=a===b?String(a):a+'–'+b
    return {a,b,title,worst,points,best,window,peak,typical,prev,net,big}
  }
  const eras=eraPairs.map(([a,b])=>profile(a,b))
  function frame(p,day,single=false){
    const row=single?p.worst:day?p.window[day-1]:p.prev
    const start=single?series[row.i-1]:p.prev
    const share=row.v/start.v
    return {row,share,balance:share*10000,change:(share-1)*10000,net:(share-1)*100}
  }
  const copy={
    1920:'Sixteen of 20 days moved at least 2%.',
    1941:'The wildest stretch came nine years before the worst day.',
    1961:'The biggest swings came during a rally.',
    1981:'Black Monday erased 22.61% in one day.',
    2001:'Two different days set the loss records.',
    2011:'Eighteen of 20 days moved at least 2%.',
    2021:'A 5.50% fall. Three sessions later, a 7.87% jump.'
  }
  function bars(p,day,mini=false,commonScale=0){
    const scale=commonScale||Math.max(...p.window.map(r=>Math.abs(r.r)))
    return p.window.map((r,j)=>{
      const props='class="'+color(r.r)+(j+1===day?' vs-chosen':'')+(j+1>day?' vs-future':'')+'" style="--size:'+Math.max(.65,44*Math.abs(r.r)/scale).toFixed(2)+'%"'
      if(mini)return '<i '+props+'></i>'
      return `<button type="button" ${props} data-day="${j+1}" aria-pressed="${day===j+1}" aria-label="${dated(r)}, ${pct(r.r)}"><i></i></button>`
    }).join('')
  }
  function marker(p,day){
    const f=frame(p,day)
    return `<b>${dated(f.row)}</b><strong class="${color(f.row.r)}">${pct(f.row.r)}</strong><span><small>$10,000 → </small>${usd(f.balance)}</span>`
  }
  function strip(p,known=true){
    const day=p.window.reduce((j,r,i)=>Math.abs(r.r)>Math.abs(p.window[j].r)?i:j,0)+1
    const anchor=known?p.a:'selected'
    const intro=known?copy[p.a]:p.big+' of 20 sessions moved at least 2%.'
    return `<section id="volatility-${anchor}" class="vs" aria-label="${p.title} volatility and daily records">
      <div class="vs-overline">${p.title} <i></i> Most volatile 20 trading days</div>
      <div class="vs-head">${intro}</div>
      <div class="vs-board"><div class="vs-chart">
        <div class="vs-bound"><span>${dated(p.window[0])}</span><strong class="${color(p.net)}">${pct(p.net)} net</strong><span>${dated(p.window.at(-1))}</span></div>
        <div class="vs-plot" role="group" aria-label="Select a day to see the price move and balance">${bars(p,day)}</div>
        <div class="vs-marker" aria-live="polite">${marker(p,day)}</div>
      </div>
      <div class="vs-ranks">
        <div class="vs-vol"><div><span>Peak volatility</span><strong>${dec.format(p.peak)}%</strong></div><div><span>Typical</span><strong>${dec.format(p.typical)}%</strong></div></div>
        <div class="vs-daily">${[['Biggest daily fall',p.worst,pct(p.worst.r)],['Most points lost',p.points,move(p.points.pt)],['Biggest daily gain',p.best,pct(p.best.r)]].map(([label,r,val])=>`<div><div><span>${label}</span><button type="button" data-record="${r.i}" aria-label="Show ${dated(r)} on the main chart">${dated(r)} ↗</button></div><b class="${color(r.r)}">${val}</b></div>`).join('')}</div>
      </div></div>
      <div class="vs-end"><details><summary>How to read this</summary><p>From ${p.title}, we ranked every run of 20 consecutive daily returns by its sample standard deviation. The peak is the highest daily volatility. Typical is the median across those windows. Neither figure is annualized.</p><p>Bars show percentage moves from the previous close. Their scale fits this window. Pick one to see what $10,000 at the close on ${dated(p.prev)} was worth that day. The three daily records cover the entire period. All figures use TNI’s Dow closing levels and exclude dividends.</p></details><a href="#dow-replay" data-compare="${anchor}">Compare eras ↑</a></div>
    </section>`
  }
  function bindStrip(node,p,visit){
    const choices=[...node.querySelectorAll('[data-day]')]
    function show(el){
      const n=+el.dataset.day
      for(const target of choices){
        const choice=target===el
        target.setAttribute('aria-pressed',choice)
        target.classList.toggle('vs-chosen',choice)
        target.classList.toggle('vs-future',+target.dataset.day>n)
        target.tabIndex=choice?0:-1
      }
      node.querySelector('.vs-marker').innerHTML=marker(p,n)
    }
    choices.forEach((el,j)=>{
      el.tabIndex=el.classList.contains('vs-chosen')?0:-1
      el.onclick=()=>show(el)
      el.onpointerenter=e=>{if(e.pointerType==='mouse')show(el)}
      el.onkeydown=e=>{
        const next=choices[j+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)]
        if(next&&next!==el){e.preventDefault();show(next);next.focus()}
      }
    })
    node.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>visit(b,+b.dataset.record))
  }
  const options=x=>eras.map((e,i)=>'<option value="'+i+'" '+(x===i?'selected':'')+'>'+e.title+'</option>').join('')
  function notes(f){
    const percent=f.share*100
    const count=Math.max(100,Math.ceil(percent-1e-7))
    return Array.from({length:count},(_,j)=>{
      const amount=Math.max(0,Math.min(1,percent-j))
      return '<i class="'+(j>=100?'vr-extra':!amount?'vr-gone':amount<1?'vr-part':'')+'" style="--fill:'+(amount*100).toFixed(1)+'%"></i>'
    }).join('')
  }
  function side(p,i,single,day,commonScale=0){
    const f=frame(p,day,single)
    const change=sign(f.change)+usd(f.change)
    return `<div class="vr-top"><span>${dated(f.row)}</span><b class="${color(f.change)}">${pct(f.net)}</b></div>
      <div class="vr-balance">${usd(f.balance)}</div>
      <div class="vr-unit"><b class="${color(f.change)}">${change}</b><span>${single?move(f.row.pt)+' pts':day?pct(f.row.r)+' that day':'Starting close'}</span></div>
      <div class="vr-cash" aria-hidden="true">${notes(f)}</div>
      ${single?'':`<div class="vr-mini" aria-hidden="true">${bars(p,day,true,commonScale)}</div>`}`
  }
  function verdict(a,b,single,day){
    const l=frame(a,day,single),r=frame(b,day,single)
    const gap=l.balance-r.balance
    if(Math.abs(gap)<.5)return 'Both start at <strong>$10,000</strong>.'
    const worse=gap<0?l:r
    if(single)return 'The '+worse.row.y+' drop cost <strong>'+usd(gap)+' more</strong> on the same $10,000.'
    return 'Day '+day+' &nbsp;·&nbsp; <strong>'+usd(gap)+'</strong> between the two balances.'
  }
  function replay(){
    const L=eras[3],R=eras[5]
    return `<section class="vr" id="dow-replay" aria-labelledby="vr-title">
      <div class="vr-header"><div class="vs-overline"><img alt="" aria-hidden="true" width="25" height="25" src="/favicon.svg">TradingNInvestment <i></i> Dow replay</div><div class="vr-tabs"><button type="button" data-view-mode="single" aria-pressed="true">Worst day</button><button type="button" data-view-mode="replay" aria-pressed="false">20-day replay</button></div></div>
      <h2 id="vr-title">508 points hurt more than 2,997.</h2>
      <div id="vr-deck">Start with $10,000 at the close before each period’s worst day by percentage.</div>
      <div class="vr-compare">${[L,R].map((p,i)=>`<div class="vr-side"><label><span>Period ${i+1}</span><select aria-label="Period ${i+1}" id="vr-${i}">${options(i?5:3)}</select></label><div class="vr-content">${side(p,i,true,20)}</div></div>`).join('')}</div>
      <div id="vr-controller" hidden><button type="button" id="vr-play">▶ Play</button><input type="range" id="vr-seek" min="0" max="20" step="1" value="20" aria-label="Trading day from the beginning of each window"><output id="vr-count" for="vr-seek">20 / 20</output></div>
      <div class="vr-key"><span>Each tile = $100</span><span>Kept</span><span>Lost</span><span id="vr-gained" hidden>Gained</span></div>
      <div id="vr-verdict">${verdict(L,R,true,20)}</div>
      <div class="vs-end"><details><summary>How the replay works</summary>
        <p>In Worst day, each $10,000 balance starts at the previous close. The largest percentage fall can happen on a different day from the largest point loss. The index level changes how much each point is worth.</p>
        <p>In 20-day replay, both balances start fresh at the close before the 20 consecutive trading days with the highest daily volatility in each period. Day 1 aligns those windows by trading session. The small bars show daily percentage changes, on the same scale for both periods. Drag the slider to compare the same step in each window.</p>
        <p>Tiles show $100 each, with fractional tiles at the boundary. Dollars are rounded after calculation from the TNI closing price archive. Dividends and trading costs are excluded.</p></details>
        <a href="#historical-data">Pick your own dates ↓</a></div>
    </section>`
  }
  function bindReplay(){
    const id=s=>document.getElementById('vr-'+s)
    const root=document.getElementById('dow-replay')
    const controls=[id(0),id(1)]
    const panes=[...root.querySelectorAll('.vr-content')]
    const modes=[...root.querySelectorAll('[data-view-mode]')]
    let single=true,day=20,timer
    function stop(){clearInterval(timer);timer=null;id('play').textContent=day===20?'↻ Replay':'▶ Play'}
    function update(){
      const [l,r]=controls.map(el=>eras[+el.value])
      const from=[l,r].map(p=>frame(p,day,single))
      const records=[l,r].map(p=>Math.round(-p.worst.pt))
      const smaller=records[0]<records[1]?0:1
      const counter=[l,r][smaller].worst.r<[l,r][1-smaller].worst.r
      id('title').textContent=!single?'Two eras. Twenty trading days.':counter?records[smaller].toLocaleString('en-US')+' points hurt more than '+records[1-smaller].toLocaleString('en-US')+'.':'Same $10,000. Two different shocks.'
      id('deck').textContent=single?'Start with $10,000 at the close before each period’s worst day by percentage.':'Follow $10,000 through the most volatile 20 trading days in each period.'
      const commonScale=Math.max(...l.window.concat(r.window).map(row=>Math.abs(row.r)))
      for(const [j,p] of [l,r].entries())panes[j].innerHTML=side(p,j,single,day,commonScale)
      id('controller').hidden=single
      id('seek').value=day
      id('count').value=day+' / 20'
      id('gained').hidden=!from.some(f=>f.balance>10000)
      id('verdict').innerHTML=verdict(l,r,single,day)
      modes.forEach((b,i)=>b.setAttribute('aria-pressed',single?i===0:i===1))
      controls.forEach((el,j)=>[...el.options].forEach(o=>o.disabled=o.value===controls[1-j].value))
    }
    const run=()=>{
      if(timer){stop();return}
      if(day===20)day=0
      update()
      id('play').textContent='Ⅱ Pause'
      timer=setInterval(()=>{if(root.hidden||document.hidden||!root.isConnected){stop();return}day++;update();if(day===20)stop()},680)
    }
    modes.forEach((b,j)=>b.onclick=()=>{if(single===(j===0))return;single=j===0;day=20;stop();update();if(!single&&!matchMedia('(prefers-reduced-motion: reduce)').matches)run()})
    controls.forEach(el=>el.onchange=()=>{day=20;stop();update()})
    id('seek').oninput=()=>{day=+id('seek').value;stop();update()}
    id('play').onclick=run
    document.addEventListener('click',e=>{
      const link=e.target.closest('a[href="#dow-replay"]')
      if(!link)return
      const era=eras.findIndex(p=>String(p.a)===link.dataset.compare)
      if(era>=0){
        controls[0].value=String(era)
        controls[1].value=String(era===3?5:3)
        day=20;stop();update()
      }
      if(root.hidden)document.querySelector('#presets [data-span="all"]').click()
      requestAnimationFrame(()=>root.scrollIntoView({block:'start'}))
    })
    update()
  }
  return {eras,strip,bindStrip,profile,replay,bindReplay}
}

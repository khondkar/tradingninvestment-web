// The same function produces the initial HTML and supplies the offline interactions.
export function tradingDays(data,doc){
  const format=(options)=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...options}).format
  const full=format({month:'short',day:'numeric',year:'numeric'})
  const month=format({month:'short'})
  const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:5})
  const units=n=>Math.abs(n)>=1e13?n.toExponential(2):Math.abs(n)>=1e6?compact.format(n):Math.round(n).toLocaleString('en-US')
  const usd=n=>n>0&&n<.5?'<$1':'$'+units(n)
  const pct=n=>(n>0?'+':n<0?'−':'')+(Math.abs(n*100)>=1e5?units(Math.abs(n*100)):Math.abs(n*100).toFixed(2))+'%'
  const tone=n=>n>0?'bd-gain':n<0?'bd-loss':''
  const integer=n=>n.toLocaleString('en-US')
  const rows=data.map(([t,v],i)=>{
    const ms=t*86400000,ym=new Date(ms).toISOString().slice(0,7)
    return {i,ms,v,ym,y:Number(ym.slice(0,4)),r:i?v/data[i-1][1]-1:0}
  })
  const firstYear=rows[1].y,last=rows.at(-1),latest=last.y
  const prior=new Date(last.ms)
  prior.setUTCFullYear(latest-1)
  const years=Array.from({length:latest-firstYear+1},(_,i)=>latest-i)
  const yearOptions=selected=>years.map(y=>`<option value="${y}"${y===selected?' selected':''}>${y}${y===latest?' YTD':''}</option>`).join('')
  const params=()=>({mode:'best',n:2,period:'latest',rangeUsed:false,lo:latest-10,hi:latest-1,range:false})
  let state=params(),sessions,base,end,total,ranked,rank,months,restored=new Set(),result,skips,page=0
  const multi=()=>state.range&&state.hi!==state.lo
  const horizon=()=>state.range?(multi()?state.lo+'–'+state.hi:String(state.lo)):state.period==='latest'?'Last 12 months':state.period
  const best=()=>state.mode==='best'
  const dayName=n=>n===1?'day':'days'
  const quantity=n=>n===1?'one':n===2?'two':integer(n)
  const phrase=()=>state.n===1?state.mode+' day':quantity(state.n)+' '+state.mode+' days'
  const daysLabel=()=>integer(sessions.length)+' trading days'
  const dates=()=>full(base.ms)+' – '+full(end.ms)
  function choosePeriod(){
    sessions=rows.filter(r=>r.i&&(state.range?r.y>=state.lo&&r.y<=state.hi:state.period==='latest'?r.ms>+prior:r.y===Number(state.period)))
    base=rows[sessions[0].i-1]
    end=sessions.at(-1)
    total=end.v/base.v
    months=[]
    for(const r of sessions){
      if(months.at(-1)?.ym!==r.ym)months.push({ym:r.ym,days:[]})
      months.at(-1).days.push(r)
    }
    ranked=sessions.filter(r=>best()?r.r>0:r.r<0).sort((a,b)=>(best()?b.r-a.r:a.r-b.r)||a.i-b.i)
  }
  function calculate(){
    skips=rank.size-restored.size
    result=total
    for(const [i,j] of rank)if(!restored.has(j))result/=1+rows[i].r
  }
  function rankDays(){
    state.n=Math.min(Math.max(1,Math.trunc(state.n)||1),ranked.length)
    rank=new Map(ranked.slice(0,state.n).map((d,i)=>[d.i,i]))
    restored.clear()
    page=0
    calculate()
  }
  choosePeriod()
  rankDays()
  const balance=(label,n)=>`<div><span>${label}</span><b title="$${integer(Math.round(n*10000))}">${usd(n*10000)}</b><strong class="${tone(n-1)}">${pct(n-1)}</strong></div>`
  function comparison(){
    const gap=Math.abs(total-result)*10000
    const label=skips?'Missed '+quantity(skips)+' '+dayName(skips):state.n===2?'Both restored':'All restored'
    return `<div class="bd-amount"><strong>${skips?usd(gap)+(result>total?' more':' less'):'All days held'}</strong><span>on $10,000</span></div>
      <div class="bd-pair">${balance('Stayed invested',total)}<svg aria-hidden="true" viewBox="0 0 42 20"><path d="M2 10h37m-8-8 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${balance(label,result)}</div>`
  }
  function takeaway(){
    if(!skips)return 'Every trading day is included again.'
    const intro='Missing '+quantity(skips)+' '+dayName(skips)
    if(result<1&&total>1)return intro+' turned a gain into a loss.'
    if(result>1&&total<1)return intro+' turned a loss into a gain.'
    return intro+' '+(result>total?'raised':'cut')+' the ending value by '+pct(Math.abs(result/total-1)).slice(1)+'.'
  }
  const label=r=>full(r.ms)+' · '+pct(r.r)+' · Dow '+r.v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const palette=r=>!r?'#cbd5df':(r>0?['#c5e9e1','#73c9b6','#20a48c','#007562']:['#ffdad7','#ff9e96','#ef6167','#bc304e'])[Math.abs(r)>=.02?3:Math.abs(r)>=.01?2:Math.abs(r)>=.005?1:0]
  const monthChange=m=>m.days.at(-1).v/rows[m.days[0].i-1].v-1
  function key(){
    const up=sessions.filter(r=>r.r>0).length,down=sessions.filter(r=>r.r<0).length
    const ramp=sign=>[.001,.006,.01,.03].map(r=>'<i style="background:'+palette(sign*r)+'"></i>').join('')
    const flat=sessions.length-up-down
    return `<span class="bd-gain">${ramp(1)}<span>${up} up</span></span><span class="bd-loss">${ramp(-1)}<span>${down} down</span></span>${flat?'<span class="bd-flat">'+flat+' flat</span>':''}`
  }
  // Describe the period's ranked sessions, even when one has been added back.
  function insight(){
    const first=ranked[0],second=ranked[1],m=months.find(m=>m.ym===first.ym)
    const name=format({month:'long'})(first.ms)
    const when=name+(months.filter(m=>m.ym.slice(-2)===first.ym.slice(-2)).length>1?' '+first.y:'')
    const change=monthChange(m)
    if(state.n===2&&first.ym!==second.ym){
      const gap=Math.abs(first.ms-second.ms)/86400000
      return 'The two '+state.mode+' days were <b>'+gap+' '+dayName(gap)+' apart.</b>'
    }
    const subject=state.n===2?'Both '+state.mode+' days':'The '+state.mode+' day'
    const start=subject+' came in <b>'+when+'</b>'
    const partial=m===months[0]&&state.period==='latest'&&!state.range||m.days.at(-1)===last
    if(partial||!change)return start+'.'
    const still=(best()&&change<0)||(!best()&&change>0)
    return start+'. The Dow '+(still?'still ':'')+(change<0?'lost ':'gained ')+'<b class="'+tone(change)+'">'+pct(change).slice(1)+'</b> that month.'
  }
  const badge=j=>`<span class="bd-number">${j+1}</span>`
  const per=5
  const buttons=()=>ranked.slice(page*per,Math.min(state.n,(page+1)*per)).map((d,k)=>{
    const j=k+page*per
    const verb=restored.has(j)?'Remove':'Add back'
    return `<button type="button" data-restore="${j}" aria-pressed="${restored.has(j)}" aria-label="${verb} ${label(d)}">${badge(j)}<span>${full(d.ms)}</span><b class="${tone(d.r)}">${pct(d.r)}</b><em>${verb}</em></button>`
  }).join('')
  function grid(){
    const cols=Math.max(...months.map(m=>m.days.length))
    const extent=Math.max(...months.map(m=>Math.abs(monthChange(m))))||1
    const mixed=months[0].ym.slice(0,4)!==months.at(-1).ym.slice(0,4)
    return months.map((m,k)=>{
      const a=m.days[0],change=monthChange(m)
      const tag=month(a.ms)+(mixed&&(k===0||m.ym.endsWith('-01'))?' ’'+m.ym.slice(2,4):'')
      const quarter=k>0&&a.ym.slice(-2)%3===1
      return `<div class="bd-row${quarter?' bd-quarter':''}"><span>${tag}</span><div class="bd-cells" style="--columns:${cols}">${m.days.map(r=>{
        const j=rank.get(r.i),chosen=j!==undefined
        return `<button type="button" data-observation="${r.i}" tabindex="${j===0?0:-1}" aria-label="${chosen?'Add back ':'Inspect '}${label(r)}" style="--shade:${palette(r.r)}" ${chosen?'data-rank="'+j+'" aria-pressed="false"':''}>${chosen?(j<9?j+1:'•'):''}</button>`
      }).join('')}</div><i class="bd-month-bar ${tone(change)}" aria-hidden="true" style="--move:${50*Math.abs(change)/extent}%"></i><b class="${tone(change)}">${pct(change)}</b></div>`
    }).join('')
  }
  const readout=r=>`<span>${full(r.ms)}</span><b class="${tone(r.r)}">${pct(r.r)}</b><span>Dow ${r.v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</span>`
  const method=()=>`$10,000 tracks Dow closing prices from ${full(base.ms)} through ${full(end.ms)}. We rank all ${daysLabel()} together by percentage change from the previous close. The ${best()?'largest gains':'largest losses'} are chosen in hindsight. Ties go to the earlier date. Each missed session earns 0% in cash. All other daily returns compound as usual. ${multi()?'The chart compares both balances over the full range.':'The tiles and monthly totals show the original Dow moves, including partial months.'} Dividends, interest, trading costs and taxes are excluded. Figures are rounded after calculation.`
  const make=()=>`<section id="best-days" aria-labelledby="bd-question">
    <div class="bd-top"><div class="bd-brand"><img src="/favicon.svg" width="25" height="25" alt="TNI"><span>Dow Jones</span><i></i><span id="bd-count">${daysLabel()}</span></div><button type="button" id="bd-default" aria-label="Reset all settings">↺ Reset</button></div>
    <h2 id="bd-question">What if you missed the <span id="bd-phrase">${phrase()}?</span></h2>
    <div class="play-controls">
      <div class="play-choice">
        <div class="play-mode" role="group" aria-label="Rank days by return">
          <button type="button" id="bd-best" aria-pressed="true">Best</button><button type="button" id="bd-worst" aria-pressed="false">Worst</button>
        </div>
        <div class="play-step">
          <button type="button" id="bd-minus" aria-label="Miss one fewer day">−</button>
          <label><input id="bd-days" type="number" min="1" max="${ranked.length}" value="2" step="1" inputmode="numeric" aria-label="Number of days to miss"><span id="bd-unit">days</span></label>
          <button type="button" id="bd-plus" aria-label="Miss one more day">+</button>
        </div>
      </div>
      <div class="play-period">
        <select id="bd-period" aria-label="Last 12 months or single year"><option value="latest">Last 12 months</option></select>
        <div id="bd-years" hidden>
          <select id="bd-from" aria-label="First year"></select><span>–</span><select id="bd-to" aria-label="Last year"></select>
        </div>
        <button id="bd-range" type="button" aria-controls="bd-years" aria-expanded="false">Year range</button>
      </div>
    </div>
    <div id="bd-limit" role="status" hidden></div>
    <div class="bd-caption"><span id="bd-date">${dates()}</span><span>Price return</span></div>
    <div class="bd-content">
      <div class="bd-answer">
        <div id="bd-output" aria-live="polite" aria-atomic="true">${comparison()}</div>
        <div class="flow-conclusion" id="bd-summary">${takeaway()}</div>
        <div class="bd-options"><b id="bd-heading">Biggest daily gains</b><button type="button" id="bd-reset" disabled>Undo edits</button></div>
        <div id="bd-toggle">${buttons()}</div>
        <div id="bd-pages" hidden><button type="button" id="bd-prev" aria-label="Previous ranked days">‹</button><span id="bd-page"></span><button type="button" id="bd-next" aria-label="Next ranked days">›</button></div>
      </div>
      <div class="bd-calendar">
        <div id="bd-daily">
          <div class="bd-scale"><b>Daily returns</b><div id="bd-key">${key()}</div><span>Month<span>ly return</span></span></div>
          <div id="bd-grid" role="group" aria-label="One tile per trading day. Darker colors show larger moves. Arrow keys inspect a day. Select a numbered day to add it back.">${grid()}</div>
          <div class="bd-reading" id="bd-insight">${insight()}</div>
          <div id="bd-detail" role="status" aria-atomic="true">${readout(ranked[0])}</div>
        </div>
        <div id="bd-growth" hidden>
          <div class="bd-scale"><b>Growth of $10,000</b><span id="bd-axis"></span></div>
          <div class="play-legend"><span>Stayed invested</span><span id="bd-scenario"></span></div>
          <div id="bd-trace" tabindex="0" role="slider" aria-label="Compare balances by trading session" aria-valuemin="0"></div>
          <div id="bd-values"></div>
        </div>
      </div>
    </div>
    <div class="bd-foot"><details><summary>How it works</summary><p id="bd-method">${method()}</p><a href="#method">TNI Dow archive and sources</a><a href="#hx-explore" id="bd-explore">Try custom dates</a></details><span class="flow-basis">Price returns · No dividends</span></div>
  </section>`
  if(!doc)return {markup:make(),pair:[total-1,result-1].map(v=>'<b class="'+tone(v)+'">'+pct(v)+'</b>')}
  const box=doc.getElementById('best-days')
  const id=x=>doc.getElementById('bd-'+x)
  id('period').insertAdjacentHTML('beforeend',yearOptions())
  id('from').innerHTML=yearOptions(state.lo)
  id('to').innerHTML=yearOptions(state.hi)
  const trace=id('trace')
  // Move the existing controls, keeping form state, keyboard order and handlers on rotation.
  const phone=doc.defaultView.matchMedia('(max-width:730px)')
  const find=s=>box.querySelector(s)
  const calendar=find('.bd-calendar')
  const compactMoves=[
    [find('.play-period'),find('.bd-top')],
    [id('default'),find('.bd-foot')],
    [find('.play-controls'),find('.bd-answer'),find('.bd-options')],
    [id('limit'),find('.bd-answer'),find('.bd-options')],
    [calendar,find('.bd-answer'),find('.bd-options')],
    [id('summary'),find('.bd-foot details'),id('method')],
    [find('.bd-caption'),find('.bd-answer'),find('.bd-options')]
  ].map(([node,parent,before])=>{
    const original=doc.createComment('position')
    node.before(original)
    return small=>small?parent.insertBefore(node,before||null):original.after(node)
  })
  const placeControls=()=>{
    for(const move of compactMoves)move(phone.matches)
    find('.bd-caption span+span').textContent=phone.matches?'No dividends':'Price return'
    id('reset').textContent=phone.matches?'Undo':'Undo edits'
    id('default').textContent=phone.matches?'Reset':'↺ Reset'
    calendar.classList.remove('play-inspecting')
  }
  placeControls()
  phone.addEventListener('change',placeControls)
  // Keep the readout in the same space as the insight, without shifting the grid.
  const showReadout=e=>{
    if(e.target.closest('.bd-cells')&&!e.target.closest('button'))return
    calendar.classList.toggle('play-inspecting',!!e.target.closest('#bd-trace,[data-observation]'))
  }
  calendar.addEventListener('pointerover',showReadout)
  calendar.addEventListener('pointerdown',showReadout)
  calendar.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse')calendar.classList.remove('play-inspecting')
  })
  box.addEventListener('focusin',showReadout)
  box.addEventListener('focusout',e=>{
    if(!box.contains(e.relatedTarget))calendar.classList.remove('play-inspecting')
  })
  box.addEventListener('pointerdown',e=>{
    if(!calendar.contains(e.target))calendar.classList.remove('play-inspecting')
  })
  let series=[],plotWidth=0,pointer=0
  // Compare both paths over every trading session, even when the chart is downsampled.
  function makeSeries(){
    let value=10000
    series=[[base,value,value]]
    for(const r of sessions){
      const j=rank.get(r.i)
      if(j===undefined||restored.has(j))value*=1+r.r
      series.push([r,10000*r.v/base.v,value])
    }
    pointer=series.length-1
    drawLines()
  }
  function drawLines(){
    if(!multi()||!series.length)return
    const width=trace.clientWidth||380,height=width<395?235:288
    const left=9,right=width-69,top=18,bottom=height-32
    plotWidth=width
    const x=i=>left+i*(right-left)/(series.length-1)
    let low=Infinity,high=0
    for(const [,a,b] of series){low=Math.min(low,a,b);high=Math.max(high,a,b)}
    const logarithmic=high/low>15
    const f=logarithmic?Math.log:v=>v
    const min=f(low),max=f(high),span=max-min||1
    const y=n=>bottom-(f(n)-min)/span*(bottom-top)
    const cash=n=>n>=1e13?n.toExponential(1):new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:3}).format(n)
    const tick=(x,y,s,pos)=>`<text x="${x}" y="${y}" text-anchor="${pos}" fill="#314d62" font-size="12.5" font-weight="590">${s}</text>`
    let svg=`<svg width="100%" viewBox="0 0 ${width} ${height}" aria-hidden="true">`
    for(let k=0;k<=4;k++){
      const val=min+span*k/4,yy=bottom-(bottom-top)*k/4
      svg+=`<path d="M${left} ${yy}H${right}" stroke="#d9e5ec"/>`+tick(width-1,yy+4,'$'+cash(logarithmic?Math.exp(val):val),'end')
    }
    svg+=tick(0,height-6,full(base.ms),'start')+tick(width,height-6,full(end.ms),'end')
    if(width>390)svg+=tick((right+left)/2,height-6,series[Math.floor(series.length/2)][0].y,'middle')
    // Retain the high and low in each pixel as well as both sides of a missed day.
    const keep=new Set([0,sessions.length])
    for(let i=0;i<series.length;){
      const start=i,px=Math.floor(x(i))
      while(i<series.length&&Math.floor(x(i))===px)i++
      for(const k of [1,2]){
        let hi=start,lo=start
        for(let j=start+1;j<i;j++){
          if(series[j][k]>series[hi][k])hi=j
          if(series[j][k]<series[lo][k])lo=j
        }
        keep.add(hi);keep.add(lo)
      }
    }
    if(rank.size<=100)for(const i of rank.keys()){keep.add(i-base.i);keep.add(i-base.i-1)}
    const shown=[...keep].sort((a,b)=>a-b)
    const colors=['','#235da7',best()?'#a72345':'#007363']
    for(const k of [1,2]){
      const d=shown.map(i=>x(i).toFixed(1)+' '+y(series[i][k]).toFixed(1)).join('L')
      svg+=`<path d="M${d}" fill="none" stroke="${colors[k]}" stroke-width="${k===1?2.6:2.1}" stroke-linejoin="round" stroke-linecap="round" ${k===2?'stroke-dasharray="6 3"':''}/>`
    }
    if(rank.size<=12)for(const [i,j] of rank)if(!restored.has(j)){
      const at=i-base.i
      svg+=`<circle cx="${x(at)}" cy="${y(series[at][2])}" fill="${colors[2]}" stroke="#fff" stroke-width="1.6" r="4.4"/>`
    }
    svg+=`<g id="bd-hair"><path d="M0 ${top}V${bottom}" stroke="#7891a2" stroke-dasharray="3 3"/><circle r="4.6" fill="${colors[1]}" stroke="#fff" stroke-width="1.6"/><circle r="4.6" fill="${colors[2]}" stroke="#fff" stroke-width="1.6"/></g></svg>`
    trace.innerHTML=svg
    trace.setAttribute('aria-valuemax',sessions.length)
    id('axis').textContent=logarithmic?'Log scale':''
    id('scenario').textContent=skips?'Missed '+integer(skips)+' '+dayName(skips):'All restored'
    function inspect(position){
      pointer=Math.min(Math.max(0,position),series.length-1)
      const [d,a,b]=series[pointer]
      const hair=id('hair')
      hair.setAttribute('transform','translate('+x(pointer)+' 0)')
      hair.children[1].setAttribute('cy',y(a))
      hair.children[2].setAttribute('cy',y(b))
      id('values').innerHTML=`<span>${full(d.ms)}</span><b>${usd(a)}</b><b>${usd(b)}</b>`
      trace.setAttribute('aria-valuenow',pointer)
      trace.setAttribute('aria-valuetext',full(d.ms)+', stayed invested '+usd(a)+', scenario '+usd(b))
    }
    inspect(pointer)
    const inspectAt=e=>inspect(Math.round((e.clientX-trace.getBoundingClientRect().left-left)/(right-left)*sessions.length))
    trace.onpointerdown=trace.onpointermove=inspectAt
    trace.onpointerleave=e=>{if(e.pointerType==='mouse')inspect(sessions.length)}
    trace.onkeydown=e=>{
      const move={ArrowRight:pointer+1,ArrowLeft:pointer-1,ArrowUp:pointer+1,ArrowDown:pointer-1,Home:0,End:sessions.length}
      if(e.key in move){e.preventDefault();inspect(move[e.key])}
    }
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(trace.clientWidth&&trace.clientWidth!==plotWidth)drawLines()}).observe(trace)
  let inspected
  function sample(i){
    if(inspected?.isConnected&&inspected.dataset.observation===String(i))return
    inspected?.classList.remove('bd-inspected')
    inspected=box.querySelector('[data-observation="'+i+'"]')
    inspected?.classList.add('bd-inspected')
    id('detail').innerHTML=readout(rows[i])
  }
  function list(){
    const active=doc.activeElement
    const focused=active?.dataset.restore
    id('toggle').style.setProperty('--shown',Math.min(state.n,per))
    id('toggle').innerHTML=buttons()
    if(focused!==undefined)box.querySelector('[data-restore="'+focused+'"]')?.focus({preventScroll:true})
    id('pages').hidden=state.n<=per
    id('prev').disabled=page===0
    id('next').disabled=(page+1)*per>=state.n
    id('page').textContent=(page*per+1)+'–'+Math.min(state.n,(page+1)*per)+' of '+integer(state.n)
  }
  function render(){
    calculate()
    box.dataset.mode=state.mode
    id('heading').textContent=best()?'Biggest daily gains':'Biggest daily losses'
    id('output').innerHTML=comparison()
    id('summary').textContent=takeaway()
    id('reset').disabled=!restored.size
    id('phrase').textContent=phrase()+'?'
    const big=Math.max(result,total)*10000
    id('output').className=big>=1e6?'play-big':big>=1e5?'play-medium':''
    list()
    if(multi())makeSeries()
    else for(const tile of id('grid').querySelectorAll('[data-rank]')){
      const j=Number(tile.dataset.rank),kept=restored.has(j)
      tile.setAttribute('aria-pressed',String(kept))
      tile.setAttribute('aria-label',(kept?'Remove ':'Add back ')+label(ranked[j]))
    }
    const jump=doc.querySelector('.bd-jump')
    const intro=skips===state.n?'Missed the '+phrase()+'?':skips?'Missed '+integer(skips)+' '+dayName(skips)+'?':'Stayed invested'
    jump.querySelector('.bd-jump-text').firstChild.nodeValue=intro
    jump.querySelector('small').textContent=horizon()
    jump.setAttribute('aria-label',intro+' '+horizon()+'. '+pct(total-1)+' versus '+pct(result-1))
    const pair=jump.querySelectorAll('.bd-jump-pair b')
    for(const [i,v] of [total-1,result-1].entries()){
      pair[i].textContent=pct(v)
      pair[i].className=tone(v)
    }
    jump.classList.toggle('play-wide',big>=1e6||state.n>99)
  }
  function setQuery(reselect=true,typing=false){
    calendar.classList.remove('play-inspecting')
    if(reselect)choosePeriod()
    const limited=state.n>ranked.length
    rankDays()
    id('limit').textContent=limited?'This period has '+integer(ranked.length)+' '+(best()?'up':'down')+' days. All are selected.':''
    id('limit').hidden=!limited
    id('days').max=ranked.length
    id('days').closest('.play-step').classList.toggle('play-long',state.n>=100)
    if(!typing||+id('days').value!==state.n)id('days').value=state.n
    id('days').title='1 to '+integer(ranked.length)+' '+(best()?'positive':'negative')+' trading days'
    id('unit').textContent=dayName(state.n)
    id('minus').disabled=state.n===1
    id('plus').disabled=state.n>=ranked.length
    id('best').setAttribute('aria-pressed',String(best()))
    id('worst').setAttribute('aria-pressed',String(!best()))
    id('period').hidden=state.range
    id('period').value=state.period
    id('years').hidden=!state.range
    id('from').value=state.lo
    id('to').value=state.hi
    id('range').textContent=state.range?'Single year':'Year range'
    id('range').setAttribute('aria-expanded',String(state.range))
    id('count').textContent=daysLabel()
    id('date').textContent=dates()
    box.classList.toggle('play-chart',multi())
    id('daily').hidden=multi()
    id('growth').hidden=!multi()
    id('method').textContent=method()
    id('explore').hidden=state.range
    if(!multi()){
      id('key').innerHTML=key()
      id('insight').innerHTML=insight()
      id('grid').innerHTML=grid()
      sample(ranked[0].i)
    }
    render()
  }
  id('period').onchange=e=>{state.period=e.target.value;state.rangeUsed=false;setQuery()}
  id('range').onclick=()=>{
    state.range=!state.range
    if(state.range&&!state.rangeUsed&&state.period!=='latest'){
      state.lo=Number(state.period)
      state.hi=Math.min(latest,state.lo+9)
      if(state.lo===latest)state.lo=latest-9
    }
    state.rangeUsed=true
    setQuery()
  }
  id('from').onchange=e=>{
    state.lo=Number(e.target.value)
    if(state.lo>state.hi)state.hi=state.lo
    setQuery()
  }
  id('to').onchange=e=>{
    state.hi=Number(e.target.value)
    if(state.hi<state.lo)state.lo=state.hi
    setQuery()
  }
  for(const mode of ['best','worst'])id(mode).onclick=()=>{if(mode!==state.mode){state.mode=mode;setQuery()}}
  id('days').onfocus=e=>e.target.select()
  id('days').oninput=e=>{if(e.target.valueAsNumber>=1){state.n=e.target.valueAsNumber;setQuery(false,true)}}
  id('days').onchange=()=>id('days').value=state.n
  id('days').onblur=()=>id('days').value=state.n
  id('days').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
  id('plus').onclick=()=>{state.n++;setQuery(false)}
  id('minus').onclick=()=>{state.n--;setQuery(false)}
  id('default').onclick=()=>{state=params();setQuery()}
  id('reset').onclick=()=>{restored.clear();render()}
  id('next').onclick=()=>{page++;list()}
  id('prev').onclick=()=>{page--;list()}
  box.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if('observation'in b.dataset)sample(+b.dataset.observation)
    const j=b.dataset.rank??b.dataset.restore
    if(j===undefined)return
    if(restored.has(+j))restored.delete(+j);else restored.add(+j)
    page=Math.floor(Number(j)/per)
    if(!multi())sample(ranked[+j].i)
    id('limit').hidden=true
    render()
  })
  id('grid').onpointerover=e=>{if(e.target.dataset.observation)sample(+e.target.dataset.observation)}
  id('grid').onpointermove=e=>{
    if(e.pointerType!=='touch')return
    const cell=doc.elementFromPoint(e.clientX,e.clientY)?.closest('[data-observation]')
    if(cell)sample(+cell.dataset.observation)
  }
  id('grid').onfocusin=e=>{
    const b=e.target.closest('[data-observation]');if(!b)return
    const old=id('grid').querySelector('[tabindex="0"]')
    if(old)old.tabIndex=-1
    b.tabIndex=0;sample(+b.dataset.observation)
  }
  id('grid').onkeydown=e=>{
    const b=e.target.closest('[data-observation]');if(!b)return
    const i=+b.dataset.observation
    let next
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')next=id('grid').querySelector('[data-observation="'+(i+(e.key==='ArrowRight'?1:-1))+'"]')
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      const row=b.closest('.bd-row')
      const other=e.key==='ArrowUp'?row.previousElementSibling:row.nextElementSibling
      const cells=other?.querySelector('.bd-cells')
      if(cells)next=cells.children[Math.min(cells.children.length-1,[...b.parentElement.children].indexOf(b))]
    }else return
    e.preventDefault();if(next)next.focus()
  }
  id('explore').addEventListener('click',()=>{
    const freq=doc.getElementById('hx-freq'),period=doc.getElementById('hx-period'),date=doc.getElementById('hx-date')
    freq.value='daily'
    period.value=id('period').value==='latest'?'1Y':'YTD'
    date.value=id('period').value==='latest'?new Date(end.ms).toISOString().slice(0,10):id('period').value===String(latest)?new Date(end.ms).toISOString().slice(0,10):id('period').value+'-12-31'
    period.dispatchEvent(new Event('change',{bubbles:true}))
  })
  render()
}

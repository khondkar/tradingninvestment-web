// Price history as a set of trading intervals. Each tile is one close-to-close return.
export function tileStory(state,t,host) {
  const {list,start,end,freq,ratio}=state
  if(list.length<2){if(host)host.replaceChildren();return ''}
  const {pct,num,tone,date}=t
  const unit=freq==='daily'?'day':freq==='monthly'?'month':'year'
  const events=list.slice(1).map((r,i)=>({i,date:date(r.d),from:date(list[i].d),key:r.key,close:r.v,ratio:r.v/list[i].v-1}))
  const sorted=[...events].sort((a,b)=>b.ratio-a.ratio)
  const up=sorted.filter(o=>o.ratio>0),down=sorted.filter(o=>o.ratio<0).reverse()
  const n=events.length
  const perPage=252
  const green=['#b2e7da','#6dcdb7','#25aa91','#00836f','#005747']
  const red=['#ffd2cf','#ffa198','#f26a67','#d53950','#9d1233']
  const limit=events.map(r=>Math.abs(r.ratio)).sort((a,b)=>a-b)[Math.floor((n-1)*.95)]||0.01
  const money=v=>'$'+Math.round(v).toLocaleString('en-US')
  const style=v=>v===0?'#d7e3ea':(v>0?green:red)[Math.min(4,Math.floor(Math.abs(v)/limit*4))]
  let selected=new Set(),mode='best',page=0,hoverIndex=0
  const choose=which=>{
    mode=which
    const picks=which==='best'?up.slice(0,2):which==='worst'?down.slice(0,2):[]
    selected=new Set(picks.map(r=>r.i))
    hoverIndex=picks[0]?.i??n-1
    page=Math.floor(hoverIndex/perPage)
  }
  choose(up.length?'best':'worst')
  const cut=()=>Array.from(selected).map(i=>events[i]).sort((a,b)=>a.i-b.i)
  const revised=()=>Math.expm1(Math.log1p(ratio)-cut().reduce((a,r)=>a+Math.log1p(r.ratio),0))
  function output(){
    const value=revised()
    const diff=10000*(value-ratio)
    const total=selected.size
    const qualifier=mode==='custom'?'':mode+' '
    const which=(total===1?'one':total===2?'two':total)+' '+qualifier+unit+(total===1?'':'s')
    const head=total===0?'Which '+unit+' mattered most?':mode==='best'&&ratio>0&&value<0?
      (total===2?'Two '+unit+'s':'One '+unit)+(total===2?' turned':' turned')+' a loss into a gain.':
      mode==='worst'&&ratio<0&&value>0?(total===2?'Two '+unit+'s':'One '+unit)+' erased the gain.':
      'What if you missed '+(mode==='custom'?'': 'the ')+which+'?'
    return `<div class="vt-question">${head}</div><div class="vt-values"><div><span>All ${n.toLocaleString('en-US')} ${unit}${n===1?'':'s'}</span><b class="${tone(ratio)}">${pct(ratio)}</b><strong>${money(10000*(1+ratio))}</strong></div><svg viewBox="0 0 60 22" aria-hidden="true"><path d="M1 11h56m-10-9 10 9-10 9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg><div><span>${total?'Without '+(mode==='custom'?'your pick'+(total>1?'s':''):'the '+qualifier+total):'No exclusions'}</span><b class="${tone(value)}">${pct(value)}</b><strong>${money(10000*(1+value))}</strong></div></div>
      <div class="vt-diff">${total&&Math.abs(diff)>.5?'<strong>'+money(Math.abs(diff))+(diff<0?' less':' more')+'</strong> on the same $10,000.':'Start with $10,000. Select a tile to sit out that '+unit+'.'}</div>`
  }
  const tileLabel=o=>o.date+' · '+pct(o.ratio)+' · DJIA '+num(o.close)
  function paintGrid(){
    return events.slice(page*perPage,(page+1)*perPage).map(o=>`<button type="button" tabindex="${hoverIndex===o.i?0:-1}" data-cell="${o.i}" style="--tile:${style(o.ratio)}" aria-label="Sit out ${tileLabel(o)}" aria-pressed="${selected.has(o.i)}"></button>`).join('')
  }
  const chips=()=>cut().map(o=>`<button type="button" data-undo="${o.i}" aria-label="Restore ${o.date}">${o.date} <b class="${tone(o.ratio)}">${pct(o.ratio)}</b> ×</button>`).join('')
  const foot=()=>`<span>${events[perPage*page].date}</span><span>${events[Math.min(n,perPage*(page+1))-1].date}</span>`
  const sample=i=>`<b>${events[i].date}</b><span class="${tone(events[i].ratio)}">${pct(events[i].ratio)}</span><span>${num(events[i].close)}</span>`
  const name=unit==='day'?'trading day':unit+'ly interval'
  const content=`<div class="vt">
    <div class="vt-head"><span>TRADINGNINVESTMENT <em> / </em> ${freq==='daily'?'Daily':freq==='monthly'?'Monthly':'Yearly'} returns</span><div class="vt-view"><button type="button" aria-pressed="true" data-view="map">Explore</button><button type="button" aria-pressed="false" data-view="line">Price line</button></div></div>
    <div class="vt-map">
      <div class="vt-body"><div class="vt-left"><div class="vt-live" aria-live="polite">${output()}</div>
      <div class="vt-presets"><button type="button" data-case="best" aria-pressed="${mode==='best'}" ${up.length?'':'disabled'}>Best ${Math.min(up.length,2)}</button><button type="button" data-case="worst" aria-pressed="${mode==='worst'}" ${down.length?'':'disabled'}>Worst ${Math.min(down.length,2)}</button><button type="button" data-case="clear">Reset</button></div>
      </div><div class="vt-right">
        <div class="vt-instruction"><b>Tap a tile to skip a ${unit}.</b><span>${up.length.toLocaleString('en-US')} up · ${down.length.toLocaleString('en-US')} down${n-up.length-down.length?' · '+(n-up.length-down.length)+' flat':''}</span></div>
        <div class="vt-grid" role="group" aria-label="Returns by ${unit}. Arrow keys move between observations. Select up to five to exclude." style="--cols:${Math.min(28,n)};--mobile:${Math.min(18,n)}">${paintGrid()}</div>
        <div class="vt-edge">${foot()}</div>
        <div class="vt-key"><span>Loss</span>${[...red.slice().reverse(),...green].map(v=>'<i style="background:'+v+'"></i>').join('')}<span>Gain</span><b>× Skipped</b></div>
        <div class="vt-sample">${sample(hoverIndex)}</div>
        <div class="vt-turn" ${n>perPage?'':'hidden'}><button type="button" data-step="-1">← Earlier</button><span></span><button type="button" data-step="1">Later →</button></div>
      </div></div>
      <div class="vt-bottom"><b>Skipped ${unit}s</b><div class="vt-chips">${chips()}</div><span class="vt-msg" role="status"></span></div>
      <details><summary>How the ${n.toLocaleString('en-US')} tiles work</summary>
        <p>Read from left to right, then down. Each tile is one ${name} from the preceding close. Darker colors mark larger moves within this selection. Select up to five intervals to replace their returns with zero.</p>
        <p>The comparison starts at ${num(start.v)} on ${date(start.d)} and ends on ${date(end.d)}. It assumes the money stays in cash for each skipped interval, earns no interest and follows the index again at that interval’s close. The first and last intervals can be partial. Best and worst dates are known only in hindsight. Returns exclude dividends, taxes and trading costs.</p>
      </details>
    </div>
  </div>`
  if(!host)return content
  host.innerHTML=content
  const q=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)]
  const line=host.parentElement.querySelector('.vt-original')
  const grid=q('.vt-grid')
  const setPage=()=>{
    q('.vt-turn span').textContent=(page+1)+' / '+Math.ceil(n/perPage)
    q('[data-step="-1"]').disabled=page===0
    q('[data-step="1"]').disabled=(page+1)*perPage>=n
    q('.vt-edge').innerHTML=foot()
  }
  setPage()
  function update(redo=false){
    q('.vt-live').innerHTML=output()
    q('.vt-chips').innerHTML=chips()
    q('.vt-bottom').hidden=!selected.size
    q('.vt-msg').textContent=selected.size===5?'Five selected. Restore one to pick another.':''
    if(redo){grid.innerHTML=paintGrid();setPage()}
    all('[data-cell]').forEach(b=>b.setAttribute('aria-pressed',selected.has(+b.dataset.cell)))
    all('[data-case]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.case===mode))
    q('.vt-sample').innerHTML=sample(hoverIndex)
  }
  function inspect(el,focus){
    if(!el)return
    hoverIndex=+el.dataset.cell
    q('.vt-sample').innerHTML=sample(hoverIndex)
    if(focus){
      const old=q('[data-cell][tabindex="0"]')
      if(old)old.tabIndex=-1
      el.tabIndex=0
    }
  }
  grid.onpointerover=e=>inspect(e.target.closest('[data-cell]'),false)
  grid.onfocusin=e=>inspect(e.target.closest('[data-cell]'),true)
  grid.onkeydown=e=>{
    const el=e.target.closest('[data-cell]')
    if(!el)return
    const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const offset={ArrowRight:1,ArrowLeft:-1,ArrowUp:-cols,ArrowDown:cols}[e.key]
    if(offset){e.preventDefault();q('[data-cell="'+(+el.dataset.cell+offset)+'"]')?.focus()}
  }
  host.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const v=b.dataset
    if(v.view){
      line.hidden=v.view!=='line'
      q('.vt-map').hidden=!line.hidden
      all('[data-view]').forEach(el=>el.setAttribute('aria-pressed',el===b))
    }else if(v.case){choose(v.case);update(true)}
    else if(v.step){
      page+=+v.step;hoverIndex=page*perPage
      grid.innerHTML=paintGrid();setPage();q('.vt-sample').innerHTML=sample(hoverIndex)
    }else if('cell'in v||'undo'in v){
      const i=+(v.cell??v.undo)
      if(selected.has(i))selected.delete(i)
      else if(selected.size<5)selected.add(i)
      else return
      mode='custom'
      hoverIndex=i
      update()
      if('undo'in v)(q('[data-cell="'+i+'"]')||q('[data-case="clear"]')).focus({preventScroll:true})
    }
  }
}

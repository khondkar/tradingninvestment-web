import {startReadingNav} from './dow-reading-nav.mjs'
import {attachDowExports} from './dow-share.mjs'
import {drawDowCard} from './dow-chart-art.mjs'
import {tradingDays} from './trading-days.mjs'
import {historyTools} from './history-tools.mjs'
import {tileStory} from './tile-story.mjs'

function enableHistory(createTools,tileStory) {
  const id=s=>document.getElementById('hx-'+s)
  if(!id('lookup'))return
  const tools=createTools(JSON.parse(document.getElementById('sessions').textContent))
  let current,offset=0
  function page(){
    const total=current.list.length
    id('rows').innerHTML=tools.table(current,offset)
    id('newer').disabled=offset===0
    id('older').disabled=offset+10>=total
    id('page').textContent=(offset+1)+'–'+Math.min(total,offset+10)+' of '+total.toLocaleString('en-US')
  }
  function draw(){
    try{current=tools.windowFor(id('date').value,id('period').value,id('freq').value)}
    catch(e){
      id('error').textContent=e.message+' The results below still show '+tools.date(current.end.d)+'.'
      id('date').value=current.asof
      id('period').value=current.period
      id('freq').value=current.freq
      return
    }
    id('error').textContent=''
    id('result').innerHTML=tools.summary(current,true)
    if(id('explore'))tileStory(current,tools,id('explore'))
    id('status').textContent=tools.date(current.end.d)+' close '+tools.num(current.end.v)+'. Period return '+tools.pct(current.ratio)+'. '+current.note
    offset=0
    page()
  }
  id('lookup').addEventListener('submit',e=>{e.preventDefault();draw()})
  for(const key of ['date','period','freq'])id(key).addEventListener('change',draw)
  id('latest').onclick=()=>{id('date').value=tools.last.key;draw()}
  id('from-chart').onclick=()=>{
    id('date').value=document.getElementById('active-date').dataset.iso||tools.last.key
    id('freq').value='daily'
    draw()
  }
  id('older').onclick=()=>{offset+=10;page()}
  id('newer').onclick=()=>{offset-=10;page()}
  id('csv').onclick=()=>{
    const csv=['Date,DJIA close,Point change,Price change (%)',...current.list.map((r,i,arr)=>{
      const prev=arr[i-1]
      return [r.key,r.v.toFixed(2),prev?(r.v-prev.v).toFixed(2):'',prev?((r.v/prev.v-1)*100).toFixed(4):''].join(',')
    })].join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    a.download='TNI-Dow-'+current.freq+'-'+current.start.key+'-'+current.end.key+'.csv'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  id('print').onclick=()=>{
    id('print-sheet')?.remove()
    const recent=tools.windowFor(current.asof,'14D','daily')
    const sheet=document.createElement('section')
    sheet.id='hx-print-sheet'
    sheet.innerHTML='<div class="hx-note">TradingNInvestment · DJIA historical data</div><h2>Dow Jones · 14 calendar days</h2>'+tools.summary(recent)+'<table><thead>'+id('heads').innerHTML+'</thead><tbody>'+tools.table(recent,0)+tools.table(recent,10)+'</tbody></table><div class="hx-note">TNI Dow archive · Changes from the preceding row in time. The earliest row is the starting close. Data through '+tools.date(recent.end.d)+'.</div>'
    document.body.append(sheet)
    const done=()=>sheet.remove()
    window.addEventListener('afterprint',done,{once:true})
    window.print()
  }
  function go(){
    const match=/^#djia-(14D|1M|3M|6M|YTD|1Y|2Y|5Y|10Y|20Y|30Y|50Y|100Y|monthly|yearly|daily)$/.exec(location.hash)
    if(!match)return
    id('period').value=tools.periods.includes(match[1])?match[1]:match[1]==='yearly'?'100Y':match[1]==='monthly'?'10Y':'1Y'
    id('freq').value=tools.periods.includes(match[1])?'daily':match[1]
    id('date').value=tools.last.key
    draw()
    requestAnimationFrame(()=>document.getElementById('historical-data').scrollIntoView({block:'start'}))
  }
  window.addEventListener('hashchange',go)
  document.querySelectorAll('a[href^="#djia-"]').forEach(a=>a.addEventListener('click',()=>{if(a.hash===location.hash)go()}))
  draw();go()
}

// The local chart-first copy keeps its existing chart, story order and archive links.
function readingFlow(startReadingNav){
  const id=x=>document.getElementById(x)
  const root=id('history'),content=id('dow-content'),book=id('all-stories')
  if (!book||!id('period-2021')||document.documentElement.hasAttribute('data-chart-only'))return
  const el=(tag,cls,txt)=>{
    const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e
  }
  const fold=(node,label,key='')=>{
    const det=el('details','lb-fold')
    if(key)det.id=key
    det.append(el('summary','',label))
    node.before(det)
    det.append(node)
    return det
  }
  // The original chart owns all range selection, including the seven-story default.
  const chart=id('interactive-dow')
  const foot=chart.querySelector('.footline')
  const control=el('button','flow-utilities')
  const toolLabel=el('b','flow-tool-label')
  toolLabel.append(el('span','','Chart '),document.createTextNode('tools'))
  control.append(toolLabel)
  control.setAttribute('aria-label','Chart tools')
  control.type='button'
  control.setAttribute('aria-controls','dow-chart-tools')
  const utilBody=el('div','flow-tools-body')
  utilBody.id='dow-chart-tools'
  const openTools=flag=>{
    control.setAttribute('aria-expanded',String(flag))
    utilBody.hidden=!flag
  }
  openTools(false)
  control.onclick=()=>openTools(utilBody.hidden)
  utilBody.append(id('phase-info'),id('hint'),id('table-link'),id('history-actions'))
  foot.append(control,utilBody)
  const yearLabel=el('label','flow-year-label','Year')
  yearLabel.htmlFor='pick'
  foot.prepend(yearLabel)
  const ctx=id('context')
  // Keep the date commentary available when a date or an event is inspected.
  const notes=el('div','flow-chart-note')
  ctx.before(notes)
  notes.append(ctx)
  const noteToggle=el('button','flow-comment','Close')
  noteToggle.type='button'
  noteToggle.setAttribute('aria-label','Close date note')
  notes.append(noteToggle)
  notes.hidden=true
  noteToggle.onclick=()=>{ notes.hidden=true;id('chart').focus({preventScroll:true}) }
  function selectDay(e){
    if(e.target.closest('.chapter-plot,.boom-history'))return
    const match=e.target.closest('#plot,#pick,#prev,#next,[data-record],[data-event],[data-dow-session],#events,.record-list button,.story-chapter button')
    if(match)notes.hidden=false
    if(e.target.closest('#presets,#periods,#quick-ranges'))notes.hidden=true
  }
  root.addEventListener('click',selectDay,true)
  id('pick').addEventListener('change',()=>{notes.hidden=false})
  id('chart').addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))notes.hidden=false})
  const latest=el('button','flow-latest','Date note')
  latest.type='button'
  latest.onclick=()=>{notes.hidden=false;openTools(false)}
  utilBody.insertBefore(latest,id('table-link'))
  const updateNote=()=>latest.hidden=ctx.hidden
  new MutationObserver(updateNote).observe(ctx,{attributes:true,attributeFilter:['hidden']})
  updateNote()
  const best=id('best-days')
  const comparison=el('div','lb-wrap lb-pane flow-compare')
  comparison.append(id('dow-replay'))
  const gallery=el('section','lb-wrap')
  gallery.id='dow-lab'
  gallery.setAttribute('aria-label','Dow Jones by era')
  best.after(comparison,gallery)
  gallery.append(book)
  const headings={
    '2021':'The 2022 bear market and recovery',
    '2011':'The COVID crash',
    '2001':'The dot-com bust and financial crisis',
    '1981':'Black Monday',
    '1961':'The 1970s bear market',
    '1941':'The postwar recovery',
    '1920':'The Great Depression'
  }
  function drawSection(section){
    const node=section.querySelector(':scope>.dow-story')
    if(!node||node.dataset.flow)return
    node.dataset.flow='ready'
    const key=section.id.slice(7)
    const title=section.querySelector(':scope>.decade-title')
    const rangeTitle=title?.querySelector('h2>span:first-child')
    // The chart picker repaints after lab-range, while the new story already has the correct years.
    const date=key==='focus'?rangeTitle.textContent.replace(/^Dow Jones, /,''):root.querySelector('#periods [data-period^="'+key+'-"]'+(key==='2011'?'[data-period="2011-2020"]':''))?.textContent
    if(rangeTitle&&key!=='focus'&&date)rangeTitle.textContent='Dow Jones, '+date
    const label=el('h2','flow-era')
    label.append(el('strong','',date),el('span','',headings[key]||'Selected years'))
    node.prepend(label)
    const h=node.querySelector(':scope>h3')
    if(h)h.classList.add('lb-thesis')
    const vs=node.querySelector(':scope>.vs')
    const records=el('div','flow-records')
    if(vs){
      for(const [j,record]of [...vs.querySelectorAll('.vs-daily>div')].entries()){
        const measure=record.querySelector('b')
        const date=record.querySelector('button')?.textContent.replace(/\s*↗$/,'')
        const item=el('div')
        item.append(el('span','',['Worst day','Max point loss','Best day'][j]),el('b',j===2?'flow-up':'flow-down',measure.textContent),el('small','',date))
        records.append(item)
      }
    }
    const notes=el('details','lb-fold flow-notes')
    notes.open=true
    notes.append(el('summary','','Events & volatility'))
    if(title)notes.append(title)
    const nav=section.querySelector(':scope>nav')
    const items=[...node.children].filter(item=>item.matches('.vs,.entry-comparison,.story-dividends,.story-chapter,.story-notes,.story-intro,.story-caption,.story-takeaway'))
    notes.append(...items)
    if(nav)notes.append(nav)
    const back=section.querySelector(':scope>.range-return')
    if(back)notes.append(back)
    const actions=node.querySelector(':scope>.chart-actions')
    const footer=el('div','flow-story-foot')
    footer.append(notes)
    if(actions){
      for(const b of actions.querySelectorAll('button'))b.title=b.textContent.trim()
      footer.append(actions)
    }
    if(records.children.length)node.append(records)
    node.append(footer)
    const link=node.querySelector('[data-compare]')
    if(link)link.textContent='Compare eras ↑'
  }
  const sync=()=>{
    book.querySelectorAll(':scope>.complete-period').forEach(drawSection)
    id('jump-1929').hidden=!!id('period-1920')?.hidden
  }
  root.addEventListener('lab-range',sync)
  sync()
  // The supporting charts follow the seven eras in the ordinary document flow.
  const dates=id('historical-data'),returns=id('dow-returns')
  const more=el('div','lb-pane flow-research')
  more.id='more-dow'
  gallery.append(more)
  more.append(returns,dates)
  const eventBox=fold(id('range-events'),'Market events','lb-events')
  eventBox.open=true
  eventBox.append(id('decade'))
  fold(id('dow-records'),'Records & milestones')
  fold(id('dow-years'),'Selected years & comparisons')
  const archive=fold(id('original-research'),'Original 2016 snapshot and charts','lb-archive')
  const further=content.querySelector(':scope>p')
  const after=root.querySelector('.dow-after')
  if(after){if(further)after.prepend(further);fold(after,'Author & related research')}
  const guide=root.querySelector('.dow-guide')
  guide.classList.add('lb-credit')
  const fact=guide.querySelector('.dow-insight')
  if(fact)archive.append(fact)
  archive.append(root.querySelector('.dow-links'))
  id('method').append(root.querySelector('.scope'))
  const info=el('a','flow-back','Back to top ↑');info.href='#interactive-dow'
  guide.append(info)
  content.append(guide)
  const datesNav=dates.querySelector('.hx-nav')
  if(datesNav)datesNav.remove()
  dates.prepend(el('h2','flow-research-title','Dow Jones historical data by date'))
  const grid=returns.querySelector('.hx-return-grid')
  const primary=grid.children[0]
  returns.querySelector('h2').textContent='20 years in the Dow · 2006–2025'
  id('dow-ten-years').querySelector('h3').textContent='Year by year · 2016–2025'
  const small=el('div','lb-scores')
  const r20=primary.querySelector('tbody tr:nth-child(3)')
  if(r20){
    const data=[['Average',r20.cells[1].textContent],['Annualized',r20.cells[2].textContent],['From $10,000',primary.querySelector('p strong').textContent]]
    for(const [key,v]of data){const k=el('div');k.append(el('span','',key),el('b','',v));small.append(k)}
    returns.querySelector('h2').after(small)
  }
  const moreReturns=el('details','lb-fold')
  moreReturns.append(el('summary','','What the returns mean'))
  for(const p of [returns.querySelector(':scope>p'),primary.querySelector('p'),primary.querySelector('.hx-note')])if(p)moreReturns.append(p)
  primary.querySelector('h3').textContent='Annual price returns'
  grid.after(moreReturns)
  // Keep the price line in sight. The custom calculator has its own optional disclosure.
  let testing=false
  function quoteView(){
    const box=id('hx-explore'),line=dates.querySelector('.vt-original')
    if(!box||!line||!box.querySelector('.vt')||box.querySelector('.flow-test'))return
    const test=el('details','lb-fold flow-test')
    const summary=el('summary','','Test other trading days')
    test.append(summary,box.querySelector('.vt'))
    test.querySelector('.vt-view')?.remove()
    test.open=testing||location.hash==='#hx-explore'
    test.ontoggle=()=>{testing=test.open}
    line.hidden=false
    box.append(test)
    line.after(box)
  }
  new MutationObserver(quoteView).observe(id('hx-result'),{childList:true,subtree:true})
  quoteView()
  function route(){
    const key=location.hash.slice(1)
    const goal=id(key)
    if(!goal||!content.contains(goal))return
    if(key==='hx-explore'){quoteView();const test=goal.querySelector('.flow-test');if(test)test.open=true}
    let open=false
    for(let n=goal;n&&n!==root;n=n.parentElement)if(n.tagName==='DETAILS'&&!n.open){n.open=true;open=true}
    if(open||key==='hx-explore'||key==='dow-tools'||goal.closest('#all-stories'))requestAnimationFrame(()=>goal.scrollIntoView({block:'start',behavior:'instant'}))
  }
  window.addEventListener('hashchange',route)
  root.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]')
    if(a&&a.hash===location.hash)requestAnimationFrame(route)
  })
  root.classList.add('lb-ready','flow-ready')
  startReadingNav(root,book)
  route()
}
export function inspectDepression(){
  const feature=document.getElementById('crash-1929')
  if(!feature)return

  const sessions=JSON.parse(document.getElementById('sessions').textContent)
  const day=stamp=>Date.parse(stamp+'T00:00:00Z')/86400000
  const peakDay=day('1929-09-03')
  const daily=sessions.filter(([d])=>d>=peakDay&&d<=day('1932-07-08'))
  const peak=daily[0][1]
  const months=[...new Map(sessions.filter(([d])=>d>=peakDay&&d<day('1954-11-01')).map(t=>[new Date(t[0]*86400000).toISOString().slice(0,7),t])).values()]
  const date=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',day:'numeric',timeZone:'UTC'})
  for(const plot of feature.querySelectorAll('.crash-plot')){
    const fall=plot.dataset.series==='fall',rows=fall?daily:months
    const svg=plot.querySelector('svg'),cursor=plot.querySelector('.crash-cursor')
    const readout=plot.nextElementSibling
    const last=rows.length-1
    let index=last
    function set(i,mark=true){
      index=Math.min(last,Math.max(0,i))
      const [d,v]=rows[index],dt=new Date(d*86400000)
      const when=date.format(dt),value='$'+Math.round(10000*v/peak).toLocaleString('en-US')
      const loss='−'+(100*(1-v/peak)).toFixed(2)+'%'
      const vals=[when,value,loss]
      vals.forEach((val,j)=>readout.children[j].textContent=val)
      plot.setAttribute('aria-valuenow',index)
      plot.setAttribute('aria-valuetext',when+', '+value+', '+loss+' from the peak')
      if(!mark){cursor.replaceChildren();return}
      if(fall){
        const x=9+460*(d-peakDay)/(rows[last][0]-peakDay),y=35+192*(1-v/peak)
        cursor.innerHTML=`<path d="M${x} 35V227" stroke="#0d314c" stroke-width="1.6" stroke-dasharray="4 4"/><circle cx="${x}" cy="${y}" r="6" fill="#0d314c" stroke="white" stroke-width="2"/>`
      }else{
        const x=49+(dt.getUTCFullYear()-1929)*16.3,y=25+dt.getUTCMonth()*15
        cursor.innerHTML=`<rect x="${x}" y="${y}" width="14.1" height="12.8" fill="none" stroke="#09243c" stroke-width="3" rx="2.8"/>`
      }
    }
    function sample(e){
      const b=svg.getBoundingClientRect()
      if(!b.width||!b.height)return
      const x=480*(e.clientX-b.left)/b.width,y=265*(e.clientY-b.top)/b.height
      if(fall){
        const target=peakDay+(x-9)/460*(rows[last][0]-peakDay)
        let a=0,b=last
        while(a<b){const m=(a+b)>>1;if(rows[m][0]<target)a=m+1;else b=m}
        set(a>0&&target-rows[a-1][0]<rows[a][0]-target?a-1:a)
      }else{
        const year=Math.min(25,Math.max(0,Math.floor((x-49)/16.3)))
        const month=Math.min(11,Math.max(0,Math.floor((y-25)/15)))
        if(y<22||y>208||x<44||x>475||year*12+month<8||year*12+month-8>last)return
        set(year*12+month-8)
      }
    }
    plot.onpointermove=plot.onpointerdown=plot.onpointerup=sample
    plot.onpointerleave=e=>{if(e.pointerType==='mouse'&&!plot.matches(':focus-visible'))set(last,false)}
    plot.onfocus=()=>set(index)
    plot.onblur=()=>set(last,false)
    plot.onkeydown=e=>{
      const next=fall?{ArrowRight:index+1,ArrowLeft:index-1,ArrowUp:index+1,ArrowDown:index-1}:
        {ArrowRight:index+12,ArrowLeft:index-12,ArrowUp:index-1,ArrowDown:index+1}
      next.Home=0;next.End=last
      if(e.key in next){e.preventDefault();set(next[e.key])}
    }
    set(last,false)
  }
}
export function enableChapterPlots(){
  const sections=document.querySelectorAll('#story-1920 .chapter-plot')
  if(!sections.length)return
  const all=JSON.parse(document.getElementById('sessions').textContent).map(([t,v],i,arr)=>({
    t,v,prev:arr[i-1]?.[1],iso:new Date(t*864e5).toISOString().slice(0,10)
  }))
  const byDay=new Map(all.map(r=>[r.iso,r]))
  const peak=byDay.get('1929-09-03')
  const start=byDay.get('1920-01-02')
  const dates=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
  const dollars=v=>'$'+Math.round(10000*v/start.v).toLocaleString('en-US')
  const pct=v=>(v>0?'+':v<0?'−':'')+Math.abs(v*100).toFixed(2)+'%'
  for(const fig of sections){
    const {plotKind:key,firstDate,lastDate}=fig.dataset
    const boom=key==='boom-1921',oct=key==='october-1929',rally=key==='rally-1930'
    const rows=all.filter(r=>r.iso>=firstDate&&r.iso<=lastDate)
    const first=rows[0],last=rows.at(-1),max=rows.length-1
    const chapter=fig.parentElement
    const line=fig.querySelector('.chapter-line'),cursor=line.querySelector('.crash-cursor')
    const read=fig.querySelector('.chapter-read')
    const original=chapter.children[1]
    const references=[...original.querySelectorAll('[data-dow-session]')]
    const tiles=[...chapter.querySelectorAll('button[data-boom-day]')]
    let pinned=rows[Number(line.getAttribute('aria-valuenow'))],active=pinned
    function select(row,mark=true){
      if(!row)return
      active=row
      const i=rows.indexOf(row),benchmark=i<0
      const pos=oct?20+20*i:11+518*(row.t-first.t)/(last.t-first.t)
      const v=row.v
      const height=185-152*(boom?(v-40)/350:oct?(v-220)/140:rally?(v-30)/280:v/peak.v)
      const date=dates.format(row.t*864e5),price='Dow '+v.toFixed(2)
      const afterRally=rally&&row.iso>'1930-04-17'
      const change=oct?v/row.prev-1:rally?v/(afterRally?byDay.get('1930-04-17').v:first.v)-1:v/peak.v
      const label=boom?dollars(v):oct?pct(change):rally?pct(change):((v/peak.v)*100).toFixed(1)+'% of peak'
      const desc=boom?'from $10,000':oct?'daily change':rally?(afterRally?'from the April 1930 high':'from the November 1929 low'):''
      if(rally)fig.querySelector('.chapter-hint').textContent='Change '+desc+'.'
      const vals=[date,price,label]
      vals.forEach((value,j)=>{read.children[j].textContent=value})
      read.classList.toggle('chapter-loss',boom?v<start.v:(rally||oct)&&change<0)
      line.setAttribute('aria-valuenow',Math.max(0,i))
      line.setAttribute('aria-valuetext',vals.join(', ')+' '+desc)
      if(!mark)cursor.replaceChildren()
      else if(benchmark)cursor.innerHTML='<path d="M10 33H530" stroke="#155995" stroke-width="3" stroke-dasharray="6 4"/>'
      else cursor.innerHTML=`<path d="M${pos} 27V190" stroke="#123959" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="${pos}" cy="${height}" r="7.8" fill="#092d4b" stroke="#fff" stroke-width="3"/>`
      for(const ref of references)ref.classList.toggle('chapter-hit',ref.dataset.dowSession===row.iso&&mark)
    }
    function pin(row){
      if(!row)return
      pinned=row;select(row)
      if(tiles.length){
        const chosen=tiles.find(t=>t.dataset.boomDay===row.iso)
        if(chosen){
          for(const tile of tiles){
            tile.setAttribute('aria-pressed',String(tile===chosen))
            document.getElementById(tile.getAttribute('aria-controls')).hidden=tile!==chosen
          }
        }
      }
    }
    function scan(e){
      const rect=line.getBoundingClientRect()
      if(!rect.width)return
      const x=540*(e.clientX-rect.left)/rect.width
      if(oct)return rows[Math.max(0,Math.min(max,Math.round((x-20)/20)))]
      const target=first.t+((x-11)/518)*(last.t-first.t)
      let a=0,b=max
      while(a<b){const m=(a+b)>>1;if(rows[m].t<target)a=m+1;else b=m}
      return a>0&&target-rows[a-1].t<rows[a].t-target?rows[a-1]:rows[a]
    }
    line.onpointermove=e=>select(scan(e))
    line.onpointerdown=e=>select(scan(e))
    line.onpointerup=e=>pin(scan(e))
    line.onpointerleave=e=>{if(e.pointerType==='mouse')select(pinned)}
    line.onfocus=()=>select(active===peak&&!boom?first:active)
    line.onblur=()=>select(pinned)
    line.onkeydown=e=>{
      const j=rows.indexOf(active)
      const move={ArrowRight:j+1,ArrowLeft:j-1,ArrowUp:j+1,ArrowDown:j-1,PageUp:j+20,PageDown:j-20,Home:0,End:max}
      if(e.key in move){e.preventDefault();pin(rows[Math.max(0,Math.min(max,move[e.key]))])}
    }
    // Dates still open the main chart. The adjacent bar selects the same close locally.
    for(const ref of references){
      const row=byDay.get(ref.dataset.dowSession)
      ref.addEventListener('focus',()=>select(row))
      ref.addEventListener('blur',()=>select(pinned))
      ref.addEventListener('pointerenter',()=>select(row))
      ref.addEventListener('pointerleave',()=>select(pinned))
    }
    for(const item of [...original.children]){
      const ref=item.querySelector('[data-dow-session]')
      if(!ref)continue
      const row=byDay.get(ref.dataset.dowSession)
      const bar=item.querySelector('i')||item.querySelector('b')
      if(bar.parentElement.hasAttribute('aria-hidden'))bar.parentElement.setAttribute('aria-hidden','false')
      bar.setAttribute('role','button');bar.tabIndex=0
      bar.setAttribute('aria-label','Inspect '+dates.format(row.t*864e5)+' in this chart')
      bar.title='Inspect '+dates.format(row.t*864e5)
      item.classList.add('chapter-marker')
      item.onpointerenter=()=>select(row)
      item.onpointerleave=()=>select(pinned)
      bar.onfocus=()=>select(row)
      bar.onblur=()=>select(pinned)
      item.addEventListener('click',e=>{
        if(!e.target.closest('[data-dow-session]'))pin(row)
      })
      bar.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pin(row)}}
    }
    for(const tile of tiles){
      const row=byDay.get(tile.dataset.boomDay)
      tile.onclick=()=>pin(row)
    }
    select(pinned,false)
  }
}

export function startStudy(){
  const root=document.getElementById('history')
  if(!root || root.classList.contains('flow-ready'))return
  enableHistory(historyTools,tileStory)
  readingFlow(startReadingNav)
  tradingDays(JSON.parse(document.getElementById('sessions').textContent),document)
  inspectDepression()
  enableChapterPlots()
  attachDowExports(drawDowCard)
}

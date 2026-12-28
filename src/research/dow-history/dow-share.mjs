export function attachDowExports(drawDowCard){
  const root=document.querySelector('#history.flow-ready')
  if(!root||document.documentElement.hasAttribute('data-chart-only'))return
  const byId=s=>document.getElementById(s)
  const url=document.querySelector('link[rel="canonical"]').href
  const q=(s,o=root)=>o.querySelector(s),all=(s,o=root)=>[...o.querySelectorAll(s)]
  const clean=node=>node?.textContent.replace(/\s+/g,' ').trim()||''
  const val=(s,o)=>clean(q(s,o))
  const make=(tag,cls,text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
  const dialog=byId('embed-dialog'),code=byId('embed-code')
  const direct=slug=>'./charts/dow-'+slug+'.png'
  const absolute=slug=>new URL(direct(slug),url).href
  const readData=file=>new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
  const download=(href,filename)=>{
    const a=make('a','')
    a.href=href;a.download=filename
    document.body.append(a);a.click();a.remove()
  }
  function embed(item,src){
    const markup=document.implementation.createHTMLDocument('')
    const link=markup.createElement('a')
    link.href=url+'#'+item.anchor;link.target='_blank';link.rel='noopener'
    const image=markup.createElement('img')
    image.alt='Dow Jones · '+item.period+' · '+item.title
    image.src=src
    image.style.cssText='display:block;width:100%;max-width:1060px;height:auto'
    link.append(image,'Source: TradingNInvestment')
    byId('embed-heading').textContent='Embed chart'
    byId('embed-description').textContent=item.title
    byId('embed-instructions').textContent=src.startsWith('data:')?
      'This HTML includes a snapshot of your selection. Paste it into a page that accepts inline images.':
      'Paste into an HTML block. The image links back to this section on TradingNInvestment.'+(location.protocol==='file:'?' This preview uses the future public PNG address.':'')
    byId('copy-code').textContent='Copy code'
    code.setAttribute('aria-label','HTML embed code')
    code.value=link.outerHTML
    byId('copy-status').textContent=''
    dialog.showModal()
  }
  const icon='<svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2"/></svg>'
  const menu=make('div','print-menu')
  menu.hidden=true;menu.id='dow-print-menu';menu.setAttribute('role','group');menu.setAttribute('aria-label','Share this chart')
  const png=q('#history-actions .download').cloneNode(true),html=q('#history-actions .embed').cloneNode(true)
  // Keep the image preview and link sharing in the chart's own menu.
  const share=make('button','share')
  share.type='button'
  share.innerHTML=icon+'Share'
  share.setAttribute('aria-haspopup','dialog')
  const actions=[png,share,html]
  menu.append(...actions);document.body.append(menu)
  const notice=make('div','print-notice')
  notice.setAttribute('role','status');notice.hidden=true;document.body.append(notice)
  let active=null,errorTime
  async function preview(info,file){
    const {sharePreview}=await import('../../chart-sharing/mount')
    sharePreview(info,file)
  }
  const primary=byId('history-actions')
  if(primary.getChartFile){
    const button=share.cloneNode(true)
    button.onclick=async()=>{
      button.disabled=true
      try{await preview({title:'Dow Jones history',url:url+'#history'},await primary.getChartFile().catch(()=>undefined))}
      finally{button.disabled=false}
    }
    primary.querySelector('.embed').before(button)
  }
  function close(){
    active?.button.setAttribute('aria-expanded','false')
    active=null;menu.hidden=true
  }
  function show(entry){
    if(active===entry){close();return}
    close()
    active=entry
    entry.button.setAttribute('aria-expanded','true')
    menu.hidden=false
    place()
    png.focus({preventScroll:true})
  }
  function place(){
    if(!active)return
    const box=active.button.getBoundingClientRect(),h=menu.offsetHeight
    if(box.bottom<0||box.top>innerHeight){close();return}
    menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,box.right-menu.offsetWidth))+'px'
    menu.style.top=(box.bottom+h+12<=innerHeight?box.bottom+3:Math.max(5,box.top-h-3))+'px'
  }
  async function perform(entry,mode){
    if(!entry)return
    close()
    const trigger=entry.button
    trigger.focus({preventScroll:true})
    if(trigger.hasAttribute('aria-busy'))return
    trigger.setAttribute('aria-busy','true')
    try{
      const item=entry.get()
      if(mode==='embed'){
        const src=item.custom ? (item.kind==='era'?item.node.src:await readData(await drawDowCard(item))) : absolute(item.slug)
        embed(item,src)
      }else if(mode==='png'&&!item.custom&&location.protocol==='file:'&&item.kind==='archive'){
        download(direct(item.slug),'dow-'+item.slug+'.png')
      }else{
        let blob
        if(!item.custom&&location.protocol!=='file:'){
          const response=await fetch(direct(item.slug))
          if(response.ok&&response.headers.get('content-type')?.startsWith('image/png'))blob=await response.blob()
        }
        if(!blob)blob=await drawDowCard(item)
        const filename='dow-'+item.slug+(item.custom?'-selection':'')+'.png'
        if(mode==='share'){
          await preview({title:item.title,url:url+'#'+item.anchor},new File([blob],filename,{type:'image/png'}))
          return
        }
        const href=URL.createObjectURL(blob)
        download(href,filename)
        setTimeout(()=>URL.revokeObjectURL(href),60000)
      }
    }catch(error){
      if(mode==='share'){
        const item=entry.get()
        await preview({title:item.title,url:url+'#'+item.anchor})
        return
      }
      console.error(error)
      notice.textContent='The chart could not be exported. Please try again.'
      notice.hidden=false;clearTimeout(errorTime);errorTime=setTimeout(()=>notice.hidden=true,6000)
    }finally{trigger.removeAttribute('aria-busy')}
  }
  png.onclick=()=>perform(active,'png')
  html.onclick=()=>perform(active,'embed')
  share.onclick=()=>perform(active,'share')
  function outside(e){if(active&&!menu.contains(e.target)&&!active.button.contains(e.target))close()}
  document.addEventListener('pointerdown',outside,true)
  document.addEventListener('focusin',outside)
  document.addEventListener('keydown',e=>{
    if(!active)return
    if(e.key==='Escape'){const b=active.button;close();b.focus({preventScroll:true})}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const step=e.key==='ArrowDown'?1:-1
      actions[(actions.indexOf(document.activeElement)+step+actions.length)%actions.length].focus({preventScroll:true})
    }
    else if(e.key==='Tab'){
      if((e.shiftKey&&document.activeElement===png)||(!e.shiftKey&&document.activeElement===html)){
        const b=active.button;close();b.focus({preventScroll:true})
      }
    }
  })
  window.addEventListener('resize',close)
  window.addEventListener('scroll',place,{passive:true})
  const registry=new Map()
  function add(host,get,{before=false,kind='',existing=false}={}){
    if(!host||host.dataset.dowShare)return
    const item=get()
    host.dataset.dowShare=item.slug
    const entry={get,host}
    if(existing){
      const save=q('.download',host)
      let embedButton=q('.embed',host)
      if(!embedButton){embedButton=html.cloneNode(true);host.append(embedButton)}
      if(!save.textContent.includes('PNG'))save.replaceChildren(...png.cloneNode(true).childNodes)
      const send=share.cloneNode(true)
      send.onclick=()=>perform({...entry,button:send},'share')
      embedButton.before(send)
      save.title='Download PNG';embedButton.title='Embed'
      save.onclick=()=>perform({...entry,button:save},'png')
      embedButton.onclick=()=>perform({...entry,button:embedButton},'embed')
      entry.button=save
    }else{
      const b=make('button','print-trigger '+kind)
      b.type='button';entry.button=b
      b.innerHTML=icon+'<span>Share</span>'
      b.setAttribute('aria-label','Share chart — '+item.title)
      b.setAttribute('aria-controls',menu.id);b.setAttribute('aria-expanded','false')
      b.title='Download PNG, embed or share image'
      b.onclick=()=>show(entry)
      if(before)host.before(b)
      else host.append(b)
    }
    entry.button.dataset.exportKey=item.slug
    registry.set(item.slug,entry)
  }
  const note='Price return · Dividends excluded'
  const staticItem=(kind,node,slug,title,period,anchor,caption='',extra={})=>({kind,node,slug,title,period,anchor,caption,...extra})
  for(const panel of all('#story-1920 .chapter-plot')){
    const {chartName,chartYears,deck}=panel.dataset
    add(q('figcaption',panel),()=>staticItem('chapter-line',panel,panel.id.slice(8),chartName,chartYears,panel.id,deck,{note}),{kind:'line-share'})
  }
  for(const panel of all('#crash-1929 .crash-panels>section')){
    add(q('.crash-title',panel),()=>staticItem('depression',panel,panel.id.slice(4),panel.dataset.title,
      panel.dataset.crashYears,panel.id,panel.dataset.exportCaption||val('h4',panel),{note}),{kind:'crash-share'})
  }
  function stories(){
    for(const [key,item]of registry)if(!item.host.isConnected)registry.delete(key)
    for(const section of all('#all-stories>.complete-period')){
      const era=q('.flow-era',section)
      if(!era)continue
      const period=val('strong',era),years=period.replace(/\D+/g,'-'),custom=section.id==='period-focus'
      const img=q('.story-figure img',section)
      const anchor=custom?'range-'+years:section.id
      const actions=q('.flow-story-foot>.chart-actions',section)
      if(img&&actions)add(actions,()=>staticItem('era',img,'history-'+years,img.dataset.title||img.alt,period,anchor,'',{custom}),{existing:true})
      for(const vs of all('.flow-notes>.vs',section)){
        const slug='volatility-'+years
        const selection=()=>q('.vs-chosen',vs)?.dataset.day
        if(vs.dataset.dowShare)continue
        const first=selection()
        add(vs,()=>staticItem('vs',vs,slug,val('.vs-head',vs),period,vs.id,
          'The most volatile 20 trading days. Daily records below cover the full period.',{custom:custom||first!==selection(),note:'Daily price moves · Dividends excluded'}),{kind:'vs-share'})
      }
      for(const graph of all('.flow-notes :is(.story-rebound,.story-steps,.story-pair,.story-swings,.story-balances,.entry-results,.decline-plot,.year-focus,.record-years,.thousand-chart,.rebound-meter,.recovery-list)',section)){
        const box=graph.closest('.entry-comparison,.story-chapter,.story-dividends')
        const title=q('h4',box)
        if(!title||title.dataset.dowShare)continue
        const kind=graph.classList[0]
        const key=title.id||(custom?'recovery-'+years:'purchasing-power-'+years)
        if(!title.id)title.id=key
        const text=q('p',box)
        const caption=text?Array.from(text.childNodes).filter(o=>o.nodeName!=='A').map(o=>o.textContent).join('').trim():''
        add(title,()=>staticItem(kind,graph,key,clean(title),period,custom?anchor:key,caption,{custom}),{before:true,kind:'story-share'})
      }
    }
  }
  stories()
  root.addEventListener('lab-range',stories)
  // Stable URLs for default views. An edited chart carries its own image in the embed.
  const days=byId('best-days'),replay=byId('dow-replay')
  add(q('.bd-foot',days),()=>{
    const current=byId('bd-period').value==='latest'&&byId('bd-days').value==='2'&&byId('bd-years').hidden
    const worst=byId('bd-worst').getAttribute('aria-pressed')==='true'
    const edited=!!q('#bd-toggle button[aria-pressed="true"]')
    return staticItem('days',days,worst?'missed-two-worst-days':'missed-two-best-days',val('#bd-question'),val('#bd-date'),'best-days',val('#bd-count'),{note,custom:!current||edited})
  },{kind:'days-share'})
  add(q('.vs-end',replay),()=>{
    const multi=!byId('vr-controller').hidden
    const custom=byId('vr-0').value!=='3'||byId('vr-1').value!=='5'||(multi&&byId('vr-seek').value!=='20')
    return staticItem('replay',replay,multi?'20-day-crash-replay':'black-monday-vs-covid',val('#vr-title'),multi?'20-day replay · '+val('#vr-count'):'Worst days','dow-replay',val('#vr-deck'),{custom,note})
  },{kind:'replay-share'})
  add(byId('dow-ten-years'),()=>staticItem('annual',byId('dow-returns'),'annual-returns','Dow Jones annual returns','2006–2025','dow-returns','Average and compound returns over 20 full calendar years. The bars show the final ten years.',{note}))
  add(byId('dow-since-1900'),()=>staticItem('long',byId('dow-since-1900'),'year-end-closes-since-1896','Dow Jones closing levels since 1896','1896–2026','dow-since-1900','Year-end closing levels on a logarithmic scale. The final point is December 24, 2026.'))
  const comp=q('.hx-compare')
  add(comp,()=>staticItem('compare',byId('dow-years'),'financial-crisis-start-year','What difference did one year make?','2008–2017','dow-years',clean(comp.previousElementSibling),{note}))
  function historyTools(){
    for(const [key,entry]of registry)if(!entry.host.isConnected)registry.delete(key)
    const box=byId('hx-result'),line=q('.vt-original',box),map=q('.vt-map',box)
    const dates=()=>all('.hx-dates span',line).map(clean).join(' – ')
    const initial=()=>byId('hx-date').value==='2026-12-24'&&byId('hx-period').value==='1Y'&&byId('hx-freq').value==='daily'
    if(line)add(line,()=>staticItem('history',box,'historical-prices','Dow Jones historical prices',dates(),'historical-data',val(':scope>.hx-note',box),{custom:!initial()}))
    if(map)add(map,()=>{
      const defaults=initial()&&q('[data-case="best"]',map)?.getAttribute('aria-pressed')==='true'
      return staticItem('tiles',map,'trading-days-heatmap',val('.vt-question',map),dates(),'hx-explore',val('.vt-instruction span',map),{custom:!defaults,note})
    })
  }
  new MutationObserver(historyTools).observe(byId('hx-result'),{childList:true})
  historyTools()
  all('#artwork img,#original-research img').forEach((img,i)=>{
    const parent=img.closest('figure')||img.closest('p')||img.closest('a')||img
    const actions=parent.nextElementSibling
    if(!actions?.classList.contains('chart-actions'))throw Error('Missing artwork actions '+i)
    const slug='archive-'+(img.dataset.chartAnchor||['annotated-timeline','100-years'][i]||'2011-2016')
    add(actions,()=>staticItem('archive',img,slug,img.alt,'Archive',img.dataset.chartAnchor||img.closest('[id]')?.id||'original-research'),{existing:true})
  })
  const older=[
    ['2015/12/Dow-Jones-Industrial-Average-History-Chart.png','archive-2015','Original 2015 Dow Jones chart','attachment_266'],
    ['2015/12/Dow-Jones-History-1920-to-1940-r43.jpg','archive-1920-1940-r43','Dow Jones history 1920–1940, original edition','dow-1920'],
    ['2016/03/Dow-jones-Chart-2011-to-2015.jpg','archive-2011-2015','Dow Jones history 2011–2015','dow-2011']
  ]
  for(const [path,slug,title,anchor] of older){
    const name=path.split('/').pop()
    const a=q('#original-research a[href$="/'+name+'"]')
    if(!a)throw Error('Missing original '+name)
    const img={src:a.href,dataset:{source:'/wp-content/uploads/'+path}}
    add(a.parentElement,()=>staticItem('archive',img,slug,title,'Archive',anchor))
  }
  const cover=q('#dow-history-card button')
  if(cover){
    cover.hidden=false
    cover.onclick=()=>embed({anchor:'dow-history-card',period:'1920–2026',title:'Dow Jones historical chart and major market events'},
      document.querySelector('#dow-history-card img').src)
  }
  byId('dow-images')?.addEventListener('click',e=>{
    const send=e.target.closest('[data-share-png]')
    if(send){
      const img=q('img',send.parentElement)
      const item=staticItem('archive',img,send.dataset.sharePng,img.alt,send.dataset.printPeriod,send.dataset.anchor)
      void perform({button:send,get:()=>item},'share')
      return
    }
    const button=e.target.closest('[data-embed-png]')
    if(!button)return
    const {anchor,printPeriod:period,embedPng}=button.dataset
    embed({anchor,period,title:clean(button.parentElement.querySelector('a span'))},absolute(embedPng))
  })
  // DOW_BUILD_HOOK
}

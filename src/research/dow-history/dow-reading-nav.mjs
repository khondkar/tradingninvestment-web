// Mobile-only article navigation, with native disclosures for each era.
export function startReadingNav(root,book){
  const phone=matchMedia('(max-width:730px)')
  const id=name=>document.getElementById(name)
  const make=(tag,cls,text)=>{
    const node=document.createElement(tag)
    node.className=cls
    if(text)node.textContent=text
    return node
  }
  const nav=make('nav','read-nav')
  nav.setAttribute('aria-label','Dow article navigation')
  const menu=make('details','read-menu')
  const trigger=make('summary','read-trigger')
  const bars=make('span','read-icon')
  bars.setAttribute('aria-hidden','true')
  const current=make('span','read-current','Sections')
  trigger.append(bars,current)
  const list=make('div','read-list')
  const links=make('div','read-links')
  list.append(links)
  menu.append(trigger,list)
  const next=make('a','read-next')
  nav.append(menu,next)
  root.querySelector('.dow-opening').before(nav)
  const trail=root.previousElementSibling?.matches('.research-article-trail')?root.previousElementSibling:null
  const periods=()=>[...book.querySelectorAll(':scope>.complete-period:not([hidden])')]
  const tools=[
    ['interactive-dow','100-year chart'],['best-days','Best & worst days'],['dow-replay','Crash comparison']
  ]
  const research=[['dow-returns','Annual returns'],['historical-data','Prices by date'],['lb-events','Market events'],['lb-archive','Original charts']]
  const titles={
    '2021':'Bear market & recovery','2011':'COVID crash','2001':'Two crashes','1981':'Black Monday',
    '1961':'1970s bear market','1941':'Postwar recovery','1920':'1929 crash'
  }
  let destinations=[],index=-1,screen='',frame=0,actionsOpen=null
  const saved=new Map()
  function setActions(button,open){
    if(!button)return
    const bounds=button.getBoundingClientRect()
    button.classList.toggle('read-above',open&&bounds.bottom+175>innerHeight&&bounds.top>240)
    button.setAttribute('aria-expanded',String(open))
    actionsOpen=open?button:null
  }
  function closeMenus(){
    setActions(actionsOpen,false)
    menu.open=false
  }
  function attachOptions(section){
    const footer=section.querySelector('.flow-story-foot')
    const actions=footer?.querySelector(':scope>.chart-actions')
    if(!actions||footer.querySelector('.read-more'))return
    if(!actions.id)actions.id=section.id+'-share'
    const button=make('button','read-more')
    button.type='button'
    button.setAttribute('aria-expanded','false')
    button.setAttribute('aria-label','Chart options for '+section.querySelector('.flow-era strong').textContent)
    button.setAttribute('aria-controls',actions.id)
    button.title='Chart options'
    button.append(make('span','read-dots'))
    actions.before(button)
    button.onclick=()=>setActions(button,actionsOpen!==button)
  }
  function highlight(){
    frame=0
    if(!phone.matches||!destinations.length)return
    const mark=nav.getBoundingClientRect().bottom+Math.min(126,innerHeight*.19)
    let active=0
    for(let j=1;j<destinations.length;j++){
      if(id(destinations[j][0]).getBoundingClientRect().top>mark)break
      active=j
    }
    if(active===index)return
    index=active
    const [,title]=destinations[index]
    current.dataset.section=title
    trigger.setAttribute('aria-label','Sections. Reading '+title)
    links.querySelector('[aria-current]')?.removeAttribute('aria-current')
    links.children[index].setAttribute('aria-current','location')
    const dest=destinations[index+1]
    next.href='#'+(dest?dest[0]:'interactive-dow')
    next.textContent=dest?'Next · '+dest[1]+' ↓':'Back to top ↑'
    next.setAttribute('aria-label',dest?'Next section, '+dest[1]:'Back to the 100-year chart')
  }
  function requestHighlight(){
    if(phone.matches&&!frame)frame=requestAnimationFrame(highlight)
  }
  function addLink([key,title,short]){
    const a=make('a','read-link')
    a.href='#'+key
    if(short)a.append(make('b','',title),make('span','',short))
    else a.textContent=title
    links.append(a)
  }
  function sync(force=false){
    const visible=periods()
    const key=visible.map(x=>x.id).join('|')
    if(!force&&screen===key&&key!=='period-focus')return
    screen=key
    closeMenus()
    if(!phone.matches)return
    const stories=visible.map((section,j)=>{
      const details=section.querySelector('.flow-notes')
      const years=section.querySelector('.flow-era strong').textContent
      const single=visible.length===1
      details.open=single||(saved.get(section.id)??(j===0))
      attachOptions(section)
      return [section.id,years,titles[section.id.slice(7)]||'Selected years']
    })
    destinations=[...tools,...stories,...research]
    links.replaceChildren()
    destinations.forEach(addLink)
    if(visible.length===1)addLink(['all-stories','Show all seven eras'])
    index=-1
    requestHighlight()
  }
  function layout(){
    if(phone.matches){
      if(trail)list.append(trail)
    }else{
      if(trail)root.before(trail)
      book.querySelectorAll('.read-more').forEach(b=>b.remove())
      for(const section of periods())section.querySelector('.flow-notes').open=true
    }
    sync(true)
  }
  // Save explicit choices, not the browser's initial open/close events or range changes.
  book.addEventListener('click',e=>{
    if(actionsOpen&&!actionsOpen.contains(e.target))setActions(actionsOpen,false)
    const summary=e.target.closest('.flow-notes>summary')
    if(!summary||!phone.matches)return
    const section=summary.closest('.complete-period')
    const opening=!summary.parentElement.open
    if(periods().length!==1)saved.set(section.id,opening)
    if(opening&&summary.getBoundingClientRect().top>innerHeight*.5){
      requestAnimationFrame(()=>{
        if(summary.parentElement.open)summary.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      })
    }
  })
  function visit(e){
    const link=e.target.closest('a[href^="#"]')
    if(!link||!phone.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    const target=id(link.hash.slice(1))
    if(!target)return
    e.preventDefault()
    closeMenus()
    if(target===book&&periods().length===1)id('presets').querySelector('[data-span="all"]').click()
    if(target.tagName==='DETAILS')target.open=true
    const start=target===id('interactive-dow')?root:target
    // A persistent focusable ancestor steals taps from the chart picker in WebKit.
    const temporary=!start.hasAttribute('tabindex')
    if(temporary)start.setAttribute('tabindex','-1')
    start.focus({preventScroll:true})
    if(temporary)start.removeAttribute('tabindex')
    start.scrollIntoView({block:'start',behavior:'instant'})
    try{history.replaceState(history.state,'',location.href.split('#')[0]+link.hash)}catch{}
    requestHighlight()
  }
  nav.addEventListener('click',visit)
  menu.addEventListener('toggle',()=>{
    if(!menu.open)return
    const active=links.querySelector('[aria-current]')
    list.scrollTop=active?Math.max(0,active.offsetTop-list.clientHeight*.36):0
  })
  document.addEventListener('click',e=>{
    if(!nav.contains(e.target))menu.open=false
    if(actionsOpen&&!actionsOpen.parentElement.contains(e.target))setActions(actionsOpen,false)
  },true)
  document.addEventListener('focusin',e=>{
    if(!nav.contains(e.target))menu.open=false
    if(actionsOpen&&!actionsOpen.parentNode.contains(e.target))setActions(actionsOpen,false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||(!menu.open&&!actionsOpen))return
    const button=menu.open?trigger:actionsOpen
    closeMenus()
    button.focus({preventScroll:true})
  })
  window.addEventListener('scroll',requestHighlight,{passive:true})
  window.addEventListener('resize',requestHighlight)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(requestHighlight).observe(book)
  root.addEventListener('lab-range',()=>sync())
  phone.addEventListener('change',layout)
  layout()
}

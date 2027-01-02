import {useLayoutEffect} from 'react'
const paths={
 returns:'M3 4v16h18M6 15l5-5 3 3 7-8m-5 0h5v5',
 holdings:'M10 3a9 9 0 1 0 11 11H10zM14 3v7h7a9 9 0 0 0-7-7Z',
 compare:'M5 19V9m0 10H3V9h4v10H5Zm7 0h-2V4h4v15h-2Zm7 0h-2v-6h4v6h-2Z',
 risk:'m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 11.5l2.4 2.4 4.6-5',
 'strategy-lab':'M8.5 3H16M10 3v6l-6 10q-1.1 2 1.6 2h12.8q2.7 0 1.6-2L14 9V3M7.5 14H16.5',
 'trading-lab':'M5 3v4M5 15v4M3 7h4v8H3ZM12 6v5m0 7v3m-2-10h4v7h-4ZM19 2v3m0 8v4m-2-12h4v8h-4Z',
 all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
}
export function Mark({name}){
 return <svg className="nm-glyph" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
const destinations={
 'dividend-adjusted-return':[['.dow-adjust-chart','Yearly chart','total-chart'],['.dow-adjust-chart ~ h3','Yearly table','total-table']],
 'inflation-adjusted-return':[['.dow-adjust-chart','Yearly chart','real-chart'],['.dow-adjust-chart ~ h3','Yearly table','real-table']],
 'price-return':[['.tp-chart','Price by year','price-chart'],['.tp-metrics','Statistics','price-stats']]
}
export function StudyBar({anchorsOnly=false,slug,prefix,active,shown,caption,hint,compact}) {
 useLayoutEffect(()=>{
  const p=prefix.slice(1)
  for(const [tab,items] of Object.entries(destinations)){
   const panel=document.querySelector('[data-tqqq-panel="'+tab+'"]')
   for(const [selector,,id] of items){
    const el=panel?.querySelector(selector)
    if(!el)continue
    if(!el.id)el.id=p+id
    el.classList.add('nm-target')
    el.tabIndex=-1
   }
  }
  // The anchor only exists after the interactive board mounts.
  const target=document.getElementById(location.hash.slice(1))
  if(target?.classList.contains('nm-target')&&target.id.startsWith(p)){
   const frame=requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))
   return ()=>cancelAnimationFrame(frame)
  }
 },[prefix])
 if(anchorsOnly)return null
 const current=destinations[active]
 if(!current||(!compact&&shown!=='returns'))return <div className="nm-guide"><strong>{caption}</strong><span>{hint}</span></div>
 function visit(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return
  const dest=document.getElementById(e.currentTarget.hash.slice(1))
  if(!dest)return
  e.preventDefault()
  if(location.hash!==e.currentTarget.hash) history.pushState(history.state,'',e.currentTarget.hash)
  const target=e.currentTarget.dataset.start?document.querySelector('.tq-board'):dest
  target.scrollIntoView({block:'start',behavior:'instant'})
  if(!e.currentTarget.dataset.start)target.focus({preventScroll:true})
 }
 return <nav className="nm-way" aria-label="Jump within returns">
    <b>Returns</b>
    <a href={prefix+active} data-start="true" onClick={visit}>Calculator</a>
    {current.map(([sel,name,id])=><a key={name} href={id==='price-stats'?'#'+slug+'-period-returns':prefix+id} onClick={visit}>{name}</a>)}
 </nav>
}

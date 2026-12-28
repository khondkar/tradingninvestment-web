import { candidates, chartInfo, target, type ChartInfo } from './targets'
import './share.css'

function button(label:string, action:()=>void, icon?:'save'|'share') {
  const b=document.createElement('button')
  b.type='button'
  b.textContent=label
  b.addEventListener('click',action)
  if(icon) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',icon==='save'?'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5':
      'M12 15V3M7 8l5-5 5 5M6 11H4v10h16V11h-2')
    svg.append(path)
    b.prepend(svg)
  }
  return b
}

function save(file:File) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file)
  link.download=file.name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

export function sharePreview(info:Pick<ChartInfo, 'title' | 'url'>, file?:File) {
  const dialog=document.createElement('dialog')
  dialog.className='tni-chart-preview'
  dialog.setAttribute('aria-label','Share chart')
  const close=button('×',()=>dialog.close())
  close.setAttribute('aria-label','Close share preview')
  const heading=document.createElement('h2')
  heading.textContent='Share chart'
  dialog.append(close,heading)
  const actions=document.createElement('div')
  const status=document.createElement('p')
  status.role='status'
  const link=document.createElement('input')
  link.value=info.url
  link.readOnly=true
  link.setAttribute('aria-label','Article link')
  link.addEventListener('focus',()=>link.select())
  const copyLink=button('Copy link',async()=>{
    try {
      await navigator.clipboard.writeText(info.url)
      status.textContent='Link copied.'
    } catch {
      link.focus()
      link.select()
      status.textContent='Copy the selected address.'
    }
  })
  if(file) {
    const preview=document.createElement('img')
    preview.alt=info.title+' — TNI chart preview'
    preview.src=URL.createObjectURL(file)
    dialog.append(preview)
    dialog.addEventListener('close',()=>URL.revokeObjectURL(preview.src),{once:true})
    const data={files:[file],title:info.title.replace(/\s+/g,' '),text:info.title+'\n'+info.url}
    if (navigator.canShare?.(data)) actions.append(button('Share image',async()=>{
      try { await navigator.share(data) }
      catch(e) {
        if (!(e instanceof DOMException && e.name==='AbortError')) status.textContent='Download the PNG to share it manually.'
      }
    },'share'))
    if (typeof ClipboardItem!=='undefined' && navigator.clipboard?.write) {
      actions.append(button('Copy image',async()=>{
        try {
          await navigator.clipboard.write([new ClipboardItem({'image/png':file})])
          status.textContent='Image copied.'
        } catch {status.textContent='Image copying is unavailable. Download the PNG instead.'}
      }))
    }
    actions.append(button('Download PNG',()=>save(file),'save'))
  } else status.textContent='The image could not be prepared. You can still share the article link.'
  actions.append(copyLink)
  dialog.append(actions,link,status)
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  document.body.append(dialog)
  dialog.showModal()
}

function toolbar(visual:Element) {
  const bar=document.createElement('div')
  bar.className='tni-chart-tools'
  bar.role='group'
  bar.setAttribute('aria-label','Chart actions · '+chartInfo(visual).title)
  const status=document.createElement('span')
  status.role='status'
  // The returns article owns both quick downloads and customized embeds.
  const market=visual.closest('.mr-page')
  function marketExport(quick:boolean,share=false){
    document.dispatchEvent(new CustomEvent('tni:market-figure',{detail:{node:visual,quick,share}}))
  }
  async function run(share:boolean) {
    if(market){marketExport(!share,share);return}
    if (bar.hasAttribute('aria-busy')) return
    const info=chartInfo(visual)
    bar.setAttribute('aria-label','Chart actions · '+info.title)
    bar.setAttribute('aria-busy','true')
    status.textContent='Preparing PNG…'
    try{
      const { chartFile }=await import('./export')
      const file=await chartFile(visual,info)
      if (!bar.isConnected) return
      if(share) sharePreview(info,file)
      else save(file)
      status.textContent=''
    }catch(error){
      console.warn('Chart export unavailable',error)
      status.textContent=share?'':'Could not save. Try again.'
      if(share && bar.isConnected) sharePreview(info)
    }finally{
      bar.removeAttribute('aria-busy')
    }
  }
  bar.append(status,button('Download PNG',()=>void run(false),'save'),button('Share',()=>void run(true),'share'))
  if(market){
    const extra=button('Customize & embed',()=>marketExport(false))
    extra.classList.add('mp-trigger')
    bar.append(extra)
  }
  return bar
}

export function installChartSharing() {
  const root=document.getElementById('root')!
  const entries=new Map<Element,{bar:HTMLElement;visual:Element}>()
  const add=(node:Element)=>{
    const chart=target(node)
    if (!chart || entries.has(chart.anchor) || !chart.anchor.parentElement) return
    const {anchor,visual}=chart
    const bar=toolbar(visual)
    anchor.after(bar)
    entries.set(anchor,{bar,visual})
  }
  function scan(host:Element) {
    if (!host.isConnected || host.closest('.tni-chart-tools')) return
    if(host.matches(candidates)) add(host)
    host.querySelectorAll(candidates).forEach(add)
  }
  // Existing social-image links also save the branded PNG. Leave data files and
  // third-party assets alone, and preserve the original link without JavaScript.
  const linkedImage=async (e:MouseEvent)=>{
    if (e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey ||
        !(e.target instanceof Element)) return
    const a=e.target.closest<HTMLAnchorElement>('a[download][href^="/images/"]')
    if (!a || a.closest('[data-no-chart-share],.mmm-charts') || !/\.(png|jpe?g|webp)$/i.test(a.pathname) || a.origin!==location.origin) return
    e.preventDefault()
    if (a.hasAttribute('aria-busy')) return
    const poster=new Image()
    poster.src=a.href
    const name=a.pathname.split('/').pop()!.replace(/\.[^.]+$/,'')
    const data={...chartInfo(a),fileName:'TNI-'+name+'.png'}
    a.setAttribute('aria-busy','true')
    try {
      const {chartFile}=await import('./export')
      const file=await chartFile(poster,data)
      if(a.isConnected) save(file)
    }catch {
      if(a.isConnected) sharePreview(data)
    }finally{a.removeAttribute('aria-busy')}
  }
  root.addEventListener('click',linkedImage)
  scan(root)
  // Only inspect newly mounted charts. Pointer updates inside an SVG are ignored.
  const observer=new MutationObserver(changes=>{
    const added=new Set<Element>()
    let removed=false
    for(const change of changes) {
      if (!(change.target instanceof Element) || change.target.closest('svg,.tni-chart-tools')) continue
      change.addedNodes.forEach(n=>{if(n instanceof Element && !n.matches('.tni-chart-tools')) added.add(n)})
      change.removedNodes.forEach(n=>{if(n instanceof Element && !n.matches('.tni-chart-tools')) removed=true})
    }
    if(removed) for(const [anchor,{bar,visual}] of entries) {
      if(!anchor.isConnected || !visual.isConnected || !bar.isConnected) {
        bar.remove()
        entries.delete(anchor)
      }
    }
    added.forEach(scan)
  })
  observer.observe(root,{childList:true,subtree:true})
  return ()=>{
    observer.disconnect()
    root.removeEventListener('click',linkedImage)
    entries.forEach(({bar})=>bar.remove())
    document.querySelectorAll<HTMLDialogElement>('dialog.tni-chart-preview').forEach(d=>d.close())
  }
}

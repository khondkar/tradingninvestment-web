import { candidates, chartInfo, target, type ChartInfo } from './targets'
import { chartNetworks, chartShareUrl, xImageComposer } from './social'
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

export function save(file:File) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file)
  link.download=file.name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

export async function embedSnapshot(info:Pick<ChartInfo,'title'|'url'>,file:File) {
  const {embedMarketImage}=await import('../components/market/marketEmbed')
  await embedMarketImage(file,info.title,info.url)
}

function marketPage(path:string) {
  return /^\/(stock-market-today|stock-market-breadth-today|research\/scanners\/leveraged-etf)(\/|$)/.test(path)
}

function canCopyPng() {
  return typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function'
}

function copyPng(file:File) {
  return navigator.clipboard.write([new ClipboardItem({'image/png':file})])
}

// Keep the same captured PNG throughout, even if quotes refresh mid-share.
function marketXAction(title:string, file:File|undefined, panel:HTMLElement) {
  const note=document.createElement('p')
  note.role='status'
  const open=document.createElement('a')
  open.href=xImageComposer(title).href
  open.textContent='Open X ↗'
  open.target='_blank'
  open.rel='noopener noreferrer'
  panel.className='tni-x-steps'
  panel.hidden=true
  panel.append(note,open)
  const x=button('X', async()=>{
    if(!file || x.disabled)return
    x.disabled=true
    panel.hidden=true
    const touch=window.matchMedia('(pointer: coarse)').matches
    try {
      const data={files:[file]}
      if(touch && typeof navigator.share==='function' && navigator.canShare?.(data)) {
        try {
          await navigator.share(data)
          return
        } catch(e) {
          if(e instanceof DOMException && e.name==='AbortError')return
        }
      }
      if(canCopyPng()) {
        await copyPng(file)
        const shortcut=/Mac/.test(navigator.platform)?'⌘V':'Ctrl+V'
        note.textContent=touch?'Chart copied. Open X, then tap and hold to paste it.':
          'Chart copied. Open X, then press '+shortcut+' to paste the image into your post.'
      } else {
        note.textContent='Download the PNG below, then open X and attach it using the media button.'
      }
    } catch {
      note.textContent='Couldn’t copy the chart. Download the PNG below, then attach it in X.'
    } finally {
      x.disabled=false
    }
    panel.hidden=false
    open.focus()
  })
  x.disabled=!file
  x.setAttribute('aria-label',file?'Share chart image on X':'Chart image unavailable for X')
  return x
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
  const market=marketPage(globalThis.location?.pathname ?? '') || marketPage(info.url.replace(/^https?:\/\/[^/]+/,''))
  const steps=document.createElement('div')
  const link=document.createElement('input')
  link.value=info.url
  link.readOnly=true
  link.setAttribute('aria-label','Chart link')
  link.addEventListener('focus',()=>link.select())
  const copyLink=button('Copy link',async()=>{
    steps.hidden=true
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
    const data=market?{files:[file]}:{files:[file],title:info.title.replace(/\s+/g,' '),text:info.title+'\n'+info.url}
    if (navigator.canShare?.(data)) actions.append(button('Share image',async()=>{
      try { await navigator.share(data) }
      catch(e) {
        if (!(e instanceof DOMException && e.name==='AbortError')) status.textContent='Download the PNG to share it manually.'
      }
    },'share'))
    if (canCopyPng()) {
      actions.append(button('Copy image',async()=>{
        try {
          await copyPng(file)
          status.textContent='Image copied.'
        } catch {status.textContent='Image copying is unavailable. Download the PNG instead.'}
      }))
    }
    actions.append(button('Download PNG',()=>save(file),'save'))
  } else status.textContent='The image could not be prepared. You can still share the link.'
  const social=document.createElement('div')
  social.className='tni-chart-social'
  social.setAttribute('role','group')
  social.setAttribute('aria-label','Share chart')
  for(const network of chartNetworks) {
    if(market && network==='X'){
      social.append(marketXAction(info.title,file,steps))
      continue
    }
    const a=document.createElement('a')
    a.textContent=network
    a.href=chartShareUrl(network,info)
    a.target='_blank'
    a.rel='noopener noreferrer'
    a.setAttribute('aria-label','Share on '+network+' (opens in a new tab)')
    social.append(a)
  }
  dialog.append(social)
  if(market)dialog.append(steps)
  if(file) {
    const hint=document.createElement('p')
    hint.className='tni-chart-hint'
    hint.textContent=market?'X uses this chart image. LinkedIn and Facebook share a link.':
      'These buttons share a link. To include the chart, attach the PNG to your post.'
    dialog.append(hint)
  }
  actions.append(copyLink)
  dialog.append(actions,link,status)
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  document.body.append(dialog)
  dialog.showModal()
}

// Pair the original interactive embed control with its plot. Only charts without
// a published interactive embed need a static snapshot embed.
function controlsFor(visual:Element,anchor:Element) {
  const price=visual.closest('.ap')?.querySelector('[data-embed-chart="price"]')
  const next=[anchor,visual.closest('figure'),visual.closest('.tq-scroll')]
    .map(el=>{
      const sibling=el?.nextElementSibling
      return sibling?.matches('.tp-caption') ? sibling.nextElementSibling : sibling
    })
    .find(el=>el?.matches('[data-embed-chart],.soxl-downloads'))
  return price || next
}

function toolbar(visual:Element,hasEmbed:boolean) {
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
  async function run(action:'download'|'share'|'embed') {
    const share=action==='share'
    if(market){marketExport(action==='download',share);return}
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
      else if(action==='embed') await embedSnapshot(info,file)
      else save(file)
      status.textContent=''
    }catch(error){
      console.warn('Chart export unavailable',error)
      status.textContent=share?'':'Chart unavailable. Try again.'
      if(share && bar.isConnected) sharePreview(info)
    }finally{
      bar.removeAttribute('aria-busy')
    }
  }
  const share=button('Share',()=>void run('share'),'share')
  share.setAttribute('aria-haspopup','dialog')
  bar.append(status,button('Download PNG',()=>void run('download'),'save'),share)
  if(!hasEmbed){
    const extra=button('Embed',()=>void run('embed'))
    extra.setAttribute('aria-haspopup','dialog')
    if(market) extra.classList.add('mp-trigger')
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
    const existing=controlsFor(visual,anchor)
    if(existing?.matches('[data-native-png],.soxl-downloads')) return
    const slot=existing?.querySelector('[data-chart-tools-slot]')
    const useSlot=slot && !slot.firstElementChild
    const bar=toolbar(visual,!!useSlot)
    if(useSlot) slot.append(bar)
    else anchor.after(bar)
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

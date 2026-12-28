import './marketEmbed.css'

// Embed just the exported image. No page scripts, chart data or local URLs.
export async function embedMarketImage(file: Blob, title: string, article?: string) {
  const img = new Image()
  img.alt = title
  img.src = await new Promise<string>((resolve,reject)=>{
    const reader = new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
  await img.decode()
  img.width=img.naturalWidth
  img.height=img.naturalHeight
  img.style.cssText='display:block;width:100%;height:auto;max-width:'+img.width+'px;margin:auto'
  const box=document.createElement('dialog')
  box.className='market-embed-sheet'
  box.setAttribute('aria-label','Embed '+title)
  box.innerHTML='<form method="dialog"><strong></strong><button aria-label="Close embed">×</button></form><p>Snapshot of your selection. The image stays fixed when prices change.</p><div></div><label>Embed code<textarea readonly rows="2" spellcheck="false"></textarea></label><footer><span role="status"></span><button type="button">Copy embed code</button></footer>'
  box.querySelector('strong')!.textContent=title
  const field=box.querySelector('textarea')!
  if(article){
    const source=document.createElement('a')
    source.href=article
    source.target='_blank'
    source.rel='noopener noreferrer'
    source.append(img.cloneNode(true))
    field.value=source.outerHTML
  }else field.value=img.outerHTML
  field.onclick=()=>field.select()
  box.querySelector('div')!.append(img)
  box.querySelector('footer button')!.addEventListener('click', async()=>{
    let copied=false
    try{await navigator.clipboard.writeText(field.value);copied=true}
    catch{field.focus();field.select();try{copied=document.execCommand('copy')}catch{/* manual copy */}}
    box.querySelector('[role=status]')!.textContent=copied?'Copied':'Select and copy the code.'
  })
  box.addEventListener('close',()=>box.remove(),{once:true})
  document.body.append(box)
  box.showModal()
}

import {embedMarketImage} from './marketEmbed'

async function png(img:HTMLImageElement){
  const original=new Image()
  original.src=img.src
  await original.decode()
  const canvas=document.createElement('canvas')
  canvas.width=original.naturalWidth
  canvas.height=original.naturalHeight
  canvas.getContext('2d')!.drawImage(original,0,0)
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('PNG unavailable')),'image/png'))
}
export function addGalleryTools(){
  for(const img of Array.from(document.querySelectorAll<HTMLImageElement>('.tni-history-art img,.tni-breadth-files img'))){
    const link=img.closest('a')!
    if(link.parentElement?.classList.contains('archive-item'))continue
    const card=document.createElement('div')
    card.className='archive-item'
    link.before(card)
    card.append(link)
    const actions=document.createElement('div')
    actions.className='archive-actions'
    const cover=!!link.closest('.tni-breadth-files')
    const status=document.createElement('small')
    status.setAttribute('role','status')
    const title=img.alt
    const get=async()=>cover?(await fetch(link.href)).blob():png(img)
    for(const mode of cover?['Embed']:['PNG','Embed']){
      const btn=document.createElement('button')
      btn.type='button'
      btn.textContent=mode
      btn.setAttribute('aria-label',(mode==='PNG'?'Download PNG of ':'Embed ')+title)
      btn.onclick=async()=>{
        btn.disabled=true
        status.textContent=''
        try{
          const file=await get()
          if(mode==='Embed')await embedMarketImage(file,title)
          else{
            const a=document.createElement('a')
            a.href=URL.createObjectURL(file)
            a.download=img.src.split('/').pop()!.replace(/\.[^.]+$/,'.png')
            document.body.append(a);a.click();a.remove()
            setTimeout(()=>URL.revokeObjectURL(a.href),60000)
          }
        }catch{status.textContent='Chart unavailable. Please try again.'}
        finally{btn.disabled=false}
      }
      actions.append(btn)
    }
    card.append(actions,status)
  }
}

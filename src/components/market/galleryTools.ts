import {embedMarketImage} from './marketEmbed'
import {sharePreview} from '../../chart-sharing/mount'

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
  for(const img of Array.from(document.querySelectorAll<HTMLImageElement>('.tni-history-art img,.tni-breadth-files img,#market-chart-archive img'))){
    const link=img.closest('a')!
    if(link.parentElement?.classList.contains('archive-item'))continue
    const card=document.createElement('div')
    card.className='archive-item'
    link.before(card)
    card.append(link)
    const actions=document.createElement('div')
    actions.className='archive-actions'
    const archive=!!link.closest('#market-chart-archive')
    const cover=!!link.closest('.tni-breadth-files')
    const status=document.createElement('small')
    status.setAttribute('role','status')
    const title=img.alt
    const url=new URL(link.pathname,'https://tradingninvestment.com').href
    const filename=img.src.split('/').pop()!.replace(/\.[^.]+$/,'.png')
    const get=async()=>{
      if(!cover && !archive)return png(img)
      const response=await fetch(link.href)
      if(!response.ok)throw Error('Chart unavailable')
      const blob=await response.blob()
      if(blob.type!=='image/png')throw Error('PNG unavailable')
      return blob
    }
    for(const mode of archive||cover?['Share','Embed']:['PNG','Share','Embed']){
      const btn=document.createElement('button')
      btn.type='button'
      btn.textContent=mode
      btn.setAttribute('aria-label',(mode==='PNG'?'Download PNG of ':mode+' ')+title)
      if(mode==='Share')btn.dataset.share=''
      btn.onclick=async()=>{
        btn.disabled=true
        status.textContent=''
        try{
          const file=await get()
          if(mode==='Share')sharePreview({title,url},new File([file],filename,{type:'image/png'}))
          else if(mode==='Embed')await embedMarketImage(file,title,url)
          else{
            const a=document.createElement('a')
            a.href=URL.createObjectURL(file)
            a.download=filename
            document.body.append(a);a.click();a.remove()
            setTimeout(()=>URL.revokeObjectURL(a.href),60000)
          }
        }catch{
          if(mode==='Share')sharePreview({title,url})
          else status.textContent='Chart unavailable. Please try again.'
        }
        finally{btn.disabled=false}
      }
      actions.append(btn)
    }
    card.append(actions,status)
  }
}

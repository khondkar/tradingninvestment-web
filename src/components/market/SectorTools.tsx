import { useRef, useState, type MouseEvent } from 'react'
import { sharePreview } from '../../chart-sharing/mount'
import { sectorPng } from './downloadSectorPng'
import { embedMarketImage } from './marketEmbed'

export function SectorTools({title,slug,note,renderFile}:{title:string;slug:string;note:string;renderFile?:()=>Promise<File>}){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const last=useRef<{key:string;file:File}|null>(null)
  async function render(e:MouseEvent<HTMLButtonElement>,action:'download'|'share'|'embed'='download'){
    const parent=e.currentTarget.closest<HTMLElement>('.sh-figure')!
    const period=parent.closest<HTMLElement>('.mb-health')?.dataset.period
    const sectorUrl='https://tradingninvestment.com/stock-market-today/sector-health/'+(period?'?period='+encodeURIComponent(period):'')
    const url=(parent.dataset.shareBase || sectorUrl)+'#'+parent.id
    setBusy(true)
    setError(false)
    try{
      // One rendered image for download, share and embed of the same selection.
      // A different subview, ticker, period or quote invalidates the cache.
      const key=JSON.stringify([slug,title,note,parent.dataset.metric,parent.querySelector('.sh-visual')?.innerHTML])
      const file=last.current?.key===key?last.current.file:await (renderFile?renderFile():sectorPng(parent,title,slug,note))
      last.current={key,file}
      if(action==='embed')await embedMarketImage(file,title+' · '+note)
      else if(action==='share')sharePreview({title,url},file)
      else{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(file)
        a.download=file.name
        document.body.append(a)
        a.click()
        a.remove()
        window.setTimeout(()=>URL.revokeObjectURL(a.href),60000)
      }
    } catch {
      if(action==='share')sharePreview({title,url})
      else setError(true)
    }finally{setBusy(false)}
  }
  return <div className="sh-tools">
    <span role="status">{error?'PNG unavailable. Try again.':busy?'Preparing chart…':note}</span>
    <div>
      <button type="button" disabled={busy} aria-label={'Download '+title+' chart as PNG'} onClick={e=>render(e)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>
        <span><span className="sh-download-word">Download </span>PNG</span>
      </button>
      <button type="button" disabled={busy} aria-haspopup="dialog" aria-label={'Share '+title} onClick={e=>render(e,'share')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M6 11H4v10h16V11h-2"/></svg>
        Share
      </button>
      <button type="button" disabled={busy} aria-label={'Embed '+title} data-market-embed={slug} onClick={e=>render(e,'embed')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/></svg>
        Embed
      </button>
    </div>
  </div>
}

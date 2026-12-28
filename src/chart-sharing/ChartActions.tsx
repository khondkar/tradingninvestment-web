import {useState, type CSSProperties, type MouseEvent} from 'react'
import {articleUrl} from './social'

type Options = {
  title: string
  url?: string
  source: string | (() => Promise<File>)
  download?: boolean
  share?: boolean
  embed?: boolean
  style?: CSSProperties
}

// A native chart supplies its own PNG, including the current filters and TNI mark.
async function originalFile(source: Options['source']) {
  if (typeof source === 'function') return source()
  const response = await fetch(source)
  if (!response.ok) throw Error('Chart unavailable')
  const image = await response.blob()
  if (image.type !== 'image/png') throw Error('PNG unavailable')
  const name = source.startsWith('data:') ? 'TNI-chart.png' : new URL(source,location.href).pathname.split('/').pop()!
  return new File([image],name,{type:'image/png'})
}

export default function ChartActions({title,url,source,download,embed,share=true,style}:Options) {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function run(event:MouseEvent<HTMLButtonElement>, action:'download'|'share'|'embed') {
    const button = event.currentTarget
    const anchor = button.closest('section[id],figure[id],article[id]')?.id
    const info = {title, url:url || articleUrl(anchor).href}
    setBusy(true)
    setError('')
    try {
      const [tools,file] = await Promise.all([import('./mount'),originalFile(source).catch(()=>undefined)])
      if (!button.isConnected) return
      if (action === 'share') tools.sharePreview(info,file)
      else if (!file) throw Error('PNG unavailable')
      else if (action === 'download') tools.save(file)
      else await tools.embedSnapshot(info,file)
    } catch {
      setError('Chart unavailable. Please try again.')
    } finally {setBusy(false)}
  }
  const props = {type:'button' as const,disabled:busy,style,className:'tni-chart-action'}
  return <>
    {download && <button {...props} onClick={e=>run(e,'download')} aria-label={'Download PNG of '+title}><span className="sf-download-word">Download </span>PNG</button>}
    {share && <button {...props} aria-haspopup="dialog" aria-label={'Share '+title} onClick={e=>run(e,'share')}>{busy?'…':'Share'}</button>}
    {embed && <button {...props} aria-haspopup="dialog" aria-label={'Embed '+title} onClick={e=>run(e,'embed')}>Embed</button>}
    {error && <span role="alert">{error}</span>}
  </>
}

import { lazy, Suspense, useState } from 'react'
import catalog from '../../research/embedCatalog.json'

const Code = lazy(() => import('./EmbedPicker'))
export type ChartId = keyof typeof catalog.titles
export const embeddedChart = typeof document === 'undefined' ? undefined : document.getElementById('tni-embed')?.dataset.chart

export default function ChartEmbedAction({asset,chart}:{asset:string,chart:ChartId}) {
  const [open,setOpen] = useState(false)
  const key = asset.toLowerCase()
  const slug = Object.keys(catalog.pages).find(path=>catalog.pages[path as keyof typeof catalog.pages]===key)
  const allowed = (catalog as Record<string,unknown>)[key] ?? catalog.stock
  if (embeddedChart || !slug || !Array.isArray(allowed) || !allowed.includes(chart)) return null
  return <div data-embed-chart={chart} style={{paddingInline:chart==='price'?12:0,marginBlock:12,textAlign:'left'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
      <a href={'/'+slug+'/'} style={{display:'inline-flex',alignItems:'center',gap:6,color:'#35526c',font:'600 13px system-ui',textDecoration:'none'}}>
        <img src="/favicon.svg" width="24" height="24" alt="" aria-hidden="true" loading="lazy"/>TradingNInvestment
      </a>
      <button type="button" aria-expanded={open} aria-label={'Embed '+catalog.titles[chart]}
        style={{border:'1px solid #cadbe6',borderRadius:7,background:'white',color:'#125173',font:'600 14px system-ui',cursor:'pointer',padding:'9px 12px'}}
        onClick={()=>setOpen(!open)}>{'</> Embed'}</button>
    </div>
    {open && <Suspense fallback="Loading embed code…"><Code slug={slug} chart={chart}/></Suspense>}
  </div>
}

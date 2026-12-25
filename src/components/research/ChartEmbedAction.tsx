import { lazy, Suspense, useState } from 'react'
import catalog from '../../pages/sectors/embeds'
import type { AnnualPng } from './annualPng'
import type { PricePng } from './pricePng'

const Code = lazy(() => import('./EmbedPicker'))
export type ChartId = keyof typeof catalog.titles
export const embeddedChart = typeof document === 'undefined' ? undefined : document.getElementById('tni-embed')?.dataset.chart

const actionStyle={border:'1px solid #cadbe6',borderRadius:7,background:'white',color:'#125173',font:'600 14px system-ui',cursor:'pointer',padding:'9px 12px'}

type ChartPng=AnnualPng|PricePng
function DownloadPng({spec,slug}:{spec:ChartPng,slug:string}) {
  const [status,setStatus]=useState<'ready'|'busy'|'failed'>('ready')
  async function download(){
    setStatus('busy')
    try {
      if('line' in spec){
        const {pricePng}=await import('./pricePng')
        await pricePng(spec,slug)
      }else{
        const {annualPng}=await import('./annualPng')
        await annualPng(spec)
      }
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
  }
  return <button type="button" disabled={status==='busy'} onClick={download} style={actionStyle}
    aria-label={'Download PNG of '+spec.symbol+('line' in spec?' price chart':' annual '+spec.kind+' returns')}>
    <svg width="16" height="16" viewBox="0 0 24 24" style={{verticalAlign:'-3px'}} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>
    </svg>{' '}<span aria-live="polite">{'line' in spec
      ?status==='failed'?'Retry':status==='busy'?'…':<><span className="sf-download-word">Download </span>PNG</>
      :status==='failed'?'Retry PNG':status==='busy'?'Preparing…':'Download PNG'}</span>
  </button>
}

export default function ChartEmbedAction({asset,chart,png}:{asset:string,chart:ChartId,png?:ChartPng}) {
  const [open,setOpen] = useState(false)
  const key = asset.toLowerCase()
  const slug = Object.keys(catalog.pages).find(path=>catalog.pages[path as keyof typeof catalog.pages]===key)
  const allowed = (catalog as Record<string,unknown>)[key] ?? catalog.stock
  if (embeddedChart || !slug || !Array.isArray(allowed) || !allowed.includes(chart)) return null
  const embedButton=<button type="button" aria-expanded={open} aria-label={'Embed '+catalog.titles[chart]}
    style={actionStyle} onClick={()=>setOpen(!open)}>{'</> Embed'}</button>
  return <div data-embed-chart={chart} style={{paddingInline:chart==='price'?12:0,marginBlock:12,textAlign:'left'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
      <a href={'/'+slug+'/'} style={{display:'inline-flex',alignItems:'center',gap:6,color:'#35526c',font:'600 13px system-ui',textDecoration:'none'}}>
        <img src="/favicon.svg" width="24" height="24" alt="" aria-hidden="true" loading="lazy"/>TradingNInvestment
      </a>
      {png?<div className={chart==='price'?'sf-price-tools':'annual-png-tools'}><DownloadPng spec={png} slug={slug}/>{embedButton}</div>:embedButton}
    </div>
    {open && <Suspense fallback="Loading embed code…"><Code slug={slug} chart={chart}/></Suspense>}
  </div>
}

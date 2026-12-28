import ChartActions from '../../chart-sharing/ChartActions'
import { cloneElement, isValidElement, lazy, Suspense, useState, type ReactNode } from 'react'
import catalog from '../../pages/sectors/embeds'
import type { AnnualPng } from './annualPng'
import type { PricePng } from './pricePng'

const Code = lazy(() => import('./EmbedPicker'))
export type ChartId = keyof typeof catalog.titles
export const embeddedChart = typeof document === 'undefined' ? undefined : document.getElementById('tni-embed')?.dataset.chart

const actionStyle={border:'1px solid #cadbe6',borderRadius:7,background:'white',color:'#125173',font:'600 14px system-ui',cursor:'pointer',padding:'9px 12px'}

type ChartPng=AnnualPng|PricePng

export default function ChartEmbedAction({asset,chart,png,children}:{asset:string,chart:ChartId,png?:ChartPng,children?:ReactNode}) {
  const [open,setOpen] = useState(false)
  const key = asset.toLowerCase()
  const slug = Object.keys(catalog.pages).find(path=>catalog.pages[path as keyof typeof catalog.pages]===key)
  const allowed = (catalog as Record<string,unknown>)[key] ?? catalog.stock
  if (embeddedChart || !slug || !Array.isArray(allowed) || !allowed.includes(chart)) return children ?? null
  const title=asset.toUpperCase()+' · '+catalog.titles[chart]
  const original=async()=>{
    if(!png)throw Error('Missing chart')
    if('line' in png)return (await import('./pricePng')).pricePng(png,slug!)
    return (await import('./annualPng')).annualPng(png)
  }
  const embedButton=<button type="button" aria-expanded={open} aria-label={'Embed '+catalog.titles[chart]}
    style={actionStyle} onClick={()=>setOpen(!open)}>{'</> Embed'}</button>
  // Risk reports own the PNG and CSV exports. Put the interactive picker in
  // their existing row instead of adding a second toolbar below the chart.
  if (isValidElement<{report?:unknown,embedButton?:ReactNode}>(children) && typeof children.props.report==='function') {
    return <div data-embed-chart={chart} data-native-png="">
      {cloneElement(children,{embedButton})}
      {open && <Suspense fallback="Loading embed code…"><Code slug={slug} chart={chart}/></Suspense>}
    </div>
  }
  return <div data-embed-chart={chart} data-native-png={png?'':undefined} style={{paddingInline:chart==='price'?12:0,marginBlock:12,textAlign:'left'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
      <a href={'/'+slug+'/'} style={{display:'inline-flex',alignItems:'center',gap:6,color:'#35526c',font:'600 13px system-ui',textDecoration:'none'}}>
        <img src="/favicon.svg" width="24" height="24" alt="" aria-hidden="true" loading="lazy"/>TradingNInvestment
      </a>
      <div className={chart==='price'?'sf-price-tools':'annual-png-tools'}>
        {png?<ChartActions title={title} source={original} download style={actionStyle}/>:<div data-chart-tools-slot=""/>}
        {embedButton}
      </div>
    </div>
    {open && <Suspense fallback="Loading embed code…"><Code slug={slug} chart={chart}/></Suspense>}
    {children}
  </div>
}

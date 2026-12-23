import { useState } from 'react'
import catalog from '../../research/embedCatalog.json'

type Chart = keyof typeof catalog.titles

export default function EmbedPicker({ slug, chart }: { slug: string, chart: Chart }) {
  const key = catalog.pages[slug as keyof typeof catalog.pages]
  const [status, setStatus] = useState('')
  const asset = key === 'sp500' ? 'S&P 500' : key === 'nasdaq' ? 'Nasdaq Composite' : key.toUpperCase()
  const article = 'https://tradingninvestment.com/' + slug + '/'
  const path = '/embed/' + slug + '/' + chart + '/'
  const title = (asset + ' · ' + catalog.titles[chart]).replaceAll('&', '&amp;')
  const graphic = catalog.graphics[key as keyof typeof catalog.graphics]
  const html = chart==='study' ? `<a href="${article}" target="_blank" rel="nofollow noopener"><img src="https://tradingninvestment.com${graphic}" alt="${title} by TradingNInvestment" width="1200" height="630" style="display:block;max-width:100%;height:auto" loading="lazy"></a>` : `<iframe src="https://tradingninvestment.com${path}" title="${title}" width="100%" height="${chart==='price'?600:720}" loading="lazy" style="border:0"></iframe>
<a href="${article}" rel="nofollow noopener" target="_blank">Source: TradingNInvestment — ${title}</a>`

  async function copy() {
    try {
      await navigator.clipboard.writeText(html)
      setStatus('Embed code copied.')
    } catch {
      setStatus('Select the code below and copy it manually.')
    }
  }

  return <div style={{maxWidth:560,margin:'12px auto',textAlign:'left',fontSize:15}}>
    <p>{asset} · {catalog.titles[chart]}</p>
    <button type="button" onClick={copy} style={{background:'#123b73',color:'white',padding:'10px 16px',border:0,borderRadius:6,cursor:'pointer'}}>Copy embed code</button>
    {' '}<a href={chart==='study'?graphic:path} target="_blank" rel="noopener">Preview chart ↗</a>
    <div role="status">{status}</div>
    <textarea aria-label="Chart embed HTML" readOnly rows={5} value={html} onFocus={e=>e.target.select()}
      style={{width:'100%',boxSizing:'border-box',marginTop:10,padding:10,fontSize:13}}/>
    Paste into your site’s HTML. The chart includes a link to this research.
  </div>
}

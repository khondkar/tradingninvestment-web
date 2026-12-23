import { useState } from 'react'
import catalog from '../../research/embedCatalog.json'

type Chart = keyof typeof catalog.titles

export default function EmbedPicker({ slug }: { slug: string }) {
  const key = catalog.pages[slug as keyof typeof catalog.pages]
  const choices = key === 'sp500' || key === 'nasdaq' ? catalog[key] : catalog.stock
  const [chart, setChart] = useState<Chart>('annual')
  const [status, setStatus] = useState('')
  const asset = key === 'sp500' ? 'S&P 500' : key === 'nasdaq' ? 'Nasdaq Composite' : key.toUpperCase()
  const article = 'https://tradingninvestment.com/' + slug + '/'
  const path = '/embed/' + slug + '/' + chart + '/'
  const title = (asset + ' · ' + catalog.titles[chart]).replaceAll('&', '&amp;')
  const html = `<iframe src="https://tradingninvestment.com${path}" title="${title}" width="100%" height="450" loading="lazy" style="border:0"></iframe>
<a href="${article}" rel="nofollow noopener" target="_blank">Source: TradingNinvestment — ${title}</a>`

  async function copy() {
    try {
      await navigator.clipboard.writeText(html)
      setStatus('Embed code copied.')
    } catch {
      setStatus('Select the code below and copy it manually.')
    }
  }

  return <div style={{maxWidth:560,margin:'12px auto',textAlign:'left',fontSize:15}}>
    <label>Choose a chart
      <select value={chart} style={{display:'block',width:'100%',padding:10,margin:'6px 0 12px'}}
        onChange={e=>{setChart(e.target.value as Chart); setStatus('')}}>
        {choices.map(id=><option key={id} value={id}>{catalog.titles[id as Chart]}</option>)}
      </select>
    </label>
    <button type="button" onClick={copy} style={{background:'#123b73',color:'white',padding:'10px 16px',border:0,borderRadius:6,cursor:'pointer'}}>Copy embed code</button>
    {' '}<a href={path} target="_blank" rel="noopener">Preview chart ↗</a>
    <div role="status">{status}</div>
    <textarea aria-label="Chart embed HTML" readOnly rows={5} value={html} onFocus={e=>e.target.select()}
      style={{width:'100%',boxSizing:'border-box',marginTop:10,padding:10,fontSize:13}}/>
    Paste into your site’s HTML. The code includes a visible source link to this research.
  </div>
}

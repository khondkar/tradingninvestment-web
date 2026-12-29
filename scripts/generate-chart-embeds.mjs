import {sectorPublications,dowStocks,indexFunds} from './sector-catalog.mjs'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

export function generateEmbeds(out='dist') {
  const studies=JSON.parse(readFileSync('src/pages/sectors/study/funds.json','utf8'))
  const catalog=JSON.parse(readFileSync('src/research/embedCatalog.json','utf8'))
  for(const {symbol,slug} of [...sectorPublications,...dowStocks,...indexFunds]){
    const key=symbol.toLowerCase()
    catalog.pages[slug]=key
    catalog[key]=(indexFunds.some(p=>p.symbol===symbol)||Object.hasOwn(studies,key))?[...catalog.xlf,'annual','compare']:catalog.xlf
  }
  const manifest=JSON.parse(readFileSync(join(out,'.vite/manifest.json'),'utf8'))
  const entry='src/chart-embed.tsx'
  const styles=new Set()
  const visited=new Set()
  function collect(key){
    if(visited.has(key)) return
    visited.add(key)
    const chunk=manifest[key]
    chunk.imports?.forEach(collect)
    chunk.css?.forEach(file=>styles.add(file))
  }
  collect(entry)
  const css=[...styles].map(file=>`<link rel="stylesheet" href="/${file}">`).join('\n')
  const logo=readFileSync('public/favicon.svg','utf8').trim()
  for(const [slug,key] of Object.entries(catalog.pages)){
    const name=key==='sp500'?'S&P 500':key==='nasdaq'?'Nasdaq Composite':key.toUpperCase()
    for(const id of catalog[key]??catalog.stock){
      if(id==='study') continue // The original branded graphic embeds directly as a linked image.
      const title=(name+' · '+(id==='compare'?'Stock and ETF comparison':catalog.titles[id])).replaceAll('&','&amp;')
      const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${title} | TradingNInvestment</title>
${css}
<style>
html,body{height:100%;margin:0;display:block;background:white;color:#10233f}
#chart-frame{box-sizing:border-box;height:100%;max-width:1200px;margin:auto;display:grid;grid-template-rows:minmax(0,1fr) auto;padding:10px;border:1px solid #dbe6ed;border-radius:12px;font:16px/1.45 Inter,Arial,sans-serif}
#chart-scroll{overflow:auto;min-width:0;padding-right:6px}
#chart-scroll .tq-board{display:block;padding:0;margin:0;border:0}
#chart-scroll .dow-adjust-panel>:not(figure,h2),#sp500-dow-drawdown .tni-index-drawdown~*{display:none}

.index-annual-embed h2{margin:0;font-size:20px}.index-annual-embed p{font-size:13px;margin:5px 0}
.index-annual-embed svg>text:nth-of-type(-n+2){display:none}
#chart-scroll .tni-nasdaq-comparison{margin:0;padding:0}
#chart-scroll .tni-nasdaq-section{margin:8px 0;padding-top:6px}
#chart-scroll .tni-nasdaq-comparison :is(h2,h3){margin:4px 0;font-size:18px;line-height:1.25}
#chart-scroll .tni-nasdaq-controls{gap:4px;margin:6px 0}
#chart-scroll .tni-nasdaq-controls button{min-height:36px;min-width:0;font-size:12px;padding:4px 6px}
#chart-scroll .tni-nasdaq-comparison p{font-size:13px!important;line-height:1.35!important;margin:6px 0!important}
#chart-scroll .cp-legend{grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));font-size:12px;gap:4px 8px}
@media(max-width:719px){
.index-annual-embed svg text{font-size:11px}
.index-annual-embed svg>text{font-size:10px}
#chart-scroll .tni-nasdaq-controls{flex-wrap:wrap;overflow:visible}
#chart-scroll .tni-nasdaq-controls button{flex:none}
#chart-scroll .tp-chart th:last-child,#chart-scroll .tp-chart td:last-child{padding-right:6px}
#chart-scroll .tp-chart th:first-child{width:64px}
}
#chart-credit{border-top:1px solid #dce4ec;padding:10px 0 0;display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;font:600 13px system-ui}
#chart-credit div{display:flex;align-items:center;gap:6px;color:#35526c}
#chart-credit svg{width:24px;height:24px}#chart-credit a{color:#125173}
</style></head><body>
<main class="tni-annual-page" id="chart-frame">
<div id="chart-scroll" tabindex="0" aria-label="${title}"><div class="tq-board"><div class="dow-adjust tq-panels">
<div id="tni-embed" data-asset="${key}" data-slug="${slug}" data-chart="${id}">Loading ${title}…</div>
</div></div></div>
<footer id="chart-credit"><div>${logo}TradingNInvestment</div><a target="_blank" rel="noopener" href="https://tradingninvestment.com/${slug}/">View full research ↗</a></footer>
</main><script type="module" src="/${manifest[entry].file}"></script></body></html>`
      const dir=join(out,'embed',slug,id)
      mkdirSync(dir,{recursive:true})
      writeFileSync(join(dir,'index.html'),html)
      // Previously published iframes use the parent path without a chart suffix.
      if(id==='annual' && indexFunds.some(p=>p.slug===slug))writeFileSync(join(out,'embed',slug,'index.html'),html)
    }
  }
}

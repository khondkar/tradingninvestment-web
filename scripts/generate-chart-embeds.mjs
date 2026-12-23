import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const json = path => JSON.parse(readFileSync(path,'utf8'))
const catalog = json('src/research/embedCatalog.json')
const annual = key => json('src/data/charts/'+key+'AnnualReturns.json')
const csv = path => readFileSync(path,'utf8').trim().split(/\r?\n/).map(line=>line.split(','))
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const percent = n => n.toLocaleString('en-US',{maximumFractionDigits:2})+'%'
const dollars = n => '$'+Math.round(n).toLocaleString('en-US')
const blue = '#136597', red = '#b13c35'

function bars(rows, format=percent) {
  const values=rows.map(r=>r[1])
  const high=Math.max(0,...values), low=Math.min(0,...values)
  const scale=100/(high-low || 1)
  const zero=+(high*scale).toFixed(4)
  const step=Math.ceil(rows.length/6)
  return '<div class="plot"><small class="top">'+escape(format(high))+'</small><small class="base">'+escape(format(low))+'</small><div class="axis" style="top:'+zero+'%"></div>'+rows.map(([label,value],i)=>{
    const tip=escape(label+' · '+format(value))
    const show=rows.length<=7 || i===rows.length-1 || (i%step===0 && i<rows.length-step/2)
    return `<div class="bar" tabindex="0" aria-label="${tip}" data-tip="${tip}"><i style="top:${+(zero-Math.max(value,0)*scale).toFixed(4)}%;height:${+(Math.abs(value)*scale).toFixed(4)}%;background:${value<0?red:blue}"></i>${show?'<span>'+escape(label)+'</span>':''}</div>`
  }).join('')+'</div>'
}

function drawdown(key) {
  let peak=0
  const series=key==='sp500'?json('public/data/research/sp500-drawdowns.json').series.map(r=>[r.date,r.drawdown_pct]):
    csv('src/data/market/'+key+'/daily.csv').slice(1).map(([date,close])=>{
      peak=Math.max(peak,Number(close))
      return [date,(Number(close)/peak-1)*100]
    })
  // Keep the worst daily decline in each horizontal pixel bucket.
  const bins=Array(600).fill(0)
  series.forEach(([,value],i)=>{
    const bin=Math.floor(i*bins.length/series.length)
    bins[bin]=Math.min(bins[bin],value)
  })
  const [date,worst]=series.reduce((a,b)=>a[1]<b[1]?a:b)
  const points=bins.map((v,i)=>i+','+(v/worst*196).toFixed(2)).join(' ')
  const plot=`<div class="plot"><small class="top">0%</small><small class="base">${percent(worst)}</small><svg viewBox="0 0 599 200" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true"><polygon points="0,0 ${points} 599,0" fill="#f6dad6"/><polyline points="${points}" fill="none" stroke="${red}" stroke-width="1.5"/></svg><span style="left:0">${series[0][0]}</span><span style="right:0">${series.at(-1)[0]}</span></div>`
  return [plot,'Worst decline '+percent(worst)+' on '+date,'Daily price decline from prior high · Latest '+percent(series.at(-1)[1])]
}

function chart(key,id) {
  const {data,current_year:current}=annual(key)
  if(id==='drawdown') return drawdown(key)
  if(id==='annual'||id==='dividends'){
    const rows=id==='annual'?[...data.map(r=>[r.year,r.value]),[current.year,current.return_pct]]:
      json('src/data/charts/'+key+'ReturnMethods.json').data.map(r=>[r.year,r.total_return])
    const values=rows.map(r=>r[1])
    return [bars(rows),current.year+' YTD  '+percent(values.at(-1)), 'Through '+current.through_date+' · Range '+percent(Math.min(...values))+' to '+percent(Math.max(...values))]
  }
  if(id==='growth'){
    const [head,...prices]=csv('src/data/market/'+key+'/daily.csv')
    const col=head.indexOf('Adj Close')
    const ends=new Map()
    for(const row of prices) ends.set(row[0].slice(0,4),10000*Number(row[col])/Number(prices[0][col]))
    return [bars([...ends],dollars),dollars([...ends.values()].at(-1))+' with dividends reinvested','Invested '+prices[0][0]+' · Year-end values through '+prices.at(-1)[0]+' (YTD)']
  }
  if(id==='peers'){
    const [labels,...prices]=csv('src/data/market/'+key+'/peers.csv')
    const valid=prices.filter(row=>row.length===labels.length && row.slice(1).every(n=>Number(n)>0))
    const first=valid[0], last=valid.at(-1)
    const rows=labels.slice(1).map((ticker,i)=>[ticker,(last[i+1]/first[i+1]-1)*100])
    if(rows.length!==7 || rows[0][0]!==key.toUpperCase()) throw Error('Unexpected peer data for '+key)
    return [bars(rows),rows[0][0]+' '+percent(rows[0][1])+' · Leader '+rows.reduce((a,b)=>a[1]>b[1]?a:b)[0], 'Cumulative with dividends · '+first[0]+' to '+last[0]]
  }
  if(id==='indexes'){
    const rows=[['S&P 500','sp500'],['Dow','dow'],['Nasdaq','nasdaq']].map(([name,s])=>[name,annual(s).data.find(r=>r.year===data.at(-1).year).value])
    return [bars(rows),data.at(-1).year+' price returns',rows.map(([n,v])=>n+' '+percent(v)).join(' · ')]
  }
  if(id==='distribution'){
    const rows=['<−20','−20','−10','0','10','20','30+'].map(n=>[n,0])
    for(const {value} of data) rows[Math.max(0,Math.min(6,Math.floor(value/10)+3))][1]++
    return [bars(rows,n=>n+' years'),data.length+' full years · '+data[0].year+'–'+data.at(-1).year,'Years by return (%) · 10-point bins labeled by lower bound, with open tails']
  }
  if(id==='recovery'){
    const rows=json('src/data/charts/nasdaqRecovery.json').episodes.filter(e=>e.recovery)
      .map(e=>[e.peak.slice(0,4),(Date.parse(e.recovery)-Date.parse(e.peak))/86400000])
      .sort((a,b)=>b[1]-a[1]).slice(0,5)
    return [bars(rows,n=>n+' days'),rows[0][0]+' peak · '+rows[0][1].toLocaleString('en-US')+' days','Calendar days from peak to recovery · Labeled by peak year']
  }
  throw Error('Unknown chart '+id)
}

export function generateEmbeds(out='dist') {
  const logo=readFileSync('public/favicon.svg','utf8').trim()
  for(const [slug,key] of Object.entries(catalog.pages)){
    const name=key==='sp500'?'S&P 500':key==='nasdaq'?'Nasdaq Composite':key.toUpperCase()
    for(const id of catalog[key]??catalog.stock){
      const title=escape(name+' · '+catalog.titles[id])
      const [plot,headline,note]=chart(key,id)
      const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} | TradingNinvestment</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.35 system-ui;color:#153351;background:white}
main{height:448px;max-width:960px;margin:auto;padding:16px 4%;display:flex;flex-direction:column;border:1px solid #d8e2ec;border-radius:12px}
h1{font-size:clamp(16px,3vw,21px);margin:0 0 6px}strong{font-size:clamp(16px,3vw,22px);color:#126057}
p{font-size:13px;color:#405770;margin:6px 0}.plot{margin:22px 5% 45px;position:relative;display:flex;flex:1;min-height:0;background:repeating-linear-gradient(#e3eaf2 0 1px,transparent 1px 25%);border-bottom:1px solid #e3eaf2}
.axis{position:absolute;width:100%;border-top:1px solid #7f95aa}.bar{position:relative;flex:1;text-align:center}.bar i{position:absolute;left:10%;width:80%;border-radius:2px}.bar:hover i,.bar:focus i{opacity:.7}
.plot small{position:absolute;font-size:11px;color:#486178;left:0}.top{bottom:100%}.base{top:calc(100% + 21px)}
.plot:has(.bar:is(:hover,:focus)) .top{visibility:hidden}
.bar:is(:hover,:focus):after{content:attr(data-tip);position:absolute;z-index:2;top:0;left:50%;transform:translateX(-50%);padding:4px 6px;background:#123b58;color:white;font-size:12px;border-radius:4px;white-space:nowrap;pointer-events:none}
.bar:nth-child(-n+4):after{left:0;transform:none}.bar:nth-last-child(-n+4):after{left:auto;right:0;transform:none}
@media(max-width:540px){.bar:is(:hover,:focus):after{position:fixed;left:50%;right:auto;top:4px;transform:translateX(-50%)}}
span{position:absolute;top:calc(100% + 5px);font-size:clamp(10px,2vw,13px)}.bar span{left:50%;transform:translateX(-50%)}
.brand{display:flex;align-items:center;gap:7px;color:#35526c;font-weight:600}.brand svg{width:24px;height:24px;flex:none}footer{align-items:center;border-top:1px solid #dae4ee;padding-top:10px;display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap;font-size:clamp(12px,2.4vw,14px);font-weight:650}a{color:#12558e}
</style></head><body><main><h1>${title}</h1><strong>${escape(headline)}</strong><p>${escape(note)}</p>
${plot}<footer><div class="brand">${logo}TradingNInvestment</div><a target="_blank" rel="noopener" href="https://tradingninvestment.com/${slug}/">View full research ↗</a></footer></main></body></html>`
      if(/NaN|Infinity|undefined/.test(html)) throw Error('Invalid data: '+slug+'/'+id)
      const dir=join(out,'embed',slug,id)
      mkdirSync(dir,{recursive:true})
      writeFileSync(join(dir,'index.html'),html)
    }
  }
}

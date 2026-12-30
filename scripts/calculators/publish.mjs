import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {read,origin,base} from './data.mjs'
import {closingSnapshot} from './closing.mjs'

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2})
const labels={price:'Price',total:'Total',real:'Real total'}
const link=(url,label)=>'<a href="'+escape(url)+'">'+escape(label)+'</a>'
const table=(caption,head,rows)=>'<div class="scroll" tabindex="0"><table><caption>'+escape(caption)+'</caption><thead><tr>'+
 head.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([k,...v])=>
 '<tr><th scope="row">'+k+'</th>'+v.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
export function documentFor(title,body,canonical){
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+escape(title)+' | TradingNInvestment</title>'+(canonical?'<link rel="canonical" href="'+escape(canonical)+'">':'')+
 '<style>body{font:17px/1.55 system-ui,sans-serif;color:#102639;margin:clamp(20px,5vw,65px) auto;padding:0 18px;max-width:880px;font-variant-numeric:tabular-nums}'+
 'a{color:#006d60;text-underline-offset:.2em}p{max-width:70ch}small,footer{color:#496177}h1,h2,.number{letter-spacing:-.04em;line-height:1.15}h1{font-size:clamp(32px,5vw,48px)}h2{margin-top:1.8em}'+
 '.number{display:block;font-size:clamp(34px,6vw,60px);color:#006856;margin:12px 0;overflow-wrap:anywhere}.scroll{overflow:auto;max-height:68vh}table{width:100%;font-size:.93em;border-collapse:collapse}td,th{padding:11px 9px;text-align:right;border-bottom:1px solid #dde7eb;white-space:nowrap}th:first-child,caption{text-align:left}caption{margin:12px 0;color:#456071}thead th{position:sticky;top:0;background:#f3f7f7}'+
 'footer{margin:40px 0;font-size:.89em}form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));align-items:end;gap:14px}label{display:grid;min-width:0;gap:5px;font-size:.89em;font-weight:500}input,select,button{min-width:0;width:100%;height:46px;font:inherit;padding:10px;border:1px solid #b8c9cd;border-radius:9px;background:white;max-width:100%;box-sizing:border-box}button{cursor:pointer;background:#006856;color:white}code{overflow-wrap:anywhere}</style></head><body>'+
 '<main><small>TradingNInvestment · Research data</small><h1>'+escape(title)+'</h1>'+body+'</main><footer>Historical results and simulations cannot predict future returns. Figures exclude investor taxes and trading costs.</footer></body></html>'
}

function guide(s,session){
 const {rows,measures,first_year,last_year,id}=s
 const measure=measures.includes('total')?'total':'price'
 const example=rows.slice(-10)
 const factor=example.reduce((v,r)=>v*(1+r[measure]/100),1)
 const index=measures.map(()=>100)
 const series=[[String(first_year-1),...index.map(String)]]
 for(const r of rows)series.push([String(r.year),...measures.map((m,i)=>{
  index[i]*=1+r[m]/100
  assert.ok(index[i]>0&&Number.isFinite(index[i]),id+' index must be positive')
  return Number(index[i].toPrecision(14)).toString()
 })])
 const title=(id==='us'?'US stock market':s.symbol)+' investment growth'
 return documentFor(title,
  '<p>'+link(base,'All calculators')+' · '+link(s.article,'Read the research')+' · '+link('annual.json','Returns JSON')+' · '+link('periods.csv','All periods CSV')+'</p>'+
  (session?'<p>YTD price return through <time datetime="'+session.as_of+'">'+session.as_of+'</time> · '+session.price_return_pct.toFixed(2)+'%'+
    (session.total_return_pct!=null?' · Total '+session.total_return_pct.toFixed(2)+'%':'')+
    (session.real_total?' · Real total '+session.real_total.return_pct.toFixed(2)+'% through '+session.real_total.as_of:'')+
    ' · '+link('ytd.json','YTD inputs (JSON)')+'. This partial year is excluded from the table.</p>':'')+
  '<p>$10,000 invested for '+example[0].year+'–'+last_year+'<strong class="number">'+money(10000*factor)+'</strong>'+
  (measure==='total'?'With dividends reinvested':'Price change only')+' · '+example.length+' complete calendar years</p>'+
  '<h2>Check any investment amount</h2><p>Choose a column. Multiply the initial amount by the index at the end of the last year, then divide by the index for the year before the first year. All columns start at 100.</p>'+
  '<p>For example, use '+(example[0].year-1)+' and '+last_year+' for the figure above. In the CSV, multiply the amount by the matching factor. A blank factor means that measure is unavailable.</p>'+
  table('Year-end growth index · '+first_year+'–'+last_year,['Year',...measures.map(m=>labels[m])],series)+
  '<p>Price excludes dividends. Total reinvests them. Real total adjusts reinvested returns for US inflation. Only measures available across the full period are shown. No additional deposits.</p>'+
  '<p>Source · '+escape(s.source)+'. '+link(s.article,'Study and methodology')+'</p>'+
  (id==='spy'?'<p>'+link(origin+'/data/spy/','Daily purchases, fees and Monte Carlo inputs')+'</p>':''),s.guide)
}

// Append the link outside the client app so it survives hydration. Keep all
// published guides and original downloads available without a script bundle.
export function publish(dist){
 const folder=path.join(dist,base)
 const catalog=read(path.join(folder,'series.json'))
 const directory=read(path.join(folder,'articles.json'))
 const register=new Map(directory.map(x=>[x.url,x]))
 const merged=['series_id,symbol,calendar_year,price_return_pct,total_return_pct,real_total_return_pct,article_url']
 const attach=(html,selector,fragment)=>{
  assert.ok(html.includes(selector),'Missing '+selector)
  return html.replace(selector,()=>fragment+selector)
 }
 for(const c of catalog){
  const data=read(path.join(folder,c.id,'annual.json'))
  const session=closingSnapshot(c,dist)
  if(session)c.ytd={as_of:session.as_of,url:session.url}
  fs.writeFileSync(path.join(folder,c.id,'index.html'),guide(data,session))
  for(const r of data.rows){
   const fields=[c.id,c.symbol,r.year,r.price,r.total,r.real,c.article]
   assert.ok(fields.every(value=>!/[,"\r\n]/.test(String(value))))
   merged.push(fields.join(','))
  }
  assert.ok(register.has(c.article),'Unlisted calculator '+c.article)
  for(const url of [c.observations,c.periods,c.article_csv].filter(Boolean)){
   assert.ok(fs.statSync(path.join(dist,new URL(url).pathname)).size>20,url)
  }
  const file=path.join(dist,c.slug,'index.html')
  const html=fs.readFileSync(file,'utf8')
  if(html.includes('data-tni-calculator-guide'))continue
  const entry='<nav data-tni-calculator-guide aria-label="Investment calculation data" style="max-width:1000px;margin:24px auto;padding:16px;font:500 16px/1.9 system-ui;color:#264459">'+
   (session?link(base+c.id+'/ytd.json','YTD through '+session.as_of+' (JSON)')+' · ':'')+
   link(base+c.id+'/','Check the growth calculation')+' · '+link(base+c.id+'/annual.json','Annual data (JSON)')+' · '+link(base+c.id+'/periods.csv','Investment periods (CSV)')+'</nav>'
  const tag='<link rel="alternate" type="application/json" title="Annual calculator inputs" href="'+c.observations+'">\n'
  const place=html.match(/<aside id="tni-sitewide-email"/)?.[0]??'</body>'
  fs.writeFileSync(file,attach(attach(html,'</head>',tag),place,entry))
 }
 fs.writeFileSync(path.join(folder,'annual.csv'),merged.join('\n')+'\n')
 const list=table('Complete calendar years · basic calculations work without JavaScript',
  ['Series','First year','Last year','Data'],catalog.map(c=>[
   link(c.id+'/',c.id==='us'?'US stock market':c.symbol),c.first_year,c.last_year,link(c.id+'/annual.json','JSON')+' · '+link(c.id+'/periods.csv','CSV')+(c.ytd?' · '+link(c.id+'/ytd.json','YTD'):'')]))
 const title='Investment calculators and data'
 const intro='<p>Choose a series to calculate the ending value of a one-time investment. Each guide includes the formula, historical values and a worked example. The annual CSV combines all series. Blank cells mean the return is unavailable.</p>'+
  '<p>'+link('annual.csv','All annual returns (CSV)')+' · '+link('index.json','Calculator directory (JSON)')+' · '+link('articles.json','Article coverage (JSON)')+' · '+link(origin+'/data/spy/','SPY daily data and simulations')+'</p>'
 fs.writeFileSync(path.join(folder,'index.html'),documentFor(title,intro+list,origin+base))
 const index={schema_version:1,guide:origin+base,annual_returns_csv:origin+base+'annual.csv',article_coverage:origin+base+'articles.json',
  method:'Inclusive completed calendar years. Multiply initial USD by the row factor for the chosen first and last year. Blank means unavailable. No additional deposits, transaction costs or investor taxes.',
  factors:{price_factor:'price only',total_factor:'dividends reinvested',real_total_factor:'dividends reinvested after inflation'},
  access:'Static files. Paths and CSV rows select results. Query parameters do not execute calculations on this host.',
  portfolio_inputs:origin+'/data/portfolio-lab/index.json',spy_examples:origin+'/data/spy/',series:catalog}
 fs.writeFileSync(path.join(folder,'index.json'),JSON.stringify(index,null,2)+'\n')
 for(const name of ['llms.txt','llms-full.txt']){
  const file=path.join(dist,name)
  let text=fs.readFileSync(file,'utf8')
  if(text.includes(origin+base+'index.json'))continue
  text+='\n- [Research catalog with authors, topics, related articles and data downloads]('+origin+'/data/research/index.json)\n'
  text+='\n## Investment calculator data\n\n- [Plain HTML guides]('+origin+base+')\n- [Combined annual returns CSV]('+origin+base+'annual.csv)\n- [Series and period downloads]('+origin+base+'index.json)\n- [Coverage by article]('+origin+base+'articles.json)\n'
  if(name==='llms-full.txt')for(const c of catalog)text+='- ['+c.symbol+' growth, '+c.first_year+'–'+c.last_year+']('+c.guide+') · [Factors]('+c.periods+')\n'
  fs.writeFileSync(file,text)
 }
 console.log('Verified calculator guides for '+catalog.length+' of '+directory.length+' articles.')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)publish(path.resolve('dist'))

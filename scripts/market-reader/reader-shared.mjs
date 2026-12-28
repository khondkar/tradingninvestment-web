import fs from 'node:fs'
import {breadthImages,breadthMeta} from '../market-breadth-charts.mjs'
export const base='https://tradingninvestment.com/stock-market-today/'
export const links=[
 ['Market-Sentiment','Market Sentiment','market-sentiment/'],['Overview','Overview',''],
 ['Heatmap','Heatmap & Scanner','heatmap/'],['Sector-Health','Sector Health','sector-health/'],
 ['Breadth','Market Breadth','/stock-market-breadth-today/']
]
export const esc=value=>String(value??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const num=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—'
export const sign=(v,d=2)=>Number.isFinite(v)?(v>0?'+':v<0?'−':'')+num(Math.abs(v),d):'—'
export const pct=v=>Number.isFinite(v)?(v!==0&&Math.abs(v)<.005?(v<0?'−':'+')+Number(Math.abs(v).toPrecision(2)):sign(v))+'%':'—'
export const date=iso=>new Date(iso.slice(0,10)+'T12:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})
export const para=text=>'<p>'+esc(text)+'</p>'
export const heading=t=>'<h3>'+esc(t)+'</h3>'
export const fold=(title,body,open=false)=>`<details${open?' open':''}><summary>${esc(title)}</summary><div>${body}</div></details>`
export function table(title,headers,rows){
  if(rows.some(r=>r.length!==headers.length))throw Error('Column mismatch in '+title)
  return `<div class="ref-scroll" tabindex="0" role="region" aria-label="${esc(title)}"><table><caption>${esc(title)}</caption><thead><tr>${headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th>'+r.slice(1).map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
export function nav(active){
  return '<nav class="ref-tabs" aria-label="Stock Market Today">'+links.map(([file,label])=>`<a href="${new URL(links.find(v=>v[0]===file)[2],base).href}"${active===file?' aria-current="page"':''}>${esc(label)}</a>`).join('')+'</nav>'
}
export const refCss=fs.readFileSync(new URL('reader.css',import.meta.url),'utf8')
export function reference(name,title,intro,body,source,extra=''){
  return `<aside class="ref-section" id="market-reference" data-report="${esc(name)}" aria-labelledby="ref-title"><h2 id="ref-title">${esc(title)}</h2>${para(intro)}${body}<div class="ref-source">${source}${extra}</div></aside>`
}
export function head({title,desc,path,dateFrom,dateTo,fields,topics,preview}){
  const id=new URL(path,base).href,brand={ '@type':'Organization',name:'TradingNInvestment',url:'https://tradingninvestment.com/'}
  const page={ '@type':'WebPage',name:title,description:desc,inLanguage:'en',publisher:brand,about:topics.map(name=>({'@type':'Thing',name})),isPartOf:{'@type':'WebSite',name:brand.name,url:brand.url}}
  const crumbs=[['Home',brand.url],['Stock Market Today',base]]
  if(path)crumbs.push([title,id])
  const dataset={'@type':'Dataset',name:title,description:desc,creator:brand,temporalCoverage:dateFrom===dateTo?dateFrom:dateFrom+'/'+dateTo,variableMeasured:fields,inLanguage:'en'}
  if(!preview){page.url=id;dataset.url=id}
  if(id===base){page.image=breadthImages;page.primaryImageOfPage=breadthImages[0]}
  const graph={'@context':'https://schema.org','@graph':[page,dataset,{'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,item],i)=>({'@type':'ListItem',name,position:i+1,...(i===crumbs.length-1?{}:{item})}))}]}
  return `<title>${esc(title)} | TradingNInvestment</title>
<meta name="description" content="${esc(desc)}">
${preview?'':'<link rel="canonical" href="'+esc(id)+'">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="TradingNInvestment">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(id)}">
${id===base?breadthMeta:'<meta name="twitter:card" content="summary">'}<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>`
}

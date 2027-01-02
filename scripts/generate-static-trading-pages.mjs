import fs from 'node:fs'
import {fundedResearch} from './funded-discovery.mjs'
const indexed=[]
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const dist=path.join(root,'dist')
const routes=JSON.parse(fs.readFileSync(path.join(root,'src/components/trading/routes.json'),'utf8'))
routes.push(...JSON.parse(fs.readFileSync(path.join(root,'src/components/trading/funded-routes.json'),'utf8')))
routes.push(...JSON.parse(fs.readFileSync(path.join(root,'src/components/trading/funded-topics.json'),'utf8')))
routes.push(...JSON.parse(fs.readFileSync(path.join(root,'src/components/trading/funded-catalog-routes.json'),'utf8')))
const server=await createServer({root,server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'})
let TradingPage, pageData, fundedRoot, budgetExample, guideExample
try {
 const {registerCatalog}=await server.ssrLoadModule('/src/components/trading/catalogResearch.ts')
 registerCatalog(JSON.parse(fs.readFileSync(path.join(root,'public/trading/brokerage/funded-accounts/account-options.json'),'utf8')))
 guideExample=(await server.ssrLoadModule('/src/components/trading/fundedScenarios.ts')).guideExample
 budgetExample=(await server.ssrLoadModule('/src/components/trading/BudgetLens.tsx')).budgetExample
 TradingPage=(await server.ssrLoadModule('/src/pages/TradingPage.tsx')).default
 pageData=(await server.ssrLoadModule('/src/components/trading/fundedTopics.ts')).pageData
 fundedRoot=(await server.ssrLoadModule('/src/components/trading/fundedDirectory.ts')).root
} finally { await server.close() }
const template=fs.readFileSync(path.join(dist,'index.html'),'utf8')
const manifest=JSON.parse(fs.readFileSync(path.join(dist,'.vite/manifest.json'),'utf8'))
const css=new Set();const visited=new Set()
function collect(key){if(visited.has(key))return;visited.add(key);const chunk=manifest[key];if(!chunk)return;for(const file of chunk.css||[])css.add('/'+file);for(const child of chunk.imports||[])collect(child)}
collect('src/pages/TradingPage.tsx')
if(![...css].some(file=>file.includes('TradingPage')))throw new Error('Trading page CSS missing from build manifest')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for(const route of routes){
 const title=(route.metaTitle ?? route.title)+(route.path===fundedRoot?' | TNI':' | TradingNInvestment')
 const description=route.metaDescription ?? route.description
 let html=template.replace(/<title>[\s\S]*?<\/title>/,`<title>${esc(title)}</title>`)
 for(const [key,value] of [['description',description],['og:title',title],['og:description',description],['og:url','https://tradingninvestment.com'+route.path],['og:type',route.path.startsWith(fundedRoot)?'article':'website'],['twitter:title',title],['twitter:description',description]]){
  html=html.replace(new RegExp(`(<meta\\s+(?:name|property)="${key}"\\s+content=")[^"]*(")`),(_,a,b)=>a+esc(value)+b)
 }
 html=html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/,(_,a,b)=>a+'https://tradingninvestment.com'+route.path+b)
 const begin=html.indexOf('<div id="root"');const end=html.lastIndexOf('</div>',html.lastIndexOf('</body>'))
 if(begin<0||end<begin)throw new Error('Cannot locate HTML root')
 const content=renderToStaticMarkup(React.createElement(TradingPage,{path:route.path}))
 html=html.slice(0,begin)+'<div id="root"><div class="site">'+content+'</div></div>'+html.slice(end+6)
 html=html.replace('</head>',[...css].filter(file=>!html.includes(`href="${file}"`)).map(file=>`<link rel="stylesheet" href="${file}" />`).join('\n')+'\n</head>')
 const dest=path.join(dist,route.path.slice(1),'index.html');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html)
 if(route.path.startsWith(fundedRoot)){
   const feed=pageData(route.path)
   if(route.path===fundedRoot){
     feed.as_of=feed.reviewAsOf
     feed.examples={budget:budgetExample(JSON.parse(fs.readFileSync(path.join(root,'src/components/trading/funded-programs.json'),'utf8')))}
   }
   const sample=guideExample(route.path)
   if(sample){
     feed.as_of=feed.quickAnswer.sources.map(s=>s.date).sort().at(-1)
     feed.examples={[sample.key]:{inputs:sample.inputs,result:sample.result}}
   }
   const canonical='https://tradingninvestment.com'+route.path
   const article={'@context':'https://schema.org','@type':'Article',headline:route.metaTitle??route.title,
     description,url:canonical,mainEntityOfPage:canonical,datePublished:'2027-01-02',dateModified:'2027-01-02',
     author:{'@type':'Person',name:'Kamal Khondkar',url:'https://tradingninvestment.com/about/#kamal-khondkar'},
     citation:[...new Set(feed.quickAnswer.sources.map(s=>s.url))]}
   html=html.replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify(article).replaceAll('<','\\u003c')+'</script></head>')
   indexed.push([route.path,feed])
   if(!feed.programCount)throw Error('Missing program data at '+route.path)
   fs.writeFileSync(path.join(path.dirname(dest),'programs.json'),JSON.stringify(feed)+'\n')
   html=html.replace('</head>','<link rel="alternate" type="application/json" title="Program data and sources" href="'+route.path+'programs.json" />\n</head>')
   fs.writeFileSync(dest,html)
 }
}
fs.writeFileSync(path.join(dist,fundedRoot.slice(1),'research-index.json'),JSON.stringify(fundedResearch(indexed))+'\n')
console.log(`TNI Trading pages generated: ${routes.length}`)

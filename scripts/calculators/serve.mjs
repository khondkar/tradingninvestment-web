import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import {calculator,InputError,tools} from './engine.mjs'
import {documentFor} from './publish.mjs'
import {base,origin} from './data.mjs'

const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(href,label)=>'<a href="'+escape(href)+'">'+escape(label)+'</a>'
const pretty=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const names={sample:'SPY history',amount:'Initial USD',measure:'Return measure',start:'First year',end:'Last year',id:'Series',compare:'Compare with',buy:'SPY purchase date',tickers:'Holdings',weights:'Weights (%)',from:'Start date',to:'End date',deposit:'Monthly USD',benchmark:'Benchmark',every:'Rebalance (months)',years:'Years',block:'Block (months)',seed:'Random seed',mix:'SPY, IWM, QQQ (%)'}
function preview(discovery,params){
 const field=(k,v,required)=>{
  const attrs=' name="'+k+'" '+(required?'required':'')
  const choices={sample:['full','shared'],measure:['price','total','real'],years:[1,3,5,10,20],block:[1,3,6,12],every:[0,1,3,12]}[k]
  const input=choices?'<select'+attrs+'>'+choices.map(c=>'<option'+(String(c)===v?' selected':'')+'>'+c+'</option>').join('')+'</select>':
   '<input size="12"'+attrs+' value="'+escape(v)+'">'
  return '<label>'+escape(names[k]) +input+'</label>'
 }
 const examples=Object.entries(tools).map(([key,spec])=>'<h2 id="'+key+'">'+key[0].toUpperCase()+key.slice(1)+'</h2><p>'+escape(spec.description)+'</p>'+
  '<form action="/v1/'+key+'" method="get"><input name="format" value="html" type="hidden">'+
  Array.from(new URLSearchParams(spec.example),([k,v])=>field(k,params.get('tool')===key?(params.get(k)??''):v,spec.required.includes(k))).join(' ')+
  ' <button>Calculate</button></form><p>'+link('/v1/'+key+'?'+spec.example,'Example JSON')+'</p>').join('')
 return documentFor('Investment calculations','<p>Local preview · '+discovery.series.length+' annual histories. All forms work with JavaScript disabled. Share a result by copying its URL.</p><p>'+
  link(base,'Browse dates and measures')+' · '+link('/v1','Machine-readable instructions')+' · '+link('/v1/openapi.json','OpenAPI')+'</p>'+examples)
}

function resultPage(key,result,url){
 const balances=key==='simulation'?'<p>Simulated median</p><strong class="number">'+pretty(result.median_usd)+'</strong><p>'+escape(result.sample)+' · '+escape(result.limitation)+'</p>':
 result.results.map(x=>'<p>'+escape(x.id?.toUpperCase()??x.series??x.measure)+(key==='purchase'?' · Low on '+x.low_date:' · Ending balance')+'</p><strong class="number">'+pretty(x.low_usd??x.ending_usd)+'</strong>').join('')
 const back=new URLSearchParams(url.search)
 back.set('tool',key)
 return documentFor('Calculation result','<p>'+link('/?'+back+'#'+key,'Edit inputs')+' · '+link(url.pathname+url.search,'View JSON')+'</p>'+balances+
  '<h2>Inputs and results</h2><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(JSON.stringify(result,null,2))+'</pre>')
}

function openapi(discovery){
 const schema={
  measure:{enum:['price','total','real']},amount:{minimum:1,maximum:1e8},deposit:{minimum:0,maximum:1e6,default:0},
  sample:{enum:['full','shared'],default:'full'},every:{enum:[0,1,3,12],default:1},years:{enum:[1,3,5,10,20],default:10},block:{enum:[1,3,6,12],default:6},seed:{minimum:1,maximum:4294967295,default:43210},
  mix:{default:'100,0,0'},buy:{format:'date'},from:{format:'date'},to:{format:'date'},
  id:{enum:discovery.series.map(c=>c.id)},compare:{enum:discovery.series.map(c=>c.id)}
 }
 const params={start:'integer',end:'integer',seed:'integer',years:'integer',every:'integer',block:'integer',amount:'number',deposit:'number'}
 const paths={}
 for(const [operationId,spec] of Object.entries(tools)){
  const example=new URLSearchParams(spec.example)
  paths['/v1/'+operationId]={get:{operationId,description:spec.description,
   parameters:[...spec.required,...spec.optional].map(name=>{
    const type=params[name]??'string'
    const value=example.get(name)
    return {name,in:'query',required:spec.required.includes(name),description:names[name],schema:{type,...schema[name]},...(value?{example:type==='string'?value:Number(value)}:{})}
   }),responses:{200:{description:'Calculation with inputs, USD results and observation periods',content:{'application/json':{schema:{type:'object'}}}},400:{description:'Invalid inputs or unavailable history'}}}}
 }
 return {openapi:'3.1.0',info:{title:'TNI research calculators (local)',version:'1.0.0'},servers:[{url:'/'}],paths}
}

// Loopback-only adapter. Serve only generated calculator files, never the
// source tree, model internals, arbitrary remote URLs or the rest of dist.
export function buildServer(dist){
 const {discovery,run}=calculator(dist)
 const available=new Set(['index.html','annual.csv','articles.json','index.json','series.json'])
 for(const {id} of discovery.series)for(const file of ['index.html','annual.json','periods.csv'])available.add(id+'/'+file)
 for(const {id} of discovery.series)if(fs.existsSync(path.join(dist,base,id,'ytd.json')))available.add(id+'/ytd.json')
 const publishedInputs=new Set(['/data/spy-daily.csv','/data/spy-simulation.json','/data/portfolio-lab/index.json',
  ...Object.keys(discovery.portfolio_universe).map(t=>'/data/portfolio-lab/'+t+'.json')])
 return createServer((req,res)=>{
  const send=(status,value,type='application/json')=>{
   const local='http://127.0.0.1:'+res.socket.localPort
   const body=typeof value==='string'?value:JSON.stringify(value,(_,v)=>{
    if(typeof v==='number'&&!Number.isFinite(v))throw Error('Invalid result')
    return v
   })
   const output=body.replaceAll(origin+base,local+base).replaceAll(origin+'/data/portfolio-lab/',local+'/data/portfolio-lab/')
    .replaceAll(origin+'/data/spy-daily.csv',local+'/data/spy-daily.csv').replaceAll(origin+'/data/spy-simulation.json',local+'/data/spy-simulation.json')
   res.writeHead(status,{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"})
   res.end(req.method==='HEAD'?'':output)
  }
  try{
   if(!['GET','HEAD'].includes(req.method))return send(405,{error:'Read only'})
   const url=new URL(req.url,'http://127.0.0.1')
   const route=url.pathname
   if(route==='/')return send(200,preview(discovery,url.searchParams),'text/html')
   if(route==='/v1'||route==='/v1/')return send(200,discovery)
   if(route==='/v1/openapi.json')return send(200,openapi(discovery))
   if(publishedInputs.has(route))return send(200,fs.readFileSync(path.join(dist,route),'utf8'),route.endsWith('.csv')?'text/csv':'application/json')
   if(route.startsWith(base)){
    const file=route.slice(base.length)+(route.endsWith('/')?'index.html':'')
    if(available.has(file)){
     const data=fs.readFileSync(path.join(dist,base,file),'utf8')
     return send(200,data,file.endsWith('.html')?'text/html':file.endsWith('.csv')?'text/csv':'application/json')
    }
   }
   const key=route.slice(4)
   if(!route.startsWith('/v1/')||!Object.hasOwn(tools,key))return send(404,{error:'Unknown tool. Read /v1.'})
   const q=url.searchParams
   const html=q.get('format')==='html'
   if(html&&q.getAll('format').length===1)q.delete('format')
   for(const k of tools[key].optional)if(q.get(k)===''&&q.getAll(k).length===1)q.delete(k)
   const report=run(key,q)
   return html?send(200,resultPage(key,report,url),'text/html'):send(200,report)
  }catch(e){
   if(e instanceof InputError)return send(400,{error:e.message,help:'/v1'})
   if(!res.headersSent)return send(500,{error:'Calculator data unavailable'})
   res.destroy()
  }
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const app=buildServer(path.resolve('dist'))
 app.listen(Number(process.env.CALCULATOR_PORT??43971),'127.0.0.1',()=>console.log('Local TNI preview http://127.0.0.1:'+app.address().port+'/'))
}

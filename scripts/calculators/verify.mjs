// Run after npm run build. All requests are loopback-only and exercise the
// same files that are served without client rendering.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {once} from 'node:events'
import {read,origin,validateYears,factors} from './data.mjs'
import {buildServer} from './serve.mjs'
import {calculator,tools,InputError} from './engine.mjs'

const dist=path.resolve('dist')
const local=url=>path.join(dist,new URL(url).pathname)
const text=file=>fs.readFileSync(file,'utf8')
const api=calculator(dist)
const catalog=read('dist/data/calculators/index.json')
const request=(tool,params)=>api.run(tool,new URLSearchParams(params))
const close=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-10*Math.max(1,Math.abs(b)),a+' vs '+b)

test('the original article, plain guide, discovery file and data agree for every enabled series',()=>{
 const pages=read('dist/data/calculators/articles.json')
 const listing=text('dist/llms-full.txt')
 const published=pages.filter(p=>p.annual_growth)
 assert.equal(published.length,catalog.series.length)
 assert.ok(published.length>=54)
 assert.equal(new Set(pages.map(p=>p.url)).size,pages.length)
 for(const c of catalog.series){
  assert.equal(published.find(p=>p.url===c.article).annual_growth,c.guide)
  const article=text(path.join(local(c.article),'index.html'))
  assert.equal(article.split('data-tni-calculator-guide').length,2)
  assert.ok(article.includes(c.observations)&&listing.includes(c.guide))
  const guide=text(path.join(local(c.guide),'index.html'))
  assert.ok(guide.includes('<table>')&&guide.includes('periods.csv')&&!guide.includes('<script'))
  if(['spy','qqq'].includes(c.id)){
   const ytd=read(local(c.ytd.url))
   const lines=text('dist/data/'+c.id+'-annual-returns.csv').trim().split(/\r?\n/)
   const [year,price,period,day]=lines.at(-1).split(',')
   assert.equal(year,ytd.as_of.slice(0,4))
   assert.equal(day,ytd.as_of)
   assert.equal(period,ytd.period)
   assert.ok(Math.abs(Number(price)-ytd.price_return_pct)<.000051)
  }
  const {rows}=read(local(c.observations))
  assert.equal(rows.length,c.last_year-c.first_year+1)
  assert.ok(!guide.includes('NaN')&&!guide.includes('Infinity'))
  for(const key of c.measures){
   const [actual]=request('growth',{id:c.id,start:c.first_year,end:c.last_year,measure:key,amount:10000}).results
   close(actual.factor,rows.reduce((v,r)=>v*(1+r[key]/100),1))
  }
 }
})

test('combined annual download matches the source of every supported series',()=>{
 const rows=text(local(catalog.annual_returns_csv)).trim().split('\n').slice(1)
 const expected=catalog.series.flatMap(c=>read(local(c.observations)).rows.map(r=>[c.id,c.symbol,r.year,r.price,r.total,r.real,c.article].join(',')))
 assert.deepEqual(rows,expected)
})

test('validate every period factor against independent cumulative index ratios',()=>{
 for(const c of catalog.series){
  const {rows}=read(local(c.observations))
  const periods=text(local(c.periods)).trim().split('\n').slice(1)
  assert.equal(periods.length,rows.length*(rows.length+1)/2)
  const index=[['price'],['total'],['real']].map(([m])=>{
   const levels=[1]
   for(const r of rows)levels.push(levels.at(-1)*(1+r[m]/100))
   return levels
  })
  for(const line of periods){
   const [start,end,...values]=line.split(',')
   for(let k=0;k<3;k++)if(c.measures.includes(['price','total','real'][k])){
    assert.ok(values[k])
    close(+values[k],index[k][+end-c.first_year+1]/index[k][+start-c.first_year])
   }
  }
 }
 assert.throws(()=>validateYears('gap',[{year:2015,price:1},{year:2017,price:1}]))
 assert.ok(factors([{year:2020,price:2}]).includes('2020,2020,1.02,,'))
})

test('nine previously missing downloads are present with complete observations',()=>{
 for(const id of ['amzn','brkb','crm','googl','jpm','msft','nke','sp500','tsla']){
  const link=origin+'/data/'+id+'-annual-returns.csv'
  const rows=text(local(link)).trim().split(/\r?\n/)
  assert.ok(rows.length>=3&&!rows[0].includes('<'))
  assert.ok(catalog.series.find(s=>s.article_csv===link))
  for(const line of rows.slice(1))if(line.includes('YTD'))assert.match(line,/\d{4}-\d\d-\d\d/)
 }
})

test('SPY annual results, 2008 purchase and simulation match the published examples',()=>{
 const example=request('growth',tools.growth.example)
 assert.equal(example.results[0].ending_usd,read('dist/data/spy-research.json').example.with_distributions_usd)
 assert.equal(example.results[1].id,'qqq')
 assert.equal(request('purchase','buy=2008-09-14&amount=10000').entry,'2008-09-15')
 assert.equal(request('purchase',tools.purchase.example).results[0].low_usd,5750.72)
 const expected=read('dist/data/spy-simulation.json')
 const r=request('simulation',tools.simulation.example)
 assert.equal(r.sample_key,'full')
 assert.equal(r.complete_months,expected.full_spy.rows.length)
 assert.equal(r.observed_spy_windows.count,r.complete_months-119)
 const short=request('simulation','amount=10000&sample=shared')
 assert.equal(short.sample_key,'shared')
 assert.ok(short.complete_months<r.complete_months)
 assert.equal(r.paths_below_contributions,expected.below_initial)
 assert.equal(r.median_usd,+expected.percentiles_usd.at(-1).median.toFixed(2))
 const altered=request('simulation','amount=25000&deposit=125&years=3&mix=70,20,5')
 assert.equal(altered.sample_key,'shared')
 assert.equal(altered.complete_months,short.complete_months)
 assert.equal(altered.paid_usd,29500)
 assert.throws(()=>request('simulation','amount=10000&sample=unknown'),InputError)
 assert.deepEqual(altered.weights_pct,[70,20,5,5])
})

test('portfolio uses common trading dates, shared cash flows and no silent truncation',()=>{
 const q=request('portfolio',tools.portfolio.example)
 assert.equal(q.results[0].contributions_usd,q.results[1].contributions_usd)
 assert.equal(q.results[0].contributions_usd,40000)
 const r=request('portfolio','tickers=SPY&weights=100&from=2016-01-01&to=2025-12-31&amount=10000&benchmark=SPY')
 assert.equal(r.first_close,'2016-01-04')
 assert.equal(r.results[0].ending_usd,r.results[1].ending_usd)
})

test('machine requests return structured results and reject invalid or unavailable inputs',async t=>{
 const server=buildServer(dist)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const root='http://127.0.0.1:'+server.address().port
 const manifest=await (await fetch(root+'/v1')).json()
 const spec=await (await fetch(root+'/v1/openapi.json')).json()
 for(const [tool,desc] of Object.entries(manifest.methods)){
  assert.ok(spec.paths['/v1/'+tool].get)
  const r=await fetch(root+'/v1/'+tool+'?'+desc.example)
  assert.equal(r.status,200)
  const data=await r.json()
  for(const url of [data.data,...(data.inputs??[]),...(data.results??[]).map(x=>x.data)].filter(Boolean)){
   assert.equal(new URL(url).origin,root)
   const source=await fetch(url)
   assert.ok(source.ok)
   assert.ok((await source.text()).length>100)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(data).replaceAll(root,origin)),request(tool,desc.example))
 }
 for(const url of ['purchase?buy=2008-09-31&amount=50','growth?id=spy&measure=total&start=1900&end=2020&amount=500',
  'growth?id=dji&measure=real&start=2018&end=2019&amount=50','portfolio?tickers=SPY&weights=90&from=2016-01-04&to=2019-12-31&amount=1',
  'portfolio?tickers=SPY&weights=100&from=1890-01-01&to=2025-12-31&amount=1','simulation?amount=-1','simulation?amount=10&amount=100','simulation?amount=10&block=0']){
  const r=await fetch(root+'/v1/'+url)
  assert.equal(r.status,400,url)
  assert.ok((await r.json()).error)
 }
 assert.equal((await fetch(root+'/v1/not-a-tool')).status,404)
 assert.equal((await fetch(root+'/v1',{method:'POST'})).status,405)
})

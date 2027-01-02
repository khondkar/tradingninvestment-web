import {alignQqq,alignSpy,updateSimulation} from './spy-market.mjs'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {investmentOutcome} from '../src/pages/sectors/investment.mjs'

// SPY and QQQ share one verified window for prices and research.
const path='src/pages/sectors/'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const write=(p,value)=>fs.writeFileSync(path+'indexdata/'+p+'.json',JSON.stringify(value))
fs.mkdirSync(path+'indexdata/years',{recursive:true})
for(const publication of read(path+'index-funds.json')){
  const {symbol,slug,title,description}=publication
  const key=symbol.toLowerCase()
  const archive=fs.readFileSync('scripts/data/index-funds/'+symbol+'.json.gz.b64','utf8')
  const data=JSON.parse(gunzipSync(Buffer.from(archive,'base64')))
  assert.equal(data.profile.symbol,symbol)
  assert.equal(data.profile.slug,slug)
  data.profile.title=title
  data.profile.updatedAt=publication.updatedAt??publication.publishedAt
  if(symbol==='SPY'){
    write('spy-peers',alignSpy(data))
    await updateSimulation(data)
  }
  if(symbol==='QQQ'){
    alignQqq(data)
    await updateSimulation(data)
  }
  const {history}=data
  const expected=investmentOutcome(history,10000,2016,2025)[1].balance
  assert(description.includes('$'+Math.round(expected).toLocaleString('en-US')),symbol+' calculator and metadata must agree')
  const comparison=history.filter(row=>row.benchmarkRates||row.spyRates).map(row=>({...row,rates:row.benchmarkRates??row.spyRates}))
  const spy=investmentOutcome(comparison,10000,2016,2025)[1].balance
  assert(description.includes('$'+Math.round(spy).toLocaleString('en-US')), 'Comparison calculator and metadata must agree')
  assert(comparison.length===history.filter(row=>row.year>=(symbol==='SPY'?2000:history[0].year)).length&&comparison.every(row=>row.rates.length===3&&row.rates.every((n,i)=>
    Number.isFinite(n)||(row.partial&&i===2&&n===null&&row.through[i]===null))))
  assert.equal(data[symbol].at(-1)[0],history.at(-1).through[1])
  for(const image of [data.image,data.charts.mc.src])assert(fs.existsSync('public'+image),image)
  write(key,data)
  write('years/'+key,{symbol,slug,name:publication.name,benchmark:data.profile.benchmark,history})
}
const {pairedYears}=await import('../src/pages/sectors/pairedYears.mjs')
const registered=read(path+'study/funds.json')
for(const key of Object.keys(registered)){
  const data=read(path+key+'.json')
  const rows=pairedYears(data,read('src/data/market/stock-cpi.json'))
  assert(rows.every(r=>[...r.rates,...r.spyRates].every(Number.isFinite)))
  write('years/'+key,rows)
}
const {library}=read('public/data/portfolio-lab/index.json')
write('tickers',Object.keys(library).filter(t=>t!=='CASH').sort())

// Only compact chart values enter the client. Keep the full matched observations
// in the downloadable files generated alongside each article.
const {resilienceStudy}=await import('./etf-resilience.mjs')
const {fundAnswers}=await import('./etf-answers.mjs')
const valuation=read(path+'study/xlu-fundamentals.json')
const inputs=[read(path+'indexdata/spy.json'),read(path+'xlu.json'),read(path+'xlc.json')]
const studies={}
for(const symbol of ['SPY','XLU','XLC']){
  const {view,download}=resilienceStudy(symbol,...inputs)
  if(symbol!=='XLU'){
    const years=read(path+'indexdata/years/'+symbol.toLowerCase()+'.json')
    view.answers=download.answers=fundAnswers(symbol==='SPY'?inputs[0]:inputs[2],inputs[0],inputs[2],years.history??years,valuation)
  }
  studies[symbol]=view
  write(symbol.toLowerCase()+'-portfolio-stress',download)
}
write('portfolio-studies',studies)

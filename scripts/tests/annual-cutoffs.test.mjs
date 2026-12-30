import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import {alignQqq,alignSpy} from '../spy-market.mjs'
import {sessionReport} from '../calculators/closing.mjs'

const read = path => JSON.parse(fs.readFileSync(path,'utf8'))
const archive = symbol => JSON.parse(gunzipSync(Buffer.from(fs.readFileSync('scripts/data/index-funds/'+symbol+'.json.gz.b64','utf8'),'base64')))

test('quote, annual, adjusted and CPI cutoffs are not interchangeable',()=>{
  const quote={symbol:'EX',through:'2026-12-29',rows:[['2025-12-31',100],['2026-12-29',102]],annualAdjusted:{'2025-12-31':90,'2026-12-29':99}}
  const annual={year:2026,return_pct:2,through_date:quote.through}
  const method={year:2026,price_return:2,total_return:10,data_through:quote.through}
  const real={year:2026,real:4,date:'2026-11-30'}
  const result=sessionReport('EX',quote,annual,method,real)
  assert.equal(result.real_total.as_of,real.date)
  assert.equal(result.total_return_pct,10)
  assert.equal(result.price_return_pct,2)
  assert.throws(()=>sessionReport('EX',quote,{...annual,return_pct:7},method,real))
  assert.throws(()=>sessionReport('EX',quote,annual,{...method,data_through:'2026-10-05'},real))
  assert.throws(()=>sessionReport('EX',quote,annual,{...method,total_return:2},real))
  assert.throws(()=>sessionReport('EX',quote,annual,method,{...real,date:'2026-12-30'}))
})

test('QQQ and SPY quotes, annual performance, peers and trading inputs share one close',()=>{
  const data=archive('QQQ'),spy=archive('SPY')
  alignQqq(data)
  alignSpy(spy)
  const end=spy.SPY.at(-1)[0]
  for(const symbol of ['QQQ','SPY','DIA','IWM'])assert.equal(data[symbol].at(-1)[0],end)
  for(const rows of [data.ohlc,data.planner.volume,data.planner.spy])assert.equal(rows.length,data.QQQ.length)
  const latest=data.history.at(-1)
  assert.deepEqual(latest.through.slice(0,2),[end,end])
  for(const i of [0,1]){
    assert.ok(Math.abs(latest.rates[i]-spy.history.at(-1).benchmarkRates[i])<.0001)
    assert.ok(Math.abs(latest.spyRates[i]-spy.history.at(-1).rates[i])<.0001)
  }
  const incomplete=read('scripts/data/index-funds/spy-sessions.json')
  incomplete.prices.QQQ.pop()
  assert.throws(()=>alignQqq(archive('QQQ'),incomplete))
})

test('all paired stock and ETF YTD returns agree with independently read closing endpoints',()=>{
  const symbols='AMD MSFT BRK.B GOOGL IBM NKE JPM MS JNJ AMZN CRM TSLA IWM NVDL AMDL QLD UPRO TSLL'.split(' ')
  for (const s of symbols){
    const dir='src/data/charts/', id=s.toLowerCase().replace('.','')
    const quote=read('src/data/article-prices/'+s+'.json')
    const annual=read(dir+id+'AnnualReturns.json').current_year
    const methods=s==='AMD'?null:read(dir+(s==='BRK.B'?'brk-b':id)+'ReturnMethods.json').data.at(-1)
    assert.equal(annual.through_date,quote.through,s)
    const r=sessionReport(s,quote,annual,methods)
    assert.equal(r.as_of,quote.through)
    assert.ok(Math.abs(annual.return_pct-r.price_return_pct)<.0001,s)
    if(methods)assert.ok(Math.abs(methods.total_return-r.total_return_pct)<.0001,s)
  }
})

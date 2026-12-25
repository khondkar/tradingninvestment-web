import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { investmentOutcome } from '../../src/pages/sectors/investment.mjs'

const data=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync('scripts/data/index-funds/QQQ.json.gz.b64','utf8'),'base64')))
const page=JSON.parse(fs.readFileSync('src/pages/sectors/index-funds.json','utf8')).find(f=>f.symbol==='QQQ')

test('QQQ keeps its original route and the calculator matches both dollar amounts in search',()=>{
  assert.equal(page.path,'/qqq-returns/')
  assert.equal(page.seoTitle,'QQQ Returns Since 2000 & Investment Calculator | TNI')
  assert.ok(page.description.startsWith('$10,000 grew to '))
  for(const [symbol,field] of [['QQQ','rates'],['SPY','spyRates']]){
    const result=investmentOutcome(data.history.map(row=>({...row,rates:row[field]})),10000,2016,2025)[1]
    assert.deepEqual([result.begin,result.through],['2015-12-31','2025-12-31'])
    const close=date=>data[symbol].find(row=>row[0]===date)[2]
    const amount=Math.round(10000*close(result.through)/close(result.begin))
    assert.equal(Math.round(result.balance),amount)
    assert.ok(page.description.includes('$'+amount.toLocaleString('en-US')+' in '+symbol))
  }
})

test('annual download, chart and trading series cover the same study dates',()=>{
  const csv=fs.readFileSync('public/data/qqq-annual-returns.csv','utf8').trim().split(/\r?\n/).slice(1)
  assert.equal(csv.length,data.methods.length)
  for(const [i,year] of data.methods.entries()){
    const [date,value]=csv[i].split(',').map(Number)
    assert.equal(date,year.year)
    assert.equal(value,Number(year.price_return.toFixed(4)))
  }
  for(const series of [data.planner.volume,data.planner.spy]){
    assert.equal(series.length,data.QQQ.length)
    assert.ok(series.every(x=>Number.isFinite(x)&&x>0))
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {alignQqq,alignSpy} from '../spy-market.mjs'
import {closingSnapshot,sessionReport} from '../calculators/closing.mjs'
import {extendCloses,studyQuote} from '../calculators/study-closes.mjs'
import {annualRows,base} from '../calculators/data.mjs'

const read = path => JSON.parse(fs.readFileSync(path,'utf8'))
const archive = symbol => JSON.parse(gunzipSync(Buffer.from(fs.readFileSync('scripts/data/index-funds/'+symbol+'.json.gz.b64','utf8'),'base64')))

test('a December year-end awaiting CPI never appears as another YTD observation',()=>{
  const quote={symbol:'SPY',through:'2026-12-31',rows:[['2025-12-31',100],['2026-12-31',110]]}
  const annual={year:2026,through_date:quote.through,return_pct:10}
  const method={year:2026,is_ytd:false,data_through:quote.through,price_return:10,total_return:11}
  assert.equal(sessionReport('SPY',quote,annual,method),undefined)
  assert.throws(()=>sessionReport('SPY',quote,annual,{...method,year:2025}))
})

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

test('an adjusted history revision must agree with both raw quote endpoints and the study return',()=>{
  const quote={symbol:'EX',through:'2026-01-02',rows:[['2025-12-31',100],['2026-01-02',99]],
    annualAdjusted:{'2025-12-31':100,'2026-01-02':99}}
  const annual={year:2026,return_pct:-1,through_date:quote.through}
  const method={year:2026,price_return:-1,total_return:10,data_through:quote.through}
  const csv='Date,Close,Adj Close\n2025-12-31,100,90\n2026-01-02,99,99\n'
  const run=(input,m=method)=>sessionReport('EX',quote,annual,m,null,input)
  assert.throws(()=>run(undefined),/total return/)
  const r=run(csv)
  assert.deepEqual([r.start_adjusted,r.end_adjusted,r.price_return_pct,r.total_return_pct],[90,99,-1,10])
  assert.throws(()=>run(csv,{...method,total_return:-1}),/total return/)
  assert.throws(()=>run(csv.replace('100,90','101,90')),/study close/)
  assert.throws(()=>run(csv.replace('99,99','98,99')),/study close/)
  assert.throws(()=>run(csv.replace('2025-12-31','2025-12-30')),/endpoint/)
  assert.throws(()=>run(csv.replace('2026-01-02','2026-01-05')),/endpoint/)
  assert.throws(()=>run(csv+'2026-01-02,99,99'),/duplicate/)
  for(const bad of ['','0','-1','NaN','Infinity'])
    assert.throws(()=>run(csv.replace(',90',','+bad)),/invalid adjusted/)
})

test('a newer study can extend matching closes without relabeling old quote details',()=>{
  const quote={symbol:'QQQM',through:'2026-01-02',rows:[['2025-12-31',100],['2026-01-02',101]],
    open:100,high:102,low:99,volume:5000,annualAdjusted:{'2025-12-31':99,'2026-01-02':101}}
  const rows=[...quote.rows,['2026-01-05',104],['2026-01-06',105]]
  const through='2026-01-06'
  const q=extendCloses(quote,through,rows)
  assert.deepEqual(q,{symbol:'QQQM',through,rows,closeOnly:true})
  assert.equal(quote.rows.length,2)
  const annual={year:2026,through_date:through,return_pct:5}
  const method={year:2026,price_return:5,total_return:10,data_through:through}
  const csv='Date,Close,QQQAdjusted,QQQMAdjusted\n2025-12-31,100,50,90\n2026-01-06,105,55,99'
  const result=sessionReport('QQQM',q,annual,method,undefined,csv)
  assert.equal(result.as_of,through)
  assert.deepEqual([result.price_return_pct,result.total_return_pct,result.start_adjusted],[5,10,90])
  assert.throws(()=>sessionReport('QQQM',q,{...annual,return_pct:1},method,undefined,csv),/YTD price/)
  assert.throws(()=>sessionReport('QQQM',q,annual,method,undefined,csv.replace('QQQMAdjusted','Other')),/column/)
  assert.throws(()=>sessionReport('QQQM',quote,annual,method),/incomplete annual window/)
  assert.throws(()=>extendCloses(quote,through,rows.slice(0,-1)),/cutoffs differ/)
  assert.throws(()=>extendCloses(quote,through,rows.slice(2)),/shared closing history/)
  for(const index of [0,1]) {
    const bad=structuredClone(rows)
    bad[index][1]+=1
    assert.throws(()=>extendCloses(quote,through,bad),/disagrees/)
  }
  for(const bad of [['2026-01-02',102],['2026-01-05',0],['2026-01-05',NaN],['2026-01-05',Infinity]]) {
    assert.throws(()=>extendCloses(quote,through,[...quote.rows,bad,rows.at(-1)]),/invalid daily/)
  }
})

test('independent index and fund refreshes use the same verified closes on the chart and in YTD JSON',t=>{
  const dist=fs.mkdtempSync(path.join(os.tmpdir(),'tni-study-quotes-'))
  t.after(()=>fs.rmSync(dist,{recursive:true,force:true}))
  for(const [symbol,key] of Object.entries({'^DJI':'dow','^GSPC':'sp500','^IXIC':'nasdaq',QQQM:'qqqm',SQQQ:'sqqq',SOXL:'soxl'})){
    const id=symbol.replace('^','').toLowerCase()
    const quote=read('src/data/article-prices/'+id.toUpperCase()+'.json')
    const study=read('src/data/charts/'+key+'AnnualReturns.json')
    const annual=study.current_year
    const through=annual?.through_date ?? study.latest_close?.date ?? read('src/data/market/'+key+'/metadata.json').last_date
    const chart=studyQuote(quote)
    if(quote.through>=through)assert.equal(chart,quote)
    else assert.equal(chart.closeOnly,true)
    fs.mkdirSync(path.join(dist,base,id),{recursive:true})
    const report=closingSnapshot({id,symbol},dist)
    if(annual===null){
      assert.equal(report,undefined)
      assert.equal(fs.existsSync(path.join(dist,base,id,'ytd.json')),false)
      assert.ok(chart.rows.some(([day])=>day===through),symbol)
      const rows=annualRows({dataset:study})
      assert.equal(rows.at(-1).year,study.summary.end_year)
      assert.equal(rows.filter(r=>r.year===study.summary.end_year).length,1)
      assert.equal(rows.at(-1).price,study.data.at(-1).value)
      continue
    }
    if(!symbol.startsWith('^') && read('src/data/charts/'+key+'ReturnMethods.json').data.at(-1).is_ytd===false){
      assert.equal(report,undefined)
      continue
    }
    assert.equal(report.as_of,annual.through_date,symbol)
    assert.equal(report.end_close,chart.rows.find(([day])=>day===report.as_of)[1],symbol)
    assert.ok(Math.abs(report.price_return_pct-annual.return_pct)<=.00501,symbol)
  }
})

test('published SOXL YTD uses the same adjusted endpoints as its daily study',t=>{
  const dist=fs.mkdtempSync(path.join(os.tmpdir(),'tni-soxl-'))
  t.after(()=>fs.rmSync(dist,{recursive:true,force:true}))
  const folder=path.join(dist,base,'soxl')
  fs.mkdirSync(folder,{recursive:true})
  closingSnapshot({id:'soxl',symbol:'SOXL'},dist)
  const r=read(path.join(folder,'ytd.json'))
  const daily=fs.readFileSync('src/data/market/soxl/daily.csv','utf8').trim().split(/\r?\n/).slice(1)
  const adjusted=new Map(daily.map(line=>{const [day,,value]=line.split(',');return [day,Number(value)]}))
  assert.equal(r.start_adjusted,adjusted.get(r.start_close_date))
  assert.equal(r.end_adjusted,adjusted.get(r.as_of))
  const latest=read('src/data/charts/soxlReturnMethods.json').data.at(-1)
  assert.equal(r.as_of,latest.data_through)
  assert.ok(Math.abs(r.total_return_pct-latest.total_return)<.0001)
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

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {priceWindows} from '../../src/research/annual-returns/quoteWindows.ts'

const folder = new URL('../../src/data/article-prices/',import.meta.url)
const symbols = ('^GSPC ^DJI ^IXIC ANT AMD CAT NVDA MSFT AAPL BRK.B GS GOOGL IBM NKE JPM MS '+
  'JNJ AMZN CRM TSLA QQQM QQQ IWM NVDL AMDL SPY SQQQ QLD UPRO TSLL SOXL').split(' ')

const indexPair = new Set(['QQQ','IWM'])
function checkSessions(dates) {
  const main = new Set(symbols.filter(s=>!indexPair.has(s)).map(s=>dates.get(s)))
  assert.equal(main.size,1,'Other quotes must share one session')
  assert.equal(dates.get('QQQ'),dates.get('IWM'),'QQQ and IWM must share one session')
  assert.ok(dates.get('QQQ')>=dates.get('SPY'),'The index pair cannot lag the main batch')
}

test('only a complete QQQ and IWM pair may advance separately',()=>{
  const dates = new Map(symbols.map(s=>[s,'2026-12-21']))
  checkSessions(dates)
  dates.set('QQQ','2026-12-23')
  assert.throws(()=>checkSessions(dates),/QQQ and IWM/)
  dates.set('IWM','2026-12-23')
  checkSessions(dates)
  dates.set('AMD','2026-12-23')
  assert.throws(()=>checkSessions(dates),/Other quotes/)
  dates.set('AMD','2026-12-21')
  for(const t of indexPair)dates.set(t,'2026-12-18')
  assert.throws(()=>checkSessions(dates),/cannot lag/)
})

test('article quotes retain valid chart points and consistent sessions within each batch',()=>{
  const dates = new Map()
  assert.equal(readdirSync(folder).filter(f=>f.endsWith('.json')).length,symbols.length)
  for(const symbol of symbols){
    const file = new URL(symbol.replace('^','')+'.json',folder)
    const q = JSON.parse(readFileSync(file,'utf8'))
    assert.equal(q.symbol,symbol)
    dates.set(symbol,q.through)
    assert.equal(q.through,q.rows.at(-1)[0])
    const last = q.rows.at(-1)[1]
    assert.ok(q.low>0 && q.low<=q.open && q.open<=q.high && q.volume>0,symbol)
    assert.ok(q.low-1e-6<=last && last<=q.high+1e-6,symbol)
    let prev=''
    for(const [day,price] of q.rows){
      assert.ok(Number.isFinite(price)&&price>0,symbol)
      assert.equal(new Date(day+'T00:00:00Z').toISOString().slice(0,10),day)
      assert.ok(day>prev,symbol)
      prev=day
    }
    const ranges=priceWindows(q.rows)
    if(symbol==='ANT'){
      assert.equal(q.rows[0][0],'2026-11-19')
      for(const ticker of ['XLK','^NYFANG']){
        assert.equal(q.peers[ticker].length,q.rows.length)
        assert.ok(q.peers[ticker].every(px=>Number.isFinite(px)&&px>0))
      }
      for(const ticker of ['QQQ','SPY']){
        assert.equal(q.adjustedPeers[ticker].length,q.rows.length)
        assert.ok(q.adjustedPeers[ticker].every(px=>Number.isFinite(px)&&px>0))
      }
      assert.equal(q.adjusted.length,q.rows.length)
      assert.ok(q.adjusted.every(px=>Number.isFinite(px)&&px>0))
      assert.ok(ranges.some(r=>r.label==='1W'))
    }else assert.ok(ranges.some(r=>r.label==='1M'),symbol)
    for(const {percent,start} of ranges){
      const first=q.rows[start][1]
      assert.ok(Math.abs(percent-100*(last-first)/first)<1e-8,symbol)
    }
  }
  checkSessions(dates)
})

test('month end, previous session on a holiday, YTD and short history',()=>{
  const rows=[['2025-12-31',100],['2026-02-27',105],['2026-03-02',104],
    ['2026-03-23',107],['2026-03-25',99],['2026-03-31',125]]
  const ranges=priceWindows(rows)
  assert.deepEqual(ranges.map(r=>r.label),['1W','1M','3M','YTD'])
  assert.equal(ranges[0].start,3)
  assert.equal(ranges[1].start,1)
  assert.equal(ranges[3].percent,25)
  const jan=priceWindows([['2025-12-31',100],['2026-01-02',75]])
  assert.deepEqual(jan,[{label:'YTD',start:0,percent:-25}])
})

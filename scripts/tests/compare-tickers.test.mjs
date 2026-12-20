import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {commonCloses,comparisonWindow,makePeer,maxExtras} from '../../src/research/compareTickers.ts'
import {pairStats} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'
import {comparisonPeriods,periodPairs} from '../../src/research/leveraged-etf/tqqqQldQqqComparison.ts'

const native=['QQQ','QLD','TQQQ']
const {data,next_session}=JSON.parse(readFileSync(new URL('../../src/data/charts/tqqqQldQqqComparison.json',import.meta.url),'utf8'))
const peer=(ticker,levels,selected=[])=>makePeer({symbol:ticker,levels},native,selected)
const dates=['2024-12-31','2025-01-02','2025-01-03','2025-01-06','2025-01-07']
const base=dates.map((date,i)=>({date,nvda:i+1}))
const a=peer('AAPL',dates.map((d,i)=>[d,[1,2,1,1.5,2][i]]))

test('five extras retain distinct colors and keys, rejecting duplicates, cash and a sixth ticker',()=>{
  const peers=[a]
  for(const t of ['SMH','NVDA','VUG','BRK.B'])peers.push(peer(t,[],peers))
  assert.equal(peers.length,maxExtras)
  assert.equal(new Set(peers.map(p=>p.color)).size,5)
  assert.equal(new Set(peers.map(p=>p.key)).size,5)
  assert.throws(()=>peer('TSLA',[],peers),/Remove/)
  for(const t of ['AAPL','TQQQ','QQQ','QLD','CASH'])assert.throws(()=>peer(t,[],[a]),/different/)
  const other=peer('TSLA',[],peers.slice(1))
  assert.equal(other.key,a.key)
})
test('only actual overlapping closes enter comparative returns and recovery',()=>{
  const b=peer('SMH',[[dates[1],3],[dates[2],5],[dates[4],2]],[a])
  const rows=commonCloses(base,[a,b])
  assert.deepEqual(rows.map(r=>r.date),[dates[1],dates[2],dates[4]])
  const stats=pairStats(rows,a.key)
  assert.equal(stats.total,0)
  assert.equal(stats.drawdown,-50)
  assert.equal(stats.lowToRecovery,4)
  assert.equal(pairStats(rows,b.key).drawdown,-60)
  assert.equal(pairStats(rows,'nvda').ending,25000)
  assert.equal(commonCloses(base,[]),base)
  assert.ok(!Object.hasOwn(base[0],a.key))
  assert.throws(()=>commonCloses(base,[peer('TSLA',[[dates[0],1]])]),/No shared/)
})
test('a short history falls back to all dates without reporting a false multi-year return',()=>{
  const short=commonCloses(base,[a])
  const restricted=comparisonWindow(short,'5Y')
  assert.equal(restricted.active,'ALL')
  assert.deepEqual(restricted.available,['YTD','ALL'])
  assert.deepEqual(restricted.rows,short)
  assert.equal(comparisonWindow(data,'5Y').active,'5Y')
})
test('extra tickers follow the same period boundaries as the three funds',()=>{
  const copy=peer('COPY',data.map(r=>[r.date,r.qqq*2]))
  const rows=commonCloses(data,[copy])
  for(const f of ['Yearly','Monthly','Weekly','Daily']){
    const original=comparisonPeriods(data,f,next_session)
    const expanded=periodPairs(rows,f,next_session)
    assert.equal(expanded.length,original.length)
    expanded.forEach(({point,previous,partial},i)=>{
      assert.equal(point.date,original[i].date)
      assert.equal(partial,original[i].partial)
      assert.equal(100*(point[copy.key]/previous[copy.key]-1),original[i].qqq)
    })
  }
  const sub=rows.slice(0,10)
  assert.equal(periodPairs(sub,'Monthly',rows[10].date).length,0)
})

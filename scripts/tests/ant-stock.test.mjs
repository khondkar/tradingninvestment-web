import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prices,align,change,declines,monthly,purchase,realGain,risk,openingTrade,offer} from '../../src/research/antStock.ts'

const get=s=>JSON.parse(readFileSync(new URL('../../src/data/article-prices/'+s+'.json',import.meta.url),'utf8'))
const ant=get('ANT')
const history=prices(ant.rows,ant.adjusted)
const first=history.slice(0,21)
const closes=first.map(r=>r.close)
const near=(actual,expected,limit=.005)=>assert.ok(Math.abs(actual-expected)<limit,actual+' vs '+expected)

test('technology comparisons use XLK and the NYSE FANG+ index on every ANT date',()=>{
  assert.deepEqual(Object.keys(ant.peers).sort(),['XLK','^NYFANG'])
  for(const symbol of ['XLK','^NYFANG']){
    assert.equal(ant.peers[symbol].length,history.length)
    assert.ok(ant.peers[symbol].every(v=>Number.isFinite(v)&&v>0))
  }
})

test('the first 21 sessions and public trade differ from IPO allocation',()=>{
  assert.equal(first[0].date,'2026-11-19')
  assert.equal(first.at(-1).date,'2026-12-18')
  near(closes.at(-1),155.07)
  near(change(offer,closes[0]),17.07)
  near(change(openingTrade,closes[0]),-12.85)
  near(purchase(closes,10000).ending,15958.63,.02)
  near(purchase(closes,10000).low,8429.56,.04)
  assert.deepEqual(monthly(first).map(r=>r.start.date),['2026-11-19','2026-11-30'])
  const [a,b]=monthly(first)
  near((1+a.price/100)*(1+b.price/100),closes.at(-1)/closes[0],1e-9)
  near(realGain(10,10),0)
  assert.throws(()=>prices(ant.rows,[]))
})

test('recoveries need a return to the prior peak, including a tie',()=>{
  const {events}=declines(closes)
  assert.equal(events[0].peak,0)
  assert.equal(events[0].trough,3)
  assert.equal(events[0].recovered,6)
  near(events[0].loss,-15.70,.01)
  assert.deepEqual(declines([100,90,100,80]).events.map(e=>e.recovered),[null,2])
})
test('matched benchmark dates, daily standard deviation and short samples',()=>{
  for (const name of ['QQQ','SPY']){
    const other=get(name)
    const aligned=align(history,other.rows)
    assert.equal(other.through,ant.through)
    assert.ok(aligned.at(-1)>0)
    assert.equal(align(first,other.rows.slice(-1))[0],undefined)
  }
  const r=risk(closes,closes)
  near(r.beta,1)
  near(r.correlation,1)
  assert.equal(r.count,2)
  near(r.worst,-8.50)
  near(r.best,15.86)
  const flat=risk([100,110,99],[100,100,100])
  near(flat.dailyVol,Math.sqrt(200))
  assert.equal(flat.beta,null)
  assert.equal(flat.correlation,null)
  assert.throws(()=>risk([1,2],[1,2]))
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {riskSeries,parseTreasury} from '../../src/research/leveraged-etf/fundRisk.ts'
import {lowerTail,recoveryTrail,riskProfile,tailComparison,tickers,volatilityContext} from '../../src/research/leveraged-etf/tqqqRisk.ts'
import {selectPairRange,pairRanges} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'

const near=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-8,actual+' vs '+want)
function sample(closes){
  const rows=closes.map((close,i)=>({date:'2024-01-0'+(1+i),close}))
  return riskSeries(rows,'close',[['2024-01-01',0]])
}

test('expected shortfall includes exactly the requested fraction and needs one observation',()=>{
  const points=[-.2,-.1,0,.1,.2].map((change,end)=>({change,end}))
  assert.equal(lowerTail(points,5),null)
  const t=lowerTail(points,30)
  near(t.mean,(-.2-.05)/1.5)
  near(t.cutoff,-.1)
  near(lowerTail(points,20).mean,-.2)
  assert.throws(()=>lowerTail(points,0))
})

test('the replay holds dates fixed, separately from each fund’s own tail',()=>{
  const h={qqq:sample([100,80,90,89,90,95]),qld:sample([100,90,100,70,80,85]),tqqq:sample([100,95,105,63,80,105])}
  const r=tailComparison(h,1,20)
  assert.equal(r.from,'2024-01-03')
  assert.equal(r.to,'2024-01-04')
  near(r.funds[0].tail.mean,-.2)
  near(r.funds[0].matched.change,89/90-1)
  assert.deepEqual(r.funds.map(f=>f.matched.wait),[1,null,2])
  near(r.funds[2].matched.rebound,2/3)
  const trail=recoveryTrail(h,r)
  assert.equal(trail.through,'2024-01-06')
  near(trail.lines[2].values[1],-40)
  near(trail.lines[2].values.at(-1),0)
  assert.equal(tailComparison(h,6,5),null)
  assert.throws(()=>tailComparison({...h,qqq:h.qqq.slice(1)},1,5))
  assert.throws(()=>tailComparison(h,0,5))
})

test('a multi-session return compounds prices, ties use the earliest window and recovery ignores later dips',()=>{
  const s=sample([100,80,50,100,100,80,50,100])
  const h={qqq:s,qld:s,tqqq:s}
  const r=tailComparison(h,2,20)
  near(r.funds[0].worst,-.5)
  assert.equal(r.from,'2024-01-01')
  assert.equal(r.to,'2024-01-03')
  assert.equal(recoveryTrail(h,r).through,'2024-01-04')
  assert.equal(r.n,6)
})

test('risk metrics handle changing cash rates, flat benchmarks and incomplete periods',()=>{
  const p=sample([100,80,100])
  const m=riskProfile(p,p,true)
  near(m.ulcer,20/Math.sqrt(3))
  near(m.beta,1)
  near(m.martin,0)
  near(m.rebound,25)
  near(m.omega,1.25)
  near(m.underwater,50)
  const rates=p.map((r,i)=>({...r,cash:i*.01}))
  near(riskProfile(rates,p,true).omega,.23/.21)
  const partial=riskProfile(p,sample([100,100,100]),false)
  assert.equal(partial.beta,null)
  assert.equal(partial.calmar,null)
  assert.equal(partial.martin,null)
  const noYield=riskProfile(p.map(r=>({...r,cash:null})),p,true)
  assert.equal(noYield.martin,null)
  assert.equal(noYield.omega,null)
  const flat=sample([100,100,100])
  assert.equal(riskProfile(flat,p,true).martin,null)
  assert.equal(riskProfile(flat,p,true).omega,null)
  assert.equal(volatilityContext(flat,2),null)
  assert.equal(volatilityContext(sample([100,100,100,140]),2).below,1)
})

const read=name=>readFileSync(new URL('../../src/data/'+name,import.meta.url),'utf8')
const data=JSON.parse(read('charts/tqqqQldQqqComparison.json')).data
const rates=parseTreasury(read('market/sqqq/rates.csv'))
const history=Object.fromEntries(tickers.map(k=>[k,riskSeries(data,k,rates)]))
test('saved series use identical closing dates for all 54 period, horizon and tail choices',()=>{
  for(const range of pairRanges){
    const h=Object.fromEntries(tickers.map(k=>[k,selectPairRange(history[k],range)]))
    assert.equal(h.qqq.at(-1).date,data.at(-1).date)
    for(const days of [1,5,21]) for(const percent of [1,5,10]){
      const result=tailComparison(h,days,percent)
      if(h.qqq.length<=days){assert.equal(result,null);continue}
      assert.equal(result.n,h.qqq.length-days)
      for(const f of result.funds){
        if(!f.tail){assert.ok(result.n*percent<100);continue}
        assert.ok(f.worst<=f.tail.mean+1e-12&&f.tail.mean<=f.tail.cutoff+1e-12)
      }
    }
  }
})

test('published 2020 stress path is reproducible without using later prices',()=>{
  const h=Object.fromEntries(tickers.map(k=>[k,history[k].filter(p=>p.date<='2020-12-31')]))
  const r=tailComparison(h,21,5)
  assert.deepEqual([r.from,r.to],['2020-02-20','2020-03-20'])
  assert.deepEqual(r.funds.map(f=>+(f.matched.change*100).toFixed(2)),[-27.29,-50.76,-69.04])
  assert.deepEqual(r.funds.map(f=>f.matched.wait),[74,95,111])
})

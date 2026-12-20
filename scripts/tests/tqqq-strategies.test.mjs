import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  actualDays, backtest, monthFactors, optimize, parseIndex, prelaunch, replay, simulate, tqqqOnly,
} from '../../src/research/leveraged-etf/tqqqStrategies.ts'

const read=path=>fs.readFileSync(new URL('../../src/data/'+path,import.meta.url),'utf8')
const market=JSON.parse(read('charts/tqqqQldQqqComparison.json'))
const days=actualDays(market.data,read('market/sqqq/rates.csv'),market.next_session)
const model=parseIndex(read('market/tqqq/prelaunch.csv'))
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(b)),a+' vs '+b)
const plan={start:10000,deposit:0,every:1,mix:tqqqOnly}
const day=(date,first,monthEnd=true)=>({date,monthEnd,gross:[first,1,1,1]})

test('pre-launch dates match trading sessions and the crisis presets stay hypothetical',()=>{
  const dates=read('market/nasdaq/daily.csv').split(/\r?\n/).map(row=>row.slice(0,10)).filter(d=>d>='1999-03-04'&&d<='2010-02-08')
  assert.deepEqual(model.map(r=>r.date),dates)
  assert.ok(model.at(-1).date<days[0].date)
  const dot=prelaunch(model.filter(r=>r.date>='1999-12-31'&&r.date<='2002-12-31'),10000,.95,.5)
  near(dot.value,12.1737261524)
  near(dot.index,2659.651317)
  assert.equal(dot.bottom,'2002-10-07')
  const crisis=prelaunch(model.filter(r=>r.date>='2007-12-31'&&r.date<='2008-12-31'),10000,.95,.5)
  near(crisis.value,1084.20811895)
  assert.equal(crisis.bottom,'2008-11-20')
})

test('model resets daily, accounts for weekend carry on both borrowed dollars and cannot go negative',()=>{
  const rows=[{date:'2000-01-07',change:0,funding:0},{date:'2000-01-10',change:.1,funding:.00025},
    {date:'2000-01-11',change:-.1,funding:0}]
  const r=prelaunch(rows,10000,1,.5)
  const first=10000*(1.3-2*(.00025+.005*3/360)-.01*3/365)
  near(r.points[1].values[0],first)
  near(r.value,first*(.7-2*.005/360-.01/365))
  near(r.index,9900)
  near(prelaunch([...rows,{date:'2000-01-12',change:-.4,funding:0}],10000,0,0).value,0)
})

test('buy and hold reproduces matched adjusted closing prices and the standard drawdown',()=>{
  const {results}=backtest(days,plan)
  const first=market.data[0], last=market.data.at(-1)
  near(results[0].balance,10000*last.tqqq/first.tqqq)
  near(results[2].balance,10000*last.qqq/first.qqq)
  const before2025=replay(days.filter(d=>d.date<'2025-01-01'),plan)
  near(before2025.worst,-.81659844,1e-6)
  assert.equal(before2025.low,'2022-12-28')
  assert.throws(()=>replay(days,{...plan,mix:[110,0,0,-10]}))
  assert.throws(()=>replay(days,{...plan,mix:[100,0,0,1]}))
  assert.throws(()=>replay(days.slice(0,1),plan))
  assert.throws(()=>replay(days,{...plan,deposit:-1}))
})

test('deposits do not conceal losses, accrue on month ends only and rebalancing changes later exposure',()=>{
  const rows=[day('2023-01-31',1),day('2023-02-28',.5),day('2023-03-01',2,false)]
  const deposit=replay(rows,{...plan,deposit:10000})
  near(deposit.paid,20000)
  near(deposit.balance,30000)
  near(deposit.worst,-.5)
  const balanced={...plan,mix:[50,0,50,0]}
  near(replay(rows,balanced).balance,11250)
  near(replay(rows,{...balanced,every:0}).balance,10000)
  const quote=date=>({date,tqqq:10,qqq:20,qld:8})
  const rates='Date,DGS3MO\n2024-01-30,3.65\n2024-01-31,8'
  const q=actualDays([quote('2024-01-30'),quote('2024-01-31')],rates,'2024-02-01')
  near(q[1].gross[3],1.0001)
  assert.equal(q[1].monthEnd,true)
  assert.equal(actualDays([quote('2024-01-30')],rates,'2024-01-31')[0].monthEnd,false)
})

test('joint blocks omit incomplete months, match deterministic replays and preserve correlated returns',()=>{
  const rows=[day('2022-01-14',1,false),day('2022-01-31',.2),day('2022-02-01',.8,false),
    day('2022-02-28',1.25),day('2022-03-31',1.1),day('2022-04-01',.7,false)]
  assert.deepEqual(monthFactors(rows),[[1,1,1,1],[1.1,1,1,1]])
  const sample=simulate([[1,1,1,1]],{...plan,deposit:500},1,1,33,25)
  assert.deepEqual(sample.final,[16000,16000,16000,16000])
  assert.equal(sample.below,0)
  const opposite=[[.8,1.2,1,1],[1.2,.8,1,1]]
  const paired=simulate(opposite,{...plan,mix:[50,50,0,0]},1,1,32,30)
  assert.deepEqual(paired.final,[10000,10000,10000,10000])
  const real=monthFactors(days)
  const sim=seed=>simulate(real,plan,5,6,seed,100)
  assert.deepEqual(sim(1),sim(1))
  assert.notDeepEqual(sim(2).final,sim(1).final)
  assert.throws(()=>simulate(real,plan,5,real.length+1,1))
})

test('optimizer does not use later returns to select the mix or claim the historical cap held',()=>{
  const until='2020-12-31', result=optimize(days,until,50)
  assert.equal(result.count,286)
  assert.ok(result.winner.worst>=-.50)
  assert.equal(result.split,until)
  const changed=days.map(d=>d.date>until?{...d,gross:[1,1,1,1]}:d)
  const other=optimize(changed,until,50)
  assert.deepEqual(result.winner,other.winner)
  assert.equal(other.results[0].worst,0)
  assert.ok(result.results[0].worst<-.50)
  near(result.results[0].balance,replay(days.filter(d=>d.date>=until),{...plan,mix:result.winner.mix}).balance)
})

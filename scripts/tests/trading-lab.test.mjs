import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sma, crossovers, cupBreakouts, outcomes, simulateTrades, tradingRanges} from '../../src/research/annual-returns/tradingLab.ts'

test('averages warm up before crossings, including moves off an equal average',()=>{
  const p=[1,1,1,4,1,1,1,4]
  assert.deepEqual(sma(p,3),[NaN,NaN,1,2,2,2,1,2])
  assert.deepEqual(crossovers(p,2,3,true).signals,[{at:3},{at:7}])
  assert.deepEqual(crossovers(p,2,3,false).signals,[{at:5}])
  assert.deepEqual(crossovers([1,2,3,4],2,3,true).signals,[])
  assert.throws(()=>crossovers(p,3,3,true),RangeError)
})

test('signals start at the next close, use complete holding periods and retain pending rows',()=>{
  const p=[5,10,100,80,120,60,60]
  const result=outcomes(p,[{at:1},{at:2},{at:4},{at:5},{at:6}],1,1)
  assert.equal(result.n,3)
  assert.equal(result.wins,1)
  assert.equal(result.median,0)
  assert.equal(result.baseline,25)
  assert.equal(result.total,4)
  assert.deepEqual(result.events.map(e=>e.at),[6,5,4,2,1])
  assert.deepEqual(result.events.slice(0,2).map(e=>e.change),[null,null])
  assert.ok(Math.abs(result.worst+20)<1e-9)
  assert.ok(Math.abs(outcomes(p,[{at:1},{at:2}],1,2).median+2.5)<1e-9)
  const empty=outcomes(p,[{at:6}],1,20)
  assert.deepEqual([empty.n,empty.baseline,empty.worst,empty.median],[0,null,null,null])
})

test('a cup needs a prior advance, a broad low, a pullback and a close above resistance',()=>{
  const p=[...Array(30).fill(80),100,...Array(15).fill(90),...Array(6).fill(75),
    ...Array(15).fill(90),98,96,94,97,99,101]
  const at=p.length-1
  assert.deepEqual(cupBreakouts(p).signals,[{at,cup:{left:30,bottom:46,right:67,handle:69}}])
  assert.deepEqual(cupBreakouts([...p,102,103]).signals,cupBreakouts(p).signals)
  for(const variant of [
    p.with(0,98),p.with(69,85),p.with(at,100),p.with(44,103),
    p.with(68,98).with(69,98).with(70,98),p.toSpliced(47,5,89,89,89,89,89),
  ]) assert.deepEqual(cupBreakouts(variant).signals,[])
  assert.deepEqual(cupBreakouts(p,60).signals,[])
})

test('saved TQQQ matches can be detected at the close without any later prices',()=>{
  const p=readFileSync(new URL('../../src/data/market/tqqq/daily.csv',import.meta.url),'utf8')
    .trim().split(/\r?\n/).slice(1).map(line=>Number(line.split(',')[1]))
  for(const scan of [cupBreakouts,prices=>crossovers(prices,20,50,true),prices=>crossovers(prices,50,200,false)]){
    const {signals,eligible}=scan(p)
    assert.ok(signals.length>0)
    assert.equal(new Set(signals.map(s=>s.at)).size,signals.length)
    for(const signal of signals){
      assert.deepEqual(scan(p.slice(0,signal.at+1)).signals.at(-1),signal)
    }
    const {events}=outcomes(p,signals,eligible,20)
    for(const event of events){
      const {at,change}=event
      if(at+21>=p.length) assert.equal(change,null)
      else assert.ok(Math.abs(change-100*(p[at+21]-p[at+1])/p[at+1])<1e-9)
    }
  }
})

test('a stop ignores the entry day low, fills at a touch and uses the lower open on gaps',()=>{
  const p=[98,100,102,105,112]
  const ranges=p.map(open=>({open,high:open,low:open,atr:1}))
  const run=(sessions=3)=>outcomes(p,[{at:0}],0,sessions,{type:'percent',value:5,ranges})
  ranges[1].low=75
  assert.equal(run().events[0].exit,4)
  assert.equal(run().hits,0)
  ranges[3].low=95
  const hit=run()
  assert.equal(hit.hits,1)
  assert.equal(hit.events[0].fill,95)
  assert.equal(hit.events[0].exit,3)
  assert.equal(hit.events[0].gap,false)
  assert.ok(Math.abs(hit.mean+5)<1e-9 && Math.abs(hit.noStopMean-12)<1e-9)
  ranges[3].open=90
  ranges[3].low=88
  assert.equal(run().events[0].gap,true)
  assert.equal(run().events[0].fill,90)
  assert.equal(run(1).hits,0)
  assert.equal(run(2).hits,1)
  assert.equal(run(4).events[0].fill,90)
  assert.equal(run(4).n,0)
  assert.equal(run(4).hits,0)
  assert.equal(run(4).mean,null)
})

test('Wilder ATR includes gaps and fixes the stop from signal-day volatility',()=>{
  const rows=Array.from({length:17},(_,i)=>[String(i),i<14?100:110])
  const csv='Date,Open,High,Low,Close\n'+rows.map(([day,p])=>[day,p,p+1,day==='16'?105:p-1,p].join(',')).join('\n')
  const ranges=tradingRanges(rows,csv)
  assert.ok(Number.isNaN(ranges[12].atr))
  assert.ok(Math.abs(ranges[13].atr-2)<1e-9)
  assert.ok(Math.abs(ranges[14].atr-(13*2+11)/14)<1e-9)
  const {events}=outcomes(rows.map(r=>r[1]),[{at:13}],13,2,{type:'atr',value:2,ranges})
  assert.equal(events[0].level,106)
  assert.equal(events[0].fill,106)
  assert.equal(events[0].exit,16)
  assert.throws(()=>tradingRanges(rows,csv.replace('0,100,101','0,100,80')),/Inconsistent/)
  assert.throws(()=>tradingRanges(rows.slice(1),csv),/Incomplete/)
})

test('targets use the entry price or signal ATR, ignore entry-day extremes and give priority to gaps',()=>{
  const p=[...Array(14).fill(90),100,99,102]
  const ranges=p.map(open=>({open,high:open,low:open,atr:2}))
  ranges[14]={open:103,high:150,low:50,atr:9}
  ranges[15]={open:101,high:105,low:99,atr:3}
  const stop={type:'percent',value:5,ranges}
  const run=(type,value,sl=stop)=>outcomes(p,[{at:13}],13,2,sl,{type,value,ranges})
  for(const [type,value] of [['percent',5],['atr',2.5],['price',105]]){
    const {events,targets,hits}=run(type,value)
    assert.deepEqual([events[0].exit,events[0].fill,targets,hits],[15,105,1,0])
    assert.equal(events[0].ambiguous,false)
  }
  assert.equal(run('percent',10).events[0].fill,102)
  assert.equal(run('price',105,null).targets,1)
  ranges[15]={open:100,high:109,low:90,atr:4}
  assert.equal(run('price',105).ambiguous,1)
  assert.equal(run('price',105).events[0].fill,95)
  ranges[15].open=108
  assert.equal(run('price',105).events[0].fill,108)
  assert.equal(run('price',105).ambiguous,0)
  ranges[15].open=93
  assert.equal(run('price',105).events[0].fill,93)
  assert.equal(run('price',105).hits,1)
  assert.throws(()=>run('price',0),RangeError)
})

test('a fixed target skips entries at or above the goal in both the signal and baseline samples',()=>{
  const p=[75,85,100,105,95,102]
  const ranges=p.map(open=>({open,high:open,low:open,atr:1}))
  const study=outcomes(p,[0,1,2,3,4,5].map(at=>({at})),0,1,undefined,{type:'price',value:100,ranges})
  assert.deepEqual([study.n,study.skipped,study.total,study.targets,study.wins],[2,3,2,2,2])
  assert.equal(study.events[0].goal,null)
  assert.equal(study.events[1].change,null)
  assert.equal(study.events[1].skipped,true)
  assert.equal(study.baseline,100)
})

test('Monte Carlo separates profit, loss and flat and compounds the full balance',()=>{
  assert.equal(simulateTrades([],5),null)
  assert.equal(simulateTrades([4],5),null)
  assert.throws(()=>simulateTrades([2,NaN],5),RangeError)
  assert.throws(()=>simulateTrades([2,-101],5),RangeError)
  assert.throws(()=>simulateTrades([2,3],0),RangeError)
  const win=simulateTrades([10,10],5)
  assert.equal(win.wins,10000)
  assert.ok(Math.abs(win.bands[5].median-61.051)<1e-8)
  assert.equal(simulateTrades([-12,-3],20).losses,10000)
  assert.equal(simulateTrades([0,0,0],10).flat,10000)
  const mixed=simulateTrades([-20,25],2)
  // A 20% loss followed by a 25% gain (or the reverse) exactly breaks even.
  assert.ok(Math.abs(mixed.wins-2500)<160&&Math.abs(mixed.losses-2500)<160)
  assert.ok(Math.abs(mixed.flat-5000)<160)
  assert.equal(mixed.wins+mixed.losses+mixed.flat,mixed.runs)
})

test('simulations are reproducible for an unchanged sample and preserve shorter paths',()=>{
  const returns=[-9,3,10,10,16,0]
  const short=simulateTrades(returns,5)
  assert.deepEqual(short,simulateTrades(returns,5))
  assert.deepEqual(short.bands,simulateTrades(returns,20).bands.slice(0,6))
  assert.ok(short.bands.every(b=>b.low<=b.median&&b.median<=b.high))
  const single=simulateTrades(returns,1)
  assert.ok(Math.abs(single.wins/single.runs-4/6)<.02)
  assert.ok(Math.abs(single.flat/single.runs-1/6)<.02)
})

test('each simulation uses only the completed entries and realized exit returns',()=>{
  const prices=[99,100,105,104,101,104,99,102,100]
  const ranges=prices.map(open=>({open,high:open+6,low:open-1,atr:1}))
  const study=outcomes(prices,[0,1,2,3,4,5,6,7,8].map(at=>({at})),0,1,undefined,
    {type:'price',value:103,ranges})
  assert.equal(study.returns.length,4)
  assert.equal(study.returns.length,study.targets)
  assert.equal(simulateTrades(study.returns,10).wins,10000)
  assert.equal(study.events.filter(e=>e.exit===null).length,5)
})

test('the daily update supplies matching ranges and all stop rules use identical mature dates',()=>{
  const market=file=>readFileSync(new URL('../../src/data/market/tqqq/'+file,import.meta.url),'utf8')
  const rows=market('daily.csv').trim().split(/\r?\n/).slice(1).map(s=>{
    const [day,p]=s.split(',')
    return [day,+p]
  })
  const ranges=tradingRanges(rows,market('ranges.csv'))
  const p=rows.map(r=>r[1])
  const {signals,eligible}=crossovers(p,20,50,true)
  const original=outcomes(p,signals,eligible,20)
  for(const [type,value] of [['percent',5],['atr',2]]){
    const result=outcomes(p,signals,eligible,20,{type,value,ranges})
    assert.equal(result.n,original.n)
    assert.ok(Math.abs(result.noStopMean-original.mean)<1e-9)
    assert.ok(result.hits>0)
    for(const event of result.events){
      if(event.stopped)assert.ok(event.exit>event.at+1 && event.fill<=event.level)
      else assert.equal(event.change,event.unprotected)
    }
  }
})

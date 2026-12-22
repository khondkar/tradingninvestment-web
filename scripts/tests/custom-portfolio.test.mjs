import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {actualDays,backtest,labDefaults} from '../../src/research/leveraged-etf/tqqqStrategies.ts'
import {equalWeights,importSeries,inputIssue,matchCloses,runCustom,verifySeries} from '../../src/research/customPortfolio.ts'
import '../build-portfolio-library.mjs'

const read=path=>fs.readFileSync(new URL('../../'+path,import.meta.url),'utf8')
const history=name=>JSON.parse(read('public/data/portfolio-lab/'+name+'.json'))
const catalog=history('index')
const plan={positions:[{ticker:'TQQQ',weight:'40'},{ticker:'QQQ',weight:'60'}],benchmark:'QQQ',start:'10000',deposit:'500',every:1}
const within=(a,b)=>assert.ok(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),a+' vs '+b)
const testRows='Date,ONE,TWO\n2024-01-30,10,10\n2024-01-31,20,10\n2024-02-01,10,20'
const pair=importSeries(testRows,[])
const dates={from:'2024-01-30',to:'2024-02-01'}
const half={positions:pair.map(s=>({ticker:s.symbol,weight:'50'})),benchmark:'ONE',start:'100',deposit:'100',every:1}
const rows=matchCloses(pair,catalog)

test('built-in histories are unique, positive and dated and match the catalog',()=>{
  for(const [symbol,info] of Object.entries(catalog.library)){
    const series=verifySeries(history(symbol))
    assert.equal(series.symbol,symbol)
    assert.equal(info.count,series.levels.length)
    assert.equal(info.from,series.levels[0][0])
    assert.equal(info.to,series.levels.at(-1)[0])
    assert.equal(series.levels[0][1],1)
  }
})
test('the existing 40/60 TQQQ plan and its benchmark reproduce preset results',()=>{
  const base=JSON.parse(read('src/data/charts/tqqqQldQqqComparison.json'))
  const closes=actualDays(base.data,read('src/data/market/sqqq/rates.csv'),base.next_session)
  const before=backtest(closes.filter(d=>d.date>=labDefaults.from),labDefaults.plan)
  const custom=runCustom(matchCloses(['TQQQ','QQQ'].map(history),catalog),plan,{from:labDefaults.from,to:base.through})
  for(const [a,b] of [[0,0],[1,2]])for(const key of ['paid','balance','worst','cagr'])within(custom.results[a][key],before.results[b][key])
  assert.equal(custom.points.length,before.points.length)
})
test('balanced 10-asset buy and hold uses actual overlapping adjusted closes',()=>{
  const keys=['NVDA','AAPL','TQQQ','SMH','SOXL','SQQQ','QLD','DIA','GS','QQQM']
  const series=[...keys,'SPY'].map(history)
  const common=matchCloses(series,catalog)
  const actual=runCustom(common,{...plan,positions:keys.map(ticker=>({ticker,weight:'10'})),benchmark:'SPY',every:0,deposit:'0'},{from:'1990-01-01',to:'2040-12-31'})
  assert.equal(actual.first,catalog.library.QQQM.from)
  assert.equal(actual.last,[...series.map(s=>s.levels.at(-1)[0])].sort()[0])
  const factors=series.map(s=>new Map(s.levels)).map(m=>m.get(actual.last)/m.get(actual.first))
  within(actual.results[0].balance,1000*factors.slice(0,-1).reduce((a,b)=>a+b,0))
  within(actual.results[1].balance,10000*factors.at(-1))
})
test('month-end contributions and rebalancing apply after price movement, with no extra deposit on a partial month',()=>{
  const report=runCustom(rows,half,dates)
  assert.deepEqual(report.points.map(p=>p.values),[[100,100],[250,300],[312.5,150]])
  assert.equal(report.results[0].paid,200)
  assert.equal(report.results[1].worst,-.5)
  assert.equal(report.results[0].cagr,null)
  assert.equal(runCustom(rows,{...half,every:0},dates).results[0].balance,275)
  const one=runCustom(rows,{...half,benchmark:''},{...dates,from:'2024-01-31'})
  assert.equal(one.results.length,1)
  assert.equal(one.results[0].paid,100)
})
test('CSV is local, handles descending dates and rejects malformed, overlapping or missing data',()=>{
  assert.deepEqual(importSeries('Date,one,two\n2024-02-01,10,20\n2024-01-31,20,10\n2024-01-30,10,10',[]),pair)
  for(const src of [testRows.replace('ONE','TWO'),testRows.replace('ONE','=BAD'),testRows.replace('10,10',',10'),
    testRows.replace('20,10','-1,10'),testRows.replace('02-01','01-31'),testRows.replace('02-01','02-30')])
    assert.throws(()=>importSeries(src,[]))
  assert.throws(()=>importSeries(testRows,['ONE']))
  assert.throws(()=>matchCloses([pair[0],history('SNXX')],catalog),/shared/)
  assert.throws(()=>runCustom(rows,half,{...dates,to:dates.from}))
  const gap=matchCloses(importSeries(testRows.replace('02-01','02-16'),[]),catalog)
  assert.throws(()=>runCustom(gap,half,{...dates,to:'2024-02-16'}),/gap/)
})
test('invalid and duplicate allocations cannot silently run and equal weights sum to 100',()=>{
  for(const positions of [[{ticker:'ONE',weight:'99'}],[...half.positions,half.positions[0]],[],[{ticker:'ONE',weight:''}]])
    assert.ok(inputIssue({...half,positions}))
  for(let n=1;n<=10;n++){
    const positions=equalWeights(Array.from({length:n},(_,i)=>({ticker:'A'+i,weight:''})))
    assert.equal(inputIssue({...half,positions}),'')
  }
})

test('Disney custom backtests use the same SPY sessions and reinvested returns as the comparison',()=>{
  const peerData=read('src/data/market/dis/peers.csv').trim().split(/\r?\n/).slice(1).map(line=>line.split(','))
  const spy=new Map(history('SPY').levels)
  const last=peerData.at(-1)[0]
  const rows=matchCloses(['DIS','SPY'].map(history),catalog)
  assert.equal(rows.at(-1).date,last)
  // Compare relative changes so changes to the adjusted-close base do not
  // create a gain or loss at the boundary between the two SPY histories.
  const [start,,base]=peerData[0]
  for(const [date,,value] of peerData){
    assert.ok(Math.abs(spy.get(date)/spy.get(start)/(Number(value)/Number(base))-1)<0.0001,date)
  }
  const positions=[{ticker:'DIS',weight:'40'},{ticker:'SPY',weight:'60'}]
  const result=runCustom(rows,{...plan,positions,benchmark:'SPY'},{from:labDefaults.from,to:last})
  const sample=JSON.parse(read('src/performance/generated/dis-examples.json'))
  assert.equal(sample.through,last)
  assert.ok(Math.abs(result.results[0].balance-Number(sample.backtest.ending.replace(/[$,]/g,'')))<1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseStudy} from '../../src/research/annual-returns/nasdaqStudy.ts'
import {annualRisk,riskMetrics,riskSeries,rollingVolatility} from '../../src/research/leveraged-etf/fundRisk.ts'
import {pairStats, pairRanges, selectPairRange} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'
import {sourceCsv} from '../../src/research/leveraged-etf/soxlDownloads.ts'
import {adjustedReturns} from '../../src/research/annual-returns/nasdaqMeasures.ts'
import snapshot from '../../src/data/market/nasdaq/holdings.json' with {type:'json'}
import archive from '../../src/data/charts/nasdaqAdjustments.json' with {type:'json'}
import annual from '../../src/data/charts/nasdaqAnnualReturns.json' with {type:'json'}

const read = path=>readFileSync(new URL('../../src/data/market/'+path,import.meta.url),'utf8')
const csv = read('nasdaq/study.csv')
const {through,totalThrough,holdings,baseline} = snapshot
const {prices,rates,total} = parseStudy(csv,through,totalThrough)
const points = riskSeries(prices,'nasdaq',rates)
const near = (a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' != '+b)

test('COMP rankings distinguish the weight date and first listing close from year-end',()=>{
  assert.equal(holdings.length,10)
  assert.equal(new Set(holdings.map(r=>r.ticker)).size,10)
  assert.ok(snapshot.asOf<=through && snapshot.treasuryThrough<=through)
  for(const [i,r] of holdings.entries()){
    assert.ok(r.weight>0 && (!i || r.weight<=holdings[i-1].weight))
    assert.ok(r.start>=baseline && r.date>baseline && r.date<=through && r.date>=r.start)
    assert.ok(r.peak>=r.end && r.dd<=0)
    assert.equal(r.ytd,r.start===baseline ? r.since : null)
    near(r.dd,100*(r.end/r.peak-1),.04)
    near(r.gain,100*(r.peak/r.base-1),.04)
    near(r.since,100*(r.end/r.base-1),.04)
  }
  if(snapshot.asOf==='2026-09-30'){
    assert.deepEqual(holdings.map(r=>r.ticker),'NVDA AAPL MSFT AMZN GOOGL GOOG AVGO META TSLA SPCX'.split(' '))
    near(holdings.reduce((sum,r)=>sum+r.weight,0),56.57)
  }
})

test('Three price indexes align on every archived Nasdaq date including the latest close',()=>{
  const daily=read('nasdaq/daily.csv').trim().split(/\r?\n/).slice(1)
  assert.equal(daily.length,prices.length)
  for(const [i,line] of daily.entries()){
    const [date,,,,close]=line.split(',')
    assert.equal(prices[i].date,date)
    near(prices[i].nasdaq,+close,.000001)
  }
  if(annual.current_year) assert.equal(annual.current_year.through_date,through)
  for(const [file,key] of [['dow/daily.csv','dow'],['sp500/daily.csv','sp500'],['stock-sp500-tail.csv','sp500']]){
    const source = new Map(read(file).trim().split(/\r?\n/).slice(1).map(line=>{
      const r=line.split(',')
      return [r[0],+(r[4] ?? r[1])]
    }))
    for(const row of prices) if(source.has(row.date))near(source.get(row.date),row[key],.01)
  }
  assert.throws(()=>parseStudy(csv.replace('1971-02-05,100.0','1971-02-05,0'),through,totalThrough))
})

test('Nasdaq risk and comparison agree on each date range and use the correct return series',()=>{
  for(const range of pairRanges){
    const rows=selectPairRange(prices,range)
    const stats=riskMetrics(selectPairRange(points,range))
    assert.deepEqual(stats,riskMetrics(riskSeries(rows,'nasdaq',rates)))
    for(const key of ['nasdaq','dow','sp500']){
      const actual=riskMetrics(riskSeries(rows,key,rates))
      const expected=pairStats(rows,key)
      near(actual.total,expected.total)
      near(actual.drawdown,expected.drawdown)
      if(rows.length>2) assert.ok(Number.isFinite(actual.sharpe) && Number.isFinite(actual.sortino))
    }
  }
  const yearly=annualRisk(points,!!annual.current_year)
  for(const row of annual.data)near(yearly.find(r=>r.label===String(row.year)).metrics.total,row.value,.006)
  const dividends=annualRisk(riskSeries(total,'xcmp',rates),!!annual.current_year)
  for(const r of adjustedReturns(archive.years).filter(r=>!r.partial && r.total!=null))
    near(dividends.find(d=>d.label===String(r.year)).metrics.total,r.total,.02)
  for(const window of [21,63,252])near(rollingVolatility(points,window,through)[0].volatility,riskMetrics(points.slice(-window-1)).volatility)
})

test('Nasdaq exports attribute the correct page',()=>{
  const text=sourceCsv([['Name'],['Nasdaq Composite']],'nasdaq-historical-annual-returns')
  assert.match(text,/TradingNInvestment.com\/nasdaq-historical-annual-returns\//)
  assert.ok(!text.includes('soxl-etf'))
})

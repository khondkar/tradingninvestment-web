import test from 'node:test'
import { compareInvestment, dailyMove } from '../../src/research/leveraged-etf/tqqqHub.ts'
import { stockCloses, parseTqqqPortfolio } from '../refresh-tqqq-holdings.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { comparisonPeriods, nasdaqFunds } from '../../src/research/leveraged-etf/tqqqQldQqqComparison.ts'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const chart = name => JSON.parse(read('src/data/charts/tqqq' + name + '.json'))
const { data, through, daily_observations, next_session, latest_close } = chart('QldQqqComparison')
const methods = chart('ReturnMethods').data.at(-1)
const periods = chart('VsQqqPeriodReturns')

test('TQQQ quote, holdings prices and calculator end on the published session',()=>{
  const archive=read('src/data/market/tqqq/daily.csv').trim().split(/\r?\n/).slice(1).map(line=>line.split(','))
  const fund=JSON.parse(read('src/data/market/tqqq/portfolio.json'))
  const session=JSON.parse(read('src/data/market/tqqq/session.json'))
  assert.equal(session.through,through)
  assert.equal(new Date(session.closeTime*1000).toISOString().slice(0,10),through)
  assert.ok(session.volume>0 && session.high>=Math.max(session.open,session.close) && session.low<=Math.min(session.open,session.close))
  assert.deepEqual(archive.map(([day])=>day),data.map(r=>r.date))
  assert.ok(archive.every(([,value])=>Number(value)>0))
  const closes=archive.slice(-2).map(([,price])=>Number(price))
  assert.ok(Math.abs(session.close-closes[1])<1e-6 && Math.abs(session.previous-closes[0])<1e-6)
  assert.equal(dailyMove(closes).close,latest_close.tqqq)
  assert.equal(fund.through,through)
  assert.ok(fund.facts.date<=through&&fund.facts.nav>0&&fund.facts.volume>0)
  assert.equal(fund.facts.market,Number(Number(archive.find(([date])=>date===fund.facts.date)[1]).toFixed(2)))
  assert.deepEqual(fund.dates,data.slice(-21).map(r=>r.date))
  assert.ok(fund.asOf<=through&&Date.parse(through)-Date.parse(fund.asOf)<=7*86400000)
  assert.ok(fund.real.at(-1).date<=through)
  assert.ok(fund.stocks.length>=90 && fund.derivatives.length>0)
  assert.ok(Math.abs([...fund.stocks,...fund.derivatives].reduce((sum,row)=>sum+row.weight,0)-300)<5)
  for(const {ticker} of fund.stocks.slice(0,10)){
    if(ticker==='--')continue
    assert.equal(fund.quotes[ticker].length,fund.dates.length)
    assert.ok(fund.quotes[ticker].every(value=>Number.isFinite(value)&&value>0))
  }
  const start=data.findLast(row=>row.date.slice(0,4)<through.slice(0,4)).date
  const calculated=compareInvestment(data,start,through,10000)
  assert.ok(Math.abs(calculated.funds[0].change-methods.total_return)<0.000051)
})

test('market moves are in cents, including negative and flat days',()=>{
  const gain=dailyMove([51.509998,53.880001])
  assert.equal(gain.change,2.37)
  assert.equal(gain.percent.toFixed(2),'4.60')
  assert.equal(dailyMove([55,50]).change,-5)
  assert.equal(dailyMove([55,55]).percent,0)
  assert.throws(()=>dailyMove([55]))
})

test('stock close selection rejects unconfirmed, mismatched and incomplete histories',()=>{
  const days=['2026-12-17','2026-12-18'], cutoff=Date.parse(days[1]+'T21:00Z')/1000
  const sample={meta:{currency:'USD',dataGranularity:'1d',regularMarketTime:cutoff,symbol:'AAPL'},
    timestamp:days.map(d=>Date.parse(d)/1000),indicators:{quote:[{close:[50,60]}],adjclose:[{adjclose:[49,60]}]}}
  assert.deepEqual(stockCloses(sample,'AAPL',days,cutoff),[50,60])
  assert.throws(()=>stockCloses(sample,'AAPL',days,cutoff+1))
  assert.throws(()=>stockCloses(sample,'NVDA',days,cutoff))
  assert.throws(()=>stockCloses({...sample,timestamp:sample.timestamp.slice(0,1)},'AAPL',days,cutoff))
  assert.throws(()=>parseTqqqPortfolio('<html>No fund data</html>'))
})

test('investment calculator rolls dates inward and measures loss from the running peak',()=>{
  const series=[10,20,8,12,21].map((price,i)=>({date:'2026-12-'+[11,14,15,16,17][i],tqqq:price,qld:10,qqq:10}))
  const result=compareInvestment(series,'2026-12-12','2026-12-17',1000)
  assert.equal(result.start,'2026-12-14')
  assert.equal(result.funds[0].value,1050)
  assert.equal(result.funds[0].loss,-60)
  assert.equal(result.funds[0].lost,600)
  assert.equal(result.funds[0].recovery,'2026-12-17')
  assert.equal(result.funds[1].loss,0)
  assert.equal(compareInvestment(series,'2026-12-11','2026-12-16',1000).funds[0].recovery,undefined)
  assert.equal(compareInvestment(series,'2026-12-12','2026-12-13',1000),null)
  assert.equal(compareInvestment(series,'2026-12-11','2026-12-17',-1),null)
})

test('the annual page, benchmark, tables, charts and downloads use one completed close', () => {
  const annual = chart('AnnualReturns')
  const benchmark = chart('BenchmarkAnnualReturns')
  const dd = chart('VsQqqDrawdowns')
  assert.equal(data[0].date, '2010-02-11')
  assert.equal(daily_observations, data.length)
  assert.equal(data.at(-1).date, through)
  assert.ok(next_session > through)
  for (const { key } of nasdaqFunds) assert.ok(Number.isFinite(latest_close[key]) && latest_close[key] > 0)
  for (const row of [annual, benchmark]) assert.equal(row.current_year.through_date, through)
  assert.equal(annual.summary.end_year, annual.current_year.year - 1)
  assert.equal(benchmark.summary.start_year, 2000)
  assert.equal(annual.summary.start_year, 2011)
  assert.equal(methods.data_through, through)
  assert.ok(Math.abs(methods.price_return - annual.current_year.return_pct) <= 0.0051)
  assert.equal(dd.range.last_date, through)
  assert.equal(periods.range.last_date, through)
  assert.equal(dd.data.length, data.length)
  const csv = read('public/data/tqqq-qld-qqq-comparison.csv').trim().split(/\r?\n/)
  assert.equal(csv.length, data.length + 1)
  for (const [i, row] of data.entries()) {
    const fields = csv[i + 1].split(',')
    assert.equal(fields[0], row.date)
    assert.equal(dd.data[i].date, row.date)
    assert.equal(dd.data[i].asset_adjusted_close, row.tqqq)
    assert.equal(dd.data[i].benchmark_adjusted_close, row.qqq)
    for (const [j, { key }] of nasdaqFunds.entries()) assert.equal(Number(fields[1 + 3 * j]), row[key])
  }
  const annualCsv = read('public/data/tqqq-annual-returns.csv').trim().split(/\r?\n/)
  assert.equal(annualCsv.length, annual.data.length + 1)
  assert.equal(Number(annualCsv.at(-1).split(',')[0]), annual.summary.end_year)
})

test('yearly, monthly, weekly and daily total returns agree across the article', () => {
  for (const frequency of ['Yearly', 'Monthly', 'Weekly', 'Daily']) {
    const shown = comparisonPeriods(data, frequency, next_session)
    assert.equal(shown[0].date, through)
    if (frequency === 'Yearly') {
      assert.ok(Math.abs(shown[0].tqqq - methods.total_return) < 0.000051)
      continue
    }
    const saved = periods[frequency.toLowerCase()]
    assert.equal(shown.length, saved.length)
    for (const [i, row] of shown.entries()) {
      const other = saved.at(-i - 1)
      assert.equal(row.date, other.date)
      assert.equal(row.partial, other.status === 'partial')
      assert.ok(Math.abs(row.tqqq - other.asset_return) < 0.000051)
      assert.ok(Math.abs(row.qqq - other.benchmark_return) < 0.000051)
    }
  }
})

test('final sessions before a holiday or weekend complete the correct periods', () => {
  const sample = ['2025-12-31', '2026-03-27', '2026-04-02'].map((date, i) =>
    ({ date, qqq: 100, qld: 100, tqqq: [100, 50, 75][i] }))
  const first = frequency => comparisonPeriods(sample, frequency, '2026-04-06')[0]
  assert.equal(first('Weekly').partial, false)
  assert.equal(first('Weekly').tqqq, 50)
  assert.equal(first('Daily').partial, false)
  assert.equal(first('Monthly').partial, true)
  assert.equal(first('Yearly').tqqq, -25)
  sample.push({ date: '2026-05-29', qqq: 100, qld: 100, tqqq: 100 })
  assert.equal(comparisonPeriods(sample, 'Monthly', '2026-06-01')[0].partial, false)
})

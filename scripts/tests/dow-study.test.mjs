import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseStudy} from '../../src/research/annual-returns/nasdaqStudy.ts'
import {dowStudy, parseDia} from '../../src/research/annual-returns/dowStudy.ts'
import {riskSeries,riskMetrics} from '../../src/research/leveraged-etf/fundRisk.ts'
import {pairStats, pairRanges, selectPairRange} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'
import {sourceCsv} from '../../src/research/leveraged-etf/soxlDownloads.ts'
import snapshot from '../../src/data/market/dow/holdings.json' with {type:'json'}
import comp from '../../src/data/market/nasdaq/holdings.json' with {type:'json'}
import annual from '../../src/data/charts/dowAnnualReturns.json' with {type:'json'}

const read = path=>readFileSync(new URL('../../src/data/market/'+path,import.meta.url),'utf8')
const near = (a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' != '+b)
const {holdings,baseline,through,membersAsOf,recent}=snapshot
const {rates,prices} = parseStudy(read('nasdaq/study.csv'),comp.through,comp.totalThrough)
const matched = dowStudy(prices,recent,through)
const dia = parseDia(read('dow/dia.csv'),through)

test('Dow weights use all 30 share prices without ETF cash or market caps',()=>{
  assert.equal(holdings.length,30)
  assert.equal(new Set(holdings.map(s=>s.ticker)).size,30)
  assert.ok(membersAsOf<=through && snapshot.asOf===through && through<=annual.current_year.through_date)
  const sum=holdings.reduce((v,s)=>v+s.end,0)
  near(holdings.reduce((v,s)=>v+s.weight,0),100,.00002)
  for (const [i,s] of holdings.entries()){
    assert.ok(s.weight>0 && (!i || s.weight<=holdings[i-1].weight))
    near(s.weight,100*s.end/sum,.000001)
    assert.ok(s.start===baseline && s.date>baseline && s.date<=through && s.dd<=0 && s.peak>=s.end)
    near(s.gain,100*(s.peak/s.base-1),.05)
    near(s.dd,100*(s.end/s.peak-1),.05)
    near(s.ytd,100*(s.end/s.base-1),.05)
  }
  assert.match(sourceCsv([['Ticker'],...holdings.map(s=>[s.ticker])],'stock-market-historical-returns'),/TradingNInvestment.com\/stock-market-historical-returns\//)
})

test('Independent index jobs only join overlapping sessions and respect the Dow cutoff',()=>{
  const extra=prices.slice(5,12)
  assert.deepEqual(dowStudy(prices.slice(0,7),extra,extra.at(-1).date),prices.slice(0,12))
  assert.deepEqual(dowStudy(prices.slice(0,14),extra,extra.at(-1).date),prices.slice(0,12))
  assert.deepEqual(dowStudy(prices.slice(0,3),extra,extra.at(-1).date),prices.slice(0,3))
  assert.throws(()=>dowStudy(prices.slice(0,7),[...extra,extra[6]],extra.at(-1).date))
  assert.throws(()=>parseDia('Date,AdjustedClose\n1998-01-20,0','1998-01-20'))
})

test('The risk tab and three-way comparison use the same price returns and drawdowns',()=>{
  assert.equal(matched.at(-1).date,through)
  near(matched.at(-1).dow,recent.at(-1).dow,.015)
  if(through===annual.current_year.through_date) near(matched.at(-1).dow,annual.current_year.close,.015)
  const cash=riskSeries(dia,'dia',rates)
  assert.ok(cash.length>6000)
  for(const range of pairRanges){
    const returns=selectPairRange(matched,range)
    for(const key of ['dow','nasdaq','sp500']){
      const metrics=riskMetrics(riskSeries(returns,key,rates))
      const pair=pairStats(returns,key)
      near(metrics.total,pair.total)
      near(metrics.drawdown,pair.drawdown)
      if(returns.length>2) assert.ok(Number.isFinite(metrics.volatility))
    }
    if(range==='YTD' && through===annual.current_year.through_date)
      near(pairStats(returns,'dow').total,annual.current_year.return_pct,.01)
  }
})

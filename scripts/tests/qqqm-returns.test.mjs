import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {etfs,parseHoldings,weights} from '../refresh-qqqm.mjs'
import {histories,peers,comparisonWindow} from '../../src/research/annual-returns/qqqmStudy.ts'
import {pairStats} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'
import {parseTreasury,riskSeries,riskMetrics} from '../../src/research/leveraged-etf/fundRisk.ts'
import {priceHistory} from '../../src/research/annual-returns/priceHistory.ts'
import {sourceCsv} from '../../src/research/leveraged-etf/soxlDownloads.ts'
import generated from '../../src/performance/generated/etf-QQQM.json' with {type:'json'}
import snapshot from '../../src/data/market/qqqm/snapshot.json' with {type:'json'}
import methods from '../../src/data/charts/qqqmReturnMethods.json' with {type:'json'}

const read=file=>readFileSync(new URL('../../src/data/market/qqqm/'+file,import.meta.url),'utf8').replaceAll('\r','')
const csv=read('daily.csv')
const series=histories(csv)
const rates=parseTreasury(read('rates.csv'))
const approx=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance,a+' != '+b)

test('QQQM close, adjusted returns, inflation and browser data use matching periods',()=>{
  assert.deepEqual(generated.qqqm.snapshot,snapshot)
  assert.deepEqual(generated.returnMethods,methods.data)
  assert.equal(generated.qqqm.daily.replaceAll('\r',''),csv)
  assert.equal(generated.qqqm.rates.replaceAll('\r',''),read('rates.csv'))
  const {risk}=priceHistory(csv)
  assert.equal(risk.through,snapshot.through)
  assert.equal(risk.currentClose,series.QQQM.at(-1).price)
  assert.equal(risk.firstDate,'2020-10-13')
  assert.equal(methods.data[0].year,2021)
  assert.equal(methods.real.at(-1).date,snapshot.cpiThrough)
  for(const r of methods.data){
    const last=series.QQQM.find(p=>p.date===r.data_through)
    const base=series.QQQM.filter(p=>+p.date.slice(0,4)<r.year).at(-1)
    approx(r.price_return,100*(last.price/base.price-1))
    approx(r.total_return,100*(last.total/base.total-1))
    const adj=methods.real.find(v=>v.year===r.year)
    if(adj)approx(adj.real,100*(series.QQQM.find(p=>p.date===adj.date).total/base.total/(1+adj.inflation/100)-1),.0003)
  }
  assert.ok(sourceCsv([['Year'],[2021]],'qqqm-stock').includes('TradingNInvestment.com/qqqm-stock/'))
})

test('QQQM comparison uses the same dates and return basis for each eligible fund',()=>{
  assert.deepEqual(peers.map(p=>p.ticker),['QQQ','QQQM','IQQQ','VUG','SCHG'])
  assert.deepEqual(peers.map(p=>p.ticker),etfs)
  assert.equal(series.IQQQ[0].date,'2024-03-20')
  for(const range of ['1Y','3Y','5Y','YTD','ALL']){
    const {anchor,funds}=comparisonWindow(series,range)
    if(range==='ALL')assert.equal(anchor[0].date,series.IQQQ[0].date)
    assert.deepEqual(funds.map(f=>f.ticker),etfs.filter(t=>series[t][0].date<=anchor[0].date))
    for(const {ticker,rows} of funds){
      assert.equal(rows.length,anchor.length)
      assert.equal(rows[0].date,anchor[0].date)
      assert.equal(rows.at(-1).date,snapshot.through)
      assert.ok(snapshot.volume50[ticker]>0)
      const stats=pairStats(rows,'total'),risk=riskMetrics(riskSeries(rows,'total',rates))
      approx(stats.total,risk.total)
      approx(stats.drawdown,risk.drawdown)
      if(rows.length>20)assert.ok(Number.isFinite(risk.sharpe) && Number.isFinite(risk.sortino))
    }
  }
  assert.throws(()=>histories(csv.replace(/^2024-03-20,[^\n]+/m,'2024-03-20,0')))
})

test('QQQM weights, prices and new listings are separately dated',async()=>{
  assert.equal(snapshot.holdings.length,10)
  assert.ok(snapshot.asOf<=snapshot.through)
  const html='<title>QQQM Holdings: Top 10 and Full List, Dec 15, 2026 | ETFIQ</title>'+snapshot.holdings.map(({ticker,name,weight},i)=>
    '<tr data-fh-row="'+(i+1)+'" data-fh-w="'+weight+'"><td><span>'+(i+1)+'</span><span>'+name+'</span><span>'+ticker+'</span><span>'+weight.toFixed(2)+'%</span></td></tr>').join('')
  assert.equal(parseHoldings(html).stocks.length,10)
  assert.throws(()=>parseHoldings(html.replace('<span>2</span>','<span>1</span>')))
  assert.equal((await weights(snapshot.through,snapshot,async()=>'' )).asOf,snapshot.asOf)
  for(const h of snapshot.holdings){
    assert.ok(h.peak>=h.end && h.date<=snapshot.through)
    if(h.start>snapshot.baseline) assert.equal(h.ytd,null)
    approx(h.ytd??h.since,100*(h.end/h.base-1),.03)
  }
})

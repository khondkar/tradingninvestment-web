import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { directStocks, holdingReturns, latestWeights, stabilizeHistory, treasuryHistory } from '../refresh-soxl.mjs'
import { annualRisk, parseTreasury, riskMetrics, riskSeries, riskValue, rollingVolatility } from '../../src/research/leveraged-etf/fundRisk.ts'
import { selectPairRange } from '../../src/research/leveraged-etf/uproTqqqComparison.ts'
import { buildReturns, closes } from '../refresh-stock-returns.mjs'
import { averageFundVolumes } from '../../src/research/leveraged-etf/semiconductorFunds.ts'
import { drawReport, sourceCsv } from '../../src/research/leveraged-etf/soxlDownloads.ts'

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8')
const data = file => JSON.parse(read(file))
const chart = name => data('src/data/charts/' + name + '.json')
const snapshot = chart('soxlTopStocks')
const page = data('src/performance/generated/leveraged-SOXL.json')

const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-9, a+' differs from '+b)

test('Treasury archive rejects gaps or lost observations and excludes future yields', () => {
  const raw = 'observation_date,DGS3MO\n2010-03-10,0.13\n2010-03-11,.\n2010-03-12,0.14\n2010-03-15,0.15'
  const archive = treasuryHistory(raw,'2010-03-13')
  assert.deepEqual(parseTreasury(archive),[['2010-03-10',0.13],['2010-03-12',0.14]])
  assert.throws(()=>treasuryHistory(raw,'2010-03-11',archive), /previously published/)
  assert.throws(()=>treasuryHistory(raw+'\n2010-03-23,0.12','2010-03-23'), /Incomplete/)
  assert.throws(()=>treasuryHistory(raw.replace('0.14','NaN'),'2010-03-13'), /Invalid/)
})

test('Risk uses the prior available yield including weekends and fails closed for stale rates', () => {
  const data = [{date:'2025-04-04',price:100},{date:'2025-04-07',price:105},{date:'2025-04-08',price:90}]
  const points = riskSeries(data,'price',[['2025-04-03',3.65],['2025-04-07',7.3]])
  near(points[1].cash,0.0003)
  near(points[2].cash,0.0002)
  const stale = riskMetrics(riskSeries(data,'price',[['2025-03-27',5]]))
  for (const key of ['sharpe','sortino','downside']) assert.equal(stale[key],null)
  assert.ok(stale.volatility > 0)
  assert.throws(()=>riskSeries(data.slice().reverse(),'price',[]), /Invalid/)
})

test('Ratios use daily excess returns, full-sample downside and within-period drawdown', () => {
  const rows = [
    {date:'2024-12-31',close:100,daily:9,cash:null},
    {date:'2025-06-30',close:120,daily:0.2,cash:0.02},
    {date:'2025-12-31',close:108,daily:-0.1,cash:0.01},
  ]
  const m = riskMetrics(rows)
  near(m.volatility,30*Math.sqrt(126))
  near(m.sharpe,0.035*Math.sqrt(252)/(0.29/Math.sqrt(2)))
  near(m.downside,11*Math.sqrt(126))
  near(m.sortino,0.035*Math.sqrt(252)/(0.11/Math.sqrt(2)))
  near(m.calmar,(1.08**(365.25/365)-1)/0.1)
  near(m.drawdown,-10)
  assert.equal(annualRisk(rows,true)[0].metrics.calmar,null)
  assert.deepEqual(annualRisk(rows,false)[0].metrics,m)
  assert.equal(riskMetrics(rows.slice(0,2)).volatility,null)
  const flat = riskMetrics(rows.map(p=>({...p,close:100,daily:0,cash:0})))
  for (const key of ['sharpe','sortino','calmar']) assert.equal(flat[key],null)
  assert.equal(riskValue(-0.001),'0.00')
  assert.equal(riskValue(null),'—')
})

test('SOXL Risk and Compare use identical dates and results except for the longer inception history', () => {
  const {comparison,earlyCloses,treasury} = page.study
  assert.deepEqual(treasury,parseTreasury(read('src/data/market/soxl/treasury-3m.csv')))
  const points = riskSeries([...earlyCloses,...comparison],'soxl',treasury)
  assert.equal(points[0].date, '2010-03-11')
  assert.equal(earlyCloses.at(-1).date, '2011-12-19')
  for (const range of ['YTD','1Y','3Y','5Y','10Y']) {
    const rows = selectPairRange(comparison,range)
    const metrics = riskMetrics(selectPairRange(points,range))
    assert.deepEqual(metrics,riskMetrics(riskSeries(rows,'soxl',treasury)))
  }
  for (const window of [21,63,252]) {
    const start = selectPairRange(points,'1Y')[0].date
    const daily = rollingVolatility(points,window,start)
    assert.equal(daily[0].date,start)
    near(daily.at(-1).volatility,riskMetrics(points.slice(-window-1)).volatility)
  }
  const history = annualRisk(points,page.returnMethods.at(-1).is_ytd)
  assert.equal(history.at(-1).label,'2011')
  assert.equal(history[0].end,snapshot.through)
  for (const [i,row] of page.returnMethods.slice().reverse().entries())
    assert.ok(Math.abs(history[i].metrics.total-row.total_return)<0.0001)
})

test('SOXL downloads credit TNI and preserve spreadsheet columns, signs and selected dates', () => {
  const rows = [['Stock','Return'], ['Company, "A"',-6.75], ['=untrusted','+1.27%']]
  const csv = sourceCsv(rows)
  assert.ok(csv.includes('"Company, ""A""",-6.75,"TNI Research | TradingNInvestment.com/soxl-etf/"'))
  assert.ok(csv.includes('"\'=untrusted","+1.27%"'))
  const labels = []
  const ctx = {
    canvas:{}, fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, save(){}, restore(){},
    fillText(text) { labels.push([text, this.globalAlpha]) },
  }
  drawReport(ctx, {title:'SOXL', subtitle:'Drawdown', note:'TradingNInvestment', table:[['Ticker','Loss'],['SOXL','-5%']],
    chart:{dates:['2026-12-15','2026-12-16'],lines:[{label:'SOXL',color:'#154873',values:[0,-5]}]}})
  assert.ok(labels.some(([label,alpha])=>label==='TNI' && alpha>0 && alpha<0.2))
  assert.ok(labels.some(([label])=>label==='2026-12-16'))
  assert.equal(ctx.canvas.width,1600)
})

test('SOXL comparison averages the last 50 common trading sessions in shares', () => {
  const csv = read('src/data/market/soxl/volume.csv')
  const series = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(','))
  assert.equal(series.length, 50)
  assert.deepEqual(series.map(row => row[0]), page.study.comparison.slice(-50).map(row => row.date))
  for (const [i,key] of ['smh','soxl','usd'].entries()) {
    const sum = series.reduce((n,row) => n + Number(row[i+1]), 0)
    assert.equal(page.study.volume50[key], Math.round(sum/50))
  }
  assert.deepEqual(averageFundVolumes(csv, page.study.comparison), page.study.volume50)
  assert.throws(() => averageFundVolumes(csv, page.study.comparison.slice(0,-1)), /Invalid/)
  assert.throws(() => averageFundVolumes(csv.replace(/,\d+,/, ',0,'), page.study.comparison), /Invalid/)
  assert.throws(() => averageFundVolumes(csv.trim().split('\n').slice(0,-1).join('\n'), page.study.comparison), /50 trading/)
})

test('SOXL rejects intraday or unconfirmed prices even when the feed includes today', () => {
  const date = '2026-12-16'
  const closeTime = Date.parse(date + 'T21:00:00Z') / 1000
  const feed = {meta:{symbol:'SOXL', currency:'USD', dataGranularity:'1d'},
    timestamp:[closeTime - 23400], indicators:{quote:[{close:[36]}], adjclose:[{adjclose:[36]}]}}
  const readPrice = () => closes(feed, 'SOXL', date, date, [date], closeTime)
  assert.throws(readPrice, /has not confirmed/)
  feed.meta.regularMarketTime = closeTime - 1
  assert.throws(readPrice, /has not confirmed/)
  feed.meta.regularMarketTime = closeTime
  assert.equal(readPrice()[0].close, 36)
})

test('a delayed issuer file preserves the last verified weights and their date, without recycling returns', async t => {
  const warning = t.mock.method(console, 'warn', () => {})
  const unavailable = async () => { throw Error('offline test') }
  const same = await latestWeights(snapshot, snapshot.asOf, snapshot.through, unavailable)
  assert.equal(warning.mock.callCount(), 1)
  assert.equal(same.asOf, snapshot.asOf)
  assert.deepEqual(same.stocks, snapshot.holdings.map(({ticker,name,weight}) => ({ticker,name,weight})))
  await assert.rejects(latestWeights(snapshot, snapshot.asOf, snapshot.baseline, unavailable), /backwards/)
})

test('repeat downloads keep rounding noise out of history while accepting dividends and new closes', () => {
  const previous = 'Date,Close,Adj Close,SMH Adj Close,USD Adj Close\n2026-12-15,10,10,20,30\n'
  const funds = [10.000001, 19.8, 30].map(adjusted => ({rows:[
    {date:'2026-12-15', adjusted}, {date:'2026-12-16', adjusted:42}
  ]}))
  stabilizeHistory(previous, funds)
  assert.deepEqual(funds.map(f => f.rows[0].adjusted), [10,19.8,30])
  assert.ok(funds.every(f => f.rows[1].adjusted === 42))
})

test('SOXL ranks only direct stock positions, retaining the original fund weights', () => {
  const names = 'ABCDEFGHIJK'.split('')
  const lines = ['SOXL', '"TradeDate","AccountTicker","StockTicker","SecurityDescription","HoldingsPercent"',
    '"12/17/2026 12:00:00 AM","SOXL","","INDEX SWAP","46.55"',
    '"12/17/2026 12:00:00 AM","SOXL","","DREYFUS CASH","12.04"',
    ...names.map((ticker,i) => '"12/17/2026 12:00:00 AM","SOXL","' + ticker + '","FIRM, INC.","' + (1+i/10) + '"')]
  const file = lines.join('\r\n')
  const result = directStocks(file)
  assert.equal(result.asOf, '2026-12-17')
  assert.equal(result.stocks.length, 10)
  assert.deepEqual(result.stocks[0], {ticker:'K', name:'FIRM, INC.', weight:2})
  assert.equal(result.stocks.at(-1).ticker, 'B')
  assert.throws(() => directStocks(file.replace('12/17','12/14')))
  assert.throws(() => directStocks(lines.slice(0,-2).join('\n')))
  assert.throws(() => directStocks(file.replace('"K"', '"J"')))
  assert.throws(() => directStocks('<!doctype html>'))
})

test('SOXL holding returns distinguish the calendar gain, loss from high and YTD', () => {
  const rows = ['2025-12-31','2026-01-02','2026-01-05','2026-01-06'].map((date,i) =>
    ({ date, close: [40,60,80,60][i] }))
  const r = holdingReturns({ticker:'T'}, rows)
  assert.equal(r.date, '2026-01-05')
  assert.deepEqual([r.gain, r.dd, r.ytd], [100,-25,50])
  // The previous December close cannot be the peak of the following year.
  const down = holdingReturns({}, [{close:100}, ...rows.slice(1)])
  assert.equal(down.gain, -20)
})

test('SOXL holdings, the daily archive and the browser data have consistent closing dates', () => {
  if (process.env.EXPECTED_CLOSE) assert.equal(page.study.risk.through, process.env.EXPECTED_CLOSE)
  assert.equal(snapshot.holdings.length, 10)
  assert.equal(new Set(snapshot.holdings.map(row => row.ticker)).size, 10)
  assert.equal(snapshot.through, page.study.risk.through)
  assert.equal(snapshot.through, page.benchmarkAnnualReturns.current_year.through_date)
  assert.equal(snapshot.baseline.slice(0,7), (Number(snapshot.through.slice(0,4))-1) + '-12')
  for (const [i, stock] of snapshot.holdings.entries()) {
    assert.ok(stock.weight > 0 && (!i || snapshot.holdings[i-1].weight >= stock.weight))
    assert.ok(stock.date > snapshot.baseline && stock.date <= snapshot.through && stock.peak >= stock.end)
    assert.ok(Math.abs((1 + stock.gain/100) * (1 + stock.dd/100) - (1 + stock.ytd/100)) < 0.001)
  }
  const rows = read('src/data/market/soxl/daily.csv').trim().split(/\r?\n/).slice(1).map(line => {
    const [date, close, adjusted] = line.split(',')
    return {date, close:+close, adjusted:+adjusted}
  })
  const {annual, returns, csv} = buildReturns({ticker:'SOXL', name:'SOXL', rows}, data('src/data/market/stock-cpi.json'))
  assert.deepEqual(annual.current_year, page.annualReturns.current_year)
  assert.deepEqual(annual.data, page.annualReturns.data)
  assert.deepEqual(returns.data, page.returnMethods)
  assert.deepEqual(returns.real, page.study.real)
  assert.equal(csv, read('public/data/soxl-annual-returns.csv').replaceAll('\r\n','\n'))
  assert.equal(page.study.risk.currentClose, rows.at(-1).close)
  assert.equal(page.study.risk.firstDate, '2010-03-11')
  assert.ok(page.study.risk.events.some(e => e.loss < -90))
  assert.ok(page.study.real.at(-1).date <= snapshot.through)
  const compare = chart('soxlThreeWayRecovery')
  assert.ok(compare.end <= snapshot.through)
  assert.deepEqual(compare.assets.map(a => a.name), ['SOXL','SMH','Nasdaq Composite'])
})

test('SMH, SOXL and USD use the same trading days and adjusted closes from the launch of VanEck SMH', () => {
  const rows = page.study.comparison
  assert.equal(rows[0].date, '2011-12-20')
  assert.equal(rows.at(-1).date, snapshot.through)
  const daily = read('src/data/market/soxl/daily.csv').trim().split(/\r?\n/).slice(1)
  const expected = daily.filter(line => line.slice(0,10) >= '2011-12-20').map(line => {
    const [date, , soxl, smh, usd] = line.split(',')
    return {date, smh:+smh, soxl:+soxl, usd:+usd}
  })
  assert.deepEqual(rows, expected)
  for (const [i, row] of rows.entries()) {
    assert.ok(!i || row.date > rows[i-1].date)
    assert.ok([row.smh, row.soxl, row.usd].every(n => Number.isFinite(n) && n > 0))
  }
  const base = rows.find(row => row.date === snapshot.baseline)
  const total = 100 * (rows.at(-1).soxl / base.soxl - 1)
  assert.ok(Math.abs(total - page.returnMethods.at(-1).total_return) < 0.0001)
  assert.equal(page.returnMethods.at(-1).price_return, page.annualReturns.current_year.return_pct)
})

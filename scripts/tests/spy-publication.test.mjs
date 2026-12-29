import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {investmentOutcome, comparisonMetrics} from '../../src/pages/sectors/investment.mjs'
import {sectorHistory} from '../../src/pages/sectors/series.mjs'

const data=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync('scripts/data/index-funds/SPY.json.gz.b64','utf8'),'base64')))
const page=JSON.parse(fs.readFileSync('src/pages/sectors/index-funds.json','utf8')).find(p=>p.symbol==='SPY')
const peer=data.history.filter(r=>r.benchmarkRates).map(r=>({...r,rates:r.benchmarkRates}))

test('SPY keeps its published URL and returns before the first shared QQQ year',()=>{
  assert.equal(page.path,'/spy-return-drawdown-recovery/')
  assert.equal(data.profile.slug,page.slug)
  assert.equal(data.history[0].year,1994)
  assert.equal(peer[0].year,2000)
  assert.equal(investmentOutcome(peer,10000,1994,2025),null)
  assert.ok(investmentOutcome(data.history,10000,1994,2025))
  const csv=fs.readFileSync('public/data/spy-annual-returns.csv','utf8').trim().split(/\r?\n/).slice(1)
  assert.deepEqual(csv,data.methods.map(row=>[row.year,row.price_return.toFixed(4)].join(',')))
})
test('SPY and QQQ have distinct, correctly labeled reinvested balances',()=>{
  const returns=[data.history,peer].map(h=>investmentOutcome(h,10000,2016,2025)[1])
  const rows=comparisonMetrics('SPY',...returns,1,String,String,data.profile.benchmark)[0].rows
  assert.deepEqual(rows.map(r=>r.ticker),['SPY','QQQ'])
  for(const {ticker,value} of rows){
    const close=d=>data[ticker].find(r=>r[0]===d)[2]
    assert.ok(Math.abs(value-10000*close('2025-12-31')/close('2015-12-31'))<0.01)
    assert.ok(page.description.includes('$'+Math.round(value).toLocaleString('en-US')+' in '+ticker))
  }
  const {labels,shared}=sectorHistory(data)
  assert.deepEqual(labels,['SPY','IWM','QQQ','Cash'])
  assert.equal(shared.length,data.SPY.length)
  assert.deepEqual(data.planner.benchmark,data.QQQ.map(r=>r[1]))
  assert.equal(data.planner.volume.length,data.SPY.length)
})
test('SPY recovery dates use separate adjusted and price closes',()=>{
  const {peak,price,total,lag}=data.profile.study
  const rows=data.SPY.filter(r=>r[0]>=peak)
  const first=i=>rows.slice(1).find(row=>row[i]>=rows[0][i])[0]
  assert.deepEqual([first(1),first(2)],[price,total])
  assert.equal((Date.parse(price)-Date.parse(total))/86400000,lag)
  assert.equal(lag,8)
  assert.equal(data.charts.checkpoints.count,2000)
  for(const file of [data.image,data.charts.mc.src])assert.ok(fs.existsSync('public'+file))
})

test('SPY search and social copy agree with the reinvested series',()=>{
  const recovery=peak=>{
    const [high,...since]=data.SPY.filter(r=>r[0]>=peak)
    assert.equal(high[0],peak)
    const end=since.findIndex(r=>r[2]>=high[2])
    assert.ok(end>0)
    return {
      days:(Date.parse(since[end][0])-Date.parse(peak))/86400000,
      decline:1-Math.min(...since.slice(0,end).map(r=>r[2]))/high[2]
    }
  }
  const covid=recovery('2020-02-19'), bear=recovery('2022-01-03')
  assert.deepEqual([covid.days,bear.days],[173,709])
  assert.ok(bear.decline<covid.decline)
  assert.equal(bear.days-covid.days,536)
  const balance=investmentOutcome(data.history,10000,2016,2025)[1].balance
  assert.ok(page.seoDescription.startsWith('$10,000 grew to $'+Math.round(balance).toLocaleString('en-US')))
  assert.equal(page.title,'SPY returns, drawdowns & recovery times')
  assert.match(page.seoTitle,/^SPY Returns by Year.*Drawdowns.*Recovery Times/)
  assert.ok(page.seoDescription.includes('dividends reinvested from 2016 to 2025'))
  assert.match(page.seoDescription,/10% drop.*2020 or 2022/)
  assert.ok([covid,bear].every(period=>period.decline>=.1))
  assert.ok(page.socialTitle.includes('$10,000')&&page.socialTitle.includes('SPY'))
  assert.ok(page.socialDescription.includes('top 10 holdings'))
})

test('SPY keeps all ten largest securities separate and aggregates only the remaining positions',async()=>{
  const {dots,holdingGroups}=await import('../../src/pages/sectors/spy/holdingDots.mjs')
  for (const limit of [5,10,25]){
    const {groups,total,groupAt}=holdingGroups(data.stocks,limit)
    const top=data.stocks.slice(0,Math.min(10,limit))
    assert.deepEqual(groups.slice(0,10).map(g=>g.ticker),top.map(row=>row.ticker))
    assert.equal(groups.length,limit===25?11:limit)
    assert.equal(new Set(groups.map(g=>g.color)).size,groups.length)
    assert.equal(dots.filter((_,i)=>groupAt(i)!==-1).length,Math.round(total*10))
    groups.forEach((group,index)=>{
      const count=dots.filter((_,i)=>groupAt(i)===index).length
      assert.ok(count>0&&Math.abs(count-group.weight*10)<1,group.ticker)
    })
  }
})

test('SPY social preview and research card share the holdings donut and preserve the recovery image',async()=>{
  const {spySnapshot,spyHoldingsCard}=await import('../spy-holdings-card.mjs')
  const {dots}=await import('../../src/pages/sectors/spy/holdingDots.mjs')
  const {default:sharp}=await import('sharp')
  const settings=JSON.parse(fs.readFileSync('src/research/publication-settings.json'))[page.path]
  const image=JSON.parse(fs.readFileSync('src/research/generated/publication-images.json'))[page.path]
  assert.equal(page.image,settings.image)
  assert.equal(image,settings.socialImage)
  assert.equal(image,page.image)
  assert.equal(page.imageAlt,settings.socialImageAlt)
  assert.notEqual(image,data.image)
  assert.equal(data.image,'/images/social/spy-recovery.png')
  const snap=spySnapshot()
  const total=data.stocks.slice(0,10).reduce((n,s)=>n+Math.round(s.weight*100),0)
  assert.equal(dots.length,1000)
  assert.equal(dots.filter((_,i)=>snap.groupAt(i)>=0).length,Math.round(total/10))
  const svg=spyHoldingsCard(snap)
  assert.equal(svg.match(/<circle /g).length,1000)
  for(const label of [snap.date,'$'+total.toLocaleString('en-US'),'$'+(10000-total).toLocaleString('en-US')])assert.ok(svg.includes(label))
  const {width,height,format}=await sharp('public'+image).metadata()
  assert.deepEqual([width,height,format],[1200,630,'png'])
})

test('SPY research exports reproduce every annual observation and both historical entries', async()=>{
  const {researchData,annualCsv}=await import('../../src/pages/sectors/spy/researchData.mjs')
  const report=researchData(data)
  assert.equal(report.url,'https://tradingninvestment.com'+page.path)
  assert.equal(report.holdings.length,25)
  assert.equal(report.costs.find(r=>r.ticker==='SPY').expense_ratio_pct,data.profile.fee)
  assert.equal(report.annual.length,data.history.length)
  assert.equal(annualCsv(report.annual).trim().split('\n').length,data.history.length+1)
  for(const [i,row] of report.annual.entries()){
    const reference=data.history[i]
    assert.equal(row.year,reference.year)
    assert.equal(row.period,reference.partial?'YTD':'full year')
    assert.deepEqual([row.price_through,row.total_through,row.real_through],reference.through)
    assert.deepEqual([row.price_return_pct,row.total_return_pct,row.real_total_return_pct],
      [data.methods[i].price_return,data.methods[i].total_return,data.real[i].real].map(v=>Number(v.toFixed(4))))
  }
  assert.deepEqual(report.periods.map(p=>p.days_from_peak),[173,709])
  for(const period of report.periods){
    const prices=data.SPY.filter(([day])=>day>=period.peak)
    const start=prices.findIndex(row=>row[1]<=.9*prices[0][1])
    assert.equal(prices[start][0],period.entry)
    const since=prices.slice(start),low=Math.min(...since.map(r=>r[2]))
    const trough=since.findIndex(r=>r[2]===low)
    const day=since.find((r,i)=>i>trough&&r[2]>=since[0][2])[0]
    assert.equal(period.entry_recovered,day)
    assert.equal(period.days_from_entry,(Date.parse(day)-Date.parse(period.entry))/86400000)
  }
})

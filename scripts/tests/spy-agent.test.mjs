import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {alignSpy} from '../spy-market.mjs'
import {filesForSpy} from '../spy-agent-files.mjs'
import {researchData} from '../../src/pages/sectors/spy/researchData.mjs'
import {historicalDeclines,purchasePath} from '../../src/pages/sectors/spy/episodes.mjs'
import {readSimulation,simulationUrl} from '../../src/pages/sectors/spy/scenarios.ts'
import {readSelection} from '../../src/pages/sectors/spy/study.mjs'
import {simulate} from '../../src/research/leveraged-etf/tqqqStrategies.ts'

const read=name=>fs.readFileSync('scripts/data/index-funds/'+name,'utf8')
const fresh=()=>JSON.parse(gunzipSync(Buffer.from(read('SPY.json.gz.b64'),'base64')))
const sessions=()=>JSON.parse(read('spy-sessions.json'))
const data=fresh(), peers=alignSpy(data), report=researchData(data)
const files=filesForSpy(data,report)
const end=sessions().days.at(-1)
const approx=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)

test('SPY close, returns, trading tools, peer levels and price downloads end together',()=>{
 const {as_of:a,annual}=report
 const last=annual.at(-1)
 assert.equal(a.market,end)
 assert.equal(files.prices.split('\n')[1].split(',')[0],a.daily_start)
 assert.equal(a.trading_tools_start,data.SPY[0][0])
 assert.equal(a.market_close_utc.slice(0,10),end)
 assert.equal(peers.to,end)
 assert.equal(peers.calendar.at(-1),end)
 for(const series of Object.values(peers.levels))assert.equal(series.length,peers.calendar.length)
 for(const symbol of ['SPY','QQQ','IWM','DIA'])assert.equal(data[symbol].at(-1)[0],end)
 assert.equal(data.planner.volume.length,data.SPY.length)
 assert.equal(data.ohlc.length,data.SPY.length)
 assert.equal(last.price_through,end)
 assert.equal(last.total_through,end)
 assert.ok(a.real_returns<=end)
 const start=data.SPY.find(r=>r[0]===last.start_close),close=data.SPY.at(-1)
 approx(last.price_return_pct,100*(close[1]/start[1]-1))
 approx(last.total_return_pct,100*(close[2]/start[2]-1))
 approx(a.close_usd,close[1],.0051)
 assert.ok(files.prices.trim().split('\n').at(-1).startsWith(end+','))
 for(const d of [end,a.real_returns,a.valuation,a.holdings])assert.ok(files.guide.includes(d))
})

test('missing peer, unmatched time and invalid close fail before publication',()=>{
 for(const modify of [s=>s.prices.VOO.pop(),s=>s.closedAt='2020-01-01T00:00:00Z',s=>s.prices.SPY.at(-1)[0]=0]){
  const s=sessions()
  modify(s)
  assert.throws(()=>alignSpy(fresh(),s))
 }
})

test('the first session of a new year does not invent January purchasing power',()=>{
 const s=sessions(),d=fresh()
 s.days=s.days.slice(0,1)
 s.days.push('2026-12-31','2027-01-04')
 s.nextSession='2027-01-05'
 s.closedAt='2027-01-04T21:00:00Z'
 for(const [symbol,rows] of Object.entries(s.prices))s.prices[symbol]=[rows[0],rows[1],rows[2]]
 s.payouts=[]
 alignSpy(d,s)
 const last=d.history.at(-1)
 assert.equal(last.through[0],'2027-01-04')
 assert.ok(Number.isFinite(last.rates[1]))
 if(!d.cpi['2027-01']&&!JSON.parse(fs.readFileSync('src/data/market/stock-cpi.json'))['2027-01']){
  assert.equal(last.rates[2],null)
  assert.equal(last.through[2],null)
 }
})

test('a 2008 purchase is reproducible from daily index levels with no JS',()=>{
 const days=[...data.early,...data.SPY]
 assert.ok(days.every(([d,p,v],i)=>(!i||d>days[i-1][0])&&p>0&&v>0))
 assert.equal(historicalDeclines(days,['2007-10-09'])['2008'].low,'2009-03-09')
 const [total,price]=purchasePath(days,'2008-09-15',10000).results
 const rows=files.prices.trim().split('\n').slice(1).map(r=>r.split(','))
 for(const [index,out] of [[2,total],[1,price]]){
  const entry=rows.find(r=>r[0]==='2008-09-15')
  const low=rows.find(r=>r[0]===out.low.date)
  approx(10000*low[index]/entry[index],out.balance,.01)
  assert.equal(rows.find(r=>r[0]>low[0]&&+r[index]>=+entry[index])[0],out.back.date)
 }
 assert.equal(purchasePath(days,'2008-09-14',10000).path[0].date,'2008-09-15')
 assert.equal(purchasePath(days,end,10000),null)
 assert.ok(files.guide.includes(total.back.date))
 assert.ok(files.guide.includes(price.back.date))
 const closes=new Map(rows.map(([day,p,v])=>[day,[Number(p),Number(v)]]))
 for(const r of report.annual){
  const first=closes.get(r.start_close),last=closes.get(r.price_through)
  approx(100*(last[0]/first[0]-1),r.price_return_pct,.001)
  approx(100*(last[1]/first[1]-1),r.total_return_pct,.001)
 }
})

test('annual factor file covers every pair and example links preserve the selected inputs',()=>{
 const rows=files.periods.trim().split('\n').slice(1).map(line=>line.split(','))
 const n=data.history.length
 assert.equal(rows.length,n*(n+1)/2)
 const example=rows.find(([from,to])=>from==='2016'&&to==='2025')
 approx(10000*example[7],report.example.with_distributions_usd,.01)
 const chosen=readSelection(data.history,new URL(report.links.annual_example).search)
 assert.equal(chosen.amount,50000)
 assert.equal(chosen.start,2016)
 assert.equal(chosen.end,2025)
 assert.equal(chosen.basis,1)
})

test('Monte Carlo links round trip, reject unsafe settings and expose reproducible monthly inputs',()=>{
 const link=report.links.simulation_example
 assert.equal(readSimulation(new URL(link).search).fields.deposit,'250')
 const plan={start:20000,deposit:325,mix:[70,5,15,10],every:3}
 const url=new URL(simulationUrl(link,plan,5,12,711))
 assert.equal(url.hash,'#spy-monte-carlo')
 assert.deepEqual(readSimulation(url.search),{fields:{start:'20000',deposit:'325',funds:['70','5','15'],every:3},years:5,block:12,seed:711})
 assert.deepEqual(readSimulation('?mcStart=-1&deposit=Infinity&years=31&block=7&seed=0&mix=60,30,40&every=2'),readSimulation(''))
 const m=JSON.parse(files.simulation)
 assert.deepEqual(m.asset_order,['SPY','IWM','QQQ','Cash'])
 assert.ok(m.monthly_growth_factors.every(r=>r.through<=end&&r.factors.every(v=>v>0)))
 const result=simulate(m.monthly_growth_factors.map(r=>r.factors),plan,5,12,711)
 assert.equal(result.count,2000)
 assert.ok(result.points.at(-1).values.every(Number.isFinite))
})

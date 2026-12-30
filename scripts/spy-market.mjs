import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {annualReturns,inflationAdjusted,investorYears} from '../src/pages/sectors/investment.mjs'
import {sectorHistory} from '../src/pages/sectors/series.mjs'
import {monthFactors,portfolioDays,simulate} from '../src/research/leveraged-etf/tqqqStrategies.ts'
import {spyHistory,spyFactors,observedWindows} from '../src/pages/sectors/spy/simulation.ts'
import {drawFan,altText} from '../src/pages/xlf/fan.mjs'
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'))
const inputs='scripts/data/index-funds/'
const peersFile='src/pages/sectors/spy/peerPrices.json'
const month=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'})

// Daily and annual performance, OHLC, trading volume and all comparison series
// advance together. Rebase adjusted levels at the overlap to include new payouts.
export function alignSpy(data,window=read(inputs+'spy-sessions.json')){
 const {days,prices,nextSession,payouts}=window
 const end=days.at(-1)
 assert.equal(days[0],data.SPY.at(-1)[0])
 assert.ok(days.every((d,i)=>!i||d>days[i-1])&&nextSession>end)
 const peers=read(peersFile)
 assert.equal(peers.to,days[0])
 for(const ticker of ['SPY','QQQ','IWM','DIA',...Object.keys(peers.levels)]){
  const rows=prices[ticker]
  assert.equal(rows.length,days.length)
  const existing=data[ticker]
  const base=existing?.at(-1)[2]??peers.levels[ticker].at(-1)
  assert.ok(Math.abs((existing?.at(-1)[1]??base)-rows[0][0])<0.01,'Check split or closing price for '+ticker)
  const scale=base/rows[0][1]
  rows.forEach(([close,adjusted,...rest],i)=>{
   assert.ok([close,adjusted,...rest].every(v=>Number.isFinite(v)&&v>0))
   if(!i)return
   if(existing)existing.push([days[i],close,adjusted*scale])
   else peers.levels[ticker].push(adjusted*scale)
   if(ticker==='SPY'){
    assert.equal(rest.length,4)
    data.ohlc.push(rest.slice(0,3))
    data.planner.volume.push(rest[3])
   }
  })
 }
 peers.calendar.push(...days.slice(1))
 peers.to=end
 data.planner.benchmark=data.QQQ.map(r=>r[1])
 data.profile.volume=data.planner.volume.at(-1)
 assert.equal(window.closedAt.slice(0,10),end)
 data.profile.marketClose=window.closedAt
 data.profile.nextSession=nextSession
 data.profile.valuationDate='2026-12-24'
 data.profile.source='https://www.ssga.com/library-content/products/fund-data/etfs/us/holdings-daily-us-en-spy.xlsx'
 data.dist.push(...payouts)
 alignYears(data,data.SPY,data.QQQ,'benchmarkRates')
 const early=read(inputs+'spy-early.json')
 const overlap=early.pop()
 assert.equal(overlap[0],data.SPY[0][0])
 assert.ok(Math.abs(overlap[1]-data.SPY[0][1])<.01)
 const scale=data.SPY[0][2]/overlap[2]
 data.early=early.map(([d,p,a])=>[d,p,Number((a*scale).toFixed(8))])
 return peers
}

export async function updateSimulation(data,{renderImage=true}={}){
 const {shared,keys,labels}=sectorHistory(data)
 const sessions=portfolioDays(shared,keys,data.rates,data.profile.nextSession)
 const ends=sessions.filter(d=>d.monthEnd)
 const sharedSample=month(ends[1].date)+' – '+month(ends.at(-1).date)
 const plan={mix:[100,0,0,0],start:10000,deposit:0,every:1},years=10,block=6,seed=43210
 const history=data.profile.symbol==='SPY'?spyHistory(data.early,data.SPY,data.profile.nextSession):null
 const sample=history?.sample??sharedSample
 const result=simulate(history?spyFactors(history,plan.mix):monthFactors(sessions),plan,years,block,seed)
 const options={sector:data.profile.sector,labels,sample,plan,years,block,seed,result}
 const {mc}=data.charts
 if(renderImage&&(sample!==data.charts.sample||altText(options)!==mc.alt)){
  const {default:sharp}=await import('sharp')
  const svg=drawFan(options,read('src/pages/xlf/mc-meta.json').logo)
  await sharp(Buffer.from(svg)).png().toFile('public'+mc.src)
 }
 data.charts={sample,...(history?{sharedSample,observed:observedWindows(history,plan.start,plan.deposit,years)}:{}),mc:{...mc,alt:altText(options)},checkpoints:{count:result.count,below:result.below,
  steps:result.points.filter((_,i)=>i%12===0).map(({values:v},i)=>[i,v[1],v[0],v[2]])}}
}

// Rebase adjusted closes at the common archive boundary. QQQ has a separate
// dividend history and a longer SPY series with no unadjusted column.
export function alignQqq(data,window=read(inputs+'spy-sessions.json')){
 const {days,prices,nextSession,closedAt,qqqPayouts}=window
 const end=days.at(-1)
 assert.ok(days.length>0&&days.every((d,i)=>!i||d>days[i-1])&&nextSession>end&&closedAt.slice(0,10)===end)
 for(const ticker of ['QQQ','IWM','DIA','SPY']){
  const added=prices[ticker],rows=data[ticker]
  const [last,price,level]=rows.at(-1)
  assert.equal(last,days[0])
  assert.equal(added.length,days.length)
  assert.ok(Math.abs((price??level)-added[0][0])<.01,'Quote boundary differs for '+ticker)
  const scale=level/added[0][1]
  added.forEach(([close,adjusted,...extra],i)=>{
   assert.ok([close,adjusted,...extra].every(v=>Number.isFinite(v)&&v>0))
   if(ticker==='QQQ')assert.equal(extra.length,4)
   if(!i)return
   rows.push([days[i],close,adjusted*scale])
   if(ticker==='QQQ'){
    data.ohlc.push(extra.slice(0,3))
    data.planner.volume.push(extra[3])
   }
   if(ticker==='SPY')data.planner.spy.push(close)
  })
 }
 data.profile.volume=data.planner.volume.at(-1)
 data.profile.marketClose=closedAt
 data.profile.nextSession=nextSession
 data.dist.push(...qqqPayouts)
 // The original QQQ archive stores adjusted SPY only. Use the same SPY
 // price and dividend series used in the matching SPY study for both rates.
 const reference=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(inputs+'SPY.json.gz.b64','utf8'),'base64')))
 const common=reference.SPY
 assert.equal(common.at(-1)[0],days[0])
 common.push(...data.SPY.filter(([day])=>day>days[0]))
 alignYears(data,data.QQQ,common,'spyRates')
}

function alignYears(data,primary,benchmark,field){
 const cpi={...data.cpi,...read('src/data/market/stock-cpi.json')}
 const years=fund=>{
  const nominal=annualReturns(fund)
  // January market closes arrive before January CPI. Do not borrow
  // December's inflation or imply a 0% real return for the new year.
  const supported=nominal.filter(r=>cpi[(r.year-1)+'-12']&&Object.keys(cpi).some(m=>
   m.startsWith(r.year+'-')&&m<=r.data_through.slice(0,7)))
  const real=inflationAdjusted(supported,fund,cpi)
  const rows=investorYears(nominal,nominal.map((r,i)=>real[i]??{year:r.year,date:null,real:null}),fund)
  for(const r of rows){
   // Full-year growth and rolling windows require a December CPI observation.
   if(!r.partial&&r.through[2]!==r.through[0]){
    r.partial=true
    r.awaitingDecember=true
    const c=real.find(v=>v.year===r.year)
    if(c)c.partial=true
   }
  }
  return {nominal,real,rows}
 }
 const current=years(primary),other=new Map(years(benchmark).rows.map(r=>[r.year,r.rates]))
 for(const [name,values] of [['methods',current.nominal],['real',current.real],['history',current.rows.map(r=>({...r,[field]:other.get(r.year)}))]]){
  data[name]=[...data[name].filter(r=>r.year<2026),...values.filter(r=>r.year>=2026)]
 }
}

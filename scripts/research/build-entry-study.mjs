// Use the same saved adjusted closes and month boundaries as the published study.
// Only change eligibility of QQQ signal dates. Never remove returns or deposits.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root = new URL('../../', import.meta.url)
const read = file => fs.readFileSync(new URL(file, root), 'utf8')
const dates = JSON.parse(read('src/research/tqqq-payday/results.json'))
const data = JSON.parse(read('public/qqq-qld-tqqq-comparison/index.html').split('const data=')[1].split('}, funds=')[0]+'}')
const symbols=['QQQ','QLD','TQQQ']
const periods=['2018-12','2020','2022','2023','2025-04']
const prices=symbols.map(t=>new Map(data[t]))
let high=0
const days=data.QQQ.map(([date,price],index,series)=>{
  high=Math.max(high,price)
  const prev=series[index-1]?.[0]||date
  return {date,signal:price<=high*.8,pay:date.slice(0,7)!==prev.slice(0,7),
    growth:1.03**((Date.parse(date)-Date.parse(prev))/86400000/365.25)}
})
const positions=new Map(days.map((r,i)=>[r.date,i]))
function invest(j,k,skip=''){
  const start=positions.get(dates.start[j]),end=positions.get(dates.end[j])
  let units=0,cash=0,deposits=0
  let first=null
  for(let i=start;i<=end;i++){
    const session=days[i],prior=days[i-1]
    const close=prices[k].get(session.date)
    assert.ok(close>0)
    cash*=session.growth
    if(session.pay){cash+=500;deposits++}
    if(cash && prior.signal && !(skip && prior.date.startsWith(skip))){
      units+=cash/close
      cash=0
      first??=session.date
    }
  }
  assert.equal(deposits,120)
  return {balance:cash+units*prices[k].get(days[end].date),first}
}
assert.equal(dates.start.length,82)
const round=v=>Math.round(v*100)/100
const rows=symbols.map((symbol,k)=>{
  const tests=dates.start.map((date,j)=>{
    const [monthly,original,trend]=dates.tests[0][j][k]
    const base=invest(j,k)
    assert.ok(Math.abs(base.balance-original)<1,'Baseline mismatch: '+symbol+' '+date+' '+base.balance+' vs '+original)
    const variants=periods.map(p=>invest(j,k,p))
    return {from:date,to:dates.end[j],monthly:round(monthly),trend:round(trend),dip:round(base.balance),first:base.first,
      without:variants.map(v=>round(v.balance)),next:variants.map(v=>v.first)}
  })
  const win=(t,b)=>b>Math.max(t.monthly,t.trend)
  const wins=tests.filter(t=>win(t,t.dip)).length
  const changes=periods.map((_,i)=>tests.filter(t=>win(t,t.without[i])).length)
  console.log(symbol,wins,changes,tests.at(-1).dip,tests.at(-1).without[0])
  if(symbol==='TQQQ'){
    assert.equal(wins,14);assert.equal(changes[0],0)
    assert.equal(Math.round(tests.at(-1).without[0]),258217)
  }
  return {symbol,tests}
})
const result={periods,signals:periods.map(p=>days.filter(r=>r.signal && r.date.startsWith(p)).length),rows}
console.log(result.signals)
const output=JSON.stringify(result)+'\n'
const file='src/research/tqqq-payday/entry-study.json'
if(process.argv.includes('--check')) assert.ok(read(file).trim()===output.trim(),'Rebuild '+file)
else fs.writeFileSync(new URL(file,root),output)

import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {parsePayouts,payoutUpdate,payoutHistoryUpdate,refreshPayoutHistory,reviewUpdate,trustpilotObservation,synchronizedPayouts} from '../refresh-funded-data.mjs'

const now=Date.parse('2026-12-30T18:00Z')
const asOf='2026-12-30T12:00:00Z'
const refreshed='2026-12-30T15:00:00Z'
const base='https://payoutjunction.com'
const snapshot=JSON.parse(readFileSync(new URL('../../src/components/trading/funded-payout-history.json',import.meta.url)))
const clock=Date.parse(snapshot.generated_at)+86400000
test('monthly release reconciles totals to the history and transfer sizes',()=>{
  assert.deepEqual(payoutHistoryUpdate(snapshot,snapshot,snapshot.period,clock),snapshot)
  for(const damage of [
    x=>x.licence='unknown',x=>x.frozen=false,x=>x.month.count++,x=>x.size_buckets[0].usd++,
    x=>x.size_buckets[0].count++,x=>x.history_to_date[4].month=x.history_to_date[3].month,
    x=>x.history_to_date[2].median=null,x=>x.top5.pop(),x=>x.top5[1].firm=x.top5[0].firm,
    x=>x.history_to_date[0].usd++
  ]){
    const x=structuredClone(snapshot)
    damage(x)
    assert.throws(()=>payoutHistoryUpdate(snapshot,x,x.period,clock))
  }
  assert.throws(()=>payoutHistoryUpdate(snapshot,snapshot,snapshot.period,Date.parse(snapshot.period+'-10')))
})
test('monthly refresh uses the linked JSON, skips an unchanged month and fails closed on an empty index',async()=>{
  const old={...snapshot,period:snapshot.history_to_date.at(-2).month,history_to_date:snapshot.history_to_date.slice(0,-1)}
  const urls=[]
  const get=async url=>{
    urls.push(url)
    return {text:async()=>'<a href="'+snapshot.source+'">.json</a> $999',json:async()=>snapshot}
  }
  assert.deepEqual(await refreshPayoutHistory(old,get,clock),snapshot)
  assert.deepEqual(urls,[base+'/statistics/archive',snapshot.source])
  assert.equal(await refreshPayoutHistory(snapshot,get,clock),snapshot)
  assert.equal(urls.length,3)
  await assert.rejects(()=>refreshPayoutHistory(snapshot,async()=>({text:async()=>''}),clock))
})
const old={source:base+'/alltime',asOf,records:[{profile:base+'/firms/alpha',id:'alpha-us',brand:'Alpha',totalUSD:1200,transactions:9,programIds:['alpha','alpha-two']}]}
const periods=Object.fromEntries(['7d','30d'].map(k=>[k,{source:base+'/'+k,asOf,records:{Alpha:{totalUSD:100,transactions:1}}}]))
const table=(amount,count,when=refreshed)=>'<time datetime="'+when+'" data-sync="1"></time><tbody><tr><td><a class="fname" href="/firms/alpha">Alpha</a><span class="rchip" data-rail="rise">Rise</span></td><td class="total" data-v="999999999">$'+amount+'</td><td data-v="'+count+'">'+count+'</td></tr></tbody>'
const pages={alltime:table('1,250',10),'7d':table('10',1),'30d':table('200',3)}
test('payout windows retry together and reject a persistent timestamp mismatch',async()=>{
  const clock=Date.now(),date=new Date(clock).toISOString(),earlier=new Date(clock-60000).toISOString()
  let requests=0,skip=3
  const get=async url=>{
    const key=url.split('/').at(-1)
    const at=++requests<=skip&&key==='7d'?earlier:date
    return {text:async()=>pages[key].replace(refreshed,at)}
  }
  const history={...old,asOf:earlier}
  const windows=Object.fromEntries(Object.entries(periods).map(([k,x])=>[k,{...x,asOf:earlier}]))
  const [all,recent]=await synchronizedPayouts(history,windows,get,async()=>{})
  assert.equal(requests,6)
  assert.deepEqual([all.asOf,recent['7d'].asOf,recent['30d'].asOf],[date,date,date])
  requests=0
  skip=Infinity
  await assert.rejects(synchronizedPayouts(history,windows,get,async()=>{}),/Mismatched payout snapshots/)
  assert.equal(requests,9)
})
test('only the reviewed IQ Capital profile may join, without replacing an existing listing',()=>{
  const extra=table('2,000',20).replace('/alpha','/iq-capital').replace('Alpha','IQ Capital')
  const both=pages.alltime.replace('</tbody>',extra.split('<tbody>')[1])
  const [next]=payoutUpdate(old,periods,{...pages,alltime:both},now)
  assert.deepEqual(next.records[1].programIds,['iq-capital'])
  assert.equal(next.records[1].totalUSD,2000)
  assert.throws(()=>payoutUpdate(old,periods,{...pages,alltime:extra},now),/disappeared/)
  assert.throws(()=>payoutUpdate(old,periods,{...pages,alltime:both.replace('IQ Capital','Another')},now),/manual mapping/)
  assert.throws(()=>payoutUpdate(next,periods,{...pages,alltime:both.replace('2,000','1,000')},now),/decreased/)
})
test('payout dollars use the visible scale and retain the curated product mapping',()=>{
  const [all,recent]=payoutUpdate(old,periods,pages,now)
  assert.equal(all.records[0].totalUSD,1250)
  assert.equal(all.records[0].id,'alpha-us')
  assert.deepEqual(all.records[0].programIds,['alpha','alpha-two'])
  assert.deepEqual(all.records[0].methods,['Rise'])
  assert.equal(all.asOf,refreshed)
  assert.equal(recent['30d'].records.Alpha.totalUSD,200)
  assert.equal(recent['7d'].records.Alpha.transactions,1)
})
test('partial, stale, duplicate, renamed, inconsistent and regressing sources cannot overwrite the last payout snapshot',()=>{
  const original=structuredClone([old,periods])
  assert.throws(()=>parsePayouts(pages.alltime.replace('</tbody>','<tr><td>incomplete</td></tr></tbody>')))
  assert.throws(()=>parsePayouts(pages.alltime.replace('</tbody>',pages.alltime.split('<tbody>')[1])))
  for(const override of [
    {alltime:'<html>unavailable</html>'},{alltime:table(1000,10)},{alltime:table(2000,8)},
    {'7d':table(250,1)},{'30d':table(1500,1)},{'7d':table(20,1,asOf)},
    {alltime:table(1500,10,'2025-01-01T00:00:00Z')},{alltime:table(1500,10,'2027-01-01T00:00:00Z')},
    {alltime:pages.alltime.replace('/alpha','/other')},{alltime:pages.alltime.replace('Alpha','Other')}
  ])assert.throws(()=>payoutUpdate(old,periods,{...pages,...override},now))
  assert.deepEqual([old,periods],original)
})
const before={checkedAt:'2026-12-29',trustpilot:{alpha:{url:'https://www.trustpilot.com/review/alpha.com',score:4,count:125}},
  match:{alpha:{url:'https://propfirmmatch.com/prop-firms/alpha',score:3.9,count:10}},myfxbook:{alpha:{url:'https://www.myfxbook.com/reviews/prop-trading-firms/alpha/123',score:5,count:1}}}
const update={id:'alpha',provider:'myfxbook',url:before.myfxbook.alpha.url,score:4.1,count:5,snapshot:'2026-12-30'}
test('partial exports preserve previous dates and small counts, including corrections on the same day',()=>{
  const after=reviewUpdate(before,[update],now)
  assert.equal(after.myfxbook.alpha.count,5)
  assert.equal(after.checkedAt,update.snapshot)
  assert.equal(after.trustpilot.alpha.snapshot,before.checkedAt)
  assert.equal(after.match.alpha.snapshot,before.checkedAt)
  assert.equal(reviewUpdate(after,[{...update,score:4.2}],now).myfxbook.alpha.score,4.2)
  assert.equal(before.myfxbook.alpha.count,1)
})
test('restricted reviews lose their score and cannot be silently reopened',()=>{
  const after=reviewUpdate(before,[{...update,status:'withheld',score:null,count:null}],now)
  assert.equal(after.myfxbook.alpha.status,'withheld')
  assert.equal(after.myfxbook.alpha.score,undefined)
  assert.throws(()=>reviewUpdate(after,[update],now))
})
test('invalid review batches do not change prior observations',()=>{
  const copy=structuredClone(before)
  for(const overrides of [{provider:'unknown'},{id:'wrong'},{url:'https://example.com/'},{count:0},{count:1.2},{score:6},{score:4.75},{snapshot:'2027-01-01'},{snapshot:'2026-12-28'}]){
    assert.throws(()=>reviewUpdate(before,[{...update,...overrides}],now))
  }
  assert.throws(()=>reviewUpdate(before,[update,update],now))
  assert.deepEqual(before,copy)
})
test('Trustpilot Data Solutions requires a single active business with an exact domain, and uses TrustScore',async()=>{
  const id='123456789012345678901234'
  const fake=(domain='www.alpha.com',status='active',results=[{id}])=>async(url,headers)=>{
    assert.equal(headers.apikey,'fixture')
    return {json:async()=>url.endsWith('?domain=alpha.com')?{businessUnits:results}:
      {id,status,name:{identifying:domain},score:{stars:4,trustScore:4.2},numberOfReviews:{total:150}}}
  }
  const read=get=>trustpilotObservation('alpha',before.trustpilot.alpha,'fixture',get)
  const observation=await read(fake())
  assert.equal(observation.score,4.2)
  assert.equal(observation.count,150)
  await assert.rejects(read(fake('different.com')))
  await assert.rejects(read(fake('alpha.com','closed')))
  await assert.rejects(read(fake('alpha.com','active',[{id},{id}])))
})

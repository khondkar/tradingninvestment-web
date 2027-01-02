import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matchesOffer} from '../../src/components/trading/offerSearch.ts'
const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url),'utf8'))
const index=read('src/components/trading/funded-option-index.json')
const catalog=read('public'+index.url)
const rows=catalog.options
test('per-firm catalog evidence uses only that firm’s tiers and comparison quotes',()=>{
  for(const brand of index.firms){
    const offers=rows.filter(o=>o.firmId===brand.id)
    const quotes=offers.flatMap(o=>[o,...o.checks])
    const days=quotes.map(q=>q.date).sort()
    assert.deepEqual([brand.from,brand.through],[days[0],days.at(-1)])
    assert.deepEqual(brand.providers,[...new Set(quotes.map(q=>q.provider))].sort())
    assert.equal(brand.matched,offers.filter(o=>o.status==='matched').length)
    assert.equal(brand.disputed,offers.filter(o=>o.status==='conflict').length)
  }
})
const options=(id,n)=>rows.filter(o=>o.firmId===id&&o.size===n)
test('Field evidence, conditional prices and fees paid on passing remain distinct',async()=>{
  const {updateOptions}=await import('../funded-evidence.mjs')
  const copy=structuredClone(rows)
  updateOptions(copy)
  assert.deepEqual(copy,rows)
  const lookup=(id,plan,size=50000)=>options(id,size).find(o=>o.plan===plan)
  const raw=lookup('funded-family-one','RAW')
  assert.deepEqual([raw.price,raw.activation,raw.billing],[149,0,'one-time'])
  const upfront=lookup('iq-capital','Core Futures')
  const later=lookup('iq-capital','Core Futures, fee later')
  assert.deepEqual([upfront.price,upfront.activation],[575,0])
  assert.deepEqual([later.price,later.activation],[195,129])
  assert.notEqual(upfront.id,later.id)
  const steady=lookup('funded-futures-network','STEADY')
  assert.deepEqual([steady.price,steady.activation],[229,0])
  const other=steady.checks[0]
  assert.ok(other&&other.provider!==steady.provider)
  assert.deepEqual([other.price,other.match,steady.status],other.price===229?[229,true,'matched']:[234,false,'conflict'])
  const boot=lookup('the5ers','Bootcamp',100000)
  assert.equal(boot.price+boot.activation,300)
  assert.equal(boot.totalQuote.price,300)
  const pass=lookup('aquafunded','Pay After Pass')
  assert.deepEqual([pass.price,pass.activation],[5,200])
  assert(!rows.some(r=>!r.markets))
  for(const row of rows)for(const item of row.termSources??[]){
    assert.equal(new URL(item.url).protocol,'https:')
    assert.ok(item.date<=index.asOf&&item.fields.length>0)
    assert(item.fields.every(k=>Object.hasOwn(row,k)))
  }
})
test('Search never joins the end of a brand to the start of another field',()=>{
  const lookup=(q)=>new Set(rows.filter(o=>o.size===50000&&matchesOffer(o,q,o.markets,'50K')).map(o=>o.firmId))
  assert.deepEqual([...lookup('FundedNext')],['fundednext'])
  assert.deepEqual([...lookup('FundedNext $50,000')],['fundednext'])
  assert.deepEqual(lookup('Topstep vs Tradeify'),new Set(['topstep','tradeify']))
  assert.ok(options('topstep',50000).filter(o=>o.billing==='monthly').every(o=>o.funding==='simulated'))
})
test('Index and priced rows describe the same snapshot and profile overlap',()=>{
  const {options,methodology,...metadata}=catalog
  assert.deepEqual(metadata,index)
  assert.ok(methodology)
  assert.equal(index.optionCount,options.length)
  assert.equal(index.firmCount,new Set(rows.map(x=>x.firmId)).size)
  assert.equal(index.profiled+index.profileOnly.length,index.profileTotal)
  const guides=new Set(read('src/components/trading/funded-programs.json').map(x=>x.companyId))
  assert.equal(index.profileTotal,guides.size)
  for(const g of index.firms){
    assert.equal(g.count,rows.filter(o=>o.firmId===g.id).length)
    assert.equal(g.profile,guides.has(g.id))
  }
  for(const g of index.profileOnly)assert.ok(guides.has(g.id)&&!rows.some(x=>x.firmId===g.id))
})
test('No practice, legacy, duplicate, pending or incomplete configurations',()=>{
  const keys=new Set()
  assert.equal(new Set(rows.map(o=>o.id)).size,rows.length)
  for(const o of rows){
    assert.ok(o.price>0&&o.size>0&&o.firm&&o.plan, o.id)
    assert.ok(['USD','EUR','GBP','USDT'].includes(o.currency))
    assert.ok(['one-time','monthly'].includes(o.billing))
    assert.doesNotMatch(o.plan,/\b(legacy|practice|free trial|demo)\b/i)
    assert.doesNotMatch(o.id,/pending/i)
    const k=[o.firmId,o.plan,o.variant,o.size,o.currency,o.billing].join('|')
    assert.ok(!keys.has(k),k)
    keys.add(k)
  }
})
test('Fee sources are dated, credited and never counted twice',()=>{
  for(const o of rows){
    const sources=[o,...o.checks]
    assert.equal(new Set(sources.map(q=>q.provider)).size,sources.length,o.id)
    for(const q of sources){
      assert.ok(index.providers[q.provider]?.url)
      assert.equal(new URL(q.source).protocol,'https:')
      assert.ok(q.date<=index.asOf&&/^\d{4}-\d{2}-\d{2}$/.test(q.date))
      assert.ok(q.activation===null||Number.isFinite(q.activation)&&q.activation>=0)
    }
    if(o.status==='matched'){
      assert.ok(o.checks.length>0)
      for(const q of o.checks){
        assert.ok(q.match&&q.price===o.price&&q.currency===o.currency&&(!q.billing||q.billing===o.billing),o.id)
        if(o.activation!=null&&q.activation!=null)assert.equal(o.activation,q.activation)
      }
    }
    if(o.status==='profile')assert.equal(o.provider,'tni')
    if(o.status==='conflict')assert.ok(o.checks.some(q=>!q.match))
    if(o.status==='listed')assert.equal(o.checks.length,0)
  }
  assert.equal(index.matched,rows.filter(o=>o.status==='matched').length)
  assert.equal(index.disputed,rows.filter(o=>o.status==='conflict').length)
  assert.equal(index.unknownActivation,rows.filter(o=>o.activation===null).length)
  assert.equal(index.direct,rows.filter(o=>o.provider==='tni'||o.status==='matched'&&o.checks.some(c=>c.provider==='tni')).length)
})
test('Topstep monthly and limited offerings retain different fees',()=>{
  const choices=options('topstep',50000)
  const opt=label=>choices.find(o=>o.plan==='Trading Combine — '+label)
  assert.equal(opt('Standard').price,49)
  assert.equal(opt('Standard').activation,149)
  assert.equal(opt('No Activation Fee').price,95)
  assert.equal(opt('No Activation Fee').activation,0)
  assert.equal(opt('No Activation Fee + DLL').price,85)
  assert.equal(opt('Standard').billing,'monthly')
  assert.equal(choices.find(o=>o.plan.includes('Best Trading')).price,799)
})
test('Firm schedules take precedence over discounts and stale prices',()=>{
  const r=options('fundednext',50000).find(o=>o.plan==='Rapid Pro')
  assert.equal(r.price,299.99)
  assert.equal(r.reset,172.99)
  assert.match(r.note,/149\.99.*174\.99/)
  assert.equal(r.provider,'tni')
  assert.ok(r.checks.some(c=>c.provider==='vs'&&c.match&&c.price===r.price))
  const growth=options('tradeify',50000).find(o=>o.plan==='Growth Gauntlet')
  assert.equal(growth.provider,'tni')
  assert.ok(growth.checks.some(c=>!c.match&&c.price!==growth.price))
  assert.equal(options('tradeify',300000).length,1)
  assert.equal(options('tradeify',300000)[0].price,570)
  assert.equal(options('tradeify',50000).find(o=>o.plan==='Classic 2-Step').target,'5% then 10%')
  assert.equal(options('tradeify',50000).find(o=>o.plan==='Growth Gauntlet').price,95)
})
test('Aliases preserve real variants and avoid duplicate firms',()=>{
  assert.ok(!rows.some(o=>o.firmId==='e8-perpetuals'||o.plan==='E8 Classic (Perpetuals)'))
  assert.equal(options('e8-markets',50000).filter(o=>o.plan.startsWith('E8 Classic,')).length,2)
  assert.equal(options('apex-trader-funding',50000).filter(o=>o.plan==='Intraday Standard').length,2)
  assert.equal(options('moneta-funded',50000).filter(o=>o.plan==='Instant Funding').length,4)
})

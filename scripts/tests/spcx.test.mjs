import test from 'node:test'
import assert from 'node:assert/strict'
import {data,levels,stats,keys,end,risk,realEnd,months,simulation,outcomes,entries} from '../../src/pages/spcx/math.mjs'
test('SpaceX dates, return series, drawdowns, IPO prices and deterministic simulations',()=>{
assert.equal(data.length,136)
for(const k of keys)for(const m of [0,1,2]){
 const n=m===2?realEnd:end
 const arr=levels(k,m,0,n)
 const actual=stats(arr)
 const rr=arr.flatMap((v,i)=>arr.slice(i).map(x=>x/v-1))
 assert.ok(arr.every(Number.isFinite))
 assert.equal(Math.min(...rr),actual.worst)
 const boundaries=[0,...months.filter(i=>i<=n)]
 let product=1
 for(let i=1;i<boundaries.length;i++)product*=outcomes(k,m,boundaries[i-1],boundaries[i],1).finish
 assert.ok(Math.abs(product-actual.gain-1)<1e-9)
}
assert.equal(risk.high,2);assert.equal(risk.low,36)
assert.equal(risk.recovered,-1);assert.equal(data.filter(r=>r.SPCX<135).length,29)
assert.deepEqual(entries(10000).map(r=>Math.round(r.balance)),[11493,10343,9640])
for(const n of [10,20,40,60]){
 const x=simulation(n)
 assert.deepEqual(x,simulation(n));assert.equal(x.length,n+1);assert.ok(x.every(([a,b,c])=>a<=b&&b<=c))
}
})

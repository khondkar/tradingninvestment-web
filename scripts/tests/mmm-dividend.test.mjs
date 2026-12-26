import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {mmmPayments,mmmCash} from '../../src/pages/sectors/mmmDividends.mjs'

const snapshot=readFileSync(new URL('../data/dow/MMM.gz.b64',import.meta.url),'utf8')
const {dist}=JSON.parse(gunzipSync(Buffer.from(snapshot,'base64')))
const p=mmmPayments(dist)
test('3M cash income uses all 11 post-spinoff quarters, without reinvestment',()=>{
  assert.equal(p.paid,3*70+4*73+4*78)
  assert.equal(p.flat,11*151)
  assert.equal(p.drop,'53.6')
  assert.equal(p.percent,'9.9')
  assert.deepEqual(mmmCash(p,100),{original:100,solv:25,fraction:0,cash:81400,atOldRate:166100,difference:84700})
})
test('Solventum distribution uses whole shares plus a cash-in-lieu entitlement',()=>{
  for(const n of [1,2,3,4,99,101,250,1000000]){
    const r=mmmCash(p,n)
    assert.equal(r.solv,Math.floor(n/4))
    assert.equal(r.solv+r.fraction,n/4)
    assert.equal(r.cash+r.difference,r.atOldRate)
    assert.equal(r.difference,847*n)
  }
})
test('3M income rejects invalid quantities and incomplete payout histories',()=>{
  for(const n of [0,-1,2.5,NaN,Infinity,1000001])assert.equal(mmmCash(p,n),null)
  assert.throws(()=>mmmPayments(dist.slice(0,-1)))
})

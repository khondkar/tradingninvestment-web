import {test} from 'node:test'
import assert from 'node:assert/strict'
import {annualReturns,inflationAdjusted,investorYears,initialInvestment,investmentOutcome} from '../../src/pages/sectors/investment.mjs'
import {investmentSvg} from '../../src/pages/sectors/investmentPng.mjs'

const rows=[
 ['2023-12-29',100,100],['2024-12-31',110,121],
 ['2025-11-28',92,99],['2025-12-22',90,100]
]
const cpi={'2023-12':100,'2024-12':110,'2025-11':120}
const methods=annualReturns(rows)
const history=investorYears(methods,inflationAdjusted(methods,rows,cpi),rows)

test('Embedded defaults and shared selections stay within the available years',()=>{
 const defaults={raw:'10000',start:2024,end:2024,basis:1}
 const query='?amount=1250.05&start=2024&end=2025&basis=inflation-adjusted-return'
 assert.deepEqual(initialInvestment(history),defaults)
 assert.deepEqual(initialInvestment(history,query),{raw:'1250.05',start:2024,end:2025,basis:2})
 for(const bad of ['?','?amount=0',query.replace('2024','2022'),query.replace('2025','2023'),
  query.replace('1250.05','-1'),query.replace('1250.05','0.001'),query.replace('inflation','bad')]){
  assert.deepEqual(initialInvestment(history,bad),defaults)
 }
})

test('The real result stops at the last month with CPI, price and total use the latest close',()=>{
 const out=investmentOutcome(history,10000,2024,2025)
 assert.deepEqual(out.map(r=>Math.round(r.balance)),[9000,10000,8250])
 assert.deepEqual(out.map(r=>r.through),['2025-12-22','2025-12-22','2025-11-28'])
 assert.equal(investmentOutcome(history,10000,2025,2025)[2].annual,null)
})

test('The PNG includes the TNI mark, return basis, selected result and original annual balances',()=>{
 const props={symbol:'PG',name:'Procter & Gamble',history,amount:10000,start:2024,end:2025,basis:2,
  result:investmentOutcome(history,10000,2024,2025)[2],basisNote:'In 2023 dollars',
  amountText:'$10,000',balanceText:'$8,250',gainText:'$1,750',returnText:'-17.50%',annualText:'−9.55%',dates:'Dec 29, 2023 – Nov 28, 2025'}
 const svg=investmentSvg(props)
 for(const s of ['Procter &amp; Gamble','TradingNInvestment','>TNI</text>','REAL RETURN','In 2023 dollars',
  'Nov 28, 2025','$8,250','Loss','-17.50%','2025 YTD','<polyline'])assert.ok(svg.includes(s),s)
 assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
})

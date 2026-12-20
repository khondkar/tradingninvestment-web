import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {asOfClose, stockDefault, closeBook, defaultExpiry, defaultStrike, checkQuote, quoteRow,
  quoteMath, calcGreeks, entryBE, exitPL, optionValue, solveIV, makeEntered} from '../../src/research/antOptions.ts'
import {antMarket} from '../../src/research/antMarket.ts'
import {riskSeries,parseTreasury} from '../../src/research/leveraged-etf/fundRisk.ts'
import {createRiskComparison} from '../../src/research/leveraged-etf/tqqqRisk.ts'
import {selectPairRange} from '../../src/research/leveraged-etf/uproTqqqComparison.ts'

const read=path=>readFileSync(new URL('../../src/data/'+path,import.meta.url),'utf8')
const ant=JSON.parse(read('article-prices/ANT.json'))
const rates=parseTreasury(read('market/sqqq/rates.csv'))

test('the option inputs and Risk follow ANT without taking a future or stale rate',()=>{
  const market=antMarket('Date,DGS3MO\n'+ant.through+',4.25\n2099-01-01,9.1')
  assert.equal(market.through,ant.through)
  assert.equal(market.spot,+ant.rows.at(-1)[1].toFixed(2))
  assert.equal(market.rateDate,ant.through)
  assert.equal(market.rate,4.25)
  for(const points of Object.values(market.history))assert.equal(points.at(-1).date,ant.through)
  assert.equal(antMarket('Date,DGS3MO\n2026-01-01,4.4').rate,null)
})

test('ANT saved option contracts match the correct historical stock close',()=>{
  assert.equal(+ant.rows.find(([d])=>d===asOfClose)[1].toFixed(2),stockDefault)
  assert.ok(defaultStrike(defaultExpiry)>0)
  for(const [expiration,rows] of Object.entries(closeBook)){
    assert.ok(expiration>asOfClose)
    for(const [idx,row] of rows.entries()){
      assert.equal(row.length,9)
      if(idx)assert.ok(row[0]>rows[idx-1][0])
      for(const side of ['call','put']){
        const q=quoteRow(row,side,expiration)
        assert.equal(checkQuote(q),'')
        assert.ok([q.oi,q.volume].every(v=>Number.isInteger(v)&&v>=0))
        const {r,s,k,days,mid,iv}=quoteMath(q)
        assert.ok(iv>0 && Math.abs(optionValue(s,k,days,iv,r,side)-mid)<1e-5)
      }
    }
  }
})

test('broker quotes, implied volatility, contract multiplier and expiry values',()=>{
  const input={at:'2026-12-18',exp:'2027-01-15',s:'155.07',k:'155',bid:'14.10',ask:'14.70',rate:'4.4',kind:'call'}
  const q=makeEntered(input)
  assert.equal(q.days,28)
  assert.equal(q.mid,14.4)
  assert.ok(Math.abs(q.iv-.82616)<.00001)
  assert.equal(entryBE(q,q.ask),169.7)
  assert.deepEqual(exitPL(q,q.ask,1,165,15,.8262),{value:16.59,net:189})
  assert.equal(exitPL(q,q.ask,1,165,0,.8262).net,-470)
  assert.equal(exitPL(q,q.ask,2,169.70,0,0).net,0)
  assert.ok(calcGreeks(q).every(Number.isFinite))
  const put=makeEntered({...input,kind:'put',bid:'14',ask:'14.4'})
  assert.equal(entryBE(put,put.ask),140.6)
  assert.equal(exitPL(put,put.ask,2,138,0,0).net,520)
  assert.equal(solveIV(155,165,28,165,.04,'call'),null)
  for(const invalid of [{bid:''},{ask:'10'},{at:input.exp},{rate:Infinity},{s:-1}])
    assert.ok(checkQuote({...input,...invalid}))
})

test('ANT determines the replay dates even when QQQ has a different worst day',()=>{
  const rows=ant.rows.map(([date],i)=>({date,ant:ant.adjusted[i],qqq:ant.adjustedPeers.QQQ[i],spy:ant.adjustedPeers.SPY[i]}))
  const tickers=['qqq','spy','ant']
  const series=Object.fromEntries(tickers.map(t=>[t,riskSeries(rows,t,rates)]))
  const {tailComparison,recoveryTrail}=createRiskComparison(tickers,'ant')
  for(const [range,n] of [['5D',5],['10D',10],['ALL',rows.length-1]]){
    const history=Object.fromEntries(tickers.map(t=>[t,selectPairRange(series[t],range)]))
    const result=tailComparison(history,1,10)
    assert.equal(result.n,n)
    assert.equal(result.to,result.funds[2].worstDate)
    assert.equal(result.funds[2].worst,result.funds[2].matched.change)
    assert.equal(recoveryTrail(history,result).rows[0].date,result.from)
    if(n<10)assert.equal(result.funds[0].tail,null)
    assert.throws(()=>tailComparison({...history,spy:history.spy.slice(1)},1,10))
  }
})

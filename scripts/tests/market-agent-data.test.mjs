import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {updateReport,validateQuotes} from '../market-reader/agent-data.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const briefing=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/briefing.json'),'utf8'))
test('reject price, count and duplicate ticker errors',()=>{
  validateQuotes(briefing)
  for(const change of [
    d=>d.constituents[0].price*=1.1,
    d=>d.constituents[0].ticker=d.constituents[1].ticker,
    d=>d.constituents[0].price_timestamp=d.constituents[0].previous_close_date,
    d=>d.breadth.advancing++
  ]){
    const broken=structuredClone(briefing)
    change(broken)
    assert.throws(()=>validateQuotes(broken))
  }
})
test('use the same two distinct bars in the UI and machine-readable report',async t=>{
  const vite=await createServer({root,configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>vite.close())
  const {briefingSnapshot,references}=await vite.ssrLoadModule('/src/hooks/useBriefingSnapshot.ts')
  const {compareUpdates}=await vite.ssrLoadModule('/src/components/market/updateData.ts')
  const point=(date,clock,prices,bar=clock)=>{
    const when=date+'T'+clock+':00-05:00'
    const stocks=prices.map((price,i)=>({ticker:'T'+i,price,previous_close:85,change_pct:100*(price/85-1),price_timestamp:date+'T'+bar+':00-05:00'}))
    return {generated_at_et:when,generated_at_utc:new Date(when).toISOString(),market_status:'open',constituents:stocks,sector_horizons:{}}
  }
  const day='2026-12-28'
  const one=point(day,'10:00',[100,100,100])
  const two=point(day,'10:30',[110,97,100])
  const matched=briefingSnapshot(two,one)
  const report=s=>updateReport(compareUpdates(s,false))
  assert.equal(report(one).available,false)
  const r=report(matched)
  assert.equal(r.matched,3)
  assert.deepEqual([r.advancing,r.declining,r.unchanged],[1,1,1])
  assert.deepEqual(r.stocks.map(v=>v.changePercent),[10,-3,0])
  assert.deepEqual(report(briefingSnapshot(two,matched)),r)
  assert.deepEqual(report(briefingSnapshot(two,two,references(matched))),r)
  assert.equal(report(briefingSnapshot(point(day,'10:31',[110,97,100],'10:30'),matched)).matched,3)
  assert.equal(report(briefingSnapshot(point('2026-12-29','10:30',[101]),matched)).available,false)
  const three=point(day,'11:00',[111,96,99])
  three.constituents[0].price_timestamp=two.constituents[0].price_timestamp
  const rolled=report(briefingSnapshot(three,matched))
  assert.equal(rolled.stale,1)
  assert.equal(rolled.matched,2)
  assert.equal(rolled.from,two.generated_at_et)
  const close=point(day,'16:05',[110,101,100],'00:00')
  close.market_status='closed'
  const last=report(briefingSnapshot(close,matched))
  assert.equal(last.from,two.generated_at_et)
  assert.equal(last.matched,3)
  assert.equal(last.stocks[0].quoteDate,day)
  assert.equal(last.stocks[0].quoteTime,null)
  const pm=clock=>({...two,premarket:{updated_at_et:day+'T'+clock+':00-05:00',
    constituents:[{ticker:'T1',price:110,previous_close:100,change_pct:10,bar_start_et:day+'T'+clock+':00-05:00'}]}})
  assert.equal(updateReport(compareUpdates(briefingSnapshot(pm('08:30'),pm('08:00')),true)).unchanged,1)
})

import assert from 'node:assert/strict'
import {before,after,test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {updateReport} from '../market-reader/agent-data.mjs'

let vite,HeatmapBoard,compareUpdates,chartMoves,overviewData
before(async()=>{
  vite=await createServer({root:fileURLToPath(new URL('../../',import.meta.url)),configFile:false,
    logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
  HeatmapBoard=(await vite.ssrLoadModule('/src/components/market/HeatmapBoard.tsx')).default
  ;({compareUpdates,chartMoves}=await vite.ssrLoadModule('/src/components/market/updateData.ts'))
  ;({overviewData}=await vite.ssrLoadModule('/src/components/market/overviewData.ts'))
})
after(()=>vite?.close())

const at='2026-12-31T10:30:00-05:00'
const snapshot=(n=498)=>({
  generated_at_et:at,generated_at_utc:new Date(at).toISOString(),market_status:'open',
  coverage:{expected:503},benchmarks:[],sector_horizons:{},source:'Test',
  constituents:Array.from({length:n},(_,i)=>{
    const change_pct=i<52?(i+1)/10:-(i+1)/100
    return {ticker:'TEST'+i,company:'Example '+i,sector:i%2?'Energy':'Financials',
      price:100+change_pct,previous_close:100,change_pct,price_timestamp:'2026-12-31T10:25:00-05:00'}
  })
})
const render=snapshot=>renderToStaticMarkup(createElement(HeatmapBoard,{snapshot}))
  .split('id="since-update"')[1].split('</section>')[0]
const count=(s,k)=>s.split(k).length-1
const previous=(ticker,price,bar='2026-12-31T09:55:00-05:00')=>({
  updated_at_et:'2026-12-31T10:00:00-05:00',quotes:[{ticker,price,bar}]
})

test('first visit shows every stock and ranks ten absolute moves against the close',()=>{
  const feed=snapshot(),html=render(feed)
  assert.ok(html.includes('Since the previous close'))
  assert.ok(html.includes('10:30 AM ET'))
  assert.equal(count(html,'data-stock='),498)
  assert.equal(count(html,'data-leader='),10)
  assert.equal(count(html,'data-rank='),10)
  assert.ok(html.includes('data-leader="TEST51"'))
  assert.match(html,/See 52 up since the previous close/)
  assert.match(html,/See 446 down since the previous close/)
  assert.match(html,/See 0 flat since the previous close/)
  assert.match(html,/regular-since-close/)
  assert.doesNotMatch(html,/since the last update|up-story|Invalid Date|\bNaN\b/i)
  assert.equal(updateReport(compareUpdates(feed,false)).available,false)
})

test('repeated or unmatched bars keep the previous-close chart. No stale bar counts as flat',()=>{
  const feed=snapshot(3)
  feed.constituents[1].price=100
  feed.constituents[1].change_pct=0
  feed.constituents[2].price=Infinity
  for(const ref of [previous('MISSING',100),previous('TEST0',100,feed.constituents[0].price_timestamp)]){
    const html=render({...feed,previous_update:ref})
    assert.equal(count(html,'data-stock='),2)
    assert.match(html,/See 1 flat since the previous close/)
    assert.match(html,/See 1 up since the previous close/)
    assert.doesNotMatch(html,/TEST2"/)
  }
})

test('only paired stocks contribute to intraday moves, including when a sector has no pairs',()=>{
  const feed={...snapshot(3),previous_update:previous('TEST0',110)}
  const html=render(feed)
  assert.equal(count(html,'data-stock='),1)
  assert.match(html,/Since the last update/)
  assert.match(html,/See 1 down since the last update/)
  assert.match(html,/regular-since-update/)
  const all=overviewData(feed,false).stocks, match=compareUpdates(feed,false)
  const sector=chartMoves(all.filter(q=>q.sector==='Energy'),match)
  assert.equal(sector.comparison,undefined)
  assert.equal(sector.list[0].prior,100)
  assert.equal(sector.list[0].delta,0.2)
})

test('premarket uses the premarket quote and a separate previous close',()=>{
  const feed=snapshot(2)
  feed.premarket={updated_at_et:'2026-12-31T08:30:00-05:00',
    constituents:[{...feed.constituents[0],price:99,previous_close:110,change_pct:-10,
      bar_start_et:'2026-12-31T08:25:00-05:00'}]}
  const view=overviewData(feed,true)
  const {list,comparison}=chartMoves(view.stocks,compareUpdates(feed,true))
  assert.equal(comparison,undefined)
  assert.deepEqual(list.map(s=>[s.prior,s.price,s.delta]),[[110,99,-10]])
  assert.equal(chartMoves([]).list.length,0)
})

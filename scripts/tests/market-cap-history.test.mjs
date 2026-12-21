import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { csvParse } from 'd3'
import { toCsv } from '../../src/research/market-cap-towers/csvExport.ts'
import { subscribeForCsv, subscribed } from '../../src/research/market-cap-towers/csvSignup.ts'
import { measure, seriesFor, validateSeries } from '../generate-market-cap-history.mjs'
import { marketCapCover } from '../market-cap-covers.ts'
import { baseline, snapshots } from '../../src/research/market-cap-towers/snapshots.ts'

const { records, cutoff } = JSON.parse(readFileSync(new URL('../../src/research/market-cap-towers/history.json',import.meta.url)))
const days = (a,b) => (Date.parse(b)-Date.parse(a))/86400000

test('window resets, equal highs use the last peak, and recovery includes later follow-up', () => {
  const rows = [500,100,125,125,50,80,25,125,160].map((v,i) => ['2020-01-0'+(i+1),v])
  const w = measure(rows,'2020-01-02','2020-01-06')
  assert.equal(w.gain,-20)
  assert.equal(w.drawdown,-60)
  assert.equal(w.peak,'2020-01-04')
  assert.equal(w.trough,'2020-01-05')
  assert.equal(w.recovered,'2020-01-08')
  assert.equal(w.recoveryDays,3)
  assert.equal(w.underwaterDays,4)
  assert.equal(Math.min(...w.recovery.map(p=>p[1])),-80)
  assert.equal(measure(rows.slice(0,7),w.start,w.end).recovered,null)
  assert.throws(()=>measure(rows,'2019-12-29',w.end))
  assert.throws(()=>validateSeries('X',rows.slice(1),rows))
  assert.throws(()=>validateSeries('X',[[rows[0][0],null]],rows.slice(0,1)))
})

test('every ranking matches its source, with index and missing histories kept separate',()=>{
  assert.equal(records.length,121)
  for (const s of [baseline,...snapshots]) {
    const rows = records.filter(r=>r.year===s.year)
    assert.equal(rows.length,11)
    assert.equal(rows[0].symbol,'DJIA')
    assert.ok(rows[0].before)
    assert.deepEqual(rows.slice(1).map(r=>[r.name,r.cap]),s.companies)
    for (let i=1;i<rows.length;i++) {
      const row=rows[i]
      assert.equal(row.rank,i)
      assert.equal(row.symbol,seriesFor(row.year,row.name))
      if (!row.symbol) assert.deepEqual([row.before,row.after],[null,null])
      if (row.year===2026) assert.equal(row.after,null)
    }
  }
  assert.equal(records.filter(r=>r.rank && r.before && r.after).length,41)
  assert.equal(records.filter(r=>r.rank && r.year===2026 && r.before).length,8)
  assert.equal(seriesFor(1989,'AT&T'),null)
  assert.equal(seriesFor(2009,'AT&T'),'T')
})

test('each five-year chart retains its daily maximum drawdown and recovery endpoints',()=>{
  let windows=0
  for(const r of records) {
    if(r.after) assert.equal(r.before.end,r.after.start)
    for(const w of [r.before,r.after].filter(Boolean)) {
      windows++
      assert.ok(days(w.start,w.end)>=1822 && days(w.start,w.end)<=1830)
      assert.ok(w.sessions>1200 && w.sessions<1600)
      assert.ok(w.start<=w.peak && w.peak<w.trough && w.trough<=w.end)
      assert.deepEqual(w.points[0],[w.start,0,0])
      assert.equal(w.points.at(-1)[1],w.gain)
      assert.equal(w.points.at(-1)[0],w.end)
      assert.equal(Math.min(...w.points.map(p=>p[2])),w.drawdown)
      assert.deepEqual(w.recovery[0],[w.trough,w.drawdown])
      if(w.recovered) {
        assert.ok(w.recovered<=cutoff && w.recovered>w.trough)
        assert.equal(w.recovery.at(-1)[0],w.recovered)
        assert.ok(w.recovery.at(-1)[1]>=0)
        assert.equal(w.recoveryDays,days(w.trough,w.recovered))
        assert.equal(w.underwaterDays,w.declineDays+w.recoveryDays)
      }
    }
  }
  assert.equal(windows,111)
  const cisco = records.find(r=>r.symbol==='CSCO')
  assert.equal(cisco.after.drawdown,-89.26)
  assert.equal(cisco.after.recovered,'2021-08-24')
  assert.equal(cisco.after.recoveryDays,6895)
  const csv=toCsv(records,cutoff)
  assert.equal(csv.trim().split('\n').length,122)
  assert.match(csv,/"Cisco Systems".*"6895"/)
})

test('all 11 ranking CSVs reproduce the complete download, including missing data and the Dow',()=>{
  const combined = csvParse(toCsv(records,cutoff))
  const years = [baseline,...snapshots].flatMap(({year})=>{
    const rows = csvParse(toCsv(records.filter(r=>r.year===year),cutoff))
    assert.equal(rows.length,11)
    assert.equal(rows[0].Series,'DJIA')
    assert.ok(rows.every(r=>Number(r['Ranking year'])===year))
    assert.ok(rows.slice(1).every(r=>Number(r['Market cap USD'])>0))
    return rows
  })
  assert.deepEqual(years,[...combined])
  assert.equal(combined[1]['Market cap USD'],'2940000000')
  for (const [i,row] of combined.entries()) {
    const {before,after,name} = records[i]
    assert.equal(row.Name,name)
    for (const [side,w] of [['Before',before],['After',after]]) {
      assert.equal(row[side+' gain (%)'],String(w?.gain ?? ''))
      assert.equal(row[side+' drawdown (%)'],String(w?.drawdown ?? ''))
      assert.equal(row[side+' recoveryDays'],String(w?.recoveryDays ?? ''))
    }
  }
})

test('CSV access requires Kit acceptance, without storing addresses or accepting a dismissed popup',async t=>{
  const storage = new Map([['tni-newsletter-pause-until',String(Date.now()+3600000)]])
  const prior = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v),
  }})
  t.after(()=>{
    if (prior) Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  let status=200, body={}
  const host='https://example.test/article/'
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify(body),{status}))
  const send=()=>subscribeForCsv(' reader@example.test ',host,new AbortController().signal)
  assert.equal(subscribed(),false)
  for(const code of [400,422,429,503,200]) {
    status=code
    assert.equal((await send()).state,'error')
    assert.equal(subscribed(),false)
  }
  body={status:'quarantined',url:'https://app.kit.com/confirm'}
  assert.equal((await send()).state,'verify')
  body={status:'success',consent:{enabled:true,url:'https://kit.com.example.test'}}
  assert.equal((await send()).state,'error')
  body.consent.url='https://app.kit.com/verify'
  assert.equal((await send()).state,'verify')
  assert.equal(subscribed(),false)
  body={status:'success'}
  const cancelled=new AbortController()
  cancelled.abort()
  assert.equal((await subscribeForCsv('reader@example.test',host,cancelled.signal)).state,'error')
  assert.equal(subscribed(),false)
  assert.equal((await send()).state,'accepted')
  assert.equal(subscribed(),true)
  assert.ok([...storage.values()].every(s=>Number.isFinite(Number(s))))
  const [url,request]=fetch.mock.calls.at(-1).arguments
  assert.equal(url,'https://app.kit.com/forms/10046716/subscriptions')
  assert.deepEqual([...request.body],[['email_address','reader@example.test'],['host',host]])
})

test('research and sharing images plot the same 18 companies with the correct publication metadata',async()=>{
  const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try {
    const history=await vite.ssrLoadModule('/src/research/market-cap-towers/history.ts')
    const {marketCapPublication:article}=await vite.ssrLoadModule('/src/research/market-cap-towers/publication.ts')
    const {getPublicationImage, getPublicationImageAlt}=await vite.ssrLoadModule('/src/research/publication.ts')
    assert.equal(getPublicationImage(article.path,article.slug),article.image)
    assert.equal(article.image,article.socialImage)
    assert.equal(getPublicationImageAlt(article.path,article.image),article.socialImageAlt)
    const png=readFileSync(new URL('../../public'+article.image,import.meta.url))
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630])
    const svg=marketCapCover(history)
    assert.match(svg,/6 of 8 lost money/)
    assert.match(svg,/10 of 10 gained/)
    const lines=[...svg.matchAll(/<path [^>]*d="(M[^"]+)"/g)].filter(m=>m[1].split('L').length===61)
    assert.equal(lines.length,18)
    assert.match(svg,/Buying America’s giants/)
    assert.doesNotMatch(svg,/Microsoft|MSFT|#204ad0|51\.62<|279\.44</i)
    assert.doesNotMatch(article.socialImageAlt,/Microsoft|MSFT/i)
  } finally { await vite.close() }
})

test('rendered article exposes every ranking, controls and limitations without JavaScript',async()=>{
  const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try {
    const {default:Page}=await vite.ssrLoadModule('/src/pages/MarketCapTowers.tsx')
    const html=renderToStaticMarkup(createElement(Page))
    const {marketCapPublication}=await vite.ssrLoadModule('/src/research/market-cap-towers/publication.ts')
    const title=html.match(/<h1>(.*?)<\/h1>/)?.[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ')
    assert.equal(title,marketCapPublication.title)
    const explorer=html.match(/<section class="mh-lab"[\s\S]*?<nav class="tower-tools"/)?.[0]
    assert.ok(explorer?.includes('Cisco Systems'))
    assert.equal((explorer.match(/role="slider"/g)??[]).length,2)
    assert.match(explorer,/Apr 25, 1997 · -38\.1%/)
    assert.match(explorer,/Oct 8, 2002 · -89\.3%/)
    const comparison=html.match(/<figure id="buying-americas-giants"[\s\S]*?<\/figure>/)?.[0]
    assert.ok(comparison && html.includes('href="#buying-americas-giants"'))
    assert.match(comparison,/6 of 8 lost money/)
    assert.match(comparison,/10 of 10 gained/)
    assert.equal((comparison.match(/<button type="button" class="giants-row"/g)??[]).length,18)
    assert.equal((comparison.match(/aria-pressed="true"/g)??[]).length,2)
    assert.match(comparison,/\$100 → \$51.62/)
    assert.match(comparison,/\$100 → \$279.44/)
    assert.match(comparison,/Lucent and AOL lack verified five-year histories/)
    const paths=[...comparison.matchAll(/<path d="M([^"]+)"/g)].map(m=>m[1]).filter(d=>d.includes('L'))
    assert.equal(paths.length,20)
    assert.ok(paths.every(d=>d.split('L').length===61))
    const image=readFileSync(new URL('../../public/research-media/market-cap-towers/TNI-Buying-Americas-Giants.png',import.meta.url))
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[2800,3260])
    assert.equal((html.match(/<tbody>/g)??[]).length,110)
    assert.equal((html.match(/id="returns-\d{4}"/g)??[]).length,11)
    assert.match(html,/6,895 days/)
    assert.match(html,/December 2031/)
    assert.match(html,/41 of 100/)
    assert.match(html.replaceAll('<!-- -->',''),/16 of 41 historical cases/)
    assert.equal((html.match(/class="mh-dates-list"/g)??[]).length,11)
    for (const {before,after} of records) {
      for (const w of [before,after].filter(Boolean)) {
        for (const date of [w.peak,w.trough,w.recovered].filter(Boolean)) {
          assert.ok(html.includes('dateTime="'+date+'"'),date)
        }
      }
    }
    assert.doesNotMatch(html,/href="[^"]*\.csv"/)
    assert.match(html,/Please subscribe to download/)
    assert.match(html,/Subscribe &amp; download CSV/)
    assert.equal((html.match(/data-csv=/g)??[]).length,16)
    for(const key of ['all','legacy','turnover']) assert.ok(html.includes('data-csv="'+key+'"'))
    assert.match(html,/Download all data \(CSV\)/)
    for (const {year} of [baseline,...snapshots]) {
      assert.ok(html.includes('data-csv="'+year+'"'))
    }
    assert.match(html,/Recovered after year 5/)
    assert.match(html,/id="history-1999-3"/)
  } finally {
    await vite.close()
  }
})

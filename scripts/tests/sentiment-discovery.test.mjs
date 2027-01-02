import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { installReading, readingCard } from '../market-reader/sentiment-reading.mjs'
import {marketReading,marketSnapshot,quoteDue,refreshQuotes,storedMarket,marketFeed,newerMarket} from '../../public/stock-market-today/market-sentiment/market-reading.js'
import { studyEvidence } from '../market-reader/sentiment-evidence.mjs'
import { reviewedOutlook } from '../market-reader/agent-data.mjs'
import {liveCard,liveCoreFeed,backupCoreFeed,fetchCore} from '../../public/stock-market-today/market-sentiment/core-reading.js'

test('Core uses the read-only market API with a separate public fallback',async t=>{
  const seen=[]
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(opts.credentials,'omit')
    assert.equal(opts.redirect,'error')
    seen.push(url)
    return new Response('{}',{status:url===liveCoreFeed?503:200})
  })
  await assert.rejects(fetchCore(),/unavailable/)
  assert.deepEqual(await fetchCore(undefined,backupCoreFeed),{})
  await assert.rejects(fetchCore(undefined,'https://example.com'),/Unknown/)
  assert.deepEqual(seen,['https://quant-ai-agent.onrender.com/market/core',
    'https://raw.githubusercontent.com/khondkar/tradingninvestment-web/tni-core-feed/latest.json'])
})

test('live estimates accept a new observation at the same value and expire without changing its time',()=>{
  const base={core:1.25,observedAt:'2026-12-31T13:10:00-05:00',session:'intraday',
    refreshDueAt:'2026-12-31T14:15:00-05:00',weekEnding:'2027-01-06',
    previous:{core:1.25,observedAt:'2026-12-31T12:40:00-05:00'}}
  const now=new Date('2026-12-31T13:40:00-05:00')
  assert.equal(new URL(liveCoreFeed).protocol,'https:')
  assert.match(liveCard(base,now),/Unchanged/)
  assert.match(liveCard(base,new Date(base.refreshDueAt)),/Update overdue/)
  for(const invalid of [{extra:true},{previous:null},{previous:{...base.previous,extra:true}},
    {refreshDueAt:null},{session:'close'},{core:'1'},{core:100.1},
    {observedAt:'2026-12-31T13:45:00-05:00'},{weekEnding:'2026-12-30'},
    {observedAt:base.previous.observedAt}])assert.throws(()=>liveCard({...base,...invalid},now))
  const early={core:0,observedAt:'2026-12-24T13:00:00-05:00',session:'close',
    refreshDueAt:'2026-12-28T10:15:00-05:00',weekEnding:'2026-12-30',
    previous:{core:-1,observedAt:'2026-12-24T12:45:00-05:00'}}
  assert.match(liveCard(early,new Date('2026-12-24T13:35:00-05:00')),/Closing estimate/)
})

test('a reviewed intraday reading compares only with the published close and expires on the next edition',()=>{
  const close={readingType:'close',outlook:{observedAt:'2026-12-30T16:00:00-05:00',
    estimatedBullMinusBearPoints:3.28,votingEnds:'2026-12-30'}}
  const reading={observedAt:'2026-12-31T12:15:00-05:00',core:-0.89,session:'intraday',
    weekEnding:'2027-01-06',refreshDueAt:'2026-12-31T13:15:00-05:00'}
  const now=new Date('2026-12-31T12:45:00-05:00')
  const current=reviewedOutlook(close,reading,now)
  assert.equal(close.outlook.estimatedBullMinusBearPoints,3.28)
  assert.equal(current.readingType,'intraday')
  assert.equal(current.refreshDueAt,reading.refreshDueAt)
  assert.deepEqual(current.outlook,{observedAt:reading.observedAt,estimatedBullMinusBearPoints:-0.89,votingEnds:'2027-01-06'})
  assert.deepEqual(current.outlookChange,{previousObservedAt:close.outlook.observedAt,previousEstimatePoints:3.28,changePoints:-4.17})
  const next={outlook:{observedAt:'2026-12-31T16:00:00-05:00',estimatedBullMinusBearPoints:1}}
  assert.equal(reviewedOutlook(next,reading,new Date(next.outlook.observedAt)),next)
  assert.equal(reviewedOutlook(close,null,now),close)
  for(const invalid of [{previous:{}},{core:101},{session:'close'},{weekEnding:'2026-12-30'},
    {observedAt:'2026-12-31T13:00:00-05:00'},{refreshDueAt:null},{refreshDueAt:reading.observedAt}])
    assert.throws(()=>reviewedOutlook(close,{...reading,...invalid},now))
})

const root=fileURLToPath(new URL('../../', import.meta.url))
const route='stock-market-today/market-sentiment'
function fixture(t) {
  const dist=mkdtempSync(path.join(tmpdir(),'tni-sentiment-'))
  t.after(()=>rmSync(dist,{recursive:true,force:true}))
  const dir=path.join(dist,route)
  mkdirSync(dir,{recursive:true})
  for(const name of ['index.html','sentiment-results.csv','report-2026-12-23.js']){
    copyFileSync(path.join(root,'public',route,name),path.join(dir,name))
  }
  return {dist,dir}
}

test('the static document, schema and citation figures agree without running page scripts',t=>{
  const {dist,dir}=fixture(t)
  const read=name=>readFileSync(path.join(dir,name),'utf8')
  const now=new Date()
  installReading(root,dist,now)
  const html=read('index.html')
  installReading(root,dist,now)
  assert.equal(read('index.html'),html)
  assert.equal(html.match(/id="study-data"/g).length,1)
  const panel=html.match(/<details id="marketCard"[\s\S]*?<\/details>/)[0]
  assert.equal(panel.match(/<time\b/g).length,1)
  assert.equal(panel.match(/class="breadth-bar"/g).length,1)
  assert.doesNotMatch(panel,/class="(?:market-counts|gauge)"/)
  assert.match(panel,/class="market-quotes"/)
  assert.match(panel,/id="market-tools"/)
  assert.match(html,/<title>[^<]*AAII[^<]*CNN Fear &amp; Greed Index/)
  assert.match(html,/AAII Investor Sentiment Survey/)
  const data=JSON.parse(read('sentiment-summary.json'))
  const {archive,followUp}=data.surveyValidation
  assert.deepEqual([archive.core.correct,archive.repeatPrevious.correct,archive.decisive],[335,425,527])
  assert.deepEqual([archive.core.meanAbsoluteErrorPoints,archive.repeatPrevious.meanAbsoluteErrorPoints],[13.07,8.61])
  assert.deepEqual([followUp.core.correct,followUp.repeatPrevious.correct,followUp.decisive],[7,14,21])
  assert.equal(html.match(/id="survey-review"/g).length,1)
  assert.ok(html.includes('335 of 527 (63.6%)')&&html.includes('425 of 527 (80.6%)'))
  assert.deepEqual(Object.keys(data.outlook).sort(),['estimatedBullMinusBearPoints','observedAt','votingEnds'])
  const core=JSON.parse(readFileSync(path.join(root,'src/data/market-today/core-reading.json'),'utf8'))
  assert.equal(data.outlook.observedAt,core.observedAt)
  assert.equal(data.refreshDueAt,core.refreshDueAt??null)
  if(core.previous){
    assert.equal(data.outlookChange.previousObservedAt,core.previous.observedAt)
    assert.equal(data.outlookChange.changePoints,Number((core.core-core.previous.core).toFixed(2)))
    assert.ok(html.includes('datetime="'+core.previous.observedAt+'"'))
  }
  const b=data.breadth
  assert.equal(b.quoted,b.advancing+b.declining+b.flat)
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph']
  const article=graph.find(node=>node['@type']==='Article')
  const revision=html.match(/data-tni-revision="([\d-]+)"/)[1]
  assert.equal(Date.parse(article.dateModified),Math.max(Date.parse(b.observedAt),Date.parse(data.outlook.observedAt),Date.parse(revision)))
  const dataset=graph.find(node=>node['@type']==='Dataset'&&node.url?.endsWith('#sentiment-results'))
  assert.deepEqual(dataset.distribution.map(d=>d.encodingFormat),['text/csv','application/json'])
  const overall=data.study.overall
  const bearish=data.study.bearishSignals
  assert.equal(bearish.url,data.url+'#bearish-signals')
  assert.equal(html.match(/id="bearish-signals"/g).length,1)
  const disclosure=html.split('<!-- bearish:start -->')[1].split('<!-- bearish:end -->')[0]
  assert.match(disclosure,/^<details id="bearish-study" class="research-item">\s*<summary>Bearish signals · What happened six months later\?<\/summary>\s*<section id="bearish-signals"/)
  assert.match(disclosure,/<\/section>\s*<\/details>$/)
  assert.match(html,/<!-- bearish:end -->\s*<!-- scores:start -->\s*<details id="market-experiment"[^>]*><summary>Longer comparison · TNI vs\. AAII over 527 weeks/)
  assert.match(html,/href="#bearish-signals"/)
  assert.deepEqual(bearish.all,{weeks:224,higher:170,lower:54})
  assert.deepEqual(bearish.signals.map(s=>[s.weeks,s.higher]),[[33,22],[116,81],[120,90]])
  assert.deepEqual(bearish.agreement,{weeks:32,higher:21,lower:11})
  assert.deepEqual(bearish.byReportYear.map(s=>[s.year,s.higher,s.lower]),[['2022',11,11],['2023',4,0],['2025',6,0]])
  const weeks=read('bearish-signals.csv').trim().split(/\r?\n/).slice(1)
  assert.equal(new Set(weeks.map(r=>r.split(',')[0])).size,224)
  const agreements=read('all-three-bearish.csv').trim().split(/\r?\n/).slice(1)
  assert.equal(agreements.length,32)
  assert.deepEqual(agreements,weeks.filter(r=>r.includes(',Down,Down,Down,')))
  for(const mode of ['wide','mobile']){
    const svg=html.split('id="bearish-'+mode+'"')[1].split('</svg>')[0]
    const groups=Array.from(svg.matchAll(/<g data-(?:weeks|series)="[^"]+">([\s\S]+?)<\/g>/g))
    assert.deepEqual(groups.map(g=>[g[1].match(/<circle /g).length,g[1].match(/<circle [^>]*fill="#007563"/g).length]),
      [[33,22],[116,81],[120,90],[32,21]])
  }
  assert.equal(overall.url,data.url+'?horizon=overall#sentiment-results')
  assert.equal(data.study.windows.length,4)
  for(const metric of ['trials','tni','aaii','cnnRule','alwaysUp']){
    assert.equal(overall[metric],data.study.windows.reduce((sum,row)=>sum+row[metric],0))
  }
  assert.ok(html.includes('TNI Core got '+overall.tni+' right ('+(100*overall.tni/overall.trials).toFixed(1)+'%)'))
  assert.ok(html.includes('('+b.advancing+' up − '+b.declining+' down) ÷ '+b.quoted+' quoted stocks'))
  assert.equal(html.match(/id="breadth-calculation"/g).length,1)
  assert.match(html,/<meta name="robots" content="index,follow,[^"]*max-snippet:-1/)
  const rows=Array.from(html.matchAll(/<tr id="aaii-([^"]+)"><th scope="row">([^<]+)<\/th>/g))
  const reportJs=readFileSync(path.join(root,'public',route,'report-2026-12-23.js'),'utf8')
  const {surveys}=JSON.parse(reportJs.slice(reportJs.indexOf('{"cards"'),reportJs.lastIndexOf('}')+1))
  assert.equal(rows.length,surveys.length)
  assert.deepEqual(rows.map(r=>r[1]).sort(),surveys.map(row=>row.week).sort())
  assert.ok(rows.every(r=>r[1]===r[2]))
  for(const row of data.study.windows) {
    assert.equal(row.trials,224)
    assert.ok(html.includes('<tr id="correct-'+row.key+'">'))
    assert.equal(html.split('href="?horizon='+row.key+'#sentiment-results"').length-1,2)
    assert.ok(html.includes('href="?horizon='+row.key+'#sentiment-results"'))
    assert.ok(html.includes([row.tni,row.aaii,row.cnnRule,row.alwaysUp].map(n=>'<td>'+n+'</td>').join('')))
  }
})
test('a stale rendered chart cannot silently disagree with the published CSV',t=>{
  const {dir}=fixture(t)
  const html=readFileSync(path.join(dir,'index.html'),'utf8')
  assert.throws(()=>studyEvidence(dir,html.replace('data-up="','data-up="0,'),{},{}),/chart mismatch/)
})

test('the outlook shows a single dated estimate with an accurate marker on both sides of zero',()=>{
  const now=new Date('2026-12-28T17:00:00Z')
  const reading={observedAt:'2026-12-28T10:05:00-05:00',weekEnding:'2026-12-30',session:'intraday'}
  for(const core of [-100,-23.5,0,7.67,100]){
    const html=readingCard({...reading,core},now)
    assert.match(html,/<details class="outlook-guide">/)
    assert.equal(html.match(/<time /g).length,1)
    assert.ok(html.includes(core===0?'Bulls and bears are tied':core<0?'Bears lead by':'Bulls lead by'))
    const x=Number(html.match(/<circle cx="([\d.]+)"/)[1])
    assert.equal(Math.sign(x-205),Math.sign(core))
    assert.ok(html.includes('>+'+(Math.abs(core)>50?'100':'50')+'</text>'))
  }
})

const current={core:2.88,session:'intraday',observedAt:'2026-12-30T15:20:00-05:00',
  weekEnding:'2026-12-30',refreshDueAt:'2026-12-30T16:15:00-05:00',
  previous:{observedAt:'2026-12-28T10:05:00-05:00',core:7.67}}
test('show the observation and prior observation, independent of build or fetch time',()=>{
  const html=readingCard(current,new Date('2026-12-30T20:42Z'))
  assert.match(html,/Intraday estimate/)
  assert.match(html,/Dec 30, 2026 · 3:20 PM ET/)
  assert.match(html,/−4.79 pts<.*from [+]7.67 pts/)
  assert.match(html,/Dec 28, 2026 · 10:05 AM ET/)
  assert.match(html,/Bulls lead by <span>2.88 points/)
  assert.match(readingCard(current,new Date(current.refreshDueAt)),/Update overdue/)
  assert.match(readingCard({...current,refreshDueAt:undefined},new Date('2026-12-30T20:42Z')),/Update overdue/)
  assert.match(readingCard({...current,core:7.67},new Date('2026-12-30T20:42Z')),/Unchanged/)
})
test('retain a closing observation through a holiday, then flag overdue',()=>{
  const end={session:'close',core:-1.35,observedAt:'2026-12-24T13:00:00-05:00',
    weekEnding:'2026-12-30',refreshDueAt:'2026-12-28T10:15:00-05:00'}
  assert.match(readingCard(end,new Date('2026-12-27T20:00Z')),/Closing estimate/)
  assert.match(readingCard(end,new Date('2026-12-28T15:15Z')),/Update overdue/)
})
test('reject invalid clocks, score precision, future data and reversed comparisons',()=>{
  const now=new Date('2026-12-30T21:00Z')
  for(const data of [{previous:{core:5,observedAt:current.observedAt}},
    {previous:{...current.previous,core:NaN}},{refreshDueAt:current.observedAt},
    {refreshDueAt:'2026-12-31T10:10:00-05:00'},{observedAt:'2026-12-30T15:20:00-04:00'},
    {observedAt:'2026-12-30T16:01:00-05:00'},{core:2.888},{weekEnding:'2027-01-06'}]){
    assert.throws(()=>readingCard({...current,...data},now))
  }
})

test('half-hour quote refresh respects Eastern boundaries, DST, and a verified early close',()=>{
  const first={phase:'Intraday',stamp:'2026-12-30T15:01:05.000Z'}
  assert.equal(quoteDue(first,new Date('2026-12-30T15:29:59Z')),false)
  assert.equal(quoteDue(first,new Date('2026-12-30T15:31:10Z')),true)
  assert.equal(quoteDue(first,new Date('2026-12-30T15:36:00Z')),true)
  assert.equal(quoteDue(first,new Date('2027-01-02T15:36:00Z')),false)
  const early={phase:'Close',stamp:'2026-12-24T18:01:09.000Z'}
  assert.equal(quoteDue(early,new Date('2026-12-24T19:02:00Z')),false)
  assert.equal(quoteDue(early,new Date('2027-06-15T13:29:00Z')),false)
  assert.equal(quoteDue(early,new Date('2027-06-15T13:31:00Z')),true)
  const slot={phase:'Intraday',stamp:'2026-12-31T16:01:29.961Z'}
  assert.equal(quoteDue(slot,new Date('2026-12-31T16:29:59Z')),false)
  assert.equal(quoteDue(slot,new Date('2026-12-31T16:30:45Z')),true)
  assert.equal(quoteDue(slot,new Date('2026-12-31T16:32:00Z')),true)
  assert.equal(quoteDue({...slot,stamp:'2026-12-31T21:00:02Z'},new Date('2026-12-31T21:01:00Z')),true)
})

test('the verified backup survives a failed host, a late response or an invalid new batch',async()=>{
  const saved=JSON.parse(readFileSync(path.join(root,'src/data/market-today/session-quote.json'),'utf8'))
  const batch=marketSnapshot(saved)
  const document={id:'market-sentiment',version:1,benchmarkPrices:saved.benchmarks,
    breadth:{observedAt:saved.stamp,session:saved.phase,advancing:saved.up,declining:saved.down,
      flat:saved.flat,quoted:saved.n,expected:saved.expected}}
  assert.deepEqual(storedMarket(document),batch)
  assert.equal(batch.n,batch.up+batch.flat+batch.down)
  const prior=marketSnapshot({...saved,stamp:'2026-12-30T21:01:00.000Z',phase:'Close'})
  const seen=[]
  const request=async(url,options)=>{
    assert.equal(options.cache,'no-store')
    if(url===marketFeed)throw Error('offline')
    return {ok:true,json:async()=>document}
  }
  assert.deepEqual(await refreshQuotes(prior,r=>seen.push(r),request),batch)
  assert.deepEqual(seen,[batch])
  const late={...batch,stamp:new Date(Date.parse(saved.stamp)+1800000).toISOString()}
  assert.equal(await refreshQuotes(late,r=>seen.push(r),request),late)
  assert.equal(newerMarket({...batch,phase:'Close'},late),false)
  document.breadth.advancing++
  assert.equal(await refreshQuotes(prior,r=>seen.push(r),request),prior)
  assert.deepEqual(seen,[batch])
})

test('a delayed same-origin copy never overwrites a newer live response',async()=>{
  const feed=JSON.parse(readFileSync(path.join(root,'src/data/market-today/briefing.json'),'utf8'))
  const live=marketReading(feed)
  const earlier=ms=>new Date(Date.parse(live.stamp)-ms).toISOString()
  const prior={...live,stamp:earlier(3600000),phase:'Intraday'}
  const seen=[]
  const request=async url=>{
    if(url===marketFeed)return {ok:true,json:async()=>feed}
    await new Promise(resolve=>setTimeout(resolve,5))
    return {ok:true,json:async()=>({id:'market-sentiment',version:1,benchmarkPrices:live.benchmarks,
      breadth:{observedAt:earlier(1800000),session:'Intraday',advancing:live.up,flat:live.flat,
        declining:live.down,quoted:live.n,expected:live.expected}})}
  }
  assert.deepEqual(await refreshQuotes(prior,r=>seen.push(r),request),live)
  assert.deepEqual(seen,[live])
})
test('market prices and returns are from a single validated batch',()=>{
  const feed=JSON.parse(readFileSync(path.join(root,'src/data/market-today/briefing.json'),'utf8'))
  const report=marketReading(feed)
  const q=feed.benchmarks.find(b=>b.symbol==='SPY')
  assert.equal(report.benchmarks[0]?.price??null,q?.available?q.price:null)
  if(q?.available){
    assert.equal(report.quotes[0],Number(((q.price-q.previous_close)*100/q.previous_close).toFixed(4)))
    q.change_pct+=2
    assert.throws(()=>marketReading(feed),/benchmark/)
    q.available=false
    assert.equal(marketReading(feed).quotes[0],null)
  }
  const close=JSON.parse(readFileSync(path.join(root,'src/data/market-today/core-market.json'),'utf8'))
  assert.equal(marketSnapshot(close).phase,'Close')
  assert.throws(()=>marketSnapshot({...close,up:close.up+1}))
})
test('the closing edition stays dated when another quote batch arrives',t=>{
  const {dist,dir}=fixture(t)
  const raw=()=>readFileSync(path.join(dir,'index.html'),'utf8')
  const copy=path.join(dist,'src/data/market-today')
  mkdirSync(copy,{recursive:true})
  for(const name of ['core-reading.json','core-market.json','briefing.json']){
    copyFileSync(path.join(root,'src/data/market-today',name),path.join(copy,name))
  }
  const saved=JSON.parse(readFileSync(path.join(copy,'core-market.json'),'utf8'))
  const clock=new Date(Date.parse(saved.stamp)+60_000)
  installReading(dist,dist,clock)
  const html=raw()
  const citation=()=>readFileSync(path.join(dir,'sentiment-summary.json'),'utf8')
  const summary=citation()
  const file=path.join(copy,'briefing.json')
  const feed=JSON.parse(readFileSync(file,'utf8'))
  // Another quote batch on the same trading date must not rewrite the cited close.
  const later=new Date(Date.parse(feed.generated_at_et)+120_000)
  feed.generated_at_utc=later.toISOString()
  const offset=feed.generated_at_et.slice(-6)
  const local=new Date(+later-Number(offset.slice(1,3))*3600000)
  feed.generated_at_et=local.toISOString().slice(0,-1)+offset
  const spy=feed.benchmarks.find(q=>q.symbol==='SPY')
  if(spy?.available){
    spy.price+=1
    spy.change=spy.price-spy.previous_close
    spy.change_pct=100*spy.change/spy.previous_close
  }
  writeFileSync(file,JSON.stringify(feed))
  installReading(dist,dist,new Date(+clock+5*86400000))
  assert.equal(citation(),summary)
  assert.equal(raw(),html)
  assert.ok(html.includes('data-tni-revision='))
  assert.ok(html.includes('Latest market data'))
})

import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite=await createServer({
  appType:'custom', logLevel:'error',
  server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true},
})
after(()=>vite.close())
const {performancePeriods,priceReturn}=await vite.ssrLoadModule('/src/pages/scannerReturns.ts')
const {pricePath,chartOptions}=await vite.ssrLoadModule('/src/pages/etfChartData.ts')
const {filters,dailyFunds,universe,matches,toCsv,session}=await vite.ssrLoadModule('/src/pages/scannerUniverse.ts')
test('All directory entries have dated row charts, individual paths and aligned comparisons',()=>{
  assert.equal(universe.length,272)
  for(const f of universe){
    const symbol=f.ticker
    const single=chartOptions([symbol])
    assert.deepEqual(single.available,[symbol])
    const month=single.ranges.find(r=>r.name==='1M')
    assert.ok(month,symbol+' 1M')
    const rows=pricePath([symbol],month)
    assert.equal(rows[0].date,f.preview.from,symbol)
    assert.equal(rows.at(-1).date,f.preview.to,symbol)
    assert.equal(rows.length,f.preview.values.length,symbol)
    rows.forEach((row,i)=>{
      const v=f.preview.values[i]
      assert.equal(row.values[0],v===null?null:(v/f.preview.values[0]-1)*100,symbol+' '+i)
    })
    const pair=chartOptions([symbol,symbol==='TQQQ'?'SOXL':'TQQQ'])
    assert.equal(pair.available.length,2)
    const shared=pricePath(pair.available,pair.ranges.at(-1))
    assert.ok(shared.length>1,symbol+' comparison')
    assert.deepEqual(shared[0].values,[0,0])
    assert.ok(shared.at(-1).values.every(Number.isFinite))
  }
})
test('Archives stop at actual prices and disjoint dates cannot yield a misleading shared line',()=>{
  for(const [t,date] of [['KPDD','2026-10-26'],['AMDS','2025-06-20'],['PASS','2020-10-16'],['FBYY','2026-12-11']]){
    const f=universe.find(f=>f.ticker===t)
    assert.ok(f.archive.source.startsWith('https://'))
    assert.equal(f.date,date)
    assert.equal(f.preview.to,date)
    const pair=chartOptions(['TQQQ',t])
    assert.equal(pricePath(pair.available,pair.ranges.at(-1)).at(-1).date,date)
  }
  assert.equal(chartOptions(['PASS','AMDS']).ranges.length,0)
})
test('Every daily ETF can draw a real price path and all saved rolling return endpoints match',()=>{
  for(const {ticker} of dailyFunds){
    const chart=chartOptions([ticker])
    assert.deepEqual(chart.available,[ticker])
    assert.ok(chart.ranges.some(r=>r.name==='Max'))
    for(const range of chart.ranges){
      const rows=pricePath([ticker],range)
      assert.ok(rows.length>=2,ticker)
      assert.equal(rows[0].values[0],0)
      const calculated=priceReturn(ticker,rows[0].date,rows.at(-1).date)
      if(calculated!==null)assert.ok(Math.abs(rows.at(-1).values[0]-calculated)<Math.max(.001,Math.abs(calculated)*.00001),ticker)
    }
  }
})
test('Pair chart rebases at a common close with daily points and separate calendar bars',()=>{
  const pair=['AAPD','BITI']
  const {years,yearly}=chartOptions(pair)
  const chart=pricePath(pair,years.find(r=>r.name==='2025'))
  assert.ok(chart.length>245)
  assert.deepEqual(chart[0],{date:'2024-12-31',values:[0,0]})
  assert.equal(chart.at(-1).date,'2025-12-31')
  assert.deepEqual(chart.at(-1).values.map(n=>n.toFixed(2)),['-14.09','-3.46'])
  assert.deepEqual(yearly.find(r=>r.date==='2025').values.map(n=>n.toFixed(2)),['-14.09','-3.46'])
  const mixed=chartOptions(['TQQQ','SOXL','AAPD','SNXX'])
  const overlap=pricePath(mixed.available,mixed.ranges.at(-1))
  assert.deepEqual(overlap[0].values,[0,0,0,0])
  assert.ok(overlap[0].date>='2026-01-27')
})
test('AAPD and BITI have completed years without requiring TNI profiles',()=>{
  const pair=performancePeriods(['AAPD','BITI'])
  for(const [year,expected] of [['2023',['-33.21','-66.95']],['2024',['-24.42','-63.50']],['2025',['-14.09','-3.46']]]){
    const row=pair.annual.find(r=>r.label===year)
    assert.ok(row)
    assert.deepEqual(row.values.map(v=>v.toFixed(2)),expected)
  }
  assert.ok(!pair.annual.some(r=>r.label==='2022'))
  assert.ok(pair.preferred.values.every(Number.isFinite))
  assert.equal(priceReturn('AAPD','2021-12-31','2022-12-30'),null)
  assert.equal(priceReturn('missing','2024-12-31','2025-12-31'),null)
})
test('Recent comparisons use matching dates and published completed years agree with the scanner',()=>{
  for(const t of ['TQQQ','QLD','SOXL','AMDL','TSLL','NVDL','UPRO','QQQM']){
    const source=(t==='QQQM'?'etf-':'leveraged-')+t
    const data=JSON.parse(readFileSync(new URL('../../src/performance/generated/'+source+'.json',import.meta.url),'utf8'))
    const periods=performancePeriods([t])
    for(const row of periods.annual){
      const saved=data.annualReturns.data.find(v=>v.year===Number(row.label))
      if(saved)assert.ok(Math.abs(saved.value-row.values[0])<0.01,t+' '+row.label)
    }
  }
  const mix=performancePeriods(['TQQQ','SNXX'])
  assert.ok(mix.preferred.values.every(Number.isFinite))
  assert.equal(mix.annual.find(r=>r.label==='2025').values[1],null)
})
const find=(patch)=>matches({...filters,...patch})
const study=JSON.parse(readFileSync(new URL('../../src/research/tqqq-payday/entry-study.json',import.meta.url),'utf8'))

test('The daily screen requires a signed objective and an issuer source',()=>{
  assert.equal(universe.length,new Set(universe.map(f=>f.ticker)).size)
  assert.equal(find({}).length,dailyFunds.length)
  assert.ok(dailyFunds.length>=195)
  for(const f of dailyFunds){
    assert.ok(f.target && f.issuer && f.exposure && f.source?.startsWith('https://'),f.ticker)
  }
  assert.equal(find({q:'SPXL',factor:'3',side:'Long'})[0].target,3)
  assert.equal(find({q:'SPXS',factor:'3',side:'Inverse'})[0].target,-3)
  assert.equal(find({q:'SNXX',covered:true})[0].target,2)
  assert.equal(find({q:'QQQM'}).length,0)
  assert.equal(find({pool:'all',q:'QQQM'})[0].research,'/qqqm-stock/')
  assert.equal(find({pool:'all',q:'QQQM'})[0].target,null)
})
test('Search, minimums, dates, sorting and CSV respect the same filters',()=>{
  const rows=find({q:'Nasdaq 3x',side:'Long',minVol:'100000',current:true})
  assert.ok(rows.some(f=>f.ticker==='TQQQ'))
  assert.ok(rows.every(f=>f.date===session && f.target===3 && f.volume>=100000))
  const result=find({side:'Inverse',sort:'volume',desc:true})
  for(let i=1;i<result.length;i++)assert.ok((result[i-1].volume??-1)>=(result[i].volume??-1))
  const csv=toCsv(rows)
  assert.equal(csv.split('\r\n').length,rows.length+1)
  assert.ok(csv.includes('https://tradingninvestment.com/tqqq-returns/'))
  assert.ok(csv.includes('https://www.proshares.com/'))
})
test('The HTML directory separates ETFs, other ETPs and Hong Kong products before JavaScript',async()=>{
  const {default:Scanner}=await vite.ssrLoadModule('/src/pages/LeveragedEtfScannerPage.tsx')
  const {funds}=await vite.ssrLoadModule('/src/pages/etf-directory/directory.mjs')
  const page=renderToStaticMarkup(React.createElement(Scanner))
  assert.equal(page.match(/<h1[ >]/g)?.length,1)
  for(const [id,n] of [['etf-list',1116],['etp-list',214],['hk-list',38]]){
    const section=page.split('id="'+id+'"')[1].split('</section>')[0]
    assert.equal(section.match(/<th scope="row">/g)?.length,n,id)
  }
  const additions=funds.filter(row=>row.candidate)
  assert.equal(additions.length,227)
  assert.equal(new Set(additions.map(row=>row.isin)).size,227)
  assert.equal(additions.flatMap(row=>row.lines).length,799)
  for(const f of additions){
    assert.ok(page.includes(f.isin))
    assert.equal(f.price,null)
    assert.equal(f.change,null)
    assert.equal(f.spark,'')
  }
})
test('Both ETF routes expose the original article, scanner and strategy test before hydration',async()=>{
  const {default:Scanner}=await vite.ssrLoadModule('/src/pages/LeveragedEtfScannerPage.tsx')
  const {default:Research}=await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  const {getHub}=await vite.ssrLoadModule('/src/research/discovery.ts')
  const hub=renderToStaticMarkup(React.createElement(Research,{hub:getHub('/research/etfs/leveraged/')}))
  const page=renderToStaticMarkup(React.createElement(Scanner))
  const {EntryStudy}=await vite.ssrLoadModule('/src/pages/EntryStudy.tsx')
  const studyPage=renderToStaticMarkup(React.createElement(EntryStudy,{back:()=>{}}))
  for(const html of [hub,page,studyPage]){
    assert.ok(html.includes('aria-label="Market history"'))
    for(const slug of ['100-years-dow-jones-industrial-average-djia-events-history-chart','average-stock-market-return']){
      const link='href="/'+slug+'/"'
      assert.equal(html.split(link).length,2,slug)
      if(html===page)assert.ok(html.indexOf(link)<html.indexOf('class="ed-work"'))
    }
  }
  for(const html of [hub,page]){
    assert.ok(html.includes('href="/qqq-qld-tqqq-monthly-vs-dip-vs-200-day-sma/"'))
    assert.ok(html.includes('#entry-test'))
    assert.ok(html.includes('href="/qqqm-stock/"'))
  }
  assert.ok(hub.includes('href="/research/scanners/leveraged-etf/"'))
  for(const label of ['href="/research/etfs/leveraged/"','Try it: compare TQQQ and SOXL','How to use the leveraged ETF scanner','tni-les-guide-toggle','tni-les-featured-history','100 Years of Dow Jones History','Average Stock Market Return']) assert.ok(page.includes(label),label)
})
test('The same 82 start months and controls are used in all event exclusions',()=>{
  assert.deepEqual(study.periods,['2018-12','2020','2022','2023','2025-04'])
  assert.deepEqual(study.signals,[2,13,162,80,3])
  const counts={QQQ:[6,0,0,20,5,0],QLD:[10,0,0,20,9,5],TQQQ:[14,0,5,23,13,10]}
  for(const {symbol,tests} of study.rows){
    assert.equal(tests.length,82)
    assert.equal(new Set(tests.map(t=>t.from)).size,82)
    const wins=[-1,0,1,2,3,4].map(i=>tests.filter(t=>(i===-1?t.dip:t.without[i])>Math.max(t.monthly,t.trend)).length)
    assert.deepEqual(wins,counts[symbol])
    if(symbol==='TQQQ'){
      const original=tests.filter(t=>t.dip>Math.max(t.monthly,t.trend))
      assert.ok(original.every(t=>t.first==='2018-12-24'))
      const last=tests.at(-1)
      assert.equal(last.next[0],'2020-03-13')
      assert.equal(Math.round(last.dip-last.monthly),57567)
      assert.equal(Math.round(last.without[0]-last.monthly),-22970)
    }
  }
})

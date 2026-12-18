import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { parseSessions, fallingWindows, yearEndStory, comparisonWindow } from '../../src/research/annual-returns/sqqqStudy.ts'
import { sqqqCard } from '../sqqq-card.ts'
import { portfolio } from '../refresh-sqqq.mjs'

const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8')
const csv=read('src/data/market/sqqq/daily.csv').replaceAll('\r','')
const data=JSON.parse(read('src/performance/generated/leveraged-SQQQ.json'))
const history=parseSessions(csv)
const rows=history.observations
const vite=await createServer({appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const route='/sqqq-etf/'

test('Each SQQQ annual return matches daily prices and reinvestment through the same session',()=>{
  assert.equal(rows[0].date,'2010-02-11')
  assert.equal(data.sqqq.daily.replaceAll('\r',''),csv)
  assert.equal(data.sqqq.snapshot.through,rows.at(-1).date)
  assert.equal(data.sqqq.snapshot.cpiThrough,data.sqqq.real.at(-1).date)
  assert.equal(data.benchmarkAnnualReturns.current_year.through_date,rows.at(-1).date)
  const ends=[...new Map(rows.map(p=>[p.date.slice(0,4),p])).values()]
  assert.equal(ends.length-1,data.returnMethods.length)
  for(const [i,annual] of data.returnMethods.entries()){
    assert.equal(annual.data_through,ends[i+1].date)
    for(const [column,key] of [['price_return','price'],['total_return','total']])
      assert.ok(Math.abs(100*(ends[i+1][key]/ends[i][key]-1)-annual[column])<0.000051)
  }
  for(const range of ['YTD','1Y','3Y','5Y','10Y','ALL']){
    const {anchor,funds}=comparisonWindow(history,range)
    assert.equal(funds.length,5)
    for(const f of funds)assert.ok(f.rows.every((r,i)=>r.date===anchor[i].date))
  }
  assert.throws(()=>parseSessions(csv.replace('2010-02-11,','2010-02-11,0,')),/Invalid fund/)
})

test('SQQQ loss frequencies count index declines only, using adjusted prices and trading days',()=>{
  const fixture=[{date:'A',price:10,total:10,ndx:100},{date:'B',price:9,total:11,ndx:97},
    {date:'C',price:8,total:10,ndx:96},{date:'D',price:7,total:9,ndx:96}]
  assert.equal(fallingWindows(fixture,1).share,50)
  assert.equal(fallingWindows(fixture,2).losses.length,1)
  assert.throws(()=>fallingWindows(rows,0))
  const original=rows.filter(r=>r.date<='2026-12-18')
  const expected=[[1,1880,40],[5,1698,66],[21,1400,168],[63,1063,285],[252,392,246]]
  for(const [days,down,loss] of expected){
    const w=fallingWindows(original,days)
    assert.equal(w.declines.length,down)
    assert.equal(w.losses.length,loss)
    assert.ok(w.losses.every(r=>r.fund<0&&r.index<0&&r.end===original[r.offset+days].date))
  }
})

test('SQQQ exposure is dated and short, without including collateral in the weights',()=>{
  const {asOf,through,exposure}=data.sqqq.snapshot
  assert.ok(asOf<=through)
  assert.ok(exposure.every(r=>r.weight<0))
  assert.ok(Math.abs(300+exposure.reduce((n,e)=>n+e.weight,0))<4)
  assert.throws(()=>portfolio(''),/Missing SQQQ/)
  const html='<span id="snapshot-netExpenseRatio">0.94%</span><section id="Holdings">as of 12/17/2026<table><tr><td>-300%</td><td>--</td><td>NASDAQ 100 INDEX SWAP SAMPLE</td></tr><tr><td>--</td><td>--</td><td>CASH</td></tr></table>'
  assert.equal(portfolio(html).exposure.length,1)
  assert.throws(()=>portfolio(html.replace('-300%','-20%')),/Incomplete/)
})

test('Near-total price losses keep the same trough in the drawdown and recovery panels',async()=>{
  const {priceHistory}=await vite.ssrLoadModule('/src/research/annual-returns/priceHistory.ts')
  const fixed=csv.split('\n').filter((s,i)=>!i || (s && s.slice(0,10)<='2026-12-18')).join('\n')
  const {risk}=priceHistory(fixed,{fullPrecision:true})
  const worst=risk.events.reduce((a,b)=>b.loss<a.loss?b:a)
  const low=risk.points.reduce((a,b)=>b[2]<a[2]?b:a)
  assert.equal(worst.trough,'2026-10-06')
  assert.equal(low[0],worst.trough)
  assert.ok(low[2]>-100 && low[2]<-99.999)
})

test('SQQQ research page, card and social image reflect the same historical balances',async()=>{
  const {getPublicationImage,getPublicationImageAlt}=await vite.ssrLoadModule('/src/research/publication.ts')
  const img=getPublicationImage(route,'sqqq-etf')
  assert.equal(img,'/images/social/sqqq-total-return-2022-2023.png')
  const alt=getPublicationImageAlt(route,img)
  const svg=sqqqCard(csv)
  const story=yearEndStory(rows,'total')
  const price=yearEndStory(rows,'price')
  assert.equal(price.change.toFixed(2),'-54.71')
  assert.equal(story.change.toFixed(2),'-51.86')
  assert.ok(svg.includes('SQQQ total return') && svg.includes('with distributions reinvested'))
  assert.doesNotMatch(svg,/excluding distributions|price return|54\.71%/)
  assert.equal(story.firstReturn.toFixed(2),'82.40')
  assert.equal(story.secondReturn.toFixed(2),'-73.61')
  assert.throws(()=>sqqqCard(csv.replace(/^2022-12-30,.*\n/m,'')),/year-end/)
  const {renderAnnualPage,annualPrerenderPages}=await vite.ssrLoadModule('/src/entry-prerender.tsx')
  const page=annualPrerenderPages.find(p=>p.config.canonicalPath===route)
  const html=renderAnnualPage(page)
  for(const s of ['$10,000','$18,240','$4,814','51.86%'])for(const text of [alt,svg,html])assert.ok(text.includes(s),s)
  for(const tab of ['holdings','price-return','dividend-adjusted-return','inflation-adjusted-return','risk','drawdown','recovery','compare']){
    assert.ok(html.includes('href="#sqqq-'+tab+'"'),tab)
    assert.equal(html.split('id="sqqq-'+tab+'"').length,2)
  }
  assert.doesNotMatch(html,/NaN|Infinity|>−?100\.00%<\/strong>/)
  assert.ok(html.includes('src="'+img+'"'))
})

test('Scanner, leveraged directory and related funds expose the SQQQ research route',async()=>{
  const {universe}=await vite.ssrLoadModule('/src/pages/scannerUniverse.ts')
  const fund=universe.find(f=>f.ticker==='SQQQ')
  assert.equal(fund.target,-3)
  assert.equal(fund.research,route)
  const {ResearchTrail}=await vite.ssrLoadModule('/src/components/research/ResearchDiscovery.tsx')
  const trail=renderToStaticMarkup(React.createElement(ResearchTrail,{path:route}))
  assert.ok(trail.includes('href="/research/etfs/leveraged/">Leveraged ETFs'))
  const {default:Scanner}=await vite.ssrLoadModule('/src/pages/LeveragedEtfScannerPage.tsx')
  const scanner=renderToStaticMarkup(React.createElement(Scanner))
  assert.ok(scanner.includes('href="/sqqq-etf/"><small>03 / SQQQ · −3×'))
  const {getHub}=await vite.ssrLoadModule('/src/research/discovery.ts')
  const {default:Research}=await vite.ssrLoadModule('/src/components/research/ResearchExperience.tsx')
  for(const path of ['/research/','/research/etfs/','/research/etfs/leveraged/','/research/etfs/sqqq/','/research/etfs/qqq/','/research/etfs/tqqq/']){
    const html=renderToStaticMarkup(React.createElement(Research,{hub:getHub(path)}))
    assert.ok(html.includes('href="'+route+'"'),path)
    if(path==='/research/etfs/leveraged/'){
      assert.match(html,/<a href="\/sqqq-etf\/"><span class="tni-r-symbol">SQQQ<\/span>/)
      assert.ok(html.includes('−3× daily inverse · Nasdaq-100'))
      assert.ok(html.includes('−3× inverse'))
      assert.ok(html.includes('href="/sqqq-etf/">SQQQ research'))
    }
    assert.ok(html.includes('src="/images/social/sqqq-total-return-2022-2023.png"'),path)
  }
  assert.equal(getHub('/research/etfs/sqqq/').parent,'/research/etfs/leveraged/')
})
